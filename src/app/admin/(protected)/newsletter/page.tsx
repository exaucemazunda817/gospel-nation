import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/admin-auth";
import { isEmailConfigured } from "@/lib/email";
import LetterComposer from "@/components/admin/LetterComposer";
import SubscriberDelete from "@/components/admin/SubscriberDelete";
import { gospelNewsIssues } from "@/lib/content";
import { formatEventWhen } from "@/lib/dates";
import { WHATSAPP_CHANNEL_URL, suggestedLetter } from "@/lib/newsletter";

export default async function AdminNewsletterPage() {
  if (!(await isAdmin())) redirect("/admin/login");

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const [subscribers, campaigns, sermon, events, confirmed, pending, unsubscribed] = await Promise.all([
    prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.newsletterCampaign.findMany({ orderBy: { sentAt: "desc" }, take: 8 }),
    prisma.sermon.findFirst({ orderBy: { date: "desc" }, select: { id: true, title: true, speaker: true, date: true } }),
    prisma.event.findMany({
      where: { OR: [{ eventDate: { gte: startOfDay } }, { endDate: { gte: startOfDay } }] },
      orderBy: { eventDate: "asc" },
      take: 3,
    }),
    prisma.newsletterSubscriber.count({ where: { confirmedAt: { not: null }, unsubscribedAt: null } }),
    prisma.newsletterSubscriber.count({ where: { confirmedAt: null, unsubscribedAt: null } }),
    prisma.newsletterSubscriber.count({ where: { unsubscribedAt: { not: null } } }),
  ]);

  const issue = [...gospelNewsIssues].sort((a, b) => b.volume - a.volume)[0] ?? null;
  const draft = suggestedLetter({
    sermon,
    events: events.map((e) => ({ title: e.title, when: e.eventDate ? formatEventWhen(e.eventDate, e.endDate) : "" })),
    issue: issue ? { volume: issue.volume, date: issue.date } : null,
  });
  const fmt = (d: Date) => d.toLocaleDateString("fr-FR", { timeZone: "Africa/Kinshasa" });

  return (
    <div className="space-y-8">
      <p className="max-w-measure text-sm text-gn-cream/70">
        Les personnes inscrites depuis le bas de chaque page ou la page « Lettre d&apos;information » (après confirmation par e-mail). Chaque lettre
        contient un lien pour se désabonner en un clic.
      </p>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Abonnés confirmés", value: confirmed },
          { label: "En attente de confirmation", value: pending },
          { label: "Désabonnés", value: unsubscribed },
          { label: "Lettres envoyées", value: campaigns.length },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-gn-cream/15 bg-gn-black-soft p-4">
            <dt className="text-xs text-gn-cream/60">{item.label}</dt>
            <dd className="mt-1 font-serif text-2xl font-bold text-gn-cream">{item.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="composer" className="rounded-2xl border border-gn-cream/15 bg-gn-black-soft p-5">
        <h2 id="composer" className="font-serif text-xl font-semibold text-gn-cream">Préparer une lettre</h2>
        <p className="mb-4 mt-1 text-sm text-gn-cream/70">
          Le brouillon est rempli avec la dernière prédication, les prochains événements et la dernière revue Gospel News. Relisez et corrigez avant
          d&apos;envoyer.
        </p>
        <LetterComposer
          defaultSubject={draft.subject}
          defaultBody={draft.body}
          defaultTestEmail={process.env.WELCOME_NOTIFY_EMAIL || ""}
          confirmedCount={confirmed}
          emailReady={isEmailConfigured()}
        />
      </section>

      <section aria-labelledby="chaine" className="rounded-2xl border border-gn-cream/15 p-5">
        <h2 id="chaine" className="font-serif text-lg font-semibold text-gn-cream">Chaîne WhatsApp</h2>
        <p className="mt-1 text-sm text-gn-cream/70">
          {WHATSAPP_CHANNEL_URL ? (
            <>
              Active : le bouton « Suivre la chaîne WhatsApp » apparaît sur le site ({WHATSAPP_CHANNEL_URL}). Publiez vos nouvelles directement dans
              l&apos;application WhatsApp, onglet « Actus ».
            </>
          ) : (
            <>
              Pas encore créée. Dans WhatsApp : onglet « Actus » (ou « Mises à jour »), « Chaînes », « + », « Créer une chaîne » ; puis copiez son lien et
              transmettez-le pour l&apos;afficher sur le site.
            </>
          )}
        </p>
      </section>

      {campaigns.length > 0 && (
        <section aria-labelledby="historique">
          <h2 id="historique" className="font-serif text-lg font-semibold text-gn-cream">Lettres envoyées</h2>
          <ul className="mt-3 space-y-2 text-sm text-gn-cream/80">
            {campaigns.map((c) => (
              <li key={c.id} className="rounded-lg border border-gn-cream/15 p-3">
                <span className="font-semibold text-gn-cream">{c.subject}</span> · {fmt(c.sentAt)} · {c.recipients} envoi{c.recipients > 1 ? "s" : ""}
                {c.failed > 0 ? ` · ${c.failed} échec${c.failed > 1 ? "s" : ""}` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="abonnes">
        <h2 id="abonnes" className="font-serif text-lg font-semibold text-gn-cream">Abonnés</h2>
        {subscribers.length === 0 ? (
          <p className="mt-3 text-gn-cream/60">Aucun abonné pour le moment.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {subscribers.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gn-cream/15 p-3">
                <div className="min-w-0 text-sm">
                  <p className="font-semibold text-gn-cream">{s.email}{s.firstName ? ` · ${s.firstName}` : ""}</p>
                  <p className="text-xs text-gn-cream/60">
                    {s.unsubscribedAt ? `Désabonné le ${fmt(s.unsubscribedAt)}` : s.confirmedAt ? `Confirmé le ${fmt(s.confirmedAt)}` : `En attente de confirmation (inscrit le ${fmt(s.createdAt)})`}
                  </p>
                </div>
                <SubscriberDelete id={s.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
