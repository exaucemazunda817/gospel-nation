// Session admin — un seul mot de passe partagé (ADMIN_PASSWORD), en attendant
// que Clerk gère de vrais comptes nominatifs pour gospel-nation. Même
// mécanisme que sur abg-rdc (HMAC signé, Web Crypto, utilisable depuis
// proxy.ts en edge runtime).

export const SESSION_COOKIE_NAME = "gn_admin_session";
// 24 heures (7 jours avant l'audit du 17/10/2026) : l'espace admin donne accès
// aux coordonnées des membres et aux numéros de dons, une session volée ne doit
// pas rester valable une semaine.
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24;

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET manquant dans les variables d'environnement.");
  }
  return secret;
}

export function adminPassword(): string | undefined {
  return process.env.ADMIN_PASSWORD;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(
    value.length + ((4 - (value.length % 4)) % 4),
    "="
  );
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function hmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

// Deux espaces, deux mots de passe, deux cookies :
// - ADMIN : l'espace admin (ADMIN_PASSWORD, cookie gn_admin_session) ;
// - PASTOR : l'espace pasteurs (PASTORS_PASSWORD, cookie gn_pastor_session),
//   ajouté le 01/12/2026 pour que les pasteurs voient leurs rendez-vous sans
//   avoir accès au reste de l'admin (membres, dons…).
export type SessionRole = "ADMIN" | "PASTOR";

export const PASTOR_SESSION_COOKIE_NAME = "gn_pastor_session";

export function pastorsPassword(): string | undefined {
  return process.env.PASTORS_PASSWORD;
}

function passwordFor(role: SessionRole): string | undefined {
  return role === "ADMIN" ? adminPassword() : pastorsPassword();
}

// Empreinte du mot de passe, glissée dans le jeton (audit du 17/10/2026) :
// changer le mot de passe rend aussitôt invalides toutes les sessions ouvertes.
// Avec un mot de passe partagé, c'est le seul moyen de fermer l'accès d'une
// personne qui quitte l'équipe ou d'un cookie copié. Le rôle entre dans
// l'empreinte : un jeton pasteur ne vaut jamais pour l'admin, même si les deux
// mots de passe étaient identiques.
async function passwordFingerprint(role: SessionRole): Promise<string | null> {
  const password = passwordFor(role);
  if (!password) return null;
  const digest = new Uint8Array(
    await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(role === "ADMIN" ? `${getSecret()}:${password}` : `${getSecret()}:${role}:${password}`)
    )
  );
  return toBase64Url(digest).slice(0, 22);
}

async function createToken(role: SessionRole): Promise<string> {
  const pv = await passwordFingerprint(role);
  const payload = JSON.stringify({ role, pv, exp: Date.now() + SESSION_DURATION_MS });
  const payloadBytes = new TextEncoder().encode(payload);
  const key = await hmacKey();
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, payloadBytes));
  return `${toBase64Url(payloadBytes)}.${toBase64Url(signature)}`;
}

async function verifyToken(token: string | undefined, role: SessionRole): Promise<boolean> {
  if (!token) return false;
  const [payloadPart, signaturePart] = token.split(".");
  if (!payloadPart || !signaturePart) return false;

  try {
    const payloadBytes = fromBase64Url(payloadPart);
    const signatureBytes = fromBase64Url(signaturePart);
    const key = await hmacKey();
    const valid = await crypto.subtle.verify("HMAC", key, signatureBytes, payloadBytes);
    if (!valid) return false;

    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      role: string;
      pv?: string | null;
      exp: number;
    };
    if (payload.role !== role) return false;
    if (payload.exp <= Date.now()) return false;
    const pv = await passwordFingerprint(role);
    if (!pv || payload.pv !== pv) return false;
    return true;
  } catch {
    return false;
  }
}

export function createSessionToken(): Promise<string> {
  return createToken("ADMIN");
}

export function verifySessionToken(token: string | undefined): Promise<boolean> {
  return verifyToken(token, "ADMIN");
}

export function createPastorSessionToken(): Promise<string> {
  return createToken("PASTOR");
}

export function verifyPastorSessionToken(token: string | undefined): Promise<boolean> {
  return verifyToken(token, "PASTOR");
}

export const SESSION_MAX_AGE_SECONDS = SESSION_DURATION_MS / 1000;
