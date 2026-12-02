// Règles de validation des offres publiées en libre-service (/services/proposer).
// Partagées par l'API : tout ce qui vient du navigateur est revérifié ici.

export const OFFER_CATEGORIES = [
  'Restauration',
  'Audiovisuel',
  'Commerce',
  'Formation',
  'Santé et bien-être',
  'Beauté et mode',
  'Bâtiment et artisanat',
  'Informatique',
  "Offre d'emploi",
  'Autre'
] as const;

// Livraison : liste fermée. « Sans objet » (service, emploi…) n'affiche rien.
export const DELIVERY_OPTIONS = ['Livraison possible', 'Retrait sur place uniquement', 'Sans objet'] as const;
export const DELIVERY_HIDDEN = 'Sans objet';

export const MAX_SOCIAL_LINKS = 3;

export const OFFER_LIMITS = { name: 80, title: 100, description: 1000, url: 300, price: 40, orderInfo: 400 } as const;

// Au-delà, l'admin n'a plus qu'à trancher les offres déjà déposées.
export const MAX_PENDING_OFFERS_PER_ACCOUNT = 3;

export type OfferInput = {
  authorName: string;
  title: string;
  description: string;
  category: string;
  contactPhone: string | null;
  contactEmail: string | null;
  externalUrl: string | null;
  price: string | null;
  socialLinks: string[];
  delivery: string | null;
  orderInfo: string | null;
};

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

// Numéros saisis à la congolaise (0812345678, 812345678) ou avec indicatif
// (+243…, 00243…) : on stocke « +243… », la forme attendue par wa.me sur la
// page publique. Un numéro étranger avec indicatif reste tel quel.
export function normalizePhone(raw: string): string | null {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  else if (digits.length === 10 && digits.startsWith('0')) digits = `243${digits.slice(1)}`;
  else if (digits.length === 9) digits = `243${digits}`;
  return digits.length >= 9 && digits.length <= 15 ? `+${digits}` : null;
}

// Seuls http(s) sont acceptés : le lien est affiché tel quel sur la page
// publique, un « javascript: » y serait exécuté au clic.
function normalizeUrl(raw: string): string | null {
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname.includes('.')) return null;
    return url.toString();
  } catch {
    return null;
  }
}

// Libellé du bouton d'après l'adresse (réseau social, catalogue WhatsApp…).
export function linkLabel(url: string): string {
  let host = '';
  let path = '';
  try {
    const u = new URL(url);
    host = u.hostname.replace(/^(www|m|web)\./, '').toLowerCase();
    path = u.pathname.toLowerCase();
  } catch {
    return 'Lien';
  }
  const is = (...domains: string[]) => domains.some((d) => host === d || host.endsWith(`.${d}`));
  if (is('wa.me', 'whatsapp.com')) return path.startsWith('/c/') || path.includes('catalog') ? 'Catalogue WhatsApp' : 'WhatsApp';
  if (is('facebook.com', 'fb.com', 'fb.me')) return 'Facebook';
  if (is('instagram.com')) return 'Instagram';
  if (is('tiktok.com')) return 'TikTok';
  if (is('youtube.com', 'youtu.be')) return 'YouTube';
  if (is('x.com', 'twitter.com')) return 'X (Twitter)';
  if (is('linkedin.com')) return 'LinkedIn';
  if (is('t.me', 'telegram.me')) return 'Telegram';
  if (is('snapchat.com')) return 'Snapchat';
  if (is('pinterest.com')) return 'Pinterest';
  return host || 'Lien';
}

