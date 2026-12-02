import type { Profile } from './types';

/**
 * PROFIL — alimente le poste de supervision (« À propos »),
 * le serveur legacy (CV) et la version classique.
 * Pas de ville, pas d'adresse ni de téléphone : le site est public.
 */
export const profile: Profile = {
  name: 'Noah Guglielmino',
  firstName: 'Noah',
  role: 'Étudiant en BUT Réseaux & Télécoms, parcours DevCloud, en alternance',
  headline: 'Je déploie des infrastructures, je les supervise et j’automatise ce qui se répète.',
  about: [
    'Étudiant en troisième année de BUT Réseaux & Télécommunications à l’IUT 1 de Grenoble, parcours Développement Système & Cloud, en alternance au service informatique de Saint-Jean.',
    'Je déploie des infrastructures, je les supervise et j’automatise ce qui se répète : du réseau (VLAN, routage, firewall), de la virtualisation (Proxmox, OpenStack, VMware) et des scripts pour relier le tout.',
    'Quand je ne suis pas dans une console, je suis sur un tatami, sur un mur d’escalade ou en répétition avec mon groupe.',
  ],
  facts: [
    { label: 'Formation', value: 'BUT R&T — DevCloud' },
    { label: 'École', value: 'IUT 1 de Grenoble' },
    { label: 'Promo', value: '2024 – 2027' },
    { label: 'Alternance', value: 'Saint-Jean, service SI' },
    { label: 'Langues', value: 'Anglais B1-B2' },
  ],
  timeline: [
    {
      kind: 'experience',
      when: '2026 – 2027',
      title: 'Alternant au service informatique',
      org: 'Saint-Jean',
      text: 'Troisième année de BUT en alternance, au service SI du siège, là où j’avais fait mon stage de deuxième année.',
    },
    {
      kind: 'experience',
      when: 'Fév. – avr. 2026',
      title: 'Stagiaire SI, assistant infrastructure',
      org: 'Saint-Jean',
      text: 'Dix semaines au service informatique du siège : déploiement de Scanopy, supervision SNMP multi-VLAN, remplacement de switches en baie et support utilisateur.',
    },
    {
      kind: 'formation',
      when: '2024 – 2027',
      title: 'BUT Réseaux & Télécommunications',
      org: 'IUT 1 de Grenoble',
      text: 'Parcours Développement Système & Cloud : administration réseau, virtualisation, développement d’applications communicantes et infrastructure cloud.',
    },
    {
      kind: 'formation',
      when: '2024',
      title: 'Bac STI2D, spécialité SIN',
      org: 'Lycée du Dauphiné',
      text: 'Systèmes d’Information et Numérique, mention assez bien. Quatre mois de projet de fin d’année sur une voiture télécommandée.',
    },
    {
      kind: 'experience',
      when: '2023',
      title: 'Stage d’une semaine',
      org: 'IDEC SAS',
      text: 'Conception 3D d’une pièce robotique et programmation d’automate en Ladder Logic.',
    },
    {
      kind: 'experience',
      when: '2021',
      title: 'Stage d’une semaine',
      org: 'ADPEI',
      text: 'Écoute active, communication, patience et pédagogie avec des personnes en difficulté d’apprentissage.',
    },
  ],
  languages: ['Anglais : B1-B2 (documentation technique, échanges à l’oral)'],
  interests: ['Judo en club', 'Escalade en bloc', 'Guitare électrique, en groupe'],
  links: [{ label: 'GitHub', url: 'https://github.com/frnooz', kind: 'github' }],
  email: 'noah.guglielmino@etu.univ-grenoble-alpes.fr',
  // cvPdf : à renseigner quand le CV PDF à jour est déposé dans public/cv/
};
