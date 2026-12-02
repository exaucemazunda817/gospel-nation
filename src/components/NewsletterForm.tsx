'use client';

import { useId, useState } from 'react';
import { CheckboxField, Field, FormError } from '@/components/form/Field';

// Inscription à la lettre d'information. `card` : formulaire complet sur fond clair (page
// /newsletter). `footer` : version compacte sur fond sombre (pied de page de tout le site).
export default function NewsletterForm({ variant = 'card', source }: { variant?: 'card' | 'footer'; source?: string }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ mailed: boolean } | null>(null);
  const id = useId();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    if (form.get('consent') !== 'on') {
      setError('Cochez la case d’accord pour recevoir la lettre.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          firstName: form.get('firstName') ?? '',
          website: form.get('website'),
          consent: true,
          source: source ?? variant
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Une erreur est survenue.');
        setSubmitting(false);
        return;
      }
      setDone({ mailed: data.mailed !== false });
    } catch {
      setError('Impossible d’envoyer votre demande : vérifiez votre connexion.');
      setSubmitting(false);
    }
  }

  const footer = variant === 'footer';

  if (done) {
    return (
      <div role="status" className={footer ? 'text-xs leading-relaxed text-gn-cream/80' : 'rounded-2xl border border-gn-gold/30 bg-gn-gold/10 p-6 text-sm leading-relaxed text-gn-ink'}>
        {done.mailed ? (
          <>
            <strong>Merci, vous êtes inscrit(e) !</strong> Un e-mail de bienvenue avec les nouvelles de l’église (valve, événements, dernière
            prédication) vient de vous être envoyé. Regardez aussi dans les courriers indésirables.
          </>
        ) : (
          <>
            <strong>Vous êtes bien inscrit(e).</strong> L’e-mail de bienvenue n’a pas pu partir pour le moment, mais vous recevrez nos prochaines
            lettres.
          </>
        )}
      </div>
    );
  }

  const honeypot = (
    <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Ne pas remplir
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );

  if (footer) {
    return (
      <form onSubmit={handleSubmit} className="relative flex flex-col gap-2.5" aria-label="Inscription à la lettre d’information">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor={`${id}-email`} className="sr-only">
            Votre adresse e-mail
          </label>
          <input
            id={`${id}-email`}
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="Votre adresse e-mail"
            className="min-h-[44px] w-full rounded-full border border-gn-cream/25 bg-transparent px-5 text-sm text-gn-cream placeholder:text-gn-cream/50 focus:border-gn-gold focus:outline-none focus:ring-2 focus:ring-gn-gold/30 sm:max-w-xs"
          />
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] rounded-full bg-gn-gold px-6 text-xs font-bold uppercase tracking-wide text-gn-black transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? 'Envoi…' : "S'inscrire"}
          </button>
        </div>
        {honeypot}
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-xs leading-snug text-gn-cream/70">
          <input type="checkbox" name="consent" className="h-5 w-5 shrink-0 cursor-pointer accent-gn-gold" />
          <span>J’accepte de recevoir la lettre d’information. Désabonnement possible à tout moment.</span>
        </label>
        <FormError message={error} />
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="relative space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Votre adresse e-mail" name="email" type="email" required autoComplete="email" />
        <Field label="Votre prénom (facultatif)" name="firstName" autoComplete="given-name" />
      </div>
      {honeypot}
      <CheckboxField name="consent" label="J'accepte de recevoir la lettre d'information de l'église. Je peux me désabonner à tout moment, en un clic." />
      <FormError message={error} />
      <button
        type="submit"
        disabled={submitting}
        className="min-h-[44px] rounded-full bg-gn-gold px-6 py-3 text-sm font-semibold text-gn-black shadow-sm transition-colors hover:bg-gn-gold-dark disabled:opacity-60"
      >
        {submitting ? 'Envoi en cours…' : 'Recevoir la lettre'}
      </button>
    </form>
  );
}