export function parseOfferInput(
  body: unknown
): { ok: true; data: OfferInput } | { ok: false; error: string } {
  const input = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

  const authorName = str(input.authorName);
  const title = str(input.title);
  const description = str(input.description);
  const category = str(input.category);

  if (!authorName || !title || !description || !category) {
    return { ok: false, error: 'Le nom, le titre, la description et la catégorie sont obligatoires.' };
  }
  if (authorName.length > OFFER_LIMITS.name) {
    return { ok: false, error: `Le nom ne peut pas dépasser ${OFFER_LIMITS.name} caractères.` };
  }
  if (title.length > OFFER_LIMITS.title) {
    return { ok: false, error: `Le titre ne peut pas dépasser ${OFFER_LIMITS.title} caractères.` };
  }
  if (description.length > OFFER_LIMITS.description) {
    return { ok: false, error: `La description ne peut pas dépasser ${OFFER_LIMITS.description} caractères.` };
  }
  if (!(OFFER_CATEGORIES as readonly string[]).includes(category)) {
    return { ok: false, error: 'Catégorie invalide.' };
  }

  const phoneRaw = str(input.contactPhone);
  let contactPhone: string | null = null;
  if (phoneRaw) {
    contactPhone = normalizePhone(phoneRaw);
    if (!contactPhone) return { ok: false, error: 'Numéro de téléphone invalide.' };
  }

  const emailRaw = str(input.contactEmail);
  let contactEmail: string | null = null;
  if (emailRaw) {
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(emailRaw) || emailRaw.length > 254) {
      return { ok: false, error: 'Adresse e-mail invalide.' };
    }
    contactEmail = emailRaw;
  }

  const urlRaw = str(input.externalUrl);
  let externalUrl: string | null = null;
  if (urlRaw) {
    if (urlRaw.length > OFFER_LIMITS.url) return { ok: false, error: 'Le lien est trop long.' };
    externalUrl = normalizeUrl(urlRaw);
    if (!externalUrl) return { ok: false, error: 'Le lien doit être une adresse web valide (https://…).' };
  }

  // Prix libre : « 5 000 FC », « 10 $ », « Sur devis »… Affiché tel quel sur la
  // page publique (échappé par React), donc on ne garde que du texte court.
  const priceRaw = str(input.price).replace(/\s+/g, ' ');
  let price: string | null = null;
  if (priceRaw) {
    if (priceRaw.length > OFFER_LIMITS.price) {
      return { ok: false, error: `Le prix ne peut pas dépasser ${OFFER_LIMITS.price} caractères.` };
    }
    if (/[<>]/.test(priceRaw)) return { ok: false, error: 'Le prix contient des caractères non autorisés.' };
    price = priceRaw;
  }

  const rawLinks = Array.isArray(input.socialLinks) ? input.socialLinks : [];
  const socialLinks: string[] = [];
  for (const raw of rawLinks) {
    const value = str(raw);
    if (!value) continue;
    if (value.length > OFFER_LIMITS.url) return { ok: false, error: 'Un des liens est trop long.' };
    const url = normalizeUrl(value);
    if (!url) return { ok: false, error: 'Chaque lien doit être une adresse web valide (https://…).' };
    if (!socialLinks.includes(url)) socialLinks.push(url);
  }
  if (socialLinks.length > MAX_SOCIAL_LINKS) {
    return { ok: false, error: `${MAX_SOCIAL_LINKS} liens au maximum (réseaux sociaux, catalogue…).` };
  }

  const deliveryRaw = str(input.delivery);
  let delivery: string | null = null;
  if (deliveryRaw) {
    if (!(DELIVERY_OPTIONS as readonly string[]).includes(deliveryRaw)) {
      return { ok: false, error: 'Choix de livraison invalide.' };
    }
    delivery = deliveryRaw;
  }

  const orderInfo = str(input.orderInfo);
  if (orderInfo.length > OFFER_LIMITS.orderInfo) {
    return { ok: false, error: `Les précisions ne peuvent pas dépasser ${OFFER_LIMITS.orderInfo} caractères.` };
  }

  if (!contactPhone && !contactEmail && !externalUrl && socialLinks.length === 0) {
    return {
      ok: false,
      error: 'Indiquez au moins un moyen de vous contacter : téléphone, e-mail ou lien.'
    };
  }

  return {
    ok: true,
    data: { authorName, title, description, category, contactPhone, contactEmail, externalUrl, price, socialLinks, delivery, orderInfo: orderInfo || null }
  };
}
