import { NextRequest, NextResponse } from 'next/server';
import { requirePastor } from '@/lib/admin-auth';
import { staffUpdateAppointment } from '@/lib/appointments-server';

// Espace pasteurs : annuler un rendez-vous, le marquer comme fait, ou écrire
// une note privée.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requirePastor();
  if (denied) return denied;
  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
  const result = await staffUpdateAppointment(id, body ?? {});
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true });
}
