import { mkdir, readFile, writeFile } from 'fs/promises';
import path from 'path';
import { get, put } from '@vercel/blob';

// Photos des offres de la page « Offres et services ». Même principe que les
// communiqués : Vercel Blob privé en production, dossier local sinon, et une
// route serveur (/services/image/[id]/[n]) qui les relit pour les visiteurs,
// seulement une fois l'offre validée (l'admin les voit avant).
const LOCAL_DIR = path.join(process.cwd(), 'storage', 'offres');

export { MAX_OFFER_IMAGES, MAX_OFFER_IMAGE_BYTES } from '@/lib/offer-images-shared';

const blobConfigured = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

type ImageKind = { mime: string; ext: string };

// Le type annoncé par le navigateur est modifiable : on lit les premiers octets.
export function detectImageKind(bytes: Uint8Array): ImageKind | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { mime: 'image/png', ext: 'png' };
  }
  if (
    bytes.length > 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  return null;
}

export async function saveOfferImage(offerId: string, index: number, data: Buffer, kind: ImageKind): Promise<string> {
  const name = `${offerId}-${index}.${kind.ext}`;
  if (blobConfigured()) {
    const blob = await put(`offres/${name}`, data, { access: 'private', addRandomSuffix: true, contentType: kind.mime });
    return blob.url;
  }
  await mkdir(LOCAL_DIR, { recursive: true });
  await writeFile(path.join(LOCAL_DIR, name), data);
  return name;
}

export async function readOfferImage(ref: string): Promise<{ data: Buffer; mime: string }> {
  const ext = ref.split('?')[0].split('.').pop();
  const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  if (ref.startsWith('https://')) {
    const result = await get(ref, { access: 'private' });
    if (!result || result.statusCode !== 200) throw new Error('Photo introuvable.');
    return { data: Buffer.from(await new Response(result.stream).arrayBuffer()), mime };
  }
  return { data: await readFile(path.join(LOCAL_DIR, path.basename(ref))), mime };
}
