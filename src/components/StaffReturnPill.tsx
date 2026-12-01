'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Bouton flottant « Retour à l'espace pasteurs » (01/12/2026) : un pasteur qui
// quitte son espace sans se déconnecter, puis navigue sur le site public, doit
// pouvoir y revenir en un clic, sans chercher dans le menu. N'apparaît que pour
// une personne déjà connectée ; le site public reste statique (la vérification
// se fait dans le navigateur, après l'affichage).
export default function StaffReturnPill() {
  const pathname = usePathname();
  const [who, setWho] = useState<{ pastor: boolean; admin: boolean } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/pasteurs/session', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (alive && data) setWho({ pastor: Boolean(data.pastor), admin: Boolean(data.admin) });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

  const inStaffArea = pathname.startsWith('/pasteurs') || pathname.startsWith('/admin');
  if (!who || inStaffArea || !(who.pastor || who.admin)) return null;

  return (
    <Link
      href="/pasteurs"
      className="fixed bottom-4 left-4 z-40 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gn-gold px-5 text-sm font-bold text-gn-on-gold shadow-lg transition-colors hover:bg-gn-gold-light print:hidden"
    >
      <span aria-hidden="true">←</span> Retour à l&apos;espace pasteurs
    </Link>
  );
}
