import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import type { Appointment } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  PASTORS,
  availabilityOn,
  bookableDays,
  dateKey,
  isAppointmentKind,
  isBookableSlot,
  parseDateKey,
  pastorBySlug,
  phoneKey,
  slotKey,
  slotTimes,
  todayKinshasa,
  type AppointmentKindValue
} from '@/lib/appointments';
import {
  isValidEmail,
  sendAppointmentCancelledByChurch,
  sendAppointmentConfirmation,
  sendPastorsAppointmentAlert
} from '@/lib/email';
import { tooLong } from '@/lib/validation';

// ---------------------------------------------------------------------------
// Disponibilités (calendrier public) : jamais de nom ni de coordonnées, seulement
// « libre » ou « occupé » pour chaque créneau.
// ---------------------------------------------------------------------------
export type Availability = {
  days: { date: string; pastor: string; slots: { time: string; taken: boolean }[] }[];
};

export async function getAvailability(now: Date = new Date()): Promise<Availability> {
  const days = bookableDays(now);
  if (days.length === 0) return { days: [] };
  const first = parseDateKey(days[0].date)!;
  const last = parseDateKey(days[days.length - 1].date)!;
  const taken = await prisma.appointment.findMany({
    where: { slotKey: { not: null }, preferredDate: { gte: first, lte: last } },
    select: { slotKey: true }
  });
  const takenKeys = new Set(taken.map((t) => t.slotKey));
  return {
    days: days.map((d) => {
      const pastor = pastorBySlug(d.pastor)!;
      const day = parseDateKey(d.date)!;
      return {
        date: d.date,
        pastor: d.pastor,
        slots: slotTimes(availabilityOn(pastor, day.getUTCDay())!).map((time) => ({
          time,
          taken: takenKeys.has(slotKey(pastor.slug, day, time))
        }))
      };
    })
  };
}

// ---------------------------------------------------------------------------
// Réservation
// ---------------------------------------------------------------------------
export type BookingResult =
  | { ok: true; id: string; emailSent: boolean }
  | { ok: false; status: number; error: string; code?: 'slot-taken' };

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

