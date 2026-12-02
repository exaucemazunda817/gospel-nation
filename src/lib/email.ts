import { church } from '@/lib/content';
import { formatTimeFr, kindLabel, pastorName, slotEnd } from '@/lib/appointments';
import { formatVisitDay, formatVisitDayWithYear, peopleLabel, totalPeople, visitServiceFor } from '@/lib/visits';

// Envoi d'e-mails via Resend (https://resend.com), par simple appel HTTP : pas
// de dépendance à ajouter. Tant que RESEND_API_KEY et EMAIL_FROM ne sont pas
// définis, rien n'est envoyé et l'appelant en est informé (le site continue de
// fonctionner normalement, l'admin voit simplement qu'aucun e-mail n'est parti).
//
// EMAIL_FROM doit utiliser un domaine vérifié dans Resend, par exemple
// "Gospel Nation <rendez-vous@gospelnation.org>". Sans domaine vérifié, Resend
// ne livre qu'à l'adresse du compte Resend lui-même : impossible d'écrire aux
// visiteurs.

// RESEND_API_URL ne sert qu'aux tests (faux serveur local) ; en production, Resend.
const RESEND_URL = process.env.RESEND_API_URL || 'https://api.resend.com/emails';
const SEND_TIMEOUT_MS = 8000;

export type EmailResult =
  | { ok: true }
  | { ok: false; reason: 'not-configured' | 'invalid-address' | 'failed' };

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value) && value.length <= 254;
}

// Les noms viennent d'un formulaire public : on les échappe avant de les
// glisser dans le HTML du message.
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendEmail(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
  headers?: Record<string, string>;
  // Adresse de réponse (ex. : l'alerte aux pasteurs répond directement à la personne).
  replyTo?: string;
}): Promise<EmailResult> {
  if (!isEmailConfigured()) return { ok: false, reason: 'not-configured' };
  if (!isValidEmail(params.to)) return { ok: false, reason: 'invalid-address' };

  try {
    const response = await fetch(RESEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [params.to],
        subject: params.subject,
        text: params.text,
        html: params.html,
        ...(params.headers ? { headers: params.headers } : {}),
        ...(params.replyTo && isValidEmail(params.replyTo) ? { reply_to: params.replyTo } : {})
      }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS)
    });
    if (!response.ok) {
      // Le corps de la réponse peut citer l'adresse du destinataire : on ne
      // journalise que le code HTTP.
      console.error(`Resend a refusé l'envoi (HTTP ${response.status})`);
      return { ok: false, reason: 'failed' };
    }
    return { ok: true };
  } catch (error) {
    console.error("Envoi d'e-mail impossible", error instanceof Error ? error.name : error);
    return { ok: false, reason: 'failed' };
  }
}

