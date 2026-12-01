import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import PageHero from '@/components/PageHero';
import Reveal from '@/components/Reveal';
import { church } from '@/lib/content';
import { confession } from '@/lib/confession';
import { fr } from '@/lib/typo';

export const metadata: Metadata = {
  title: 'À propos'
};

// Cultes regroupés par jour, dans l'ordre de la semaine ; les plages « 8h30 – 9h30 »
// s'écrivent « 8h30 à 9h30 » pour éviter tout tiret long à l'écran.
const scheduleByDay = church.schedule.reduce<{ day: string; items: { label: string; time: string }[] }[]>((acc, s) => {
  const time = s.time.replace(' – ', ' à ');
  const group = acc.find((g) => g.day === s.day);
  if (group) group.items.push({ label: s.label, time });
  else acc.push({ day: s.day, items: [{ label: s.label, time }] });
  return acc;
}, []);
const address = church.address.replace(' — ', ', ');
const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(church.address)}`;

export default function EglisePage() {
  return (
    <div className="bg-white">
      {/* Fil d'ariane */}
      <PageHero
        crumbs={[{ label: "À propos" }]}
        title="Qui sommes-nous"
        image="/hero/eglise-v5.jpg"
        imagePosition="50% 50%"
      />

      {/* Notre histoire */}
      <section className="bg-white">
        <Reveal className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-10 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
          <Reveal>
            <div className="relative h-[280px] overflow-hidden rounded-lg bg-black sm:h-[360px]">
              <Image
                src="/logo-gospel-nation-square.jpg"
                alt="Logo Gospel Nation"
                fill
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-contain p-10"
              />
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div>
              <h2 className="mb-[18px] font-serif text-3xl font-semibold leading-snug text-gn-ink">
                Une famille bâtie sur la foi
              </h2>
              <p className="max-w-measure text-base leading-relaxed text-gn-ink/75">
                {fr(`${church.name} est une église de ${church.city.replace(', RDC', '')} conduite par le pasteur ${church.mainPastor.name}. Notre mission : impacter le monde à travers les 7 secteurs d'influence. Nous nous retrouvons chaque semaine autour de ${church.schedule.length} temps de culte, de prière et d'enseignement.`)}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/inscription"
                  className="inline-flex min-h-[44px] items-center rounded-full bg-gn-gold px-6 text-sm font-semibold text-gn-on-gold transition-colors hover:bg-gn-gold-light"
                >
                  Devenir membre
                </Link>
                <Link
                  href="#horaires"
                  className="inline-flex min-h-[44px] items-center rounded-full border border-gn-line px-6 text-sm font-semibold text-gn-ink transition-colors hover:border-gn-gold"
                >
                  Voir les horaires
                </Link>
              </div>
            </div>
          </Reveal>
        </Reveal>
      </section>

      {/* Notre confession de foi (texte de l'église, 01/12/2026 : remplace l'ancien bloc « Nos valeurs ») */}
      <section id="confession-de-foi" className="scroll-mt-28 border-y border-gn-line bg-gn-cream-bg">
        <Reveal className="mx-auto max-w-6xl px-5 py-16 sm:px-10 sm:py-20">
          <h2 className="font-serif text-3xl font-semibold text-gn-ink">Notre confession de foi</h2>
          <p className="mt-3 mb-10 font-serif text-xl italic text-gn-gold-line">Nous croyons</p>
          <ol className="space-y-5 lg:columns-2 lg:gap-5 lg:space-y-0">
            {confession.map((article, index) => (
              <li key={article.title} className="flex break-inside-avoid gap-4 rounded-lg border border-gn-line bg-white p-6 sm:gap-5 lg:mb-5">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gn-black font-serif text-base font-semibold text-gn-gold"
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="font-serif text-lg font-semibold leading-snug text-gn-ink">{fr(article.title)}</h3>
                  {article.list ? (
                    <ul className="mt-3 space-y-1.5">
                      {article.lines.map((line) => (
                        <li key={line} className="flex gap-2.5 text-[15px] leading-relaxed text-gn-ink/80">
                          <span className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-gn-gold" aria-hidden="true" />
                          <span>{fr(line)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {article.lines.map((line) => {
                        const labelled = article.labelled ? line.match(/^([^:]+) : (.*)$/) : null;
                        return (
                          <p key={line} className="text-[15px] leading-relaxed text-gn-ink/80">
                            {labelled ? (
                              <>
                                <strong className="font-semibold text-gn-ink">{labelled[1]}&nbsp;:</strong> {fr(labelled[2])}
                              </>
                            ) : (
                              fr(line)
                            )}
                          </p>
                        );
                      })}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      {/* Pasteur */}
      <section className="bg-white">
        <Reveal className="mx-auto max-w-6xl px-5 py-16 sm:px-10 sm:py-20">
          <h2 className="mb-10 font-serif text-3xl font-semibold text-gn-ink">Notre pasteur</h2>
          <div className="grid gap-8 sm:grid-cols-[minmax(0,360px)_1fr] sm:items-center sm:gap-12">
            <Reveal>
              <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-gradient-to-br from-gn-avatar-from to-gn-avatar-to sm:aspect-[5/4]">
                <Image
                  src={church.mainPastor.photoUrl}
                  alt={church.mainPastor.name}
                  fill
                  sizes="(min-width: 640px) 360px, 100vw"
                  className="object-cover object-top"
                />
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="font-serif text-2xl font-semibold text-gn-ink">{church.mainPastor.name}</p>
              <p className="mt-1 text-sm font-semibold text-gn-gold-line">{church.mainPastor.title}</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                <Link
                  href="/rendez-vous"
                  className="inline-flex min-h-[44px] items-center rounded-full bg-gn-gold px-6 text-sm font-semibold text-gn-on-gold transition-colors hover:bg-gn-gold-light"
                >
                  Prendre rendez-vous
                </Link>
                <a
                  href={`https://www.instagram.com/${church.mainPastor.instagram.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center text-sm text-gn-gold-dark hover:underline"
                >
                  {church.mainPastor.instagram}
                </a>
              </div>
            </Reveal>
          </div>
        </Reveal>
      </section>

      {/* Horaires */}
      <section id="horaires" className="border-t border-gn-line bg-gn-cream-bg">
        <Reveal className="mx-auto max-w-6xl px-5 py-16 sm:px-10 sm:py-20">
          <h2 className="mb-10 font-serif text-3xl font-semibold text-gn-ink">Horaires des cultes</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {scheduleByDay.map((group) => (
              <div key={group.day} className="gn-card-lift gn-spot rounded-lg border border-gn-line bg-white p-6">
                <p className="text-xs font-bold uppercase tracking-wide text-gn-gold-line">{group.day}</p>
                <ul className="mt-3 divide-y divide-gn-line">
                  {group.items.map((item) => (
                    <li key={item.label} className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0">
                      <span className="font-serif text-base font-semibold text-gn-ink">{fr(item.label)}</span>
                      <span className="shrink-0 text-sm font-semibold text-gn-ink/70">{item.time}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-8 max-w-measure text-sm text-gn-ink/75">{address}</p>
        </Reveal>
      </section>

      {/* CTA */}
      <section className="gn-glow relative overflow-hidden bg-gn-black">
        <Reveal className="relative mx-auto max-w-6xl px-5 py-16 text-center sm:px-10 sm:py-20">
          <h2 className="mb-4 font-serif text-3xl font-semibold text-gn-cream">Rejoignez-nous ce dimanche</h2>
          <p className="mx-auto mb-7 max-w-md text-sm text-gn-muted">
            Toute la famille Gospel Nation vous attend pour ce temps de culte, de partage et de communion.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/inscription"
              className="inline-flex min-h-[44px] items-center rounded-full bg-gradient-to-br from-gn-gold-light to-gn-gold px-8 text-xs font-bold uppercase tracking-wide text-gn-black transition-opacity hover:opacity-90"
            >
              Devenir membre
            </Link>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center rounded-full border border-gn-gold/50 px-8 text-xs font-bold uppercase tracking-wide text-gn-cream transition-colors hover:border-gn-gold"
            >
              Itinéraire
            </a>
          </div>
          <p className="mx-auto mt-6 max-w-md text-xs text-gn-muted">{address}</p>
        </Reveal>
      </section>
    </div>
  );
}
