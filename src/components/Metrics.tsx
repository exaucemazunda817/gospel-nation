'use client';

import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

// Mesure d'audience et de vitesse réelle (Vercel Web Analytics et Speed Insights) : sans
// cookie, sans identifier les personnes. L'espace admin et les routes d'API ne sont jamais
// comptés. Ne mesure rien tant que « Analytics » et « Speed Insights » ne sont pas activés
// dans le tableau de bord Vercel (onglets du projet) ET que la variable NEXT_PUBLIC_METRICS
// vaut « on » : sans l'activation côté Vercel, leur script répond 404 et chaque visiteur
// aurait une erreur dans la console du navigateur. Variable lue au build : redéployer après l'avoir posée.
const isPrivate = (url: string) => /^https?:\/\/[^/]+\/(admin|api)(\/|\?|$)/.test(url);

export default function Metrics() {
  if (process.env.NEXT_PUBLIC_METRICS !== 'on') return null;
  return (
    <>
      <Analytics beforeSend={(event) => (isPrivate(event.url) ? null : event)} />
      <SpeedInsights beforeSend={(event) => (isPrivate(event.url) ? null : event)} />
    </>
  );
}
