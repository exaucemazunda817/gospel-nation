import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isValidEmail, sendNewsletterConfirmation } from '@/lib/email';
import { confirmUrl, normalizeEmail } from '@/lib/newsletter';
import { allowRequest, TOO_MANY_REQUESTS_MESSAGE } from '@/lib/rate-limit';
import { tooLong } from '@/lib/validation';

const token = () => randomBytes(24).toString('hex');
const RESEND_CONFIRMATION_AFTER_MS = 10 * 60 * 1000;

// Inscription à la lettre d'information. La réponse est la même que l'adresse soit déjà
// inscrite ou non (on ne révèle pas qui est abonné). L'abonnement n'est valable qu'après
// le clic sur le lien de l'e-mail de confirmation.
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

  // Déjà abonné et confirmé : rien à faire, même réponse que pour une nouvelle inscription.
  if (existing?.confirmedAt && !existing.unsubscribedAt) return NextResponse.json({ ok: true, mailed: true });

  // En attente de confirmation depuis moins de 10 minutes : on ne renvoie pas d'e-mail.
  if (existing && !existing.confirmedAt && !existing.unsubscribedAt && existing.confirmationSentAt && now.getTime() - existing.confirmationSentAt.getTime() < RESEND_CONFIRMATION_AFTER_MS) {
    return NextResponse.json({ ok: true, mailed: true });
  }

  const confirmToken = token();
  const subscriber = existing
    ? await prisma.newsletterSubscriber.update({
        where: { id: existing.id },
        // Nouvelle inscription (ou retour après un désabonnement) : nouveau lien de confirmation.
        data: { confirmToken, confirmedAt: null, unsubscribedAt: null, firstName: firstName || existing.firstName }
      })
    : await prisma.newsletterSubscriber.create({
        data: { email, firstName: firstName || null, confirmToken, unsubscribeToken: token(), source }
      });

  const result = await sendNewsletterConfirmation({
    to: subscriber.email,
    firstName: subscriber.firstName,
    confirmLink: confirmUrl(subscriber.confirmToken)
  });
  if (result.ok) await prisma.newsletterSubscriber.update({ where: { id: subscriber.id }, data: { confirmationSentAt: now } });
  // `mailed` faux : l'e-mail n'a pas pu partir (service d'envoi indisponible). L'écran le dit au visiteur.
  return NextResponse.json({ ok: true, mailed: result.ok });
}
