import type { Metadata } from 'next';
import PageHero from '@/components/PageHero';
import Reveal from '@/components/Reveal';
import NewsletterForm from '@/components/NewsletterForm';
import { church } from '@/lib/content';

export const metadata: Metadata = {
  title: "Lettre d'information",
  description: `Recevez les nouvelles de ${church.name} : nouvelles prédications, événements et nouveaux numéros de Gospel News.`
};

const contents = [
  { title: 'Les nouvelles prédications', text: 'Un lien pour écouter ou réécouter le dernier message.' },
  { title: 'Les événements à venir', text: 'Les dates des prochains rendez-vous de l’église.' },
  { title: 'Gospel News', text: 'L’annonce de chaque nouveau numéro de la revue.' }
];

export default function NewsletterPage() {
  return (
    <div className="bg-gn-black">
      <PageHero
        crumbs={[{ label: "Lettre d'information" }]}
        title="Recevez les nouvelles de l'église"
        subtitle="Une lettre quand il y a du nouveau : prédications, événements et revue Gospel News, directement dans votre boîte e-mail."
        image="/hero/gospel-news.jpg"
        imagePosition="50% 30%"
      />
      <section className="bg-gn-black">
        <Reveal className="mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-10 sm:py-20 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="flex flex-col gap-8">
            <div>
              <h2 className="mb-4 font-serif text-xl font-semibold text-gn-cream">Ce que vous recevrez</h2>
              <ul className="space-y-4">
                {contents.map((item) => (
                  <li key={item.title}>
                    <p className="font-serif text-base font-semibold text-gn-cream">{item.title}</p>
                    <p className="text-sm text-gn-muted">{item.text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <p className="max-w-measure text-sm leading-relaxed text-gn-muted">
              Dès votre inscription, vous recevez un e-mail de bienvenue avec les nouvelles de l&apos;église : valve, événements, dernière
              prédication. Vous pouvez vous désabonner à tout moment, en un clic, depuis chaque lettre.
            </p>
          </div>
          <div className="relative rounded-2xl bg-gn-cream-bg p-7 sm:p-11">
            <span className="gn-beam" aria-hidden="true" />
            <p className="mb-1 font-serif text-xl font-semibold text-gn-ink">Je m&apos;inscris</p>
            <p className="mb-6 max-w-measure text-xs text-gn-muted-strong">Seule votre adresse e-mail est obligatoire.</p>
            <NewsletterForm source="page" />
          </div>
        </Reveal>
      </section>
    </div>
  );
}
