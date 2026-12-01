import { NextResponse } from 'next/server';
import { getAvailability } from '@/lib/appointments-server';

// Créneaux libres et occupés pour le calendrier public : jamais de nom ni de
// coordonnées, seulement « occupé » ou non. Toujours calculé à la demande.
export const dynamic = 'force-dynamic';

export async function GET() {
  const availability = await getAvailability();
  return NextResponse.json(availability, { headers: { 'Cache-Control': 'no-store' } });
}
