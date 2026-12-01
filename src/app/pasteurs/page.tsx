import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import AdminLogoutButton from '@/components/AdminLogoutButton';
import AppointmentsBoard from '@/components/admin/AppointmentsBoard';
import StaffNav from '@/components/admin/StaffNav';
import { isAdmin, isPastor } from '@/lib/admin-auth';
import { listAppointments } from '@/lib/appointments-server';
import {
  PASTORS,
  dateKey,
  formatAppointmentDay,
  formatTimeFr,
  pastorBySlug
} from '@/lib/appointments';

// Espace pasteurs (01/12/2026, demande de Mazunda) : les rendez-vous fixés,
// avec les coordonnées et le motif. Protégé par le mot de passe des pasteurs
// (PASTORS_PASSWORD) ; jamais préparé au build (données personnelles).
// Écran pensé pour quelqu'un qui le découvre : un résumé en haut (aujourd'hui, à
// venir, prochain rendez-vous), des liens directs vers la liste et l'historique,
// un filtre par pasteur.
export const metadata: Metadata = { title: 'Espace pasteurs', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PastorsPage({ searchParams }: { searchParams: Promise<{ pasteur?: string }> }) {
  if (!(await isPastor())) redirect('/pasteurs/connexion');
  const [{ upcoming, past, today }, admin, { pasteur }] = await Promise.all([
    listAppointments(),
    isAdmin(),
    searchParams
  ]);

  const selected = pastorBySlug(pasteur)?.slug ?? 'tous';
  const keep = <T extends { pastor: string | null }>(list: T[]) =>
    selected === 'tous' ? list : list.filter((a) => a.pastor === selected);
  const up = keep(upcoming);
  const pa = keep(past);
  const todayCount = up.filter((a) => dateKey(a.preferredDate) === today).length;
  const next = up[0];

  const chip = (active: boolean) =>
    `inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
      active
        ? 'border-gn-gold bg-gn-gold/15 text-gn-gold'
        : 'border-gn-cream/25 text-gn-cream/80 hover:border-gn-cream/50 hover:text-gn-cream'
    }`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <StaffNav current="pasteurs" showAdminLink={admin} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-gn-gold">Gospel Nation</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-gn-cream">Espace pasteurs : rendez-vous pris</h1>
          <p className="mt-1 text-sm text-gn-cream/60">Les entretiens et suivis réservés en ligne par les visiteurs et les membres.</p>
        </div>
        <AdminLogoutButton
          endpoint="/api/pasteurs/logout"
          redirectTo="/pasteurs/connexion"
          className="min-h-[44px] rounded-full border border-gn-cream/30 px-5 text-sm font-medium text-gn-cream/85 transition-colors hover:border-gn-cream/60 hover:text-gn-cream disabled:opacity-60"
        />
      </div>

      {/* Résumé */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-gn-cream/15 bg-gn-black-soft p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gn-cream/55">Aujourd&apos;hui</p>
          <p className="mt-1 text-3xl font-extrabold text-gn-cream">{todayCount}</p>
          <p className="text-xs text-gn-cream/55">rendez-vous</p>
        </div>
        <div className="rounded-2xl border border-gn-cream/15 bg-gn-black-soft p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gn-cream/55">À venir</p>
          <p className="mt-1 text-3xl font-extrabold text-gn-cream">{up.length}</p>
          <p className="text-xs text-gn-cream/55">rendez-vous</p>
        </div>
        <div className="rounded-2xl border border-gn-cream/15 bg-gn-black-soft p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gn-cream/55">Prochain</p>
          {next ? (
            <>
              <p className="mt-1 text-base font-bold text-gn-cream">{next.requesterName}</p>
              <p className="text-xs text-gn-cream/70">
                {formatAppointmentDay(next.preferredDate)}
                {next.slotTime ?? next.confirmedTime ? ` à ${formatTimeFr((next.slotTime ?? next.confirmedTime)!)}` : ''}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-gn-cream/60">Aucun pour le moment</p>
          )}
        </div>
      </div>

      {/* Aller directement à une partie, filtrer par pasteur */}
      <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filtrer par pasteur">
        <Link href="/pasteurs" className={chip(selected === 'tous')} aria-current={selected === 'tous' ? 'true' : undefined}>
          Tous les pasteurs
        </Link>
        {PASTORS.map((p) => (
          <Link
            key={p.slug}
            href={`/pasteurs?pasteur=${p.slug}`}
            className={chip(selected === p.slug)}
            aria-current={selected === p.slug ? 'true' : undefined}
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} aria-hidden="true" />
            {p.name.replace('Pasteur ', '')}
          </Link>
        ))}
        <span className="mx-1 hidden h-6 w-px bg-gn-cream/20 sm:block" aria-hidden="true" />
        <a href="#a-venir" className={chip(false)}>
          Voir les rendez-vous à venir
        </a>
        <a href="#historique" className={chip(false)}>
          Voir l&apos;historique
        </a>
      </div>

      <div className="mt-8">
        <AppointmentsBoard upcoming={up} past={pa} apiBase="/api/pasteurs/rendez-vous" />
      </div>
    </div>
  );
}
