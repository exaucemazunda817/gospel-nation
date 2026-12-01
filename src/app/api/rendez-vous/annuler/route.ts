import { NextRequest, NextResponse } from 'next/server';
import { cancelByToken } from '@/lib/appointments-server';
import { allowRequest, TOO_MANY_REQUESTS_MESSAGE } from '@/lib/rate-limit';

// Annulation par la personne, depuis le lien de son e-mail de confirmation.
// Toujours par un POST (clic sur le bouton de la page) : les antivirus et les
// aperçus d'e-mail ouvrent les liens tout seuls.
export async function POST(request: NextRequest) {
  if (!(await allowRequest('rendez-vous-annuler', request, 20, 60 * 60 * 1000))) {
    return NextResponse.json({ error: TOO_MANY_REQUESTS_MESSAGE }, { status: 429 });
  }
  let token: unknown;
  try {
    ({ token } = await request.json());
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
  const result = await cancelByToken(token);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, already: result.already });
}
