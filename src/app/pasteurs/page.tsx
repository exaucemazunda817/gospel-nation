import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import AdminLogoutButton from '@/components/AdminLogoutButton';
import AppointmentsBoard from '@/components/admin/AppointmentsBoard';
import { isPastor } from '@/lib/admin-auth';
import { listAppointments } from '@/lib/appointments-server';

// Espace pasteurs (01/12/2026, demande de Mazunda) : les rendez-vous fixés,
// avec les coordonnées et le motif. Protégé par le mot de passe des pasteurs
// (PASTORS_PASSWORD) ; jamais préparé au build (données personnelles).
export const metadata: Metadata = { title: 'Espace pasteurs', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PastorsPage() {
  if (!(await isPastor())) redirect('/pasteurs/connexion');
  const { upcoming, past } = await listAppointments();
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex min-h-[44px] w-fit items-center gap-2 rounded-full border border-gn-cream/30 px-4 text-sm font-semibold text-gn-cream transition-colors hover:border-gn-gold hover:text-gn-gold"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5M11 6l-6 6 6 6" />
        </svg>
        Retour à l&apos;accueil
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-gn-gold">Gospel Nation</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-gn-cream">Espace pasteurs</h1>
          <p className="mt-1 text-sm text-gn-cream/60">Entretiens et suivis réservés en ligne.</p>
        </div>
        <AdminLogoutButton
          endpoint="/api/pasteurs/logout"
          redirectTo="/pasteurs/connexion"
          className="min-h-[44px] rounded-full border border-gn-cream/30 px-5 text-sm font-medium text-gn-cream/85 transition-colors hover:border-gn-cream/60 hover:text-gn-cream disabled:opacity-60"
        />
      </div>
      <div className="mt-8">
        <AppointmentsBoard upcoming={upcoming} past={past} apiBase="/api/pasteurs/rendez-vous" />
      </div>
    </div>
  );
}
