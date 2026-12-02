import { church } from '@/lib/content';
import { SITE_URL } from '@/lib/site';

// Données structurées (schema.org) : disent aux moteurs de recherche que ce site est celui
// d'une ÉGLISE, avec son adresse, ses horaires et ses comptes officiels. Elles alimentent
// les fiches enrichies de Google (même méthode que sur le site One Love). Rien n'est
// inventé : tout vient de `content.ts`. Ni téléphone, ni coordonnées GPS, ni e-mail tant
// que l'église ne les a pas confirmés.

// « 8h30 – 9h30 » devient « 08:30 » et « 09:30 ».
function parseRange(time: string): { opens: string; closes: string } | null {
  const match = time.match(/^(\d{1,2})h(\d{2})?\s*[–-]\s*(\d{1,2})h(\d{2})?$/);
  if (!match) return null;
  const hhmm = (h: string, m?: string) => `${h.padStart(2, '0')}:${m ?? '00'}`;
  return { opens: hhmm(match[1], match[2]), closes: hhmm(match[3], match[4]) };
}

const SCHEMA_DAYS: Record<string, string> = {
  Dimanche: 'Sunday',
  Lundi: 'Monday',
  Mardi: 'Tuesday',
  Mercredi: 'Wednesday',
  Jeudi: 'Thursday',
  Vendredi: 'Friday',
  Samedi: 'Saturday'
};

// Un jour n'est annoncé comme « ouvert » que si TOUS ses cultes ont une heure de fin connue
// (le mardi, le mercredi et le vendredi n'ont qu'une heure de début : on n'invente pas la fin).
function openingHours() {
  const specs: { '@type': string; dayOfWeek: string; opens: string; closes: string }[] = [];
  const days = [...new Set(church.schedule.map((s) => s.day))];
  for (const day of days) {
    const ranges = church.schedule.filter((s) => s.day === day).map((s) => parseRange(s.time));
    if (ranges.some((r) => r === null) || !SCHEMA_DAYS[day]) continue;
    const valid = ranges as { opens: string; closes: string }[];
    specs.push({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: SCHEMA_DAYS[day],
      opens: valid.map((r) => r.opens).sort()[0],
      closes: valid.map((r) => r.closes).sort().slice(-1)[0]
    });
  }
  return specs;
}

export default function JsonLd() {
  const base = SITE_URL.replace(/\/$/, '');
  const street = church.address.split(', à 100 m')[0];
  const graph = [
    {
      '@type': ['Church', 'Organization'],
      '@id': `${base}/#eglise`,
      name: church.fullName,
      alternateName: church.name,
      slogan: church.tagline,
      description: `${church.name} — ${church.tagline}. Cultes, prédications, départements et vie de notre église à Kinshasa.`,
      url: base,
      logo: `${base}/logo-gospel-nation.png`,
      image: `${base}/logo-gospel-nation-square.jpg`,
      address: {
        '@type': 'PostalAddress',
        streetAddress: street,
        addressLocality: 'Kinshasa',
        addressCountry: 'CD'
      },
      geo: { '@type': 'GeoCoordinates', latitude: church.geo.lat, longitude: church.geo.lng },
      hasMap: church.mapsUrl,
      email: church.email,
      areaServed: { '@type': 'City', name: 'Kinshasa' },
      knowsLanguage: 'fr',
      openingHoursSpecification: openingHours(),
      sameAs: [church.youtube, church.instagram, church.facebook]
    },
    {
      '@type': 'WebSite',
      '@id': `${base}/#site`,
      url: base,
      name: church.name,
      inLanguage: 'fr',
      publisher: { '@id': `${base}/#eglise` }
    }
  ];
  // « < » échappé : aucune donnée ne peut refermer la balise <script>.
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
