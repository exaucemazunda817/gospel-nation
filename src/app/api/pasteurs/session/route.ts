import { NextResponse } from 'next/server';
import { isAdmin, isPastor } from '@/lib/admin-auth';

// Dit seulement si la personne est connectée à l'espace pasteurs (ou admin), pour
// afficher le bouton « Retour à mon espace » sur les pages publiques sans les
// rendre dynamiques. Ne renvoie aucune donnée personnelle.
export const dynamic = 'force-dynamic';

export async function GET() {
  const [pastor, admin] = await Promise.all([isPastor(), isAdmin()]);
  return NextResponse.json({ pastor, admin }, { headers: { 'Cache-Control': 'no-store' } });
}
