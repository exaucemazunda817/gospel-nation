// Lettre d'information : règles partagées (formulaire, API, admin, e-mails). Pas de
// dépendance serveur : utilisé aussi dans des composants client.
import { church } from '@/lib/content';
import { SITE_URL } from '@/lib/site';

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

// Adresse du site pour les liens des e-mails (sans « / » final).
export function siteBase(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || SITE_URL).replace(/\/$/, '');
}

export function confirmUrl(token: string): string {
  return `${siteBase()}/newsletter/confirmer?t=${encodeURIComponent(token)}`;
}

export function unsubscribeUrl(token: string): string {
  return `${siteBase()}/newsletter/desinscription?t=${encodeURIComponent(token)}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Le texte de la lettre est écrit en clair : une ligne vide sépare les paragraphes, une
// ligne qui commence par « - » devient une puce, et les adresses web deviennent des liens.
// Tout est échappé avant d'entrer dans le HTML (aucune balise possible).
export function bodyToHtml(body: string): string {
  const link = (escaped: string) =>
    escaped.replace(/https?:\/\/[^\s<]+/g, (url) => {
      const trailing = url.match(/[.,;:!?)]+$/)?.[0] ?? '';
      const clean = trailing ? url.slice(0, -trailing.length) : url;
      return `<a href="${clean}" style="color:#995b27">${clean}</a>${trailing}`;
    });
  return body
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block.split('\n');
      if (lines.every((l) => l.trim().startsWith('- '))) {
        return `<ul style="margin:0 0 16px;padding-left:20px">${lines
          .map((l) => `<li style="margin:0 0 6px">${link(escapeHtml(l.trim().slice(2)))}</li>`)
          .join('')}</ul>`;
      }
      return `<p style="margin:0 0 16px">${lines.map((l) => link(escapeHtml(l))).join('<br>')}</p>`;
    })
    .join('\n');
}

// Lettre complète (HTML + texte brut) avec en-tête de l'église et pied de page contenant le
// lien de désabonnement, obligatoire dans chaque lettre.
export function renderLetter(params: { body: string; unsubscribeLink: string }): { html: string; text: string } {
  const address = `${church.address.replace(' — ', ', ')}, ${church.city}`;
  const html = `<div style="background:#f3efe6;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
<div style="background:#0b0b0a;padding:18px 24px;text-align:center"><span style="font-family:Georgia,serif;font-size:20px;letter-spacing:2px;color:#e9ac6a">GOSPEL NATION</span></div>
<div style="padding:24px;font-size:15px;line-height:1.6;color:#1f1a14">
${bodyToHtml(params.body)}
</div>
<div style="padding:16px 24px;background:#faf7f0;font-size:12px;line-height:1.5;color:#726c5d">
${escapeHtml(church.name)} · ${escapeHtml(address)}<br>
Vous recevez cette lettre car vous vous êtes inscrit(e) sur ${escapeHtml(siteBase().replace(/^https?:\/\//, ''))}.
<a href="${escapeHtml(params.unsubscribeLink)}" style="color:#726c5d">Se désabonner</a>
</div>
</div>
</div>`;
  const text = `${params.body.trim()}\n\n--\n${church.name} · ${address}\nVous recevez cette lettre car vous vous êtes inscrit(e) sur ${siteBase().replace(/^https?:\/\//, '')}.\nPour vous désabonner : ${params.unsubscribeLink}\n`;
  return { html, text };
}

type SermonLike = { id: string; title: string; speaker: string; date: Date };
type EventLike = { title: string; when: string };
type IssueLike = { volume: number; date: string };

// Brouillon de la lettre, tiré des vraies données du site (dernière prédication, prochains
// événements, dernière revue). Rien n'est inventé : l'administrateur relit et corrige
// avant d'envoyer.
export function suggestedLetter(data: { sermon: SermonLike | null; events: EventLike[]; issue: IssueLike | null }): {
  subject: string;
  body: string;
} {
  const base = siteBase();
  const blocks: string[] = ['Bonjour,', 'Voici les nouvelles de Gospel Nation.'];
  if (data.sermon) {
    const date = data.sermon.date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    blocks.push(`Dernière prédication : « ${data.sermon.title} », par ${data.sermon.speaker} (${date}).\nÀ écouter ici : ${base}/predications/${data.sermon.id}`);
  }
  if (data.events.length > 0) {
    blocks.push(
      `À venir :\n${data.events.map((e) => `- ${e.title}${e.when ? `, ${e.when}` : ''}`).join('\n')}\nTous les détails : ${base}/evenements`
    );
  }
  if (data.issue) {
    blocks.push(`Gospel News : le volume ${data.issue.volume} (${data.issue.date}) est disponible.\nÀ lire ici : ${base}/departements/gospel-news`);
  }
  blocks.push('Bonne semaine à vous.\nL\'équipe Gospel Nation');
  return { subject: 'Les nouvelles de Gospel Nation', body: blocks.join('\n\n') };
}

type AnnouncementLike = { title: string; body: string | null };

// E-mail de bienvenue (02/12/2026) : l'inscription est directe, sans lien de confirmation.
// Dès que la personne s'inscrit, elle reçoit ce message avec les nouvelles actuelles de
// l'église (la valve, les événements, la dernière prédication, Gospel News) et les infos
// pratiques (cultes, adresse). Tiré des vraies données du site : rien n'est inventé, et
// chaque bloc disparaît s'il n'y a rien à dire.
export function welcomeLetter(data: {
  firstName: string | null;
  announcements: AnnouncementLike[];
  sermon: SermonLike | null;
  events: EventLike[];
  issue: IssueLike | null;
}): { subject: string; body: string } {
  const base = siteBase();
  const blocks: string[] = [data.firstName ? `Bonjour ${data.firstName},` : 'Bonjour,'];
  blocks.push(
    `Merci, votre inscription à la lettre d'information de ${church.name} est bien enregistrée. Voici les nouvelles de l'église en ce moment.`
  );

  if (data.announcements.length > 0) {
    const short = (text: string) => (text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text);
    const lines = data.announcements.map((a) => {
      const detail = a.body ? a.body.replace(/\s+/g, ' ').trim() : '';
      return `- ${a.title}${detail ? ` : ${short(detail)}` : ''}`;
    });
    blocks.push(`À la valve (communiqués) :\n${lines.join('\n')}\nTout est affiché sur la page d'accueil : ${base}`);
  }
  if (data.events.length > 0) {
    blocks.push(
      `Événements à venir :\n${data.events.map((e) => `- ${e.title}${e.when ? `, ${e.when}` : ''}`).join('\n')}\nTous les détails : ${base}/evenements`
    );
  }
  if (data.sermon) {
    const date = data.sermon.date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    blocks.push(`Dernière prédication : « ${data.sermon.title} », par ${data.sermon.speaker} (${date}).\nÀ écouter ici : ${base}/predications/${data.sermon.id}`);
  }
  if (data.issue) {
    blocks.push(`Gospel News : le volume ${data.issue.volume} (${data.issue.date}) est disponible.\nÀ lire ici : ${base}/departements/gospel-news`);
  }

  blocks.push(`Nos cultes :\n${church.schedule.map((s) => `- ${s.day}, ${s.time} : ${s.label}`).join('\n')}`);
  blocks.push(`Où nous trouver : ${church.address.replace(' — ', ', ')}, ${church.city}.\nItinéraire : ${church.mapsUrl}`);
  blocks.push("Que Dieu vous bénisse.\nL'équipe Gospel Nation");
  return { subject: `Bienvenue à la lettre d'information de ${church.name}`, body: blocks.join('\n\n') };
}
