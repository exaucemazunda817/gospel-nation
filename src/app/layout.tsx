import type { Metadata, Viewport } from 'next';
import { Montserrat, Playfair_Display } from 'next/font/google';
import { ClerkProvider } from '@clerk/nextjs';
import { frFR } from '@clerk/localizations';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SpotlightTracker from '@/components/SpotlightTracker';
import IntroOverlay from '@/components/IntroOverlay';
import { NavTracker } from '@/components/BackLink';
import JsonLd from '@/components/JsonLd';
import Metrics from '@/components/Metrics';
import StaffReturnPill from '@/components/StaffReturnPill';
import { brandColors } from '@/lib/brand';
import { church } from '@/lib/content';
import { isClerkConfigured } from '@/lib/clerk-configured';

const montserrat = Montserrat({
  variable: '--font-montserrat',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700']
});

const playfair = Playfair_Display({
  variable: '--font-playfair',
  subsets: ['latin'],
  style: ['normal', 'italic'],
  weight: ['500', '600', '700', '800']
});

const description = `${church.name} — ${church.tagline}. Cultes, prédications, départements et vie de notre église à Kinshasa.`;

// metadataBase rend absolue l'URL de l'image d'aperçu (opengraph-image.jpg).
// Sans elle, aucun aperçu ne s'affiche quand le lien est partagé sur WhatsApp
// ou Facebook. À définir sur l'hébergeur une fois le domaine choisi.
// `||` et non `??` : une variable Vercel créée mais laissée vide vaut ''
// (chaîne vide), pas undefined — `??` ne l'aurait pas remplacée et
// `new URL('')` fait planter le build (piège déjà rencontré sur d'autres
// projets : une variable d'environnement créée vide sur Vercel).
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${church.name} — ${church.tagline}`,
    template: `%s — ${church.name}`
  },
  description,
  applicationName: church.name,
  // Adresse « officielle » de chaque page (moteurs de recherche) : sans elle, la même
  // page peut être comptée sous plusieurs adresses (avec ou sans « www », avec des
  // paramètres de suivi). `./` = l'adresse de la page elle-même.
  alternates: { canonical: './' },
  // Codes de vérification des moteurs de recherche : posés sur Vercel (variables
  // d'environnement, voir docs/referencement.md), absents de la page tant qu'ils
  // ne sont pas définis.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    yandex: process.env.YANDEX_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } : undefined
  },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    siteName: church.name,
    title: `${church.name} — ${church.tagline}`,
    description
  },
  twitter: {
    card: 'summary_large_image',
    title: `${church.name} — ${church.tagline}`,
    description
  }
};

// viewportFit: 'cover' est nécessaire pour que env(safe-area-inset-top)
// renvoie une vraie valeur sur iPhone (encoche/Dynamic Island) — sans ça,
// le header sticky (voir Header.tsx) peut se retrouver partiellement caché
// sous l'encoche sur certains iPhone.
export const viewport: Viewport = {
  viewportFit: 'cover',
  // Couleur de la barre du navigateur sur téléphone (Chrome, Safari, Samsung Internet).
  themeColor: brandColors.black
};

// Écran d'ouverture : posé avant le premier affichage à chaque chargement complet
// de page (pas à chaque navigation interne), retiré au plus tard à 3,6 s. Jamais
// pour l'espace admin ou l'API, ni si « Réduire les animations » est activé.
const INTRO_SCRIPT =
  "(function(){var h=document.documentElement;try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;" +
  "if(/^\\/(admin|api)(\\/|$)/.test(location.pathname))return}catch(e){}" +
  "h.setAttribute('data-intro','');setTimeout(function(){h.removeAttribute('data-intro')},3600)})()";

export default function RootLayout({ children }: LayoutProps<'/'>) {
  const body = (
    <html lang="fr" className={`${montserrat.variable} ${playfair.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
        {/* Sans JavaScript, les blocs à apparition resteraient invisibles. */}
        <noscript>
          <style>{'[data-reveal]{opacity:1!important;transform:none!important}'}</style>
        </noscript>
      </head>
      <body className="flex min-h-full flex-col bg-gn-black text-gn-cream">
        <a href="#contenu" className="gn-skip">
          Aller au contenu
        </a>
        <JsonLd />
        <IntroOverlay />
        <Header />
        <SpotlightTracker />
        <NavTracker />
        <main id="contenu" tabIndex={-1} className="flex-1">{children}</main>
        <Footer />
        <Metrics />
        <StaffReturnPill />
      </body>
    </html>
  );

  // TEMP : voir src/lib/clerk-configured.ts — à retirer une fois les clés
  // Clerk ajoutées, ClerkProvider devient alors permanent.
  if (!isClerkConfigured) return body;

  return <ClerkProvider localization={frFR} afterSignOutUrl="/">{body}</ClerkProvider>;
}
