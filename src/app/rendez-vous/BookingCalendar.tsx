'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AnimatedCheckmark from '@/components/AnimatedCheckmark';
import { Field, TextAreaField, FormError } from '@/components/form/Field';
import {
  KINDS,
  PASTORS,
  formatAppointmentDay,
  pastorScheduleLabel,
  formatTimeFr,
  parseDateKey,
  pastorBySlug,
  slotEnd,
  slotStartInstant,
  type AppointmentKindValue
} from '@/lib/appointments';

// Calendrier des rendez-vous (01/12/2026, demande de Mazunda) : chaque pasteur a
// sa couleur ; on voit les jours où il reçoit, les créneaux libres et ceux déjà
// pris. Un créneau libre choisi = rendez-vous fixé aussitôt.
//
// Les disponibilités sont chargées dans le navigateur, après l'affichage : la
// page est préparée au déploiement et ne doit contenir ni date ni créneau figés
// (sinon dates passées et erreur React #418, voir CLAUDE.md).

type DayAvailability = { date: string; pastor: string; slots: { time: string; taken: boolean }[] };

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

function monthKey(date: string): string {
  return date.slice(0, 7);
}

function monthLabel(key: string): string {
  const d = new Date(`${key}-01T00:00:00Z`);
  const label = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Cases d'un mois, semaine commençant le lundi (null = case vide). */
function monthCells(key: string): (string | null)[] {
  const first = new Date(`${key}-01T00:00:00Z`);
  const offset = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: offset }, () => null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(`${key}-${String(d).padStart(2, '0')}`);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function googleCalendarLink(pastorLabel: string, date: string, time: string): string {
  const day = parseDateKey(date)!;
  const start = slotStartInstant(day, time);
  const end = new Date(start.getTime() + 30 * 60_000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Rendez-vous avec le ${pastorLabel} (Gospel Nation)`,
    dates: `${fmt(start)}/${fmt(end)}`,
    ctz: 'Africa/Kinshasa'
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export default function BookingCalendar() {
  const [days, setDays] = useState<DayAvailability[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [kind, setKind] = useState<AppointmentKindValue | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [month, setMonth] = useState<string | null>(null);
  // Jour touché dans le calendrier (un jour peut réunir plusieurs pasteurs),
  // puis pasteur et heure choisis parmi ses créneaux.
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<DayAvailability | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ emailSent: boolean; email: string } | null>(null);
  // Le formulaire disparaît après la réservation : on ramène l'écran sur le message.
  const doneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (done) doneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [done]);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const res = await fetch('/api/rendez-vous/creneaux', { cache: 'no-store' });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { days: DayAvailability[] };
      setDays(data.days);
      return data.days;
    } catch {
      setLoadError(true);
      return null;
    }
  }, []);

  useEffect(() => {
    // Chargement des créneaux après l'affichage (jamais au rendu serveur).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const visibleDays = useMemo(
    () => (days ?? []).filter((d) => filter === 'all' || d.pastor === filter),
    [days, filter]
  );
  const byDate = useMemo(() => {
    const map = new Map<string, DayAvailability[]>();
    for (const d of visibleDays) map.set(d.date, [...(map.get(d.date) ?? []), d]);
    return map;
  }, [visibleDays]);

  const months = useMemo(() => {
    if (!days || days.length === 0) return [];
    const keys = new Set<string>();
    for (const d of days) keys.add(monthKey(d.date));
    return [...keys].sort();
  }, [days]);
  const currentMonth = month && months.includes(month) ? month : months[0] ?? null;
  const monthIndex = currentMonth ? months.indexOf(currentMonth) : -1;

  function chooseDate(date: string) {
    setSelectedDate(date);
    setSelectedDay(null);
    setSelectedTime(null);
    setError(null);
  }

  function chooseSlot(entry: DayAvailability, time: string) {
    setSelectedDay(entry);
    setSelectedTime(time);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!kind || !selectedDay || !selectedTime) return;
    setSubmitting(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    const email = String(formData.get('requesterEmail') ?? '');
    try {
      const res = await fetch('/api/rendez-vous', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          pastor: selectedDay.pastor,
          date: selectedDay.date,
          time: selectedTime,
          requesterName: formData.get('requesterName'),
          requesterPhone: formData.get('requesterPhone'),
          requesterEmail: email,
          reason: formData.get('reason'),
          website: formData.get('website')
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? 'Une erreur est survenue.');
        if (data.code === 'slot-taken') {
          // Le créneau vient d'être pris : on recharge le calendrier.
          await load();
          setSelectedDay(null);
          setSelectedTime(null);
        }
        return;
      }
      setDone({ emailSent: Boolean(data.emailSent), email });
    } catch {
      setError('Impossible d’envoyer votre réservation : vérifiez votre connexion.');
    } finally {
      setSubmitting(false);
    }
  }

  const selectedPastor = selectedDay ? pastorBySlug(selectedDay.pastor) : null;

  if (done && selectedDay && selectedTime && selectedPastor && kind) {
    const day = parseDateKey(selectedDay.date)!;
    return (
      <div ref={doneRef} role="status" className="rounded-2xl border border-gn-gold/30 bg-gn-gold/10 p-8 text-center">
        <AnimatedCheckmark />
        <p className="mt-4 font-serif text-xl font-semibold text-gn-ink">Votre rendez-vous est fixé</p>
        <p className="mx-auto mt-2 max-w-measure text-sm text-gn-ink/80">
          {KINDS[kind].label} avec le {selectedPastor.name}, le {formatAppointmentDay(day)} à{' '}
          {formatTimeFr(selectedTime)}.
        </p>
        <p className="mx-auto mt-2 max-w-measure text-sm text-gn-ink/70">
          {done.emailSent
            ? `Une confirmation vient de partir à ${done.email}. En cas d'empêchement, utilisez le lien d'annulation qu'elle contient.`
            : "Le créneau vous est réservé. Notez bien le jour et l'heure. En cas d'empêchement, prévenez l'église depuis la page Contact."}
        </p>
        <a
          href={googleCalendarLink(selectedPastor.name, selectedDay.date, selectedTime)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-gn-black px-6 text-xs font-bold uppercase tracking-wide text-gn-cream"
        >
          Ajouter à mon agenda
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 1. Entretien ou suivi */}
      <fieldset>
        <legend className="mb-3 text-sm font-semibold text-gn-ink">1. Vous souhaitez…</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(KINDS) as AppointmentKindValue[]).map((k) => (
            <label
              key={k}
              className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gn-gold/40 ${
                kind === k ? 'border-gn-gold bg-gn-gold/10' : 'border-gn-line bg-white hover:border-gn-gold/60'
              }`}
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="kind"
                  value={k}
                  checked={kind === k}
                  onChange={() => setKind(k)}
                  className="h-4 w-4 accent-gn-gold-dark"
                />
                <span className="font-semibold text-gn-ink">{KINDS[k].label}</span>
              </span>
              <span className="text-sm leading-snug text-gn-ink/70">{KINDS[k].help}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* 2. Jour et heure */}
      <div>
        <p className="mb-3 text-sm font-semibold text-gn-ink">2. Choisissez un jour, puis une heure</p>

        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Afficher les créneaux de">
          <FilterChip active={filter === 'all'} onClick={() => setFilter('all')} label="Tous les pasteurs" />
          {PASTORS.map((p) => (
            <FilterChip
              key={p.slug}
              active={filter === p.slug}
              onClick={() => setFilter(p.slug)}
              label={p.name.replace('Pasteur ', '')}
              color={p.color}
            />
          ))}
        </div>

        {loadError && (
          <div role="alert" className="rounded-lg border border-red-400/40 bg-red-950 px-3 py-2 text-sm text-red-100">
            Le calendrier n’a pas pu être chargé.{' '}
            <button type="button" onClick={() => void load()} className="font-semibold underline">
              Réessayer
            </button>
          </div>
        )}

        {!days && !loadError && (
          <div className="h-72 animate-pulse rounded-xl bg-gn-line/50" aria-label="Chargement du calendrier" />
        )}

        {days && currentMonth && (
          <div className="rounded-xl border border-gn-line bg-white p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMonth(months[monthIndex - 1])}
                disabled={monthIndex <= 0}
                aria-label="Mois précédent"
                className="flex h-11 w-11 items-center justify-center rounded-full text-gn-ink transition-colors hover:bg-gn-gold/10 disabled:opacity-30"
              >
                <Chevron dir="left" />
              </button>
              <p className="font-serif text-lg font-semibold text-gn-ink" aria-live="polite">
                {monthLabel(currentMonth)}
              </p>
              <button
                type="button"
                onClick={() => setMonth(months[monthIndex + 1])}
                disabled={monthIndex >= months.length - 1}
                aria-label="Mois suivant"
                className="flex h-11 w-11 items-center justify-center rounded-full text-gn-ink transition-colors hover:bg-gn-gold/10 disabled:opacity-30"
              >
                <Chevron dir="right" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label={monthLabel(currentMonth)}>
              {WEEKDAYS.map((w) => (
                <div key={w} className="pb-1 text-[12px] font-semibold text-gn-muted-strong" role="columnheader">
                  {w}
                </div>
              ))}
              {monthCells(currentMonth).map((date, i) => {
                if (!date) return <div key={`empty-${i}`} />;
                const entries = byDate.get(date) ?? [];
                const dayNumber = Number(date.slice(8));
                if (entries.length === 0) {
                  return (
                    <div key={date} className="flex h-12 items-start justify-center pt-1.5 text-sm text-gn-ink/30 sm:h-14">
                      {dayNumber}
                    </div>
                  );
                }
                const free = entries.reduce((n, e) => n + e.slots.filter((x) => !x.taken).length, 0);
                const isSelected = selectedDate === date;
                const names = entries.map((e) => pastorBySlug(e.pastor)!.name).join(' et ');
                const label = `${formatAppointmentDay(parseDateKey(date)!)}, ${names}, ${
                  free === 0 ? 'complet' : `${free} créneau${free > 1 ? 'x' : ''} libre${free > 1 ? 's' : ''}`
                }`;
                // Une barre de couleur par pasteur qui reçoit ce jour-là (grise si complet).
                const colors = entries.map((e) =>
                  e.slots.every((x) => x.taken) ? '#b9b2a3' : pastorBySlug(e.pastor)!.color
                );
                const bar =
                  colors.length === 1
                    ? colors[0]
                    : `linear-gradient(to right, ${colors.map((c, k) => `${c} ${(k * 100) / colors.length}% ${((k + 1) * 100) / colors.length}%`).join(', ')})`;
                return (
                  <button
                    key={date}
                    type="button"
                    onClick={() => chooseDate(date)}
                    aria-label={label}
                    aria-pressed={isSelected}
                    className={`relative flex h-12 flex-col items-center justify-start gap-0.5 overflow-hidden rounded-lg pt-1.5 text-sm font-semibold transition-colors sm:h-14 ${
                      isSelected
                        ? 'bg-gn-ink text-gn-cream'
                        : free === 0
                          ? 'bg-gn-line/40 text-gn-ink/50'
                          : 'text-gn-ink hover:bg-gn-gold/10'
                    }`}
                  >
                    <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: bar }} aria-hidden="true" />
                    {dayNumber}
                    {/* Sur téléphone, la case est étroite : seulement le nombre (le détail est lu par aria-label). */}
                    <span
                      className={`whitespace-nowrap text-[10px] font-medium leading-none ${isSelected ? 'text-gn-cream/80' : 'text-gn-ink/60'}`}
                      aria-hidden="true"
                    >
                      {free === 0 ? (
                        <>
                          <span className="sm:hidden">plein</span>
                          <span className="hidden sm:inline">complet</span>
                        </>
                      ) : (
                        <>
                          {free}
                          <span className="hidden sm:inline"> libre{free > 1 ? 's' : ''}</span>
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-gn-line pt-3 text-[12px] text-gn-ink/70">
              {PASTORS.map((p) => (
                <li key={p.slug} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} aria-hidden="true" />
                  {p.name} : {pastorScheduleLabel(p)}
                </li>
              ))}
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#b9b2a3]" aria-hidden="true" />
                Complet
              </li>
            </ul>
          </div>
        )}

        {days && days.length > 0 && !selectedDate && (
          <p className="mt-3 text-sm text-gn-ink/70">
            Touchez un jour coloré pour voir ses créneaux. Le chiffre indique les créneaux encore libres.
          </p>
        )}

        {selectedDate && (
          <div className="mt-4 space-y-5">
            {(byDate.get(selectedDate) ?? []).map((entry) => {
              const pastor = pastorBySlug(entry.pastor)!;
              return (
                <div key={entry.pastor}>
                  <p className="mb-2 text-sm text-gn-ink">
                    <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: pastor.color }} aria-hidden="true" />
                    {pastor.name}, {formatAppointmentDay(parseDateKey(entry.date)!)}
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label={`Heure du rendez-vous avec le ${pastor.name}`}>
                    {entry.slots.map((slot) => {
                      const isChosen = selectedDay?.pastor === entry.pastor && selectedDay.date === entry.date && selectedTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          role="radio"
                          aria-checked={isChosen}
                          disabled={slot.taken}
                          onClick={() => chooseSlot(entry, slot.time)}
                          className={`flex min-h-[52px] flex-col items-center justify-center rounded-lg border px-2 text-sm font-semibold transition-colors ${
                            slot.taken
                              ? 'cursor-not-allowed border-gn-line bg-gn-line/40 text-gn-ink/45'
                              : isChosen
                                ? 'border-gn-ink bg-gn-ink text-gn-cream'
                                : 'border-gn-line bg-white text-gn-ink hover:border-gn-gold'
                          }`}
                          style={!slot.taken && !isChosen ? { borderLeft: `4px solid ${pastor.color}` } : undefined}
                        >
                          {formatTimeFr(slot.time)} – {formatTimeFr(slotEnd(slot.time))}
                          <span className="text-[11px] font-medium">{slot.taken ? 'Occupé' : 'Libre'}</span>
                        </button>
                      );
                    })}
                  </div>
                  {entry.slots.every((x) => x.taken) && (
                    <p className="mt-2 text-sm text-gn-ink/70">Complet avec ce pasteur ce jour-là.</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Coordonnées */}
      {selectedDay && selectedTime && selectedPastor && (
        <form onSubmit={handleSubmit} className="space-y-5 border-t border-gn-line pt-6">
          <p className="text-sm font-semibold text-gn-ink">3. Vos coordonnées</p>
          {!kind && (
            <p role="alert" className="rounded-md border border-red-400/40 bg-red-950 px-3 py-2 text-sm font-medium text-red-100">
              Choisissez d’abord « Entretien » ou « Suivi » (étape 1).
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom et prénom" name="requesterName" required autoComplete="name" />
            <Field label="Téléphone" name="requesterPhone" type="tel" required autoComplete="tel" />
          </div>
          <Field
            label="E-mail (pour recevoir la confirmation)"
            name="requesterEmail"
            type="email"
            required
            autoComplete="email"
          />
          {kind === 'SUIVI' && (
            <p className="text-sm text-gn-ink/70">
              Le suivi est réservé aux membres : indiquez le téléphone ou l’e-mail donné lors de votre inscription.
            </p>
          )}
          <TextAreaField label="Motif du rendez-vous" name="reason" required rows={4} />
          {/* Champ piège pour les robots, invisible pour les personnes. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Site web
              <input type="text" name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <p className="rounded-lg bg-gn-gold/10 px-4 py-3 text-sm text-gn-ink">
            {kind ? KINDS[kind].label : 'Rendez-vous'} avec le <strong>{selectedPastor.name}</strong>, le{' '}
            <strong>{formatAppointmentDay(parseDateKey(selectedDay.date)!)}</strong> à{' '}
            <strong>{formatTimeFr(selectedTime)}</strong>.
          </p>

          <FormError message={error} />

          <button
            type="submit"
            disabled={submitting || !kind}
            className="rounded-full bg-gn-gold px-6 py-3 text-sm font-semibold text-gn-black shadow-sm transition-colors hover:bg-gn-gold-dark disabled:opacity-60"
          >
            {submitting ? 'Réservation en cours…' : 'Réserver ce créneau'}
          </button>
        </form>
      )}
      {error && !(selectedDay && selectedTime) && <FormError message={error} />}
    </div>
  );
}

function FilterChip({ active, onClick, label, color }: { active: boolean; onClick: () => void; label: string; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
        active ? 'border-gn-ink bg-gn-ink text-gn-cream' : 'border-gn-line bg-white text-gn-ink hover:border-gn-gold'
      }`}
    >
      {color && <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} aria-hidden="true" />}
      {label}
    </button>
  );
}

function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points={dir === 'left' ? '15 18 9 12 15 6' : '9 18 15 12 9 6'} />
    </svg>
  );
}
