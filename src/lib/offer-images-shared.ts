// Constantes partagées entre le formulaire (navigateur) et le serveur : ce fichier
// ne doit rien importer de côté serveur (fs, Vercel Blob).
export const MAX_OFFER_IMAGES = 3;
// Vercel refuse les requêtes de plus de 4,5 Mo : le navigateur réduit chaque
// photo avant l'envoi (≈ 300 Ko), et le serveur refuse tout ce qui dépasse.
export const MAX_OFFER_IMAGE_BYTES = 1_200_000;