// La date est stockée à minuit UTC (« 2026-09-22 ») : on la formate en UTC pour
// ne pas la faire glisser d'un jour selon le fuseau du serveur.
function formatLongDate(date: Date): string {
  return date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

export async function sendAppointmentConfirmation(appointment: {
  requesterName: string;
  requesterEmail: string;
  preferredDate: Date;
  // « HH:MM », déjà validée par l'appelant.
  time: string;
  // Vrai quand l'heure a changé après un premier e-mail de confirmation.
  updated?: boolean;
  // Créneaux (01/12/2026) : pasteur, nature du rendez-vous et lien d'annulation.
  pastor?: string | null;
  kind?: string;
  cancelToken?: string | null;
}): Promise<EmailResult> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
  const who = appointment.pastor ? pastorName(appointment.pastor) : 'Le pasteur';
  const date = `${formatLongDate(appointment.preferredDate)} à ${formatTimeFr(appointment.time)}`;
  const what = appointment.kind ? kindLabel(appointment.kind).toLowerCase() : 'rendez-vous';
  const intro = appointment.updated
    ? "L'heure de votre rendez-vous a changé."
    : appointment.pastor
      ? `Votre ${what} est fixé.`
      : 'Votre demande de rendez-vous est confirmée.';
  // L'adresse du site contient un tiret long : dans un e-mail, une virgule se lit mieux.
  const place = `${church.address.replace(' — ', ', ')}, ${church.city}`;
  const cancelUrl = siteUrl && appointment.cancelToken
    ? `${siteUrl}/rendez-vous/annuler?t=${encodeURIComponent(appointment.cancelToken)}`
    : '';
  const contactLine = cancelUrl
    ? `En cas d'empêchement, merci d'annuler pour libérer le créneau : ${cancelUrl}`
    : siteUrl
      ? `En cas d'empêchement, merci de nous prévenir depuis la page contact : ${siteUrl}/contact`
      : "En cas d'empêchement, merci de prévenir l'église.";

  const text = [
    `Bonjour ${appointment.requesterName},`,
    '',
    `${intro} ${who} vous recevra le ${date}.`,
    '',
    `Lieu : ${place}`,
    '',
    contactLine,
    '',
    `${church.name}`
  ].join('\n');

  const contactHtml = cancelUrl
    ? `En cas d'empêchement, merci d'<a href="${escapeHtml(cancelUrl)}">annuler votre rendez-vous</a> pour libérer le créneau.`
    : siteUrl
      ? `En cas d'empêchement, merci de nous prévenir depuis la <a href="${escapeHtml(siteUrl)}/contact">page contact</a>.`
      : "En cas d'empêchement, merci de prévenir l'église.";

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1f1a14">
<p>Bonjour ${escapeHtml(appointment.requesterName)},</p>
<p>${escapeHtml(intro)} ${escapeHtml(who)} vous recevra le <strong>${escapeHtml(date)}</strong>.</p>
<p><strong>Lieu :</strong> ${escapeHtml(place)}</p>
<p>${contactHtml}</p>
<p>${escapeHtml(church.name)}</p>
</div>`;

  return sendEmail({
    to: appointment.requesterEmail,
    subject: appointment.updated
      ? 'Votre rendez-vous avec le pasteur : nouvelle heure'
      : appointment.pastor
        ? `Votre rendez-vous est fixé : ${who}, ${formatLongDate(appointment.preferredDate)}`
        : 'Votre rendez-vous avec le pasteur est confirmé',
    text,
    html
  });
}

// Adresse de la boîte commune des pasteurs (ex. pasteurs@eglisegospelnation.com).
function pastorsAddress(): string {
  return (process.env.PASTORS_NOTIFY_EMAIL || '').trim();
}

export function isPastorsAlertConfigured(): boolean {
  return Boolean(pastorsAddress()) && isEmailConfigured();
}

// Alerte à la boîte commune des pasteurs : un rendez-vous vient d'être fixé ou
// annulé. Elle contient les informations utiles à l'entretien (coordonnées et
// motif) : la boîte est privée, réservée aux pasteurs.
// PAS d'en-tête Reply-To vers l'adresse de la personne (02/12/2026) : le filtre
// anti-spam de LWS le comptait comme usurpation (SPOOF_REPLYTO +6,
// FREEMAIL_REPLYTO_NEQ_FROM +2, score 12 → dossier Pourriels). Un lien
// « Écrire à la personne » dans le message le remplace.
export async function sendPastorsAppointmentAlert(a: {
  event: 'booked' | 'cancelled';
  cancelledBy?: string;
  kind: string;
  pastor: string | null;
  preferredDate: Date;
  time: string;
  requesterName: string;
  requesterPhone: string;
  requesterEmail: string | null;
  reason: string;
  memberFound: boolean;
}): Promise<EmailResult> {
  const to = pastorsAddress();
  if (!to) return { ok: false, reason: 'not-configured' };
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
  const who = pastorName(a.pastor);
  const what = kindLabel(a.kind);
  const when = `${formatLongDate(a.preferredDate)}, ${formatTimeFr(a.time)} – ${formatTimeFr(slotEnd(a.time))}`;
  const memberLine =
    a.kind === 'SUIVI'
      ? a.memberFound
        ? 'Membre reconnu dans la liste des membres du site.'
        : "Attention : téléphone et e-mail introuvables dans la liste des membres du site (à vérifier)."
      : '';
  const space = siteUrl ? `${siteUrl}/pasteurs` : '';
  const headline =
    a.event === 'booked'
      ? `Nouveau rendez-vous fixé avec le ${who} :`
      : `Rendez-vous annulé${a.cancelledBy ? ` (${a.cancelledBy})` : ''}, le créneau est de nouveau libre :`;

  const lines = [
    'Bonjour,',
    '',
    headline,
    '',
    `${what} · ${when}`,
    `Personne : ${a.requesterName}`,
    `Téléphone : ${a.requesterPhone}`,
    a.requesterEmail ? `E-mail : ${a.requesterEmail}` : '',
    memberLine,
    '',
    a.event === 'booked' ? `Motif : ${a.reason}` : '',
    '',
    space ? `Tous les rendez-vous (espace pasteurs) : ${space}` : '',
    '',
    church.name
  ];
  const text = lines
    .filter((line, index, all) => line !== '' || (index > 0 && all[index - 1] !== ''))
    .join('\n');

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1f1a14">
<p>Bonjour,</p>
<p>${escapeHtml(headline)}</p>
<p><strong>${escapeHtml(what)}</strong> · <strong>${escapeHtml(when)}</strong><br>
Personne : ${escapeHtml(a.requesterName)}<br>
Téléphone : ${escapeHtml(a.requesterPhone)}${a.requesterEmail ? `<br>E-mail : ${escapeHtml(a.requesterEmail)} (<a href="mailto:${escapeHtml(a.requesterEmail)}">écrire à la personne</a>)` : ''}</p>
${memberLine ? `<p>${escapeHtml(memberLine)}</p>` : ''}
${a.event === 'booked' ? `<p><strong>Motif :</strong><br>${escapeHtml(a.reason).replace(/\n/g, '<br>')}</p>` : ''}
${space ? `<p><a href="${escapeHtml(space)}">Tous les rendez-vous (espace pasteurs)</a></p>` : ''}
<p>${escapeHtml(church.name)}</p>
</div>`;

  const subject =
    a.event === 'booked'
      ? `${what} fixé : ${a.requesterName}, ${formatLongDate(a.preferredDate)} à ${formatTimeFr(a.time)} (${who})`
      : `Annulé : ${a.requesterName}, ${formatLongDate(a.preferredDate)} à ${formatTimeFr(a.time)} (${who})`;

  return sendEmail({
    to,
    subject: subject.slice(0, 180),
    text,
    html
  });
}

