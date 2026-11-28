import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Point de contrôle pour la surveillance (voir .github/workflows/surveillance.yml).
// `/api/health` : le site répond. `/api/health?deep=1` : la base de données répond aussi.
// Aucune donnée n'est renvoyée, jamais de cache.
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const headers = { 'Cache-Control': 'no-store' };
  if (request.nextUrl.searchParams.get('deep') !== '1') {
    return NextResponse.json({ ok: true }, { headers });
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, database: 'ok' }, { headers });
  } catch {
    return NextResponse.json({ ok: false, database: 'erreur' }, { status: 503, headers });
  }
}
