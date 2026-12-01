"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Sert aussi à l'espace pasteurs (01/12/2026).
export default function AdminLogoutButton({
  endpoint = "/api/session/logout",
  redirectTo = "/admin/login",
  // Lisible sur le fond noir de l'espace admin (avant : gris foncé sur noir, presque invisible).
  className = "min-h-[44px] rounded-full border border-gn-cream/30 px-5 text-sm font-medium text-gn-cream/85 transition-colors hover:border-gn-cream/60 hover:text-gn-cream disabled:opacity-60",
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
