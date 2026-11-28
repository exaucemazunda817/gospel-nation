import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { allowRequest, TOO_MANY_REQUESTS_MESSAGE } from '@/lib/rate-limit';

// Désabonnement : depuis la page /newsletter/desinscription (jeton dans le corps) ou en un
// clic depuis Gmail, Yahoo, Apple Mail (en-tête List-Unsubscribe-Post, jeton dans l'adresse).
export async function POST(request: NextRequest) {
  if (!(await allowRequest('newsletter-unsub', request, 30, 60 * 60 * 1000))) {
    return NextResponse.json({ error: TOO_MANY_REQUESTS_MESSAGE }, { status: 429 });
  }
  let token: unknown = request.nextUrl.searchParams.get('t');
  if (!token) {
    try {
      ({ token } = await request.json());
    } catch {
      /* corps absent ou non JSON : on retombe sur l'erreur ci-dessous */
    }
  }
  if (typeof token !== 'string' || token.length < 20 || token.length > 100) {
    return NextResponse.json({ error: 'Lien invalide.' }, { status: 400 });
  }
  const result = await prisma.newsletterSubscriber.updateMany({
    where: { unsubscribeToken: token, unsubscribedAt: null },
    data: { unsubscribedAt: new Date() }
  });
  // Déjà désabonné ou jeton inconnu : même réponse (rien à révéler).
  return NextResponse.json({ ok: true, changed: result.count });
}