// Prévient la personne quand un pasteur ou l'admin annule son rendez-vous.
export async function sendAppointmentCancelledByChurch(a: {
  requesterName: string;
  requesterEmail: string;
  pastor: string | null;
  preferredDate: Date;
  time: string;
}): Promise<EmailResult> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
  const who = pastorName(a.pastor);
  const date = `${formatLongDate(a.preferredDate)} à ${formatTimeFr(a.time)}`;
  const again = siteUrl ? `${siteUrl}/rendez-vous` : '';
  const text = [
    `Bonjour ${a.requesterName},`,
    '',
    `Votre rendez-vous avec le ${who} du ${date} ne pourra pas avoir lieu. Nous vous prions de nous en excuser.`,
    again ? `Vous pouvez choisir un autre créneau ici : ${again}` : '',
    '',
    church.name
  ].join('\n');
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1f1a14">
<p>Bonjour ${escapeHtml(a.requesterName)},</p>
<p>Votre rendez-vous avec le ${escapeHtml(who)} du <strong>${escapeHtml(date)}</strong> ne pourra pas avoir lieu. Nous vous prions de nous en excuser.</p>
${again ? `<p><a href="${escapeHtml(again)}">Choisir un autre créneau</a></p>` : ''}
<p>${escapeHtml(church.name)}</p>
</div>`;
  return sendEmail({ to: a.requesterEmail, subject: 'Votre rendez-vous est annulé', text, html });
}

// E-mail de candidature : le CV et la lettre rédigés par l'agent partent au
// candidat, à l'adresse de SON profil (jamais une adresse fournie par l'agent).
// Rien n'est conservé sur le site. Les textes sont échappés avant d'entrer dans le HTML.
export async function sendJobApplicationResult(params: {
  to: string;
  fullName: string;
  jobTitle: string;
  cv: string | null;
  letter: string | null;
  advice: string | null;
}): Promise<EmailResult> {
  const sections: { title: string; body: string }[] = [];
  if (params.cv) sections.push({ title: 'Votre CV adapté', body: params.cv });
  if (params.letter) sections.push({ title: 'Votre lettre de motivation', body: params.letter });
  if (params.advice) sections.push({ title: 'Conseils pour cette candidature', body: params.advice });

  const subject = `Votre candidature : ${params.jobTitle}`.slice(0, 150);
  const text = [
    `Bonjour ${params.fullName},`,
    '',
    `Voici les documents préparés pour l'offre « ${params.jobTitle} ». Relisez-les et corrigez-les avant de les envoyer à l'employeur.`,
    '',
    ...sections.flatMap((s) => [`=== ${s.title} ===`, s.body, '']),
    `${church.name}`
  ].join('\n');

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1f1a14">
<p>Bonjour ${escapeHtml(params.fullName)},</p>
<p>Voici les documents préparés pour l'offre « ${escapeHtml(params.jobTitle)} ». Relisez-les et corrigez-les avant de les envoyer à l'employeur.</p>
${sections
  .map(
    (s) =>
      `<h3 style="margin:24px 0 8px">${escapeHtml(s.title)}</h3><div style="white-space:pre-wrap;border-left:3px solid #d99a3d;padding-left:12px">${escapeHtml(s.body)}</div>`
  )
  .join('\n')}
<p style="margin-top:24px">${escapeHtml(church.name)}</p>
</div>`;

  return sendEmail({ to: params.to, subject, text, html });
}

