// Rendez-vous avec un pasteur : règles partagées par le calendrier public,
// l'API, l'espace pasteurs et l'admin. Sans dépendance serveur (utilisé aussi
// dans des composants client).
//
// Fonctionnement voulu par Mazunda (01/12/2026) : chaque pasteur reçoit un jour
// fixe, découpé en créneaux. Le visiteur voit dans un calendrier ce qui est libre
// ou occupé, choisit un créneau libre et le rendez-vous est fixé aussitôt (plus de
// confirmation à la main). Un créneau = un pasteur, un jour, une heure : la base
// l'empêche d'être pris deux fois (colonne `slotKey` unique).

// Une plage de réception : un jour de la semaine, une heure de début et de fin.
export type Availability = {
  weekday: number; // 0 = dimanche … 6 = samedi
  dayLabel: string; // « mercredi »
  start: string; // « 16:30 »
  end: string; // « 18:30 » (le dernier créneau se termine à cette heure)
};

export type Pastor = {
  slug: string;
  name: string; // « Pasteur Kanda Kabangu »
  color: string; // couleur du pasteur dans le calendrier
  availability: readonly Availability[];
};

// Horaires donnés par Mazunda le 01/12/2026 :
// - Pasteur Kanda Kabangu : le mercredi de 16h30 à 18h30 ;
// - Pasteur Moïse Ngiene : le mercredi aux mêmes heures, et le dimanche de 12h30
//   à 13h (pas le mardi).
// Pour changer un horaire, modifier seulement cette liste.
export const PASTORS: readonly Pastor[] = [
  {
    slug: 'kanda-kabangu',
    name: 'Pasteur Kanda Kabangu',
    color: '#d28943',
    availability: [{ weekday: 3, dayLabel: 'mercredi', start: '16:30', end: '18:30' }]
  },
  {
    slug: 'moise-ngiene',
    name: 'Pasteur Moïse Ngiene',
    color: '#4f9fd1',
    availability: [
      { weekday: 3, dayLabel: 'mercredi', start: '16:30', end: '18:30' },
      { weekday: 0, dayLabel: 'dimanche', start: '12:30', end: '13:00' }
    ]
  }
];

export const SLOT_MINUTES = 30;
// Jusqu'où on peut réserver (en jours à partir d'aujourd'hui).
export const BOOKING_HORIZON_DAYS = 56;

export function pastorBySlug(slug: unknown): Pastor | null {
  return PASTORS.find((p) => p.slug === slug) ?? null;
}

export function pastorName(slug: string | null | undefined): string {
  return pastorBySlug(slug)?.name ?? 'Le pasteur';
}

// ---------------------------------------------------------------------------
// Entretien ou suivi
// ---------------------------------------------------------------------------
export type AppointmentKindValue = 'ENTRETIEN' | 'SUIVI';

export const KINDS: Record<AppointmentKindValue, { label: string; help: string }> = {
  ENTRETIEN: {
    label: 'Entretien',
    help: "Pour une personne qui découvre l'église : une première rencontre avec un pasteur, une seule fois."
  },
  SUIVI: {
    label: 'Suivi',
    help: "Pour les membres de l'église : un accompagnement, autant de fois que nécessaire."
  }
};

export function isAppointmentKind(value: unknown): value is AppointmentKindValue {
  return value === 'ENTRETIEN' || value === 'SUIVI';
}

export function kindLabel(kind: string): string {
  return isAppointmentKind(kind) ? KINDS[kind].label : 'Rendez-vous';
}

