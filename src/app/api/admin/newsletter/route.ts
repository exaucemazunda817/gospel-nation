import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import { isValidEmail, sendLetterBatch, sendLetterTest, type LetterMessage } from '@/lib/email';
import { renderLetter, unsubscribeUrl } from '@/lib/newsletter';

// Un envoi à tous peut prendre quelques secondes (lots de 100).
export const maxDuration = 60;

// Essai (à une adresse) ou envoi à tous les abonnés confirmés. Réservé à l'administrateur.
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  let body: { action?: unknown; subject?: unknown; body?: unknown; to?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
  const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
  const text = typeof body.body === 'string' ? body.body.trim() : '';
  if (!subject || subject.length > 150) return NextResponse.json({ error: "L'objet est obligatoire (150 caractères au plus)." }, { status: 400 });
  if (!text || text.length > 8000) return NextResponse.json({ error: 'Le texte est obligatoire (8 000 caractères au plus).' }, { status: 400 });

  const build = (to: string, unsubscribeToken: string): LetterMessage => {
    const link = unsubscribeUrl(unsubscribeToken);
    const { html, text: plain } = renderLetter({ body: text, unsubscribeLink: link });
    return { to, subject, html, text: plain, unsubscribeLink: link };
  };

  if (body.action === 'test') {
    const to = typeof body.to === 'string' ? body.to.trim().toLowerCase() : '';
    if (!isValidEmail(to)) return NextResponse.json({ error: 'Indiquez une adresse e-mail valide pour l’essai.' }, { status: 400 });
    // Le lien de désabonnement d'un essai ne désabonne personne : jeton factice.
    const result = await sendLetterTest(build(to, 'essai-sans-effet-000000000000'));
    if (!result.ok) {
      const reason = result.reason === 'not-configured' ? "L'envoi d'e-mails n'est pas configuré." : "L'e-mail n'a pas pu partir (Resend a refusé l'envoi : domaine non vérifié ?).";
      return NextResponse.json({ error: reason }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action !== 'send') return NextResponse.json({ error: 'Action inconnue.' }, { status: 400 });

  // Protection contre le double clic ou le rechargement : la même lettre n'est pas renvoyée
  // dans les 10 minutes.
  const recent = await prisma.newsletterCampaign.findFirst({
    where: { subject, body: text, sentAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } },
    select: { id: true }
  });
  if (recent) return NextResponse.json({ error: 'Cette lettre vient déjà d’être envoyée (il y a moins de 10 minutes).' }, { status: 409 });

  const subscribers = await prisma.newsletterSubscriber.findMany({
    where: { confirmedAt: { not: null }, unsubscribedAt: null },
    select: { email: true, unsubscribeToken: true },
    orderBy: { createdAt: 'asc' }
  });
  if (subscribers.length === 0) return NextResponse.json({ error: "Aucun abonné confirmé pour l'instant." }, { status: 400 });

  // L'historique est enregistré AVANT l'envoi (c'est lui qui bloque un second envoi), puis complété.
  const campaign = await prisma.newsletterCampaign.create({ data: { subject, body: text, recipients: subscribers.length } });
  const { sent, failed } = await sendLetterBatch(subscribers.map((s) => build(s.email, s.unsubscribeToken)));
  await prisma.newsletterCampaign.update({ where: { id: campaign.id }, data: { recipients: sent, failed } });
  return NextResponse.json({ ok: true, sent, failed });
}

// Droit à l'effacement : supprime un abonné (adresse comprise) sur demande.
export async function DELETE(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Abonné introuvable.' }, { status: 400 });
  const result = await prisma.newsletterSubscriber.deleteMany({ where: { id } });
  if (result.count === 0) return NextResponse.json({ error: 'Abonné introuvable.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
