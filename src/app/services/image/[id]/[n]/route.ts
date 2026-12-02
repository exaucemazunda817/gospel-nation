import { prisma } from '@/lib/prisma';
import { isAdmin } from '@/lib/admin-auth';
import { readOfferImage } from '@/lib/offer-images';

// Photo d'une offre. Publique seulement quand l'offre est validée ; l'admin la
// voit dès le dépôt pour pouvoir la vérifier avant de publier.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const index = Number(n);
  if (!Number.isInteger(index) || index < 0 || index > 9) return new Response('Introuvable', { status: 404 });

  const offer = await prisma.memberOffer.findUnique({ where: { id }, select: { imageUrls: true, status: true } });
  const ref = offer?.imageUrls[index];
  if (!offer || !ref) return new Response('Introuvable', { status: 404 });

  const approved = offer.status === 'APPROVED';
  if (!approved && !(await isAdmin())) return new Response('Introuvable', { status: 404 });

  try {
    const { data, mime } = await readOfferImage(ref);
    return new Response(new Uint8Array(data), {
      headers: {
        'Content-Type': mime,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': approved ? 'public, max-age=3600, s-maxage=86400' : 'private, no-store'
      }
    });
  } catch {
    return new Response('Introuvable', { status: 404 });
  }
}
