'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ConfessionBody from '@/components/ConfessionBody';
import { fr } from '@/lib/typo';
import type { ConfessionArticle } from '@/lib/confession';

// Points de la confession de foi sur l'accueil : un clic ouvre une bulle avec le
// détail de l'article ; elle se ferme d'un clic à côté, sur la croix, avec la
// touche Échap, ou en appuyant sur un autre point.
export default function ConfessionBubbles({ items }: { items: { n: number; article: ConfessionArticle }[] }) {
  const [openN, setOpenN] = useState<number | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const current = items.find((item) => item.n === openN) ?? null;

  function close() {
    setOpenN(null);
    // Le focus revient au point sur lequel on avait appuyé (clavier, lecteur d'écran).
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!current) return;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenN(null);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [current]);

  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map(({ n, article }) => (
          <li key={n}>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={openN === n}
              onClick={(event) => {
                triggerRef.current = event.currentTarget;
                setOpenN(n);
              }}
              className="gn-card-lift flex min-h-[44px] w-full items-center gap-3 rounded-lg border border-gn-line bg-white px-4 py-3.5 text-left transition-colors hover:border-gn-gold-line"
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gn-black font-serif text-sm font-semibold text-gn-gold"
                aria-hidden="true"
              >
                {n}
              </span>
              <span className="flex-1 font-serif text-base font-semibold leading-snug text-gn-ink">{fr(article.title)}</span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0 text-gn-gold-line"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v8M8 12h8" />
              </svg>
            </button>
          </li>
        ))}
      </ul>

      {current &&
        // Dans <body> : un parent animé (Reveal) fausserait la position « fixed ».
        createPortal(
        <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center">
          <div className="gn-bubble-backdrop absolute inset-0 bg-gn-black/60" onClick={close} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confession-bubble-title"
            className="gn-bubble relative max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gn-gold/50 bg-white p-6 pr-4 shadow-2xl sm:p-8"
          >
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label="Fermer"
              className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-gn-ink/70 transition-colors hover:text-gn-gold-line"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <p className="font-serif text-lg italic text-gn-gold-line">Nous croyons</p>
            <h3 id="confession-bubble-title" className="mt-1 flex items-start gap-3 pr-8 font-serif text-xl font-semibold leading-snug text-gn-ink">
              <span
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gn-black font-serif text-sm font-semibold text-gn-gold"
                aria-hidden="true"
              >
                {current.n}
              </span>
              <span>{fr(current.article.title)}</span>
            </h3>
            <ConfessionBody article={current.article} />
            <Link
              href={`/eglise#confession-de-foi`}
              className="mt-5 inline-flex min-h-[44px] items-center text-sm font-semibold text-gn-gold-line underline-offset-4 hover:underline"
            >
              Lire toute la confession de foi
            </Link>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
