// Source unique des couleurs de marque pour les bibliothèques tierces qui
// exigent une valeur littérale (Clerk n'accepte pas les variables CSS dans son
// objet `appearance`). Les mêmes teintes existent en tokens CSS dans
// globals.css — garder les deux synchronisés.
export const brandColors = {
  gold: '#d28943',
  goldLine: '#995b27', // --gn-gold-line : or foncé lisible sur fond clair (5:1)
  black: '#0b0b0a', // --gn-black : fond du site, couleur de la barre du navigateur et du manifeste
  white: '#ffffff',
  ink: '#221c13'
} as const;