// Adresse qui reçoit l'alerte « nouvelle offre à valider » : OFFERS_NOTIFY_EMAIL,
// à défaut WELCOME_NOTIFY_EMAIL (l'équipe de l'église). Facultative.
export function offersAlertAddress(): string {
  return (process.env.OFFERS_NOTIFY_EMAIL || process.env.WELCOME_NOTIFY_EMAIL || '').trim();
}

// Alerte à l'équipe quand quelqu'un dépose une offre sur « Offres et services »
// (elle reste en attente tant qu'un administrateur ne l'a pas validée). On n'y
// met ni téléphone ni e-mail : ils se lisent dans l'espace admin.
export async function sendOfferTeamAlert(offer: {
  title: string;
  authorName: string;
  category: string;
  price: string | null;
  imageCount: number;
}): Promise<EmailResult> {
  const to = offersAlertAddress();
  if (!to) return { ok: false, reason: 'not-configured' };
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
  const sheet = siteUrl ? `${siteUrl}/admin/offres` : '';
  const photos = offer.imageCount === 0 ? 'sans photo' : offer.imageCount === 1 ? '1 photo' : `${offer.imageCount} photos`;
  const price = offer.price ? offer.price : 'non indiqué';

  const text = [
    'Bonjour,',
    '',
    `${offer.authorName} vient de proposer une offre, en attente de validation :`,
    `- Titre : ${offer.title}`,
    `- Catégorie : ${offer.category}`,
    `- Prix : ${price}`,
    `- ${photos}`,
    sheet ? `\nVérifier et publier (espace admin) : ${sheet}` : '',
    '',
    church.name
  ].join('\n');

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1f1a14">
<p>Bonjour,</p>
<p><strong>${escapeHtml(offer.authorName)}</strong> vient de proposer une offre, en attente de validation :</p>
<ul>
<li>Titre : <strong>${escapeHtml(offer.title)}</strong></li>
<li>Catégorie : ${escapeHtml(offer.category)}</li>
<li>Prix : ${escapeHtml(price)}</li>
<li>${escapeHtml(photos)}</li>
</ul>
${sheet ? `<p><a href="${escapeHtml(sheet)}">Vérifier et publier (espace admin)</a></p>` : ''}
<p>${escapeHtml(church.name)}</p>
</div>`;

  return sendEmail({ to, subject: `Nouvelle offre à valider : ${offer.title}`.slice(0, 150), text, html });
}

// Alerte à l'équipe d'accueil quand quelqu'un annonce sa venue. Adresse de
// l'équipe : WELCOME_NOTIFY_EMAIL (facultative). Seuls le nom, le jour et le
// nombre de personnes y figurent : jamais téléphone, e-mail ni demande de prière.
export async function sendVisitTeamAlert(visit: {
  firstName: string;
  lastName: string;
  visitDate: Date;
  companions: number;
  childrenCount: number;
  companionNames: string | null;
}): Promise<EmailResult> {
  const to = (process.env.WELCOME_NOTIFY_EMAIL || '').trim();
  if (!to) return { ok: false, reason: 'not-configured' };
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
  const day = formatVisitDayWithYear(visit.visitDate);
  const name = `${visit.firstName} ${visit.lastName}`;
  const people = peopleLabel(visit);
  const sheet = siteUrl ? `${siteUrl}/admin/visites` : '';

  const text = [
    'Bonjour,',
    '',
    `${name} annonce sa venue le ${day} (${people}).`,
    visit.companionNames ? `Accompagnants : ${visit.companionNames}` : '',
    sheet ? `Voir les visites (espace admin) : ${sheet}` : '',
    '',
    `${church.name}`
  ]
    .filter((line, index, all) => line !== '' || (index > 0 && all[index - 1] !== ''))
    .join('\n');

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1f1a14">
<p>Bonjour,</p>
<p><strong>${escapeHtml(name)}</strong> annonce sa venue le <strong>${escapeHtml(day)}</strong> (${escapeHtml(people)}).</p>
${visit.companionNames ? `<p>Accompagnants : ${escapeHtml(visit.companionNames)}</p>` : ''}
${sheet ? `<p><a href="${escapeHtml(sheet)}">Voir les visites (espace admin)</a></p>` : ''}
<p>${escapeHtml(church.name)}</p>
</div>`;

  return sendEmail({ to, subject: `Nouvelle visite annoncée : ${name}`.slice(0, 150), text, html });
}

