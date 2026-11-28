# Lettre d'information et chaîne WhatsApp (28/11/2026)

## Pour les visiteurs
- Un bloc « Recevez les nouvelles de l'église » dans le pied de page de **toutes les pages**, et la page `/newsletter`.
- Inscription en deux temps : le visiteur reçoit un e-mail et doit **cliquer sur le lien** pour confirmer (sinon il ne reçoit rien). Chaque lettre contient un lien pour se désabonner en un clic (Gmail, Yahoo et Apple Mail l'affichent aussi comme bouton « Se désabonner »).

## Pour vous : envoyer une lettre
1. Admin → onglet **Lettre**.
2. Le brouillon est déjà rempli avec la **dernière prédication**, les **prochains événements** et la **dernière revue Gospel News**. Relisez, corrigez l'objet et le texte.
3. Cliquez sur **« Voir l'aperçu »**, puis **« M'envoyer un essai »** (l'adresse de l'essai est préremplie).
4. Cliquez sur **« Envoyer à N abonnés »** (une confirmation vous est demandée). La même lettre ne peut pas être renvoyée dans les 10 minutes.
5. Seuls les abonnés **confirmés** reçoivent la lettre. Vous voyez aussi les abonnés en attente et les désabonnés, et vous pouvez supprimer un abonné qui le demande.

**Condition pour que les lettres arrivent chez tout le monde** : le domaine d'envoi doit être vérifié chez Resend (voir `docs/email-pro.md`). Sans cela, Resend ne livre qu'à l'adresse de votre propre compte.

## Chaîne WhatsApp
Une chaîne WhatsApp est une diffusion à sens unique : les gens la suivent **sans donner leur numéro** et vous publiez dans l'application. Elle se crée dans l'application, pas depuis le site :
1. Dans WhatsApp : onglet **« Actus »** (ou « Mises à jour ») → **« Chaînes »** → **« + »** → **« Créer une chaîne »**.
2. Nom conseillé : « Gospel Nation », avec le logo de l'église en photo.
3. Une fois créée : touchez le nom de la chaîne → **« Partager »** → copiez le lien (il ressemble à `https://whatsapp.com/channel/0029Va…`).
4. **Envoyez-moi ce lien** : je le pose sur Vercel (`NEXT_PUBLIC_WHATSAPP_CHANNEL_URL`) et le bouton « Suivre la chaîne WhatsApp » apparaît dans le pied de page, sur la page `/newsletter` et dans la lettre.
