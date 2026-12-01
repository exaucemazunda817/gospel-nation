'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

// Actions sur un rendez-vous réservé (espace pasteurs et admin) : note privée,
// « Marquer fait », « Annuler » (libère le créneau et prévient la personne).
export default function StaffAppointmentActions({
  id,
  apiBase,
  status,
  pastorNote,
  isPast
}: {
  id: string;
  apiBase: string;
  status: string;
  pastorNote: string | null;
  isPast: boolean;
}) {
  const router = useRouter();
  const [note, setNote] = useState(pastorNote ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function send(action: 'note' | 'done' | 'cancel') {
    if (
      action === 'cancel' &&
      !window.confirm("Annuler ce rendez-vous ? Le créneau sera libéré et la personne prévenue par e-mail.")
    ) {
      return;
    }
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await fetch(`${apiBase}/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, pastorNote: note })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? 'Échec : réessayez.');
        return;
      }
      setInfo(action === 'note' ? 'Note enregistrée.' : null);
      router.refresh();
    } catch {
      setError('Échec : réessayez.');
    } finally {
      setLoading(false);
    }
  }

  const active = status === 'CONFIRMED' || status === 'PENDING';

  return (
    <div className="space-y-3">
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      {info && <p role="status" className="text-sm text-gn-cream/80">{info}</p>}
      <label className="block">
        <span className="sr-only">Note privée</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note privée (visible seulement par les pasteurs et l'admin)"
          rows={2}
          className="w-full rounded-lg border border-gn-cream/20 bg-transparent px-3 py-2 text-sm text-gn-cream placeholder:text-gn-cream/40 focus:border-gn-gold focus:outline-none focus:ring-2 focus:ring-gn-gold/30"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => send('note')}
          disabled={loading}
          className="min-h-[40px] rounded-full border border-gn-cream/25 px-4 text-sm font-semibold text-gn-cream/80 transition-colors hover:border-gn-cream/50 disabled:opacity-60"
        >
          Enregistrer la note
        </button>
        {active && (
          <button
            type="button"
            onClick={() => send('done')}
            disabled={loading}
            className="min-h-[40px] rounded-full bg-gn-gold-dark px-4 text-sm font-semibold text-white transition-colors hover:opacity-90 disabled:opacity-60"
          >
            Marquer fait
          </button>
        )}
        {active && !isPast && (
          <button
            type="button"
            onClick={() => send('cancel')}
            disabled={loading}
            className="min-h-[40px] rounded-full border border-red-500/70 px-4 text-sm font-semibold text-red-400 transition-colors hover:bg-red-600 hover:text-white disabled:opacity-60"
          >
            Annuler le rendez-vous
          </button>
        )}
      </div>
    </div>
  );
}
