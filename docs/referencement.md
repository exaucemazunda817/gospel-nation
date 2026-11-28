# Référencement, statistiques et surveillance (28/11/2026)

Ce que le site fait déjà (code) : adresse canonique de chaque page, balises de partage (Facebook, WhatsApp, X) avec texte de l'image, icônes pour tous les navigateurs (`icon.png`, `apple-icon.png`, `favicon.ico`, manifeste), couleur de la barre du navigateur, **données structurées « Église »** (`src/components/JsonLd.tsx`, même méthode que One Love), `sitemap.xml` et `robots.txt`.

Ce qui reste à faire avec VOS comptes (je ne peux pas les ouvrir à votre place) :

## 1. Google Search Console (gratuit, 10 minutes)
1. Aller sur search.google.com/search-console, se connecter avec le compte Google de l'église.
2. « Ajouter une propriété » → **Préfixe d'URL** → `https://eglisegospelnation.com/`.
3. Choisir la vérification **« Balise HTML »** : Google donne une ligne `<meta name="google-site-verification" content="XXXX">`. Copier seulement le code `XXXX` et me l'envoyer : je le pose sur Vercel (`GOOGLE_SITE_VERIFICATION`) et la balise apparaît sur le site.
4. Cliquer sur « Valider », puis, dans le menu « Sitemaps », ajouter `sitemap.xml`.

## 2. Bing, Yahoo, DuckDuckGo, Ecosia
1. bing.com/webmasters → se connecter → **« Importer depuis Google Search Console »** (un clic, rien d'autre à vérifier).
2. Bing alimente aussi Yahoo, DuckDuckGo et Ecosia. Le site contient déjà la clé **IndexNow** (fichier `public/4021e97f59be0048fe63c361915cddb8.txt`) qui permet de prévenir Bing, Yandex, Naver et Seznam dès qu'une page change.

## 3. Google Business Profile (fiche sur Google Maps)
Créer la fiche sur business.google.com/create avec :
- **Nom** : Gospel Nation Church
- **Catégorie principale** : Église (secondaire possible : Église évangélique)
- **Adresse** : Av. Pembe Didace, Ma Campagne, Kinshasa, RDC (à 100 m de la place commerciale en montant l'avenue Joli-Parc)
- **Horaires** : dimanche 8h30 à 11h30 (intercession puis culte). Mardi 17h (Nation United), mercredi 17h30 (enseignement), vendredi 17h (intercession) : Google demande une heure de fin, à confirmer avec le pasteur.
- **Site web** : https://eglisegospelnation.com
- **Description** (à valider) : « Gospel Nation est une famille spirituelle qui accueille, forme et envoie ceux qui cherchent Dieu. Cultes le dimanche à 9h30, enseignement le mercredi, jeunesse le mardi. Prédications en direct sur YouTube. »
- **Photos** : façade, salle, moments de culte (avec l'accord des personnes visibles).
- **Téléphone** : à fournir.
La vérification se fait par vidéo ou par téléphone si le courrier postal n'arrive pas à Kinshasa. Une fois la fiche validée, donner son lien et le numéro à ajouter au site.

## 4. Statistiques de visite et vitesse réelle (Vercel)
Le code est en place ; il reste à **activer** : tableau de bord Vercel → projet `gospel-nation` → onglet **Analytics** → « Enable », puis onglet **Speed Insights** → « Enable ». Aucun cookie, personne n'est identifié ; l'admin n'est jamais compté. **Une fois les deux activés, prévenez-moi** : je pose `NEXT_PUBLIC_METRICS=on` sur Vercel et je redéploie (le code reste inactif jusque-là, pour ne pas provoquer d'erreur chez les visiteurs).

## 5. Surveillance (alerte en cas de panne)
`.github/workflows/surveillance.yml` teste le site toutes les 30 minutes (accueil, Première visite, Prédications, point de contrôle `/api/health`, et la base de données deux fois par jour). En cas de panne, il ouvre une alerte « Site indisponible » sur GitHub, qui envoie un e-mail au propriétaire du dépôt, puis la referme quand le site répond de nouveau. Pour recevoir aussi un SMS ou une notification téléphone : application GitHub Mobile, notifications activées.

## 6. Vitesse (mesure Lighthouse du 28/11/2026, téléphone, site en ligne)
Page d'accueil : performance 76 / 100, accessibilité 96, bonnes pratiques 96, **SEO 100**. **L'écran d'ouverture (logo animé) retarde le chiffre** : sans lui, 90 / 100 (affichage principal 3,3 s au lieu de 4,5 s). Décision de design : conservé. La vidéo de fond n'est téléchargée qu'après l'affichage de la page, et jamais en économie de données ou en 2G.
