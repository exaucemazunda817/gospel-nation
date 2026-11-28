# Adresse e-mail professionnelle de l'église

**Pourquoi** : un visiteur qui reçoit la confirmation de sa venue d'un `…@gmail.com` se méfie ; avec `contact@eglisegospelnation.com`, c'est crédible, et les e-mails du site ont moins de risque d'arriver en courrier indésirable.

**Adresses à créer** (une boîte suffit pour commencer, les autres peuvent être des alias qui arrivent dans la même boîte) :
- `contact@eglisegospelnation.com` : l'adresse publique de l'église (page Contact, fiche Google, réseaux).
- `accueil@eglisegospelnation.com` : reçoit les alertes « nouvelle visite », le récapitulatif de la veille et le bilan du lundi.
- `ne-pas-repondre@eglisegospelnation.com` ou `visites@eglisegospelnation.com` : adresse d'envoi des e-mails automatiques du site (confirmations, rappels). Elle n'a pas besoin de boîte.

## Étape 1 : créer la boîte chez LWS (vous seul avez accès)
Le domaine est chez LWS, qui inclut une messagerie professionnelle :
1. Espace client LWS → le domaine `eglisegospelnation.com` → « E-mail » / « Messagerie » → créer `contact@`.
2. Noter le mot de passe de cette boîte et l'adresse du webmail LWS.
3. Pour recevoir les courriers dans Gmail aussi : dans Gmail → Paramètres → Comptes → « Consulter d'autres comptes de messagerie ».
**Ne pas changer les serveurs de noms** du domaine : les enregistrements MX de la messagerie seraient perdus.

## Étape 2 : faire valider l'envoi des e-mails du site chez Resend
1. resend.com → Domains → Add domain → `eglisegospelnation.com` (région au choix).
2. Resend affiche des enregistrements DNS (SPF, DKIM, et parfois un MX sur `send.`). Les saisir dans la zone DNS de LWS (espace client → domaine → « Zone DNS »), un par un, exactement comme affichés. Ils ne gênent pas la messagerie.
3. Cliquer sur « Verify » dans Resend (quelques minutes à quelques heures).
4. **Alternative qui me permet de le faire avec vous** : créer dans Resend une clé « Full access » et me la donner par le formulaire sécurisé : je lis l'état du domaine et les enregistrements à saisir, sans que la clé s'affiche.

## Étape 3 : brancher le site (je m'en occupe, une fois les étapes 1 et 2 faites)
- `EMAIL_FROM` sur Vercel : `Gospel Nation <visites@eglisegospelnation.com>` (le domaine doit être celui vérifié par Resend).
- `WELCOME_NOTIFY_EMAIL` sur Vercel : `accueil@eglisegospelnation.com` (remplace votre Gmail).
- Ajouter l'adresse de contact à la page Contact, au pied de page et aux données structurées du site (`JsonLd.tsx`).