// Nom, téléphone : une seule ligne. Les caractères de contrôle (retours à la
// ligne…) sont remplacés par une espace : ces champs vont dans l'objet des e-mails.
function oneLine(value: unknown): string {
  return str(value).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Membre validé dont l'e-mail ou le téléphone correspond, sinon null. */
async function findValidatedMember(email: string, phone: string | null): Promise<string | null> {
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM "users"
    WHERE status = 'VALIDATED'
      AND (lower(email) = ${email.toLowerCase()}
           OR (${phone}::text IS NOT NULL
               AND length(regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g')) >= 9
               AND right(regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g'), 9) = ${phone}::text))
    LIMIT 1`;
  return rows[0]?.id ?? null;
}

/** La même personne : même téléphone (9 derniers chiffres) ou même e-mail. */
function samePerson(email: string, phone: string | null): Prisma.AppointmentWhereInput {
  return {
    OR: [
      { requesterEmail: { equals: email, mode: 'insensitive' } },
      ...(phone ? [{ phoneKey: phone }] : [])
    ]
  };
}

export async function bookAppointment(body: Record<string, unknown>, now: Date = new Date()): Promise<BookingResult> {
  const kind = body.kind;
  const pastor = pastorBySlug(body.pastor);
  const day = parseDateKey(body.date);
  const time = str(body.time);
  const requesterName = oneLine(body.requesterName);
  const requesterPhone = oneLine(body.requesterPhone);
  const requesterEmail = str(body.requesterEmail).toLowerCase();
  const reason = str(body.reason);

  if (!isAppointmentKind(kind)) {
    return { ok: false, status: 400, error: 'Choisissez « Entretien » ou « Suivi ».' };
  }
  if (!pastor || !day || !isBookableSlot(pastor, day, time, now)) {
    return { ok: false, status: 400, error: "Ce créneau n'est pas disponible. Choisissez-en un autre dans le calendrier." };
  }
  if (!requesterName || !requesterPhone || !requesterEmail || !reason) {
    return { ok: false, status: 400, error: "Le nom, le téléphone, l'e-mail et le motif sont obligatoires." };
  }
  if (tooLong(requesterName, 100) || tooLong(requesterPhone, 30) || tooLong(requesterEmail, 200) || tooLong(reason, 2000)) {
    return { ok: false, status: 400, error: 'Un des champs est trop long.' };
  }
  if (!isValidEmail(requesterEmail)) {
    return { ok: false, status: 400, error: 'Adresse e-mail invalide.' };
  }
  const phone = phoneKey(requesterPhone);
  if (!phone) {
    return { ok: false, status: 400, error: 'Numéro de téléphone invalide (au moins 9 chiffres).' };
  }

  // Un seul rendez-vous à venir par personne : sans cette règle, quelqu'un
  // pourrait bloquer à lui seul tous les créneaux d'un pasteur.
  const upcoming = await prisma.appointment.findFirst({
    where: {
      AND: [samePerson(requesterEmail, phone), { status: 'CONFIRMED', preferredDate: { gte: todayKinshasa(now) } }]
    },
    select: { id: true }
  });
  if (upcoming) {
    return {
      ok: false,
      status: 409,
      error:
        "Vous avez déjà un rendez-vous à venir. Pour en prendre un autre, annulez d'abord le premier (lien dans l'e-mail de confirmation)."
    };
  }

  // L'entretien n'a lieu qu'une fois par personne (demande de Mazunda, 01/12/2026).
  if (kind === 'ENTRETIEN') {
    const previous = await prisma.appointment.findFirst({
      where: {
        AND: [samePerson(requesterEmail, phone), { kind: 'ENTRETIEN', status: { in: ['PENDING', 'CONFIRMED', 'DONE'] } }]
      },
      select: { id: true }
    });
    if (previous) {
      return {
        ok: false,
        status: 409,
        error:
          "Vous avez déjà eu un entretien : il n'a lieu qu'une fois. Si vous êtes membre de l'église, choisissez « Suivi »."
      };
    }
  }

  // Suivi : réservé aux membres. La liste des membres du site n'est pas encore
  // complète (01/12/2026), on ne bloque donc pas : la personne est rattachée à sa
  // fiche si on la retrouve, et les pasteurs voient sinon « non trouvé ».
  const memberId = kind === 'SUIVI' ? await findValidatedMember(requesterEmail, phone) : null;

  let appointment: Appointment;
  try {
    appointment = await prisma.appointment.create({
      data: {
        kind: kind as AppointmentKindValue,
        pastor: pastor.slug,
        preferredDate: day,
        slotTime: time,
        confirmedTime: time,
        slotKey: slotKey(pastor.slug, day, time),
        status: 'CONFIRMED',
        requesterName,
        requesterPhone,
        requesterEmail,
        phoneKey: phone,
        reason,
        userId: memberId,
        cancelToken: randomBytes(24).toString('base64url')
      }
    });
  } catch (error) {
    // Deux personnes ont validé le même créneau en même temps : la base n'en
    // garde qu'une (index unique sur slotKey).
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return {
        ok: false,
        status: 409,
        code: 'slot-taken',
        error: 'Ce créneau vient d’être réservé par quelqu’un d’autre. Choisissez-en un autre.'
      };
    }
    throw error;
  }

  const emailSent = await notifyBooked(appointment);
  return { ok: true, id: appointment.id, emailSent };
}

// E-mails après une réservation. Chaque envoi est « réservé » en base avant de
// partir (une seule fois), et libéré s'il échoue. Un e-mail qui échoue
// n'annule jamais le rendez-vous.
async function notifyBooked(a: Appointment): Promise<boolean> {
  // Les deux envois partent en même temps : la personne attend moins longtemps.
  const [confirmationSent] = await Promise.all([sendConfirmationOnce(a), sendPastorsAlertOnce(a)]);
  return confirmationSent;
}

async function sendConfirmationOnce(a: Appointment): Promise<boolean> {
  if (!a.requesterEmail || !a.confirmedTime) return false;
  const claim = await prisma.appointment.updateMany({
    where: { id: a.id, confirmationEmailSentAt: null },
    data: { confirmationEmailSentAt: new Date() }
  });
  if (claim.count !== 1) return false;
  const result = await sendAppointmentConfirmation({
    requesterName: a.requesterName,
    requesterEmail: a.requesterEmail,
    preferredDate: a.preferredDate,
    time: a.confirmedTime,
    pastor: a.pastor,
    kind: a.kind,
    cancelToken: a.cancelToken
  });
  if (!result.ok) {
    await prisma.appointment.update({ where: { id: a.id }, data: { confirmationEmailSentAt: null } });
  }
  return result.ok;
}

async function sendPastorsAlertOnce(a: Appointment): Promise<void> {
  const claim = await prisma.appointment.updateMany({
    where: { id: a.id, pastorAlertSentAt: null },
    data: { pastorAlertSentAt: new Date() }
  });
  if (claim.count !== 1) return;
  const result = await sendPastorsAppointmentAlert({
    event: 'booked',
    kind: a.kind,
    pastor: a.pastor,
    preferredDate: a.preferredDate,
    time: a.slotTime ?? a.confirmedTime ?? '',
    requesterName: a.requesterName,
    requesterPhone: a.requesterPhone,
    requesterEmail: a.requesterEmail,
    reason: a.reason,
    memberFound: Boolean(a.userId)
  });
  if (!result.ok) {
    await prisma.appointment.update({ where: { id: a.id }, data: { pastorAlertSentAt: null } });
  }
}

// ---------------------------------------------------------------------------
// Annulation : libère le créneau (slotKey remis à nul)
// ---------------------------------------------------------------------------
async function cancel(a: Appointment, by: 'person' | 'church'): Promise<void> {
  await prisma.appointment.update({
    where: { id: a.id },
    data: { status: 'CANCELLED', cancelledAt: new Date(), slotKey: null }
  });
  const time = a.slotTime ?? a.confirmedTime;
  if (!time) return;
  await sendPastorsAppointmentAlert({
    event: 'cancelled',
    cancelledBy: by === 'person' ? 'par la personne elle-même' : "par l'église",
    kind: a.kind,
    pastor: a.pastor,
    preferredDate: a.preferredDate,
    time,
    requesterName: a.requesterName,
    requesterPhone: a.requesterPhone,
    requesterEmail: a.requesterEmail,
    reason: a.reason,
    memberFound: Boolean(a.userId)
  });
  if (by === 'church' && a.requesterEmail) {
    await sendAppointmentCancelledByChurch({
      requesterName: a.requesterName,
      requesterEmail: a.requesterEmail,
      pastor: a.pastor,
      preferredDate: a.preferredDate,
      time
    });
  }
}

/** Annulation par la personne, depuis le lien de son e-mail. */
export async function cancelByToken(
  token: unknown,
  now: Date = new Date()
): Promise<{ ok: true; already: boolean } | { ok: false; status: number; error: string }> {
  if (typeof token !== 'string' || token.length < 20 || token.length > 100) {
    return { ok: false, status: 400, error: 'Lien invalide. Utilisez le lien reçu par e-mail.' };
  }
  const appointment = await prisma.appointment.findUnique({ where: { cancelToken: token } });
  if (!appointment) {
    return { ok: false, status: 404, error: 'Rendez-vous introuvable. Utilisez le lien reçu par e-mail.' };
  }
  if (appointment.status === 'CANCELLED') return { ok: true, already: true };
  if (appointment.status !== 'CONFIRMED' || appointment.preferredDate < todayKinshasa(now)) {
    return { ok: false, status: 409, error: 'Ce rendez-vous est déjà passé : il ne peut plus être annulé.' };
  }
  await cancel(appointment, 'person');
  return { ok: true, already: false };
}

// ---------------------------------------------------------------------------
// Actions des pasteurs et de l'admin
// ---------------------------------------------------------------------------
export async function staffUpdateAppointment(
  id: string,
  body: Record<string, unknown>
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const appointment = await prisma.appointment.findUnique({ where: { id } });
  if (!appointment) return { ok: false, status: 404, error: 'Rendez-vous introuvable.' };

  const note = typeof body.pastorNote === 'string' ? body.pastorNote.trim().slice(0, 4000) : undefined;
  if (note !== undefined) {
    await prisma.appointment.update({ where: { id }, data: { pastorNote: note || null } });
  }

  switch (body.action) {
    case 'note':
      return { ok: true };
    case 'done':
      if (appointment.status === 'CANCELLED') {
        return { ok: false, status: 409, error: 'Ce rendez-vous a été annulé.' };
      }
      await prisma.appointment.update({ where: { id }, data: { status: 'DONE' } });
      return { ok: true };
    case 'cancel':
      if (appointment.status !== 'CONFIRMED' && appointment.status !== 'PENDING') {
        return { ok: false, status: 409, error: 'Ce rendez-vous ne peut plus être annulé.' };
      }
      await cancel(appointment, 'church');
      return { ok: true };
    default:
      return { ok: false, status: 400, error: 'Action inconnue.' };
  }
}

// ---------------------------------------------------------------------------
// Listes pour l'espace pasteurs et l'admin
// ---------------------------------------------------------------------------
export async function listAppointments(now: Date = new Date()) {
  const today = todayKinshasa(now);
  const [upcoming, past] = await Promise.all([
    prisma.appointment.findMany({
      where: { status: { in: ['CONFIRMED', 'PENDING'] }, preferredDate: { gte: today } },
      orderBy: [{ preferredDate: 'asc' }, { slotTime: 'asc' }],
      include: { user: { select: { firstName: true, lastName: true } } }
    }),
    prisma.appointment.findMany({
      where: {
        OR: [
          { status: { in: ['DONE', 'CANCELLED', 'DECLINED'] } },
          { status: { in: ['CONFIRMED', 'PENDING'] }, preferredDate: { lt: today } }
        ]
      },
      orderBy: [{ preferredDate: 'desc' }, { slotTime: 'desc' }],
      take: 60,
      include: { user: { select: { firstName: true, lastName: true } } }
    })
  ]);
  return { upcoming, past, today: dateKey(today) };
}

export type ListedAppointment = Awaited<ReturnType<typeof listAppointments>>['upcoming'][number];

export { PASTORS };
