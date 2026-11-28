"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { renderLetter } from "@/lib/newsletter";

const outline =
  "inline-flex min-h-[44px] items-center rounded-full border border-gn-cream/25 px-5 text-sm font-semibold text-gn-cream/80 transition-colors hover:border-gn-cream/50 disabled:opacity-60";
const solid =
  "inline-flex min-h-[44px] items-center rounded-full bg-gn-gold-dark px-5 text-sm font-semibold text-white transition-colors hover:opacity-90 disabled:opacity-60";

export default function LetterComposer({
  defaultSubject,
  defaultBody,
  defaultTestEmail,
  confirmedCount,
  emailReady,
}: {
  defaultSubject: string;
  defaultBody: string;
  defaultTestEmail: string;
  confirmedCount: number;
  emailReady: boolean;
}) {
  const router = useRouter();
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState(defaultBody);
  const [testTo, setTestTo] = useState(defaultTestEmail);
  const [busy, setBusy] = useState<"test" | "send" | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // Aperçu : la même mise en page que l'e-mail réel (texte échappé, liens cliquables).
  const preview = useMemo(() => renderLetter({ body, unsubscribeLink: "#" }).html, [body]);

  async function call(action: "test" | "send") {
    setMessage(null);
    if (action === "send" && !window.confirm(`Envoyer cette lettre à ${confirmedCount} abonné${confirmedCount > 1 ? "s" : ""} ? Cette action est définitive.`)) return;
    setBusy(action);
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, subject, body, to: testTo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ kind: "error", text: data.error ?? "Échec : réessayez." });
        return;
      }
      setMessage({
        kind: "ok",
        text:
          action === "test"
            ? `Essai envoyé à ${testTo}. Vérifiez votre boîte (et les courriers indésirables).`
            : `Lettre envoyée : ${data.sent} réussi${data.sent > 1 ? "s" : ""}${data.failed ? `, ${data.failed} échec${data.failed > 1 ? "s" : ""}` : ""}.`,
      });
      if (action === "send") router.refresh();
    } catch {
      setMessage({ kind: "error", text: "Échec : vérifiez votre connexion." });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      {!emailReady && (
        <p className="rounded-lg border border-gn-gold/40 bg-gn-gold/10 p-3 text-sm text-gn-cream/90">
          L&apos;envoi d&apos;e-mails n&apos;est pas configuré (RESEND_API_KEY et EMAIL_FROM) : les essais et les envois échoueront.
        </p>
      )}
      <div>
        <label htmlFor="letter-subject" className="mb-1.5 block text-sm font-medium text-gn-cream/80">Objet</label>
        <input
          id="letter-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          maxLength={150}
          className="min-h-[44px] w-full rounded-lg border border-gn-cream/20 bg-transparent px-3 py-2 text-sm text-gn-cream focus:border-gn-gold focus:outline-none focus:ring-2 focus:ring-gn-gold/30"
        />
      </div>
      <div>
        <label htmlFor="letter-body" className="mb-1.5 block text-sm font-medium text-gn-cream/80">Texte de la lettre</label>
        <textarea
          id="letter-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={16}
          maxLength={8000}
          className="w-full rounded-lg border border-gn-cream/20 bg-transparent px-3 py-2 text-sm leading-relaxed text-gn-cream focus:border-gn-gold focus:outline-none focus:ring-2 focus:ring-gn-gold/30"
        />
        <p className="mt-1.5 text-xs text-gn-cream/60">
          Une ligne vide sépare les paragraphes. Une ligne qui commence par « - » devient une puce. Les adresses web deviennent des liens. Le lien pour se
          désabonner est ajouté automatiquement en bas.
        </p>
      </div>

      <button type="button" onClick={() => setShowPreview((v) => !v)} className={outline} aria-expanded={showPreview}>
        {showPreview ? "Masquer l'aperçu" : "Voir l'aperçu"}
      </button>
      {showPreview && <div className="overflow-hidden rounded-lg" dangerouslySetInnerHTML={{ __html: preview }} />}

      <div className="flex flex-wrap items-end gap-3 border-t border-gn-cream/15 pt-4">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="letter-test" className="mb-1.5 block text-sm font-medium text-gn-cream/80">Adresse pour l&apos;essai</label>
          <input
            id="letter-test"
            type="email"
            value={testTo}
            onChange={(e) => setTestTo(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-gn-cream/20 bg-transparent px-3 py-2 text-sm text-gn-cream focus:border-gn-gold focus:outline-none focus:ring-2 focus:ring-gn-gold/30"
          />
        </div>
        <button type="button" disabled={busy !== null} onClick={() => call("test")} className={outline}>
          {busy === "test" ? "Envoi…" : "M'envoyer un essai"}
        </button>
        <button type="button" disabled={busy !== null || confirmedCount === 0} onClick={() => call("send")} className={solid}>
          {busy === "send" ? "Envoi en cours…" : `Envoyer à ${confirmedCount} abonné${confirmedCount > 1 ? "s" : ""}`}
        </button>
      </div>
      {message && (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={`rounded-md border px-3 py-2 text-sm font-medium ${
            message.kind === "error" ? "border-red-400/40 bg-red-950 text-red-100" : "border-gn-gold/40 bg-gn-gold/10 text-gn-cream"
          }`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
