import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isValidEmail, sendNewsletterWelcome } from '@/lib/email';
import { normalizeEmail, renderLetter, unsubscribeUrl, welcomeLetter } from '@/lib/newsletter';
import { loadChurchNews } from '@/lib/newsletter-data';
import { allowRequest, TOO_MANY_REQUESTS_MESSAGE } from '@/lib/rate-limit';
import { tooLong } from '@/lib/validation';

const token = () => randomBytes(24).toString('hex');
// Pas de second e-mail de bienvenue avant 10 minutes (clics répétés, ou quelqu'un qui s'amuse).
const RESEND_WELCOME_AFTER_MS = 10 * 60 * 1000;

// Inscription à la lettre d'information (simplifiée le 02/12/2026, décision de Mazunda) :
// s'inscrire vaut accord, il n'y a plus d'e-mail de confirmation à valider. L'abonnement est
// actif aussitôt et la personne reçoit tout de suite un e-mail de bienvenue avec les nouvelles
// actuelles de l'église. La réponse est la même que l'adresse soit déjà inscrite ou non (on ne
// révèle pas qui est abonné).
export async function POST(request: NextRequest) {
  if (!(await allowRequest('newsletter', request, 10, 60 * 60 * 1000))) {
    return NextResponse.json({ error: TOO_MANY_REQUESTS_MESSAGE }, { status: 429 });
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
  // Champ piège invisible : un robot le remplit.
  if (typeof body.website === 'string' && body.website.trim() !== '') return NextResponse.json({ ok: true, mailed: true });

  const email = normalizeEmail(typeof body.email === 'string' ? body.email : '');
  const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
  const source = typeof body.source === 'string' ? body.source.slice(0, 40) : null;
  if (!email || !isValidEmail(email)) return NextResponse.json({ error: 'Indiquez une adresse e-mail valide.' }, { status: 400 });
  if (tooLong(email, 200) || tooLong(firstName, 60)) return NextResponse.json({ error: 'Un des champs est trop long.' }, { status: 400 });
  if (body.consent !== true) {
    return NextResponse.json({ error: 'Cochez la case d’accord pour recevoir la lettre.' }, { status: 400 });
  }

  const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
  const now = new Date();

  // Déjà abonné : rien à faire, même réponse que pour une nouvelle inscription.
  if (existing?.confirmedAt && !existing.unsubscribedAt) return NextResponse.json({ ok: true, mailed: true });

  // Abonnement actif tout de suite. (`confirmedAt` veut maintenant dire « inscrit » ; les
  // anciennes inscriptions restées « en attente » sont activées si la personne se réinscrit.)
  const subscriber = existing
    ? await prisma.newsletterSubscriber.update({
        where: { id: existing.id },
        data: { confirmedAt: now, unsubscribedAt: null, firstName: firstName || existing.firstName }
      })
    : await prisma.newsletterSubscriber.create({
        data: { email, firstName: firstName || null, confirmToken: token(), unsubscribeToken: token(), confirmedAt: now, source }
      });

  // Un e-mail de bienvenue récent a déjà été envoyé : on n'en renvoie pas.
  if (existing?.confirmationSentAt && now.getTime() - existing.confirmationSentAt.getTime() < RESEND_WELCOME_AFTER_MS) {
    return NextResponse.json({ ok: true, mailed: true });
  }

  // `confirmationSentAt` garde l'heure du dernier e-mail envoyé à l'inscription (bienvenue).
  let mailed = false;
  try {
    const unsubscribeLink = unsubscribeUrl(subscriber.unsubscribeToken);
    const letter = welcomeLetter({ firstName: subscriber.firstName, ...(await loadChurchNews()) });
    const { html, text } = renderLetter({ body: letter.body, unsubscribeLink });
    const result = await sendNewsletterWelcome({ to: subscriber.email, subject: letter.subject, html, text, unsubscribeLink });
    mailed = result.ok;
  } catch (error) {
    console.error("E-mail de bienvenue de la lettre impossible", error instanceof Error ? error.name : error);
  }
  if (mailed) await prisma.newsletterSubscriber.update({ where: { id: subscriber.id }, data: { confirmationSentAt: now } });
  // `mailed` faux : l'inscription est bien enregistrée mais l'e-mail n'a pas pu partir
  // (service d'envoi indisponible). L'écran le dit au visiteur.
  return NextResponse.json({ ok: true, mailed });
}
