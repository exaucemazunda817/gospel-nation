// Confession de foi de Gospel Nation, texte transmis par l'église (Mazunda,
// 01/12/2026). Reprise fidèle ; seules corrections : majuscules accentuées
// (« Église », « Évangile »). Affichée sur la page À propos (/eglise#confession-de-foi).

export type ConfessionArticle = {
  title: string; // ce qui suit « Nous croyons… »
  lines: string[];
  // Lignes présentées comme une liste (ex. les points sur Jésus-Christ).
  list?: boolean;
  // Lignes de la forme « Le baptême : … » : le terme avant « : » est mis en gras.
  labelled?: boolean;
};

export const confession: ConfessionArticle[] = [
  {
    title: 'Dans la Bible',
    lines: ['Toute entière Parole inspirée et infaillible de Dieu.']
  },
  {
    title: 'Dans l’unicité de Dieu',
    lines: [
      'Éternellement existant en trois personnes de même nature : Dieu le Père, Dieu le Fils, Dieu le Saint-Esprit.'
    ]
  },
  {
    title: 'En Dieu',
    lines: ['Créateur unique, au moyen de sa parole, de l’univers et de l’homme en particulier.']
  },
  {
    title: 'Dans la divinité de Jésus-Christ',
    list: true,
    lines: [
      'Dans sa naissance virginale.',
      'Dans sa vie sans péché.',
      'Dans ses miracles.',
      'Dans sa mort substitutive et expiatoire.',
      'Dans sa résurrection corporelle.',
      'Dans son ascension à la droite du Père.',
      'Dans son retour personnel puissant et glorieux pour établir son règne millénaire.'
    ]
  },
  {
    title: 'Dans la chute et la nature pécheresse de l’homme',
    lines: [
      'Et dans la repentance et la foi dans le sang rédempteur de Christ comme le seul moyen de pardon et de salut.'
    ]
  },
  {
    title: 'Dans la régénération ou nouvelle naissance',
    lines: [
      'Opérée par le Saint-Esprit, absolument nécessaire au salut personnel.',
      'Cette action divine a une puissance de sanctification.',
      'Elle assure les chrétiens d’une croissance à travers la foi dans les promesses divines.',
      'Elle les conduit notamment dans un amour plus grand pour Dieu, un attachement à la Bible, et à mener une vie digne de Jésus-Christ.'
    ]
  },
  {
    title: 'Dans la guérison divine',
    lines: ['Offerte à travers l’œuvre rédemptrice de Christ à la Croix.']
  },
  {
    title: 'Dans le baptême du Saint-Esprit',
    lines: [
      '(Référence : la Bible, livre des Actes des Apôtres chapitre 2 verset 4).',
      'Donné aux croyants qui le demandent.',
      'Cette action de l’Esprit dans la vie d’un croyant est source de puissance divine en vue de servir efficacement Dieu et témoigner de son nom dans notre monde.'
    ]
  },
  {
    title: 'Dans l’Église de Jésus-Christ',
    lines: [
      'Rassemblement à la fois universel et spirituel, local et matériel des croyants de toute nation, langue, ou ethnie.',
      'Elle est remplie de la présence de Dieu par son Esprit qui la rend capable, à travers l’enseignement de la Bible et les dons qu’il lui communique, d’accomplir son ministère de proclamation de l’Évangile à tous les peuples.'
    ]
  },
  {
    title: 'Dans l’espérance bénie du retour imminent de Christ',
    lines: ['Pour l’enlèvement des croyants. Ainsi que son avènement pour rétablir son royaume.']
  },
  {
    title: 'Dans la résurrection et le jugement final de tous les hommes',
    list: true,
    lines: ['Les sauvés pour la vie éternelle.', 'Les perdus pour la condamnation éternelle.']
  },
  {
    title: 'Dans le mariage, institution d’origine divine',
    lines: [
      '« N’avez-vous pas lu que le créateur, au commencement, fit l’homme et la femme et qu’il dit : C’est pourquoi l’homme quittera son père et sa mère, et s’attachera à sa femme et les deux deviendront une seule chair » (la Bible, évangile de Matthieu chapitre 19 versets 4 et 5).',
      'Le mariage est fondé sur une relation exclusive, une union fidèle et loyale pour la vie, fondée sur l’amour entre deux personnes de sexe opposé.',
      'Cette relation entre un mari et une épouse doit être à l’image de la relation entre Jésus et l’Église (la Bible, lettre aux Éphésiens chapitre 5 versets 23 à 30).'
    ]
  },
  {
    title: 'Dans la pratique de deux ordonnances chrétiennes',
    labelled: true,
    lines: [
      'Le baptême : par immersion des adultes après la repentance des péchés et la foi en Jésus-Christ.',
      'La Sainte Cène : ou repas du Seigneur, comme puissante commémoration des souffrances et de la mort de Christ pour notre salut, mais aussi comme glorieuse affirmation de son triomphe.'
    ]
  }
];

// Points repris sur la page d'accueil (bloc « Ce que nous croyons », 01/12/2026) :
// numéros des articles ci-dessus (1 = premier). Les titres sont repris tels quels.
export const HOME_ARTICLE_NUMBERS = [1, 2, 4, 6, 8, 10];
