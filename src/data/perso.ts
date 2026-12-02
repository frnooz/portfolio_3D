/**
 * COIN PERSO — les décors « hors serveur » de la salle 3D.
 * Chaque entrée = un objet le long des murs ; quand le robot s'en approche,
 * un panneau s'ouvre avec ces textes. Modifie-les librement, la scène ne bouge pas.
 */

export type PersoId = 'saint-jean' | 'escalade' | 'guitare' | 'chat';

export interface PersoItem {
  id: PersoId;
  /** Nom affiché sur l'étiquette flottante et dans le plan de salle. */
  label: string;
  /** Titre du panneau. */
  title: string;
  /** Petit statut, façon supervision. */
  status: string;
  host: string;
  tagline: string;
  body: string[];
}

export const persoItems: PersoItem[] = [
  {
    id: 'saint-jean',
    label: 'Saint Jean',
    title: 'Saint Jean',
    host: 'raviole-01',
    status: 'Servie chaude',
    tagline: 'Mon entreprise d’alternance. Donc oui : une raviole géante dans une salle serveur.',
    body: [
      'Je suis en alternance au service SI de Saint Jean.',
      'Ici, on refroidit les serveurs à 18 °C. Les ravioles, elles, se servent bien chaudes.',
      'Mon stage et mon alternance sont rangés dans les deux premières baies de l’allée A.',
    ],
  },
  {
    id: 'escalade',
    label: 'Mur de bloc',
    title: 'Escalade en bloc',
    host: 'pan-01',
    status: '6C–7A (les bons jours)',
    tagline: 'Quand je décroche du terminal, je grimpe.',
    body: [
      'Du bloc surtout : des passages courts, beaucoup de lectures, et pas mal de chutes sur le crash pad.',
      'Mon niveau : du 6C au 7A, sur un bon jour.',
      'Le robot a essayé. Il lui manque des bras.',
    ],
  },
  {
    id: 'guitare',
    label: 'Guitare',
    title: 'Guitare électrique',
    host: 'ampli-01',
    status: 'Gain à fond',
    tagline: 'Je joue de la guitare électrique, en groupe.',
    body: [
      'Une Schecter type Strat, vert turquoise.',
      'Entre deux répètes, l’ampli sert de radiateur d’appoint pour la salle.',
      'Active le son (en haut à droite) et repasse devant l’ampli.',
    ],
  },
  {
    id: 'chat',
    label: 'Gris Poil',
    title: 'Gris Poil',
    host: 'gris-poil',
    status: 'En veille',
    tagline: 'Mon chat. Marron, malgré son nom.',
    body: [
      'Son arbre à chat est pile dans le flux d’air chaud des baies. Il a tout compris.',
      'Il ne fait pas partie de l’infra, mais il supervise.',
      'Appuie sur Espace pour lui envoyer un ping. Il déteste ça.',
    ],
  },
];
