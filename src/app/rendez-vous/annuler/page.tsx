import type { Metadata } from 'next';
import NewsletterTokenAction from '@/components/NewsletterTokenAction';

// Page ouverte depuis le lien de l'e-mail de confirmation : jamais indexée,
// jamais mise en cache. L'annulation ne se fait qu'au clic sur le bouton.
export const metadata: Metadata = { title: 'Annuler mon rendez-vous', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return (
    <div className="bg-gn-cream-bg text-gn-ink">
      <div className="mx-auto max-w-xl px-5 py-16 sm:py-24">
        <h1 className="font-serif text-3xl font-bold leading-tight">Annuler mon rendez-vous</h1>
        <p className="mt-3 mb-8 max-w-measure text-base text-gn-ink/80">
          Vous ne pourrez pas venir ? Annulez votre rendez-vous : le créneau sera libéré pour une autre personne et
          le pasteur en sera prévenu.
        </p>
        {t ? (
          <NewsletterTokenAction
            endpoint="/api/rendez-vous/annuler"
            token={t}
            button="Annuler mon rendez-vous"
            doneTitle="Votre rendez-vous est annulé"
            doneText="Le créneau est de nouveau libre. Vous pouvez en choisir un autre à tout moment depuis la page Prendre rendez-vous."
          />
        ) : (
          <p role="alert" className="rounded-md border border-red-400/40 bg-red-950 px-3 py-2 text-sm font-medium text-red-100">
            Ce lien est incomplet. Utilisez le lien reçu par e-mail.
          </p>
        )}
      </div>
    </div>
  );
}
