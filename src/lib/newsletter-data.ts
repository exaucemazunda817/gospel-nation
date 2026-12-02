import { prisma } from '@/lib/prisma';
import { getActiveAnnouncements } from '@/lib/announcements';
import { gospelNewsIssues } from '@/lib/content';
import { formatEventWhen } from '@/lib/dates';

// Les nouvelles actuelles de l'église pour l'e-mail de bienvenue de la lettre d'information
// (voir `welcomeLetter` dans src/lib/newsletter.ts) : mêmes sources que la valve de l'accueil
// et que le brouillon de l'admin.
export async function loadChurchNews() {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const [announcements, sermon, events] = await Promise.all([
    getActiveAnnouncements(5),
    prisma.sermon.findFirst({ orderBy: { date: 'desc' }, select: { id: true, title: true, speaker: true, date: true } }),
    prisma.event.findMany({
      where: { OR: [{ eventDate: { gte: startOfDay } }, { endDate: { gte: startOfDay } }] },
      orderBy: { eventDate: 'asc' },
      take: 3
    })
  ]);
  const issue = [...gospelNewsIssues].sort((a, b) => b.volume - a.volume)[0] ?? null;
  return {
    announcements: announcements.map((a) => ({ title: a.title, body: a.body })),
    sermon,
    events: events.map((e) => ({ title: e.title, when: e.eventDate ? formatEventWhen(e.eventDate, e.endDate) : '' })),
    issue: issue ? { volume: issue.volume, date: issue.date } : null
  };
}