// Accusé de réception au visiteur (s'il a donné son adresse).
export async function sendVisitorWelcome(visit: {
  firstName: string;
  email: string;
  visitDate: Date;
}): Promise<EmailResult> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
  const service = visitServiceFor(visit.visitDate);
  const day = `${formatVisitDayWithYear(visit.visitDate)}${service ? ` à ${service.time}` : ''}`;
  const place = `${church.address.replace(' — ', ', ')}, ${church.city}`;

  const text = [
    `Bonjour ${visit.firstName},`,
    '',
    `Nous avons bien reçu l'annonce de votre venue le ${day}. Nous serons heureux de vous accueillir !`,
    '',
    `Lieu : ${place}`,
    siteUrl ? `Plus d'informations : ${siteUrl}/visite` : '',
    '',
    `${church.name}`
  ]
    .filter((line, index, all) => line !== '' || (index > 0 && all[index - 1] !== ''))
    .join('\n');

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1f1a14">
<p>Bonjour ${escapeHtml(visit.firstName)},</p>
<p>Nous avons bien reçu l'annonce de votre venue le <strong>${escapeHtml(day)}</strong>. Nous serons heureux de vous accueillir !</p>
<p><strong>Lieu :</strong> ${escapeHtml(place)}</p>
${siteUrl ? `<p><a href="${escapeHtml(siteUrl)}/visite">Plus d'informations</a></p>` : ''}
<p>${escapeHtml(church.name)}</p>
</div>`;

  return sendEmail({ to: visit.email, subject: `Nous vous attendons le ${formatVisitDayWithYear(visit.visitDate)}`, text, html });
}

// ---------------------------------------------------------------------------
// Rappels et résumé hebdomadaire des visites (tâche planifiée /api/cron/visites)
// ---------------------------------------------------------------------------

function teamAddress(): string {
  return (process.env.WELCOME_NOTIFY_EMAIL || '').trim();
}

function wrapHtml(inner: string): string {
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1f1a14">\n${inner}\n<p>${escapeHtml(church.name)}</p>\n</div>`;
}

