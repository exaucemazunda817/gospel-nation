import type { MetadataRoute } from 'next';
import { brandColors } from '@/lib/brand';
import { church } from '@/lib/content';

// Manifeste du site : permet de l'ajouter à l'écran d'accueil du téléphone (Android, iPhone)
// avec le logo de l'église, et lui donne son nom et sa couleur dans les navigateurs.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${church.name} — ${church.tagline}`,
    short_name: church.name,
    description: `${church.name} — ${church.tagline}. Cultes, prédications, départements et vie de notre église à Kinshasa.`,
    lang: 'fr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: brandColors.black,
    theme_color: brandColors.black,
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  };
}
