'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import ConfessionBody from '@/components/ConfessionBody';
import { fr } from '@/lib/typo';
import type { ConfessionArticle } from '@/lib/confession';

// Points de la confession de foi sur l'accueil : un clic ouvre une bulle, collée
// au point, avec le détail de l'article.
// - Souris : la bulle se ferme à l'instant où le curseur quitte le point ET la
//   bulle (demande de Mazunda, 02/12/2026). Elle fait partie du même bloc, et un
//   petit pont transparent évite qu'elle se ferme en y allant.
// - Téléphone : pas de curseur, donc un appui à côté, la croix ou Échap la ferme.
// - Elle s'ouvre vers le haut quand il manque de la place en bas de l'écran.
const BUBBLE_HEIGHT_ESTIMATE = 400;

export default function ConfessionBubbles({ items }: { items: { n: number; article: ConfessionArticle }[] }) {
  const [openN, setOpenN] = useState<number | null>(null);
  const [above, setAbove] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (openN === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpenN(null);
    }
    function onPointerDown(event: PointerEvent) {
      if (!listRef.current?.contains(event.target as Node)) setOpenN(null);
    }
    // Au doigt (pas de survol) : si la bulle dépasse en bas de l'écran, on fait
    // défiler juste assez pour la lire. Jamais à la souris : le défilement
    // déplacerait la page sous le curseur et fermerait la bulle.
    if (window.matchMedia('(hover: none)').matches) {
      const bubble = document.getElementById(`confession-bubble-${openN}`);
      if (bubble) {
        const rect = bubble.getBoundingClientRect();
        const overflow = rect.bottom - (window.innerHeight - 16);
        const room = rect.top - 110; // sous le menu fixe
        if (overflow > 0 && room > 0) window.scrollBy({ top: Math.min(overflow, room), behavior: 'smooth' });
      }
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [openN]);

  return (
    <ul ref={listRef} className="grid gap-3 sm:grid-cols-2">
      {items.map(({ n, article }, index) => {
        const open = openN === n;
        const rightColumn = index % 2 === 1;
        return (
          <li
            key={n}
            className={`relative ${open ? 'z-30' : ''}`}
            onPointerLeave={(event) => {
              // Souris seulement : au doigt, « quitter » n'a pas de sens.
              if (event.pointerType === 'mouse') setOpenN((current) => (current === n ? null : current));
            }}
          >
            <button
              type="button"
              aria-expanded={open}
              aria-controls={`confession-bubble-${n}`}
              onClick={(event) => {
                if (open) {
                  setOpenN(null);
                  return;
                }
                const rect = event.currentTarget.getBoundingClientRect();
                const roomBelow = window.innerHeight - rect.bottom;
                setAbove(roomBelow < BUBBLE_HEIGHT_ESTIMATE && rect.top > roomBelow);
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

            {open && (
              // Le wrapper à bord transparent (pt/pb) fait le pont entre le point et la bulle.
              <div
                id={`confession-bubble-${n}`}
                role="region"
                aria-label={`Nous croyons ${article.title}`}
                className={`absolute left-0 right-0 z-30 ${
                  rightColumn ? 'sm:left-auto sm:right-0' : 'sm:left-0 sm:right-auto'
                } sm:w-[26rem] ${above ? 'bottom-full pb-2' : 'top-full pt-2'}`}
              >
                <div className="gn-bubble relative max-h-[70vh] overflow-y-auto rounded-2xl border border-gn-gold/50 bg-white p-6 pr-4 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => setOpenN(null)}
                    aria-label="Fermer"
                    className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-gn-ink/70 transition-colors hover:text-gn-gold-line"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                  <p className="font-serif text-lg italic text-gn-gold-line">Nous croyons</p>
                  <h3 className="mt-1 pr-8 font-serif text-xl font-semibold leading-snug text-gn-ink">{fr(article.title)}</h3>
                  <ConfessionBody article={article} />
                  <Link
                    href="/eglise#confession-de-foi"
                    className="mt-5 inline-flex min-h-[44px] items-center text-sm font-semibold text-gn-gold-line underline-offset-4 hover:underline"
                  >
                    Lire toute la confession de foi
                  </Link>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