// Rappel au visiteur, la veille de sa venue.
export async function sendVisitReminder(visit: {
  firstName: string;
  email: string;
  visitDate: Date;
}): Promise<EmailResult> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
  const service = visitServiceFor(visit.visitDate);
  const day = `${formatVisitDay(visit.visitDate)}${service ? ` à ${service.time}` : ''}`;
  const place = `${church.address.replace(' — ', ', ')}, ${church.city}`;
  const text = [
    `Bonjour ${visit.firstName},`,
    '',
    `Petit rappel : nous vous attendons demain, ${day}. Quelqu'un de l'équipe d'accueil sera là pour vous recevoir.`,
    '',
    `Lieu : ${place}`,
    siteUrl ? `Itinéraire et horaires : ${siteUrl}/visite` : '',
    '',
    "Si vous ne pouvez finalement pas venir, ce n'est pas grave : vous serez toujours les bienvenus.",
    '',
    church.name
  ]
    .filter((line, index, all) => line !== '' || (index > 0 && all[index - 1] !== ''))
    .join('\n');
  const html = wrapHtml(`<p>Bonjour ${escapeHtml(visit.firstName)},</p>
<p>Petit rappel : nous vous attendons <strong>demain, ${escapeHtml(day)}</strong>. Quelqu'un de l'équipe d'accueil sera là pour vous recevoir.</p>
<p><strong>Lieu :</strong> ${escapeHtml(place)}</p>
${siteUrl ? `<p><a href="${escapeHtml(siteUrl)}/visite">Itinéraire et horaires</a></p>` : ''}
<p>Si vous ne pouvez finalement pas venir, ce n'est pas grave : vous serez toujours les bienvenus.</p>`);
  return sendEmail({ to: visit.email, subject: `Rappel : nous vous attendons demain`, text, html });
}

type RecapVisit = { firstName: string; lastName: string; companions: number; childrenCount: number };

function visitLine(v: RecapVisit): string {
  return `${v.firstName} ${v.lastName} (${peopleLabel(v)})`;
}

