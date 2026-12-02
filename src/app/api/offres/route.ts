import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { isClerkConfigured } from '@/lib/clerk-configured';
import { MAX_PENDING_OFFERS_PER_ACCOUNT, parseOfferInput } from '@/lib/offers';
import { allowRequest, TOO_MANY_REQUESTS_MESSAGE } from '@/lib/rate-limit';
import { MAX_OFFER_IMAGES, MAX_OFFER_IMAGE_BYTES, detectImageKind, saveOfferImage } from '@/lib/offer-images';
import { sendOfferTeamAlert } from '@/lib/email';

export async function POST(request: NextRequest) {
  // Sans Clerk, auth() lèverait une erreur : on répond proprement.
  if (!isClerkConfigured) {
    return NextResponse.json({ error: 'Les comptes ne sont pas disponibles pour le moment.' }, { status: 503 });
  }

  // Limite par adresse (audit du 17/10/2026) : la limite par compte ne freinait
  // pas quelqu'un qui crée plusieurs comptes pour envoyer des offres en masse.
  if (!(await allowRequest('offres', request, 10, 60 * 60 * 1000))) {
    return NextResponse.json({ error: TOO_MANY_REQUESTS_MESSAGE }, { status: 429 });
  }

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Connectez-vous pour proposer une offre.' }, { status: 401 });
  }

  // Le formulaire envoie du multipart (champs + photos réduites par le navigateur).
  const body: Record<string, unknown> = {};
  let files: File[] = [];
  try {
    const form = await request.formData();
    for (const [key, value] of form.entries()) {
      if (typeof value === 'string') body[key] = value;
    }
    body.socialLinks = form.getAll('socialLinks').filter((v): v is string => typeof v === 'string');
    files = form.getAll('images').filter((v): v is File => typeof v !== 'string' && v.size > 0);
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }

  const parsed = parseOfferInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  // Frein anti-spam : un compte ne peut pas noyer l'admin sous les offres en
  // attente de validation.
  const pending = await prisma.memberOffer.count({ where: { clerkUserId: userId, status: 'PENDING' } });
  if (pending >= MAX_PENDING_OFFERS_PER_ACCOUNT) {
    return NextResponse.json(
      {
        error: `Vous avez déjà ${MAX_PENDING_OFFERS_PER_ACCOUNT} offres en attente de vérification. Merci de patienter avant d'en proposer une autre.`
      },
      { status: 429 }
    );
  }

  if (files.length > MAX_OFFER_IMAGES) {
    return NextResponse.json({ error: `${MAX_OFFER_IMAGES} photos au maximum.` }, { status: 400 });
  }
  const images: { data: Buffer; kind: NonNullable<ReturnType<typeof detectImageKind>> }[] = [];
  for (const file of files) {
    if (file.size > MAX_OFFER_IMAGE_BYTES) {
      return NextResponse.json({ error: 'Une photo est trop lourde. Choisissez-en une plus légère.' }, { status: 400 });
    }
    const data = Buffer.from(await file.arrayBuffer());
    const kind = detectImageKind(data);
    if (!kind) {
      return NextResponse.json({ error: 'Les photos doivent être au format JPEG, PNG ou WebP.' }, { status: 400 });
    }
    images.push({ data, kind });
  }

  let imageUrls: string[] = [];
  try {
    const token = crypto.randomUUID();
    imageUrls = await Promise.all(images.map((img, i) => saveOfferImage(token, i, img.data, img.kind)));
  } catch (error) {
    console.error("Enregistrement des photos d'offre impossible", error instanceof Error ? error.name : error);
    return NextResponse.json({ error: "Impossible d'enregistrer les photos. Réessayez, ou envoyez l'offre sans photo." }, { status: 500 });
  }

  const offer = await prisma.memberOffer.create({
    data: {
      clerkUserId: userId,
      authorName: parsed.data.authorName,
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      contactPhone: parsed.data.contactPhone,
      contactEmail: parsed.data.contactEmail,
      externalUrl: parsed.data.externalUrl,
      price: parsed.data.price,
      socialLinks: parsed.data.socialLinks,
      delivery: parsed.data.delivery,
      orderInfo: parsed.data.orderInfo,
      imageUrls
      // status : PENDING par défaut, rien n'est publié avant validation admin.
    }
  });

  // Alerte à l'équipe : inactive tant que Resend n'est pas configuré, et un
  // échec d'envoi ne doit jamais empêcher l'enregistrement de l'offre.
  await sendOfferTeamAlert({
    title: offer.title,
    authorName: parsed.data.authorName,
    category: parsed.data.category,
    price: parsed.data.price,
    imageCount: imageUrls.length
  }).catch(() => undefined);

  return NextResponse.json({ id: offer.id });
}
