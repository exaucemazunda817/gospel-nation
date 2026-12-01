import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  PASTOR_SESSION_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  verifyPastorSessionToken,
  verifySessionToken
} from '@/lib/session';

// Vérification de la session admin DANS chaque route et page d'administration
// (audit de sécurité du 17/10/2026). Avant, seul src/proxy.ts protégeait
// /admin et /api/admin, et son filtre ignore toute adresse contenant un point
// (pour laisser passer les fichiers) : une seule barrière, contournable. Le
// proxy reste en place ; ceci est la seconde barrière.

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

/** À appeler en tête de chaque route /api/admin : `null` si l'accès est permis. */
export async function requireAdmin(): Promise<NextResponse | null> {
  if (await isAdmin()) return null;
  return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });
}

// Espace pasteurs (01/12/2026) : ouvert avec le mot de passe des pasteurs
// (PASTORS_PASSWORD) ; un administrateur connecté y a aussi accès.
export async function isPastor(): Promise<boolean> {
  const jar = await cookies();
  if (await verifyPastorSessionToken(jar.get(PASTOR_SESSION_COOKIE_NAME)?.value)) return true;
  return verifySessionToken(jar.get(SESSION_COOKIE_NAME)?.value);
}

/** À appeler en tête de chaque route /api/pasteurs : `null` si l'accès est permis. */
export async function requirePastor(): Promise<NextResponse | null> {
  if (await isPastor()) return null;
  return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });
}

/** Connexion faite avec le mot de passe des pasteurs (un administrateur seul ne compte pas). */
export async function hasPastorSession(): Promise<boolean> {
  return verifyPastorSessionToken((await cookies()).get(PASTOR_SESSION_COOKIE_NAME)?.value);
}

