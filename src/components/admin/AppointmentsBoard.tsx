import AppointmentActions from '@/components/admin/AppointmentActions';
import StaffAppointmentActions from '@/components/admin/StaffAppointmentActions';
import {
  PASTORS,
  formatAppointmentDay,
  formatTimeFr,
  kindLabel,
  pastorBySlug,
  pastorScheduleLabel,
  slotEnd
} from '@/lib/appointments';
import type { ListedAppointment } from '@/lib/appointments-server';

// Liste des rendez-vous, commune à l'espace pasteurs (/pasteurs) et à l'admin
// (/admin/rendez-vous). Rendez-vous à venir regroupés par jour, puis l'historique.

function upperFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Fixé',
  DECLINED: 'Décliné',
  DONE: 'Fait',
  CANCELLED: 'Annulé'
};

export default function AppointmentsBoard({
  upcoming,
  past,
  apiBase,
  legacyAdminActions
}: {
  upcoming: ListedAppointment[];
  past: ListedAppointment[];
  apiBase: string;
  // Admin seulement : les anciennes demandes sans créneau gardent la
  // confirmation à la main (heure choisie par l'admin).
  legacyAdminActions?: boolean;
}) {
  const groups = new Map<string, ListedAppointment[]>();
  for (const a of upcoming) {
    const key = a.preferredDate.toISOString().slice(0, 10);
    groups.set(key, [...(groups.get(key) ?? []), a]);
  }

  return (
    <div className="space-y-10">
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-gn-cream/70">
        {PASTORS.map((p) => (
          <li key={p.slug} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} aria-hidden="true" />
            {p.name} : {pastorScheduleLabel(p)}
          </li>
        ))}
      </ul>

      <section id="a-venir" className="scroll-mt-28">
        <h2 className="mb-4 text-lg font-bold text-gn-cream">
          Rendez-vous à venir <span className="text-gn-cream/50">({upcoming.length})</span>
        </h2>
        {upcoming.length === 0 && (
          <div className="rounded-2xl border border-dashed border-gn-cream/25 p-6 text-sm leading-relaxed text-gn-cream/70">
            <p className="font-semibold text-gn-cream">Aucun rendez-vous à venir pour le moment.</p>
            <p className="mt-1">
              Dès qu&apos;une personne réserve un créneau sur le site, son rendez-vous apparaît ici, avec son
              nom, son téléphone et son motif, et un e-mail est envoyé à la boîte des pasteurs.
            </p>
          </div>
        )}
        <div className="space-y-8">
          {[...groups.entries()].map(([day, items]) => (
            <div key={day}>
              <h3 className="mb-3 text-sm font-semibold text-gn-gold">
                {upperFirst(formatAppointmentDay(items[0].preferredDate))}
              </h3>
              <div className="space-y-4">
                {items.map((a) => (
                  <AppointmentCard key={a.id} a={a} apiBase={apiBase} legacyAdminActions={legacyAdminActions} isPast={false} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="historique" className="scroll-mt-28">
        <h2 className="mb-4 text-lg font-bold text-gn-cream">Historique (faits, annulés, passés)</h2>
        {past.length === 0 && <p className="text-gn-cream/60">Rien pour le moment.</p>}
        <div className="space-y-4">
          {past.map((a) => (
            <AppointmentCard key={a.id} a={a} apiBase={apiBase} legacyAdminActions={legacyAdminActions} isPast />
          ))}
        </div>
      </section>
    </div>
  );
}

function AppointmentCard({
  a,
  apiBase,
  legacyAdminActions,
  isPast
}: {
  a: ListedAppointment;
  apiBase: string;
  legacyAdminActions?: boolean;
  isPast: boolean;
}) {
  const pastor = pastorBySlug(a.pastor);
  const time = a.slotTime ?? a.confirmedTime;
  const legacy = !a.pastor;
  return (
    <div
      className="rounded-2xl border border-gn-cream/15 bg-gn-black-soft p-5"
      style={pastor ? { borderLeft: `4px solid ${pastor.color}` } : undefined}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold text-gn-cream">{a.requesterName}</p>
        <p className="text-xs text-gn-cream/60">
          {isPast ? `${formatAppointmentDay(a.preferredDate)} · ` : ''}
          {time ? `${formatTimeFr(time)}${a.slotTime ? ` – ${formatTimeFr(slotEnd(a.slotTime))}` : ''}` : 'heure à fixer'}
          {' · '}
          {STATUS_LABELS[a.status] ?? a.status}
        </p>
      </div>
      <p className="mt-1 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-gn-gold/15 px-2 py-0.5 font-semibold text-gn-gold">{kindLabel(a.kind)}</span>
        <span className="rounded-full bg-gn-cream/10 px-2 py-0.5 text-gn-cream/80">
          {pastor ? pastor.name : 'Pasteur non précisé (ancienne demande)'}
        </span>
        {a.kind === 'SUIVI' &&
          (a.user ? (
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
              Membre reconnu : {a.user.firstName} {a.user.lastName}
            </span>
          ) : (
            <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-red-300">Introuvable dans la liste des membres</span>
          ))}
      </p>
      <p className="mt-2 text-sm text-gn-cream/70">
        <a href={`tel:${a.requesterPhone.replace(/[^\d+]/g, '')}`} className="underline-offset-2 hover:underline">
          {a.requesterPhone}
        </a>
        {a.requesterEmail ? (
          <>
            {' · '}
            <a href={`mailto:${a.requesterEmail}`} className="underline-offset-2 hover:underline">
              {a.requesterEmail}
            </a>
          </>
        ) : null}
      </p>
      <p className="mt-2 whitespace-pre-wrap text-sm text-gn-cream/85">{a.reason}</p>
      <p className="mt-1 text-xs text-gn-cream/40">
        Réservé le {a.createdAt.toLocaleString('fr-FR', { timeZone: 'Africa/Kinshasa' })}
        {a.cancelledAt ? ` · annulé le ${a.cancelledAt.toLocaleString('fr-FR', { timeZone: 'Africa/Kinshasa' })}` : ''}
      </p>
      <div className="mt-4">
        {legacy && legacyAdminActions && (a.status === 'PENDING' || a.status === 'CONFIRMED') ? (
          <AppointmentActions id={a.id} status={a.status} pastorNote={a.pastorNote} confirmedTime={a.confirmedTime} />
        ) : (
          <StaffAppointmentActions id={a.id} apiBase={apiBase} status={a.status} pastorNote={a.pastorNote} isPast={isPast} />
        )}
      </div>
    </div>
  );
}