// La veille : récapitulatif pour l'équipe d'accueil (noms et effectifs, jamais téléphone ni prière).
export async function sendTeamDayBefore(date: Date, visits: RecapVisit[]): Promise<EmailResult> {
  const to = teamAddress();
  if (!to) return { ok: false, reason: 'not-configured' };
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
  const people = visits.reduce((n, v) => n + totalPeople(v), 0);
  const day = formatVisitDayWithYear(date);
  const service = visitServiceFor(date);
  const link = siteUrl ? `${siteUrl}/admin/visites/accueil` : '';
  const text = [
    'Bonjour,',
    '',
    `Demain, ${day}${service ? ` (${service.label}, ${service.time})` : ''} : ${visits.length} visite${visits.length > 1 ? 's' : ''} annoncée${visits.length > 1 ? 's' : ''}, ${people} personne${people > 1 ? 's' : ''}.`,
    '',
    ...visits.map((v) => `• ${visitLine(v)}`),
    '',
    link ? `Feuille d'accueil (espace admin) : ${link}` : '',
    '',
    church.name
  ]
    .filter((line, index, all) => line !== '' || (index > 0 && all[index - 1] !== ''))
    .join('\n');
  const html = wrapHtml(`<p>Bonjour,</p>
<p><strong>Demain, ${escapeHtml(day)}</strong>${service ? ` (${escapeHtml(service.label)}, ${escapeHtml(service.time)})` : ''} : ${visits.length} visite${visits.length > 1 ? 's' : ''} annoncée${visits.length > 1 ? 's' : ''}, ${people} personne${people > 1 ? 's' : ''}.</p>
<ul>${visits.map((v) => `<li>${escapeHtml(visitLine(v))}</li>`).join('')}</ul>
${link ? `<p><a href="${escapeHtml(link)}">Ouvrir la feuille d'accueil (espace admin)</a></p>` : ''}`);
  return sendEmail({ to, subject: `Demain : ${visits.length} visite${visits.length > 1 ? 's' : ''} attendue${visits.length > 1 ? 's' : ''}`, text, html });
}

export type WeeklyVisitSummary = {
  from: Date;
  to: Date;
  visits: number;
  people: number;
  came: number;
  noShow: number;
  members: number;
  toFollowUp: { firstName: string; lastName: string }[];
  upcomingVisits: number;
};

// Le lundi : bilan de la semaine écoulée pour le pasteur et l'accueil.
export async function sendWeeklyVisitSummary(summary: WeeklyVisitSummary): Promise<EmailResult> {
  const to = teamAddress();
  if (!to) return { ok: false, reason: 'not-configured' };
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
  const link = siteUrl ? `${siteUrl}/admin/visites` : '';
  const period = `du ${formatVisitDay(summary.from)} au ${formatVisitDay(summary.to)}`;
  const follow = summary.toFollowUp.map((v) => `${v.firstName} ${v.lastName}`);
  const lines = [
    `Visites annoncées : ${summary.visits} (${summary.people} personne${summary.people > 1 ? 's' : ''})`,
    `Venues : ${summary.came}`,
    `Pas venues : ${summary.noShow}`,
    `Devenues membres : ${summary.members}`,
    `Déjà annoncées pour la semaine qui commence : ${summary.upcomingVisits}`
  ];
  const text = [
    'Bonjour,',
    '',
    `Bilan des visites ${period} :`,
    '',
    ...lines.map((l) => `• ${l}`),
    '',
    follow.length > 0 ? `À remercier (venues, pas encore de mot de suivi) : ${follow.join(', ')}.` : 'Personne en attente de mot de suivi.',
    '',
    link ? `Espace admin : ${link}` : '',
    '',
    church.name
  ]
    .filter((line, index, all) => line !== '' || (index > 0 && all[index - 1] !== ''))
    .join('\n');
  const html = wrapHtml(`<p>Bonjour,</p>
<p>Bilan des visites <strong>${escapeHtml(period)}</strong> :</p>
<ul>${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
<p>${follow.length > 0 ? `<strong>À remercier</strong> (venues, pas encore de mot de suivi) : ${escapeHtml(follow.join(', '))}.` : 'Personne en attente de mot de suivi.'}</p>
${link ? `<p><a href="${escapeHtml(link)}">Ouvrir l'espace admin</a></p>` : ''}`);
  return sendEmail({ to, subject: `Visites de la semaine : ${summary.visits} annoncée${summary.visits > 1 ? 's' : ''}, ${summary.came} venue${summary.came > 1 ? 's' : ''}`, text, html });
}

// ---------------------------------------------------------------------------
// Lettre d'information (voir src/lib/newsletter.ts)
// ---------------------------------------------------------------------------

// E-mail de confirmation : l'abonnement n'est valable qu'après un clic sur le lien.
export async function sendNewsletterConfirmation(params: {
  to: string;
  firstName: string | null;
  confirmLink: string;
}): Promise<EmailResult> {
  const hello = params.firstName ? `Bonjour ${params.firstName},` : 'Bonjour,';
  const text = [
    hello,
    '',
    `Vous avez demandé à recevoir la lettre d'information de ${church.name} : nouvelles prédications, événements et nouveaux numéros de Gospel News.`,
    '',
    `Pour confirmer votre inscription, cliquez sur ce lien : ${params.confirmLink}`,
    '',
    "Si vous n'êtes pas à l'origine de cette demande, ignorez simplement ce message : vous ne recevrez rien.",
    '',
    church.name
  ].join('\n');
  const html = wrapHtml(`<p>${escapeHtml(hello)}</p>
<p>Vous avez demandé à recevoir la lettre d'information de ${escapeHtml(church.name)} : nouvelles prédications, événements et nouveaux numéros de Gospel News.</p>
<p><a href="${escapeHtml(params.confirmLink)}" style="display:inline-block;background:#d28943;color:#2a2013;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">Confirmer mon inscription</a></p>
<p style="font-size:13px;color:#726c5d">Si le bouton ne marche pas, copiez ce lien dans votre navigateur : ${escapeHtml(params.confirmLink)}</p>
<p>Si vous n'êtes pas à l'origine de cette demande, ignorez simplement ce message : vous ne recevrez rien.</p>`);
  return sendEmail({ to: params.to, subject: `Confirmez votre inscription à la lettre de ${church.name}`, text, html });
}

// E-mail de bienvenue envoyé dès l'inscription (sans lien de confirmation) : texte et HTML
// viennent de renderLetter(welcomeLetter(...)), qui ajoute le lien de désabonnement.
export async function sendNewsletterWelcome(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeLink: string;
}): Promise<EmailResult> {
  return sendEmail({
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
    headers: {
      'List-Unsubscribe': `<${params.unsubscribeLink}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
    }
  });
}

export type LetterMessage = { to: string; subject: string; html: string; text: string; unsubscribeLink: string };

function letterPayload(message: LetterMessage) {
  return {
    from: process.env.EMAIL_FROM,
    to: [message.to],
    subject: message.subject,
    text: message.text,
    html: message.html,
    // Désabonnement en un clic reconnu par Gmail, Yahoo et Apple Mail.
    headers: {
      'List-Unsubscribe': `<${message.unsubscribeLink}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
    }
  };
}

// Envoi d'une lettre à plusieurs destinataires : par lots de 100 (une seule requête par lot),
// et si un lot est refusé, adresse par adresse pour ne perdre que les vraies erreurs.
// Renvoie le nombre d'envois réussis et échoués.
export async function sendLetterBatch(messages: LetterMessage[]): Promise<{ sent: number; failed: number }> {
  if (!isEmailConfigured()) return { sent: 0, failed: messages.length };
  const batchUrl = `${RESEND_URL.replace(/\/emails$/, '')}/emails/batch`;
  const headers = { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' };
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    try {
      const response = await fetch(batchUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(chunk.map(letterPayload)),
        signal: AbortSignal.timeout(20000)
      });
      if (response.ok) {
        sent += chunk.length;
        continue;
      }
      console.error(`Resend a refusé un lot de lettres (HTTP ${response.status})`);
    } catch (error) {
      console.error("Envoi d'un lot de lettres impossible", error instanceof Error ? error.name : error);
    }
    // Lot refusé : on réessaie un par un.
    for (const message of chunk) {
      const result = await sendEmail({
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
        headers: letterPayload(message).headers
      });
      if (result.ok) sent += 1;
      else failed += 1;
    }
  }
  return { sent, failed };
}

// Essai d'une lettre à une seule adresse (sans l'enregistrer dans l'historique).
export async function sendLetterTest(message: LetterMessage): Promise<EmailResult> {
  return sendEmail({
    to: message.to,
    subject: `[Essai] ${message.subject}`.slice(0, 150),
    text: message.text,
    html: message.html,
    headers: letterPayload(message).headers
  });
}
