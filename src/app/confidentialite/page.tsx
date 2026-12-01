import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage from '@/components/LegalPage';
import { church } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Confidentialité',
  description: `Politique de confidentialité du site de ${church.fullName} : données collectées, usage, conservation et droits.`
};

export default function ConfidentialitePage() {
  return (
    <LegalPage
      title="Confidentialité"
      intro="Quelles informations nous recueillons, pourquoi, et comment vous gardez la maîtrise de vos données."
      updated="28 novembre 2026"
      sections={[
        {
          title: 'Qui est responsable de vos données',
          body: (
            <p>
              L&apos;église <strong>{church.fullName}</strong> ({church.address}, {church.city}) décide des données
              recueillies sur ce site et de leur usage. Vous pouvez la joindre depuis la{' '}
              <Link href="/contact" className="text-gn-gold-line underline">page Contact</Link>.
            </p>
          )
        },
        {
          title: 'Les données que nous recueillons',
          body: (
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Inscription comme membre :</strong> nom, prénom, e-mail, téléphone, adresse, commune, sexe, date
                de naissance, année d&apos;arrivée dans l&apos;église, département (facultatif) et une photo. Vous
                choisissez vous-même si votre anniversaire peut apparaître publiquement.
              </li>
              <li>
                <strong>Formulaire de contact :</strong> nom, e-mail, motif (question, demande de prière, rendez-vous,
                devenir membre ou autre), sujet et message.
              </li>
              <li>
                <strong>Rendez-vous avec un pasteur (entretien ou suivi) :</strong> nom, téléphone, e-mail, motif et
                créneau choisi. Ces informations sont transmises aux pasteurs (boîte e-mail commune des pasteurs et
                espace pasteurs protégé par mot de passe) pour préparer le rendez-vous. Pour un suivi, votre téléphone
                ou votre e-mail est comparé à la liste des membres de l&apos;église. Le calendrier public n&apos;affiche
                que « libre » ou « occupé », jamais votre nom.
              </li>
              <li>
                <strong>Première visite :</strong> prénom, nom, jour de la visite, nombre de personnes qui vous
                accompagnent (et leurs prénoms si vous les donnez), e-mail (facultatif, pour recevoir une confirmation et un rappel) et téléphone WhatsApp (facultatif, pour prendre de vos nouvelles après votre visite), la façon dont
                vous avez connu l&apos;église (facultatif) et une demande de prière (facultative).
              </li>
              <li>
                <strong>Témoignage :</strong> nom (le prénom seul suffit), texte, lien vidéo éventuel, et votre accord
                de publication : la case n&apos;est jamais cochée d&apos;avance, et sans elle le témoignage n&apos;est
                jamais publié.
              </li>
              <li>
                <strong>Compte visiteur (plan de lecture, offres de services) :</strong> les informations de connexion
                gérées par notre prestataire Clerk, et votre progression de lecture.
              </li>
              <li>
                <strong>Lettre d&apos;information :</strong> adresse e-mail et prénom (facultatif), après confirmation par un e-mail
                contenant un lien. Chaque lettre contient un lien pour se désabonner en un clic.
              </li>
              <li>
                <strong>Statistiques de visite :</strong> pages consultées, type d&apos;appareil, pays et vitesse de
                chargement, mesurés par Vercel (Web Analytics et Speed Insights), <strong>sans cookie</strong> et sans
                vous identifier. L&apos;espace d&apos;administration n&apos;est jamais compté.
              </li>
              <li>
                <strong>Profil de candidat (page Emplois) :</strong> nom, téléphone, ville, métier, présentation,
                expériences, études, compétences et langues, avec votre accord (case jamais cochée d&apos;avance),
                ainsi que les offres auxquelles vous postulez. Ces informations ne sont jamais publiques.
              </li>
            </ul>
          )
        },
        {
          title: 'Pourquoi nous les utilisons',
          body: (
            <ul className="list-disc space-y-2 pl-5">
              <li>Vous délivrer votre carte de membre et tenir le registre des membres de l&apos;église.</li>
              <li>Répondre à vos messages et organiser les rendez-vous avec le pasteur.</li>
              <li>
                Préparer votre accueil : l&apos;équipe d&apos;accueil voit votre nom et le nombre de personnes attendues
                le jour de votre visite ; vous recevez par e-mail une confirmation et un rappel, et une personne de
                l&apos;équipe peut vous écrire sur WhatsApp après votre visite pour prendre de vos nouvelles.
              </li>
              <li>Publier, avec votre accord, les témoignages et les offres de services, après vérification.</li>
              <li>Vous permettre de suivre le plan de lecture biblique depuis votre compte.</li>
              <li>Vous envoyer la lettre d&apos;information (prédications, événements, revue Gospel News) si vous l&apos;avez demandée.</li>
              <li>Savoir quelles pages sont utiles et si le site se charge assez vite, pour l&apos;améliorer.</li>
            </ul>
          )
        },
        {
          title: 'Ce qui est visible publiquement',
          body: (
            <p>
              Votre photo, votre téléphone, votre adresse et votre e-mail ne sont jamais affichés sur le site. Seuls les
              témoignages que vous avez accepté de publier (avec le nom que vous avez saisi) et les offres de services
              validées apparaissent au public. Une offre de service affiche le contact que son auteur a lui-même choisi
              d&apos;indiquer. Les communiqués de la page d&apos;accueil sont rédigés par l&apos;église et ne contiennent
              pas de données sur les visiteurs.
            </p>
          )
        },
        {
          title: 'Qui y a accès',
          body: (
            <>
              <p>
                Les données des membres, des messages et des rendez-vous ne sont consultables que par les
                administrateurs de l&apos;église, depuis un espace protégé par mot de passe. Les rendez-vous sont aussi
                consultables par les pasteurs, dans leur propre espace protégé par un autre mot de passe. Les annonces de première
                visite sont consultées dans ce même espace : l&apos;équipe d&apos;accueil n&apos;en reçoit que le nom
                et le nombre de personnes attendues, jamais votre téléphone, votre e-mail ni votre demande de prière.
                Nous ne vendons pas vos
                données et ne les transmettons pas à des annonceurs.
              </p>
              <p>Pour faire fonctionner le site, nous faisons appel à des prestataires techniques :</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong>Vercel</strong> : hébergement du site, stockage privé des photos d&apos;inscription et des
                  affiches des communiqués.
                </li>
                <li>
                  <strong>Neon</strong> : base de données où sont enregistrées les informations ci-dessus.
                </li>
                <li>
                  <strong>Clerk</strong> : création de compte et connexion.
                </li>
                <li>
                  <strong>Assistant de rédaction (page Emplois)</strong> : pour préparer votre CV et votre lettre de
                  motivation, un assistant fondé sur l&apos;intelligence artificielle Claude, d&apos;Anthropic, lit
                  votre profil et l&apos;offre choisie. Les documents vous sont envoyés par e-mail (via{' '}
                  <strong>Gmail</strong>, Google) et ne sont pas conservés sur le site.
                </li>
                <li>
                  <strong>YouTube</strong> : lecture des prédications. Les vignettes proviennent de YouTube ; le lecteur
                  vidéo ne se charge qu&apos;au moment où vous cliquez.
                </li>
              </ul>
              <p>
                Ces prestataires sont situés à l&apos;étranger : vos données peuvent donc être traitées hors de la
                République démocratique du Congo.
              </p>
            </>
          )
        },
        {
          title: 'Combien de temps nous les gardons',
          body: (
            <p>
              Les données d&apos;un membre sont conservées tant qu&apos;il fait partie de l&apos;église ou jusqu&apos;à
              sa demande de suppression. Les messages de contact et les demandes de rendez-vous sont conservés le temps
              nécessaire à leur traitement. Les informations d&apos;une première visite (nom, coordonnées, accompagnants,
              demande de prière, note) sont effacées automatiquement 180 jours après le jour de la visite ; il ne reste
              alors que des totaux sans nom (jour, nombre de personnes, façon dont la personne a connu l&apos;église)
              pour les statistiques de l&apos;église. Vous pouvez demander leur suppression avant ce délai. Les abonnés à la lettre restent enregistrés jusqu&apos;à leur désabonnement ; l&apos;adresse d&apos;une personne désabonnée est conservée sans plus lui écrire (pour respecter sa demande) jusqu&apos;à ce qu&apos;elle en demande la suppression. Votre profil de candidat reste enregistré jusqu&apos;à ce que vous le
              supprimiez vous-même depuis la page Emplois, ce qui efface aussi vos candidatures en attente.
            </p>
          )
        },
        {
          title: 'Vos droits',
          body: (
            <>
              <p>
                Vous pouvez à tout moment demander à consulter, corriger ou faire supprimer vos données, retirer votre
                accord de publication d&apos;un témoignage, ou demander la suppression de votre compte et de votre
                photo.
              </p>
              <p>
                Pour cela, écrivez-nous depuis la <Link href="/contact" className="text-gn-gold-line underline">page Contact</Link>{' '}
                en précisant votre nom et le numéro de votre carte de membre. Nous vous répondrons dans les meilleurs
                délais.
              </p>
            </>
          )
        },
        {
          title: 'Cookies et traceurs',
          body: (
            <p>
              Le site n&apos;utilise ni publicité ni outil de mesure d&apos;audience. Il dépose seulement les cookies
              nécessaires à son fonctionnement : la connexion à un compte visiteur, la session de l&apos;espace
              administrateur, et le stockage local de votre navigateur pour retenir votre progression de lecture avant
              connexion.
            </p>
          )
        },
        {
          title: 'Sécurité',
          body: (
            <p>
              Les photos sont conservées dans un espace privé, jamais accessibles par une adresse publique. L&apos;accès
              à l&apos;administration est protégé et limité. Aucune méthode n&apos;offre toutefois une sécurité absolue :
              en cas d&apos;incident touchant vos données, nous vous en informerons.
            </p>
          )
        },
        {
          title: 'Modifications',
          body: (
            <p>
              Nous pouvons mettre à jour cette page. La date de dernière mise à jour figure en haut. En cas de
              changement important, nous l&apos;annoncerons sur le site.
            </p>
          )
        }
      ]}
    />
  );
}
