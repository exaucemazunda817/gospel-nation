import { NextRequest, NextResponse } from 'next/server';
import { bookAppointment } from '@/lib/appointments-server';
import { allowRequest, TOO_MANY_REQUESTS_MESSAGE } from '@/lib/rate-limit';

// Réservation d'un créneau (01/12/2026) : le rendez-vous est fixé aussitôt,
// la personne reçoit une confirmation et la boîte des pasteurs une alerte.
export async function POST(request: NextRequest) {
  // 10 réservations par heure et par adresse IP. Une personne ne peut de toute
  // façon avoir qu'un rendez-vous à venir (règle dans bookAppointment).
  if (!(await allowRequest('rendez-vous', request, 10, 60 * 60 * 1000))) {
    return NextResponse.json({ error: TOO_MANY_REQUESTS_MESSAGE }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }

  // Champ piège invisible : un robot le remplit, une personne jamais. On
  // répond comme si tout allait bien, sans rien enregistrer.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return NextResponse.json({ ok: true, emailSent: false });
  }

  const result = await bookAppointment(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error, code: result.code }, { status: result.status });
  }
  return NextResponse.json({ ok: true, emailSent: result.emailSent });
}
