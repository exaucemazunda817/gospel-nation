import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { allowRequest, TOO_MANY_REQUESTS_MESSAGE } from '@/lib/rate-limit';

// Confirmation de l'inscription (bouton de la page /newsletter/confirmer). Faite en POST et
// non en simple ouverture du lien : les antivirus et aperçus d'e-mail ouvrent les liens tout seuls.
export async function POST(request: NextRequest) {
  if (!(await allowRequest('newsletter-confirm', request, 30, 60 * 60 * 1000))) {
    return NextResponse.json({ error: TOO_MANY_REQUESTS_MESSAGE }, { status: 429 });
  }
  let token: unknown;
  try {
    ({ token } = await request.json());
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
  if (typeof token !== 'string' || token.length < 20 || token.length > 100) {
    return NextResponse.json({ error: 'Lien invalide ou expiré.' }, { status: 400 });
  }
  const result = await prisma.newsletterSubscriber.updateMany({
    where: { confirmToken: token, unsubscribedAt: null },
    data: { confirmedAt: new Date() }
  });
  if (result.count === 0) return NextResponse.json({ error: 'Lien invalide ou expiré.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
