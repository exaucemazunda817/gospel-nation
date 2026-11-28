'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FormError } from '@/components/form/Field';

// Bouton des pages /newsletter/confirmer et /newsletter/desinscription : l'action n'est faite
// qu'au clic (et non à l'ouverture du lien, que les antivirus et aperçus d'e-mail ouvrent tout seuls).
export default function NewsletterTokenAction({
  endpoint,
  token,
  button,
  doneTitle,
  doneText
}: {
  endpoint: string;
  token: string;
  button: string;
  doneTitle: string;
  doneText: string;
}) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setState('busy');
    setError(null);
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? 'Une erreur est survenue.');
        setState('idle');
        return;
      }
      setState('done');
    } catch {
      setError('Impossible de joindre le site : vérifiez votre connexion.');
      setState('idle');
    }
  }

  if (state === 'done') {
    return (
      <div role="status" className="rounded-2xl border border-gn-gold/30 bg-gn-gold/10 p-6 text-center">
        <p className="font-serif text-xl font-semibold text-gn-ink">{doneTitle}</p>
        <p className="mx-auto mt-2 max-w-measure text-sm text-gn-ink/80">{doneText}</p>
        <Link href="/" className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-gn-black px-6 text-xs font-bold uppercase tracking-wide text-gn-cream">
          Retour au site
        </Link>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <FormError message={error} />
      <button
        type="button"
        onClick={run}
        disabled={state === 'busy'}
        className="min-h-[44px] rounded-full bg-gn-gold px-6 py-3 text-sm font-semibold text-gn-black shadow-sm transition-colors hover:bg-gn-gold-dark disabled:opacity-60"
      >
        {state === 'busy' ? 'Un instant…' : button}
      </button>
    </div>
  );
}
