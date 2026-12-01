"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Sert aussi à l'espace pasteurs (01/12/2026).
export default function AdminLogoutButton({
  endpoint = "/api/session/logout",
  redirectTo = "/admin/login",
  className = "rounded-full border border-gn-ink/20 px-4 py-2 text-sm font-medium text-gn-ink/70 transition-colors hover:border-gn-ink/40 hover:text-gn-ink disabled:opacity-60",
}: {
  endpoint?: string;
  redirectTo?: string;
  className?: string;
} = {}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    await fetch(endpoint, { method: "POST" });
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <button
      onClick={handleLogout}
      disabled={loading}
      className={className}
    >
      Déconnexion
    </button>
  );
}
