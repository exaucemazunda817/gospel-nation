import Link from 'next/link';

// Barre de navigation commune à l'espace pasteurs et à l'espace administrateur
// (01/12/2026) : avant, l'espace pasteurs n'avait aucun lien pour se déplacer.
// Les pages sont rendues côté serveur, la page courante est donc passée en paramètre.
export type StaffArea = 'pasteurs' | 'admin';

export default function StaffNav({ current, showAdminLink }: { current: StaffArea; showAdminLink: boolean }) {
  const base =
    'inline-flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium transition-colors';
  const idle = 'text-gn-cream/75 hover:bg-gn-cream/10 hover:text-gn-cream';
  const active = 'bg-gn-gold/15 text-gn-gold';
  return (
    <nav aria-label="Navigation de l'espace réservé" className="mb-6 flex flex-wrap items-center gap-1 print:hidden">
      <Link href="/" className={`${base} ${idle}`}>
        <span aria-hidden="true" className="mr-1.5">←</span> Retour au site
      </Link>
      <Link
        href="/pasteurs"
        aria-current={current === 'pasteurs' ? 'page' : undefined}
        className={`${base} ${current === 'pasteurs' ? active : idle}`}
      >
        Rendez-vous pris (espace pasteurs)
      </Link>
      {showAdminLink && (
        <Link
          href="/admin"
          aria-current={current === 'admin' ? 'page' : undefined}
          className={`${base} ${current === 'admin' ? active : idle}`}
        >
          Espace administrateur
        </Link>
      )}
    </nav>
  );
}
