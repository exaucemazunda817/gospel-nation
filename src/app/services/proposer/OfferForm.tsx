'use client';

import { useEffect, useRef, useState } from 'react';
import AnimatedCheckmark from '@/components/AnimatedCheckmark';
import { Field, SelectField, TextAreaField, FormError } from '@/components/form/Field';
import { DELIVERY_OPTIONS, MAX_SOCIAL_LINKS, OFFER_CATEGORIES, OFFER_LIMITS } from '@/lib/offers';
import { MAX_OFFER_IMAGES, MAX_OFFER_IMAGE_BYTES } from '@/lib/offer-images-shared';

type Picked = { id: string; file: File; preview: string };

// Les photos de téléphone font 3 à 8 Mo : trop pour l'envoi (Vercel refuse plus
// de 4,5 Mo par requête). On les réduit ici, dans le navigateur : 1600 px au
// plus, JPEG, et on baisse la qualité tant que le fichier reste trop lourd.
async function shrinkImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  // Fond blanc : un PNG transparent deviendrait noir en JPEG.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.82, 0.7, 0.55, 0.4]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (blob && blob.size <= MAX_OFFER_IMAGE_BYTES) {
      return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
    }
  }
  throw new Error('trop lourde');
}

export default function OfferForm({ defaultName }: { defaultName: string }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [images, setImages] = useState<Picked[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const imagesRef = useRef<Picked[]>([]);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  // Libère les aperçus en mémoire en quittant la page.
  useEffect(() => () => imagesRef.current.forEach((img) => URL.revokeObjectURL(img.preview)), []);

  async function handlePick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.currentTarget.files ?? []);
    e.currentTarget.value = '';
    if (picked.length === 0) return;
    setImageError(null);
    const room = MAX_OFFER_IMAGES - images.length;
    if (picked.length > room) setImageError(`${MAX_OFFER_IMAGES} photos au maximum : les suivantes ont été ignorées.`);
    setPreparing(true);
    const added: Picked[] = [];
    for (const file of picked.slice(0, Math.max(room, 0))) {
      try {
        const small = await shrinkImage(file);
        added.push({ id: crypto.randomUUID(), file: small, preview: URL.createObjectURL(small) });
      } catch {
        setImageError('Une photo n’a pas pu être lue. Choisissez une image JPEG, PNG ou WebP.');
      }
    }
    setImages((current) => [...current, ...added]);
    setPreparing(false);
  }

  function removeImage(id: string) {
    setImages((current) => {
      const gone = current.find((img) => img.id === id);
      if (gone) URL.revokeObjectURL(gone.preview);
      return current.filter((img) => img.id !== id);
    });
    setImageError(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const payload = new FormData(e.currentTarget);
    for (const img of images) payload.append('images', img.file);

    try {
      const res = await fetch('/api/offres', {
        method: 'POST',
        body: payload
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Une erreur est survenue.');
        setSubmitting(false);
        return;
      }
      setSuccess(true);
    } catch {
      setError("Impossible d'envoyer votre offre, vérifiez votre connexion.");
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="rounded-2xl border border-gn-gold/30 bg-gn-gold/10 p-8 text-center">
        <AnimatedCheckmark />
        <p className="mt-4 font-semibold text-gn-gold">Merci, votre offre est bien reçue !</p>
        <p className="mt-1 text-sm text-gn-ink/70">
          Elle apparaîtra sur la page Offres et services après vérification par un administrateur.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Field label="Votre nom (tel qu'il sera affiché)" name="authorName" required defaultValue={defaultName} />
      <SelectField label="Catégorie" name="category" required>
        <option value="">Choisir…</option>
        {OFFER_CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </SelectField>
      <Field label="Titre de l'offre" name="title" required placeholder="Ex. Traiteur pour mariages et anniversaires" />
      <TextAreaField label="Description" name="description" required rows={5} />
      <p className="-mt-3 text-xs text-gn-ink/70">
        {OFFER_LIMITS.description} caractères au maximum. Décrivez ce que vous proposez, où et à quel public.
      </p>
      <Field label="Prix (facultatif)" name="price" placeholder="Ex. 5 000 FC, 10 $, sur devis" />
      <p className="-mt-3 text-xs text-gn-ink/70">
        Écrivez la devise avec le montant. Le prix sera visible par tous les visiteurs.
      </p>

      <fieldset className="space-y-4 rounded-2xl border border-gn-line p-5">
        <legend className="px-2 text-sm font-semibold text-gn-ink">Photos (facultatif)</legend>
        <p className="text-xs text-gn-ink/70">
          Jusqu’à {MAX_OFFER_IMAGES} photos de votre produit ou de votre travail. Elles sont réduites automatiquement
          avant l’envoi et visibles par tous les visiteurs une fois l’offre validée.
        </p>
        {images.length > 0 && (
          <ul className="grid grid-cols-3 gap-3">
            {images.map((img, index) => (
              <li key={img.id} className="relative aspect-square overflow-hidden rounded-lg border border-gn-line bg-gn-cream-bg">
                {/* Aperçu local (blob:) : next/image ne sait pas l'optimiser. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.preview} alt={`Photo ${index + 1} de l’offre`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(img.id)}
                  aria-label={`Retirer la photo ${index + 1}`}
                  className="group absolute right-0 top-0 flex h-11 w-11 items-center justify-center"
                >
                  {/* Zone tactile de 44 px, pastille visible plus petite. */}
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gn-black/80 text-lg leading-none text-gn-cream transition-colors group-hover:bg-gn-black">
                    ×
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handlePick}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={preparing || images.length >= MAX_OFFER_IMAGES}
          className="inline-flex min-h-[44px] items-center rounded-full border border-gn-gold-line/60 px-5 text-sm font-semibold text-gn-gold-dark transition-colors hover:border-gn-gold hover:bg-gn-gold/10 disabled:opacity-50"
        >
          {preparing ? 'Préparation…' : images.length === 0 ? 'Ajouter des photos' : 'Ajouter une autre photo'}
        </button>
        <FormError message={imageError} />
      </fieldset>

      <fieldset className="space-y-5 rounded-2xl border border-gn-line p-5">
        <legend className="px-2 text-sm font-semibold text-gn-ink">Comment vous contacter</legend>
        <p className="text-xs text-gn-ink/70">
          Indiquez au moins un moyen. Ces coordonnées seront visibles par tous les visiteurs du site.
        </p>
        <Field label="Téléphone (WhatsApp)" name="contactPhone" type="tel" placeholder="0812345678" autoComplete="tel" />
        <Field label="E-mail" name="contactEmail" type="email" autoComplete="email" />
        <Field label="Site ou page en ligne" name="externalUrl" placeholder="https://…" autoComplete="url" />
      </fieldset>

      <fieldset className="space-y-5 rounded-2xl border border-gn-line p-5">
        <legend className="px-2 text-sm font-semibold text-gn-ink">Réseaux sociaux et catalogue (facultatif)</legend>
        <p className="text-xs text-gn-ink/70">
          Jusqu’à {MAX_SOCIAL_LINKS} liens : page Facebook ou Instagram, TikTok, YouTube, catalogue WhatsApp
          Business… Le bouton affichera le nom du réseau.
        </p>
        <Field label="Lien 1" name="socialLinks" placeholder="https://instagram.com/votre-page" />
        <Field label="Lien 2" name="socialLinks" placeholder="https://facebook.com/votre-page" />
        <Field label="Lien 3" name="socialLinks" placeholder="https://wa.me/c/243…" />
      </fieldset>

      <fieldset className="space-y-5 rounded-2xl border border-gn-line p-5">
        <legend className="px-2 text-sm font-semibold text-gn-ink">Commande et livraison (facultatif)</legend>
        <SelectField label="Livraison" name="delivery">
          <option value="">Choisir…</option>
          {DELIVERY_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </SelectField>
        <TextAreaField label="Précisions" name="orderInfo" rows={3} />
        <p className="-mt-3 text-xs text-gn-ink/70">
          {OFFER_LIMITS.orderInfo} caractères au maximum. Par exemple : comment passer commande, moyen de contact
          préféré (appel, WhatsApp), zones et frais de livraison, délai, horaires ou adresse de retrait.
        </p>
      </fieldset>

      <FormError message={error} />

      <button
        type="submit"
        disabled={submitting}
        className="rounded-full bg-gn-gold px-6 py-3 text-sm font-semibold text-gn-black shadow-sm transition-colors hover:bg-gn-gold-dark disabled:opacity-60"
      >
        {submitting ? 'Envoi en cours…' : 'Proposer mon offre'}
      </button>
    </form>
  );
}
