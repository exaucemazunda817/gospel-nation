import type { Metadata } from 'next';
import NewsletterTokenAction from '@/components/NewsletterTokenAction';

// Page ouverte depuis un lien d'e-mail : jamais indexée, jamais mise en cache.
export const metadata: Metadata = { title: 'Confirmer mon inscription', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return (
    <div className="bg-gn-cream-bg text-gn-ink">
      <div className="mx-auto max-w-xl px-5 py-16 sm:py-24">
        <h1 className="font-serif text-3xl font-bold leading-tight">Confirmer mon inscription</h1>
        <p className="mt-3 mb-8 max-w-measure text-base text-gn-ink/80">Un dernier geste : confirmez que cette adresse est bien la vôtre pour recevoir la lettre d&apos;information.</p>
        {t ? (
          <NewsletterTokenAction
            endpoint="/api/newsletter/confirmer"
            token={t}
            button="Confirmer mon inscription"
            doneTitle="Inscription confirmée"
            doneText="Merci ! Vous recevrez désormais les nouvelles de l'église. Vous pouvez vous désabonner à tout moment depuis chaque lettre."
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
