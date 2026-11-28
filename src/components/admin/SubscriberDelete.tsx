"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SubscriberDelete({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!window.confirm("Supprimer définitivement cet abonné ?")) return;
        setBusy(true);
        await fetch(`/api/admin/newsletter?id=${encodeURIComponent(id)}`, { method: "DELETE" });
        router.refresh();
        setBusy(false);
      }}
      className="inline-flex min-h-[44px] items-center rounded-full border border-red-500/70 px-4 text-xs font-semibold text-red-400 transition-colors hover:bg-red-600 hover:text-white disabled:opacity-60"
    >
      Supprimer
    </button>
  );
}