// ---------------------------------------------------------------------------
// Heures et créneaux
// ---------------------------------------------------------------------------
function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function fromMinutes(total: number): string {
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Heures de début des créneaux d'une plage : 16:30, 17:00, 17:30, 18:00. */
export function slotTimes(window: Availability): string[] {
  const out: string[] = [];
  for (let t = toMinutes(window.start); t + SLOT_MINUTES <= toMinutes(window.end); t += SLOT_MINUTES) {
    out.push(fromMinutes(t));
  }
  return out;
}

export function slotEnd(time: string): string {
  return fromMinutes(toMinutes(time) + SLOT_MINUTES);
}

/** Plage de réception d'un pasteur un jour donné de la semaine, sinon null. */
export function availabilityOn(pastor: Pastor, weekday: number): Availability | null {
  return pastor.availability.find((a) => a.weekday === weekday) ?? null;
}

// « 16:30 » devient « 16h30 », « 17:00 » devient « 17h ».
export function formatTimeFr(time: string): string {
  const [hours, minutes] = time.split(':');
  return minutes === '00' ? `${Number(hours)}h` : `${Number(hours)}h${minutes}`;
}

/** « le mercredi, 16h30 – 18h30 et le dimanche, 12h30 – 13h » */
export function pastorScheduleLabel(pastor: Pastor): string {
  return pastor.availability
    .map((a) => `le ${a.dayLabel}, ${formatTimeFr(a.start)} – ${formatTimeFr(a.end)}`)
    .join(' et ');
}

// Anciennes demandes (avant les créneaux) : l'admin fixait l'heure à la main,
// à partir de 16h. Gardé pour ces demandes-là seulement.
export const EARLIEST_APPOINTMENT_TIME = '16:00';

export function isValidAppointmentTime(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(value) &&
    value >= EARLIEST_APPOINTMENT_TIME
  );
}

// ---------------------------------------------------------------------------
// Jours (toujours une Date à minuit UTC qui représente le jour à Kinshasa)
// ---------------------------------------------------------------------------
const KINSHASA_OFFSET_MS = 3600_000; // UTC+1 toute l'année (pas d'heure d'été)

export function todayKinshasa(now: Date = new Date()): Date {
  const wall = new Date(now.getTime() + KINSHASA_OFFSET_MS);
  return new Date(Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate()));
}

export function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** « 2026-12-09 » → Date à minuit UTC ; null si ce n'est pas une vraie date. */
export function parseDateKey(value: unknown): Date | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || dateKey(date) !== value ? null : date;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86400_000);
}

/** Instant réel (UTC) du début d'un créneau, l'heure étant celle de Kinshasa. */
export function slotStartInstant(day: Date, time: string): Date {
  return new Date(day.getTime() + toMinutes(time) * 60_000 - KINSHASA_OFFSET_MS);
}

export type BookableDay = { date: string; pastor: string };

/** Jours où l'on peut réserver : à partir de demain, jusqu'à l'horizon. */
export function bookableDays(now: Date = new Date()): BookableDay[] {
  const today = todayKinshasa(now);
  const out: BookableDay[] = [];
  for (let i = 1; i <= BOOKING_HORIZON_DAYS; i++) {
    const day = addDays(today, i);
    for (const pastor of PASTORS) {
      if (availabilityOn(pastor, day.getUTCDay())) out.push({ date: dateKey(day), pastor: pastor.slug });
    }
  }
  return out;
}

/** Vérifie qu'un créneau demandé existe vraiment et peut encore être réservé. */
export function isBookableSlot(pastor: Pastor, day: Date, time: string, now: Date = new Date()): boolean {
  const window = availabilityOn(pastor, day.getUTCDay());
  if (!window || !slotTimes(window).includes(time)) return false;
  const today = todayKinshasa(now);
  return day.getTime() > today.getTime() && day.getTime() <= addDays(today, BOOKING_HORIZON_DAYS).getTime();
}

export function slotKey(pastorSlug: string, day: Date, time: string): string {
  return `${pastorSlug}|${dateKey(day)}|${time}`;
}

// « mercredi 9 décembre 2026 »
export function formatAppointmentDay(day: Date): string {
  return day.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

// ---------------------------------------------------------------------------
// Reconnaître la même personne d'une demande à l'autre
// ---------------------------------------------------------------------------
/** Les 9 derniers chiffres du téléphone : « +243 81 234 5678 » et « 0812345678 » donnent la même clé. */
export function phoneKey(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 9 ? digits.slice(-9) : null;
}
