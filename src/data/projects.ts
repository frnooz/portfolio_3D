import type { Project } from './types';

/**
 * ┌──────────────────────────────────────────────────────────────┐
 * │  PROJETS — une entrée = une baie dans l'allée « Projets ».   │
 * │  Ajoute / retire / réordonne librement : la salle se         │
 * │  redimensionne toute seule.                                  │
 * │                                                              │
 * │  status   : 'online' | 'building' | 'slot'                   │
 * │  archived : listé dans « Plus anciens » (2D), pas de baie    │
 * └──────────────────────────────────────────────────────────────┘
 *
 * Règle : rien de confidentiel sur l'entreprise (pas d'adresses IP,
 * pas de configurations, pas de noms d'outils de sécurité internes).
 */
export const projects: Project[] = [
  // ── en cours ───────────────────────────────────────────────
  {
    id: 'alternance',
    figure: 'rack',
    figureCaption: 'Une baie, un service SI',
    short: 'Alternance Saint-Jean',
    title: 'Alternance au service SI de Saint-Jean',
    status: 'building',
    hostname: 'si-alt-01',
    tagline: 'Troisième année de BUT en alternance, au service informatique du siège.',
    description:
      'Après mon stage de deuxième année, je suis revenu au service informatique de Saint-Jean pour ma troisième année, cette fois en alternance.\n\n' +
      'Le projet est en cours : sa fiche se remplira au fil de l’année.',
    context: 'Alternance — BUT3',
    year: '2026 – 2027',
    stack: [],
    links: [],
  },
  {
    id: 'scanopy',
    figure: 'radar',
    figureCaption: 'Découverte réseau, sous-réseau par sous-réseau',
    short: 'Stage Scanopy',
    title: 'Stage Saint-Jean : supervision réseau avec Scanopy',
    status: 'online',
    hostname: 'scanopy-01',
    tagline: 'Donner au service informatique une cartographie réseau automatique et à jour.',
    description:
      'Dix semaines au service informatique d’un industriel de l’agroalimentaire, pour lui donner ce qui lui manquait : une cartographie réseau automatique et à jour.',
    context: 'Stage BUT2',
    year: 'Fév. – avr. 2026',
    facts: [
      { label: 'Durée', value: '10 semaines' },
      { label: 'Rôle', value: 'Stagiaire SI, assistant infrastructure' },
      { label: 'Équipe', value: 'Service informatique du siège' },
    ],
    sections: [
      {
        title: 'Le contexte',
        body:
          'Saint-Jean fabrique des ravioles du Dauphiné, des quenelles et des pâtes fraîches, avec plus de 500 collaborateurs sur cinq sites en Auvergne-Rhône-Alpes. J’ai rejoint le service informatique du siège, onze personnes entre infrastructure, support, données et projets SI.\n\n' +
          'Les schémas réseau étaient tenus à la main, donc rarement à jour. Ma mission : déployer Scanopy, un outil de cartographie et de supervision automatique.',
      },
      {
        title: 'L’architecture',
        list: [
          'Scanopy en Docker Compose, dans une VM VMware vSphere',
          'Un daemon de scan configuré pour couvrir plusieurs VLANs',
          'SNMP activé sur les switches Huawei et Extreme',
          'Scans Nmap et ARP-scan des sous-réseaux',
          'Procédure documentée dans BookStack',
        ],
      },
      {
        title: 'Ce que j’ai fait',
        body:
          'Avant chaque nouveau sous-réseau, un scan Nmap et ARP-scan vérifiait qu’il contenait bien des équipements, pour ne pas charger la VM avec des réseaux vides.\n\n' +
          'Toute la procédure est documentée dans BookStack et les accès sont rangés dans le coffre-fort de l’équipe : n’importe qui dans le service peut reprendre l’outil.',
      },
      {
        title: 'En parallèle',
        list: [
          'Remplacement de switches Extreme par des Huawei en baie',
          'Prise en main d’iMaster NCE pour la supervision',
          'Installation d’un portier IP/SIP',
          'Inventaire de tous les ports de switches',
          'Support utilisateur et tickets sur Gestsup',
        ],
      },
      {
        title: 'Le résultat',
        body: 'L’équipe SI dispose d’une topologie à jour, sans saisie à la main.',
      },
    ],
    stack: ['Docker', 'VMware vSphere', 'Scanopy', 'SNMP', 'iMaster NCE', 'Nmap', 'BookStack', 'Bash'],
    links: [],
  },
  {
    id: 'ubertaxi',
    figure: 'route',
    figureCaption: 'Un trajet, des services indépendants',
    short: 'UbeRTaxi',
    title: 'UbeRTaxi',
    status: 'building',
    hostname: 'ubertaxi-dev-01',
    tagline: 'Une plateforme de VTC en microservices.',
    description:
      'Plateforme de réservation de VTC en architecture microservices, menée dans le cadre d’une SAÉ du parcours DevCloud.\n\n' +
      'Le projet est en cours : la fiche complète arrivera avec la fin de la SAÉ.',
    context: 'SAÉ DevCloud — BUT3',
    year: '2026 – 2027',
    stack: ['Microservices'],
    links: [],
  },

  // ── terminés ───────────────────────────────────────────────
  {
    id: 'proxmox-opnsense',
    figure: 'twin',
    figureCaption: 'Deux serveurs, un cluster',
    short: 'Infra Proxmox',
    title: 'Infrastructure Proxmox, VLANs et firewall OPNsense',
    status: 'online',
    hostname: 'pve-cluster-01',
    tagline: 'Une infrastructure complète sur deux serveurs physiques, du stockage jusqu’à l’automatisation.',
    description:
      'Le projet le plus ambitieux de la formation : une infrastructure complète sur deux serveurs physiques, du stockage jusqu’à l’automatisation, en binôme.',
    context: 'SAÉ3.DevCloud.04 — BUT2',
    facts: [
      { label: 'Durée', value: 'Environ 80 h' },
      { label: 'Rôle', value: 'Admin infra, en binôme' },
      { label: 'Matériel', value: '2 serveurs DELL' },
    ],
    sections: [
      {
        title: 'L’architecture',
        body: 'Internet arrive sur un firewall OPNsense qui filtre quatre VLANs. Le tout tourne sur un cluster Proxmox VE haute disponibilité, piloté en PowerShell via l’API REST.',
        list: [
          'DMZ : un serveur web lighttpd',
          'Serveurs : deux DNS Bind9 en conteneurs LXC et l’Active Directory',
          'Admin : le poste d’administration',
          'LAN : les clients Windows 10',
        ],
      },
      {
        title: 'L’infrastructure',
        body:
          'Proxmox VE installé sur ZFS RAIDZ-1 sur deux serveurs DELL, montés en cluster haute disponibilité avec un stockage partagé en iSCSI et des snapshots toutes les 30 minutes.\n\n' +
          'Dans chaque segment, des VMs et des conteneurs LXC : deux DNS Bind9 sous Rocky Linux 9 (un redirecteur, un autoritaire), un serveur web lighttpd en DMZ, un contrôleur de domaine Windows Server 2022 et des postes Windows 10 dans le domaine.',
      },
      {
        title: 'Du routeur au firewall',
        body: 'D’abord un routeur Cisco configuré en CLI (routage inter-VLAN, NAT, redirections de ports), puis remplacé par OPNsense. J’ai écrit la matrice des flux entre VLANs, les règles par interface, et géré les cas pénibles comme les flux DCE/RPC de l’Active Directory.',
      },
      {
        title: 'L’automatisation',
        body: 'Pilotage de l’API REST Proxmox depuis PowerShell 7 :',
        list: [
          'Script de clonage et de configuration de VMs (IP, mot de passe, clé SSH, démarrage)',
          'Déploiement de 10 postes à partir d’un fichier CSV',
          'Application graphique WPF pour piloter le cluster',
        ],
      },
    ],
    stack: [
      'Proxmox VE', 'ZFS', 'OPNsense', 'Cisco IOS', 'Windows Server 2022', 'Active Directory',
      'Bind9', 'Rocky Linux 9', 'iSCSI', 'PowerShell 7', 'WPF',
    ],
    links: [],
  },
  {
    id: 'chat-java',
    figure: 'pair',
    figureCaption: 'Deux clients, un serveur',
    short: 'Chat Java',
    title: 'Application de chat client-serveur en Java',
    status: 'online',
    hostname: 'chat-srv-01',
    tagline: 'Une messagerie complète, conçue et codée seul, de l’architecture réseau jusqu’à l’interface.',
    description: 'Une messagerie complète, conçue et codée seul, de l’architecture réseau jusqu’à l’interface.',
    context: 'SAÉ 302 — BUT2',
    facts: [
      { label: 'Durée', value: 'Environ 60 h' },
      { label: 'Rôle', value: 'Développeur, en solo' },
      { label: 'Stack', value: 'Java 21, JavaFX 21' },
    ],
    sections: [
      {
        title: 'L’architecture',
        body: 'Deux programmes distincts : un serveur Java, ChatServer, qui centralise les connexions et orchestre les échanges, et un client graphique JavaFX, ChatApplication. Tous les échanges passent par des messages JSON, une structure claire et facile à étendre.',
      },
      {
        title: 'Fonctionnalités',
        list: [
          'Authentification et gestion des comptes avec avatars',
          'Salons publics avec droits d’accès par salon',
          'Conversations privées entre utilisateurs connectés',
          'Une branche Git par fonctionnalité',
        ],
      },
      {
        title: 'Ce que ça m’a appris',
        body: 'Synchroniser l’état entre client et serveur, gérer les événements JavaFX, concevoir un protocole interne cohérent. Ma première vraie architecture client-serveur.',
      },
    ],
    stack: ['Java 21', 'JavaFX 21', 'JSON', 'Git', 'IntelliJ IDEA'],
    links: [],
  },
  {
    id: 'openstack',
    figure: 'tiers',
    figureCaption: 'Trois segments, trois routeurs',
    short: 'Réseau OpenStack',
    title: 'Réseau virtuel multi-segments sous OpenStack',
    status: 'online',
    hostname: 'osp-lab-01',
    tagline: 'Jouer le technicien réseau d’une petite structure : concevoir son réseau, le déployer et y faire tourner ses services.',
    description:
      'Jouer le technicien réseau d’une petite structure : concevoir son réseau, le déployer sur OpenStack et y faire tourner ses services.',
    context: 'SAÉ 201 — BUT1',
    facts: [
      { label: 'Durée', value: '50 h' },
      { label: 'Rôle', value: 'Admin infra' },
      { label: 'Systèmes', value: 'Rocky Linux 9, Windows 10' },
    ],
    sections: [
      {
        title: 'Le réseau',
        body: 'Un poste Windows 10 accessible en RDP, deux serveurs Rocky Linux sur des réseaux séparés et trois routeurs virtuels, GW0, GW1 et GW2, pour relier le tout. Chaque brique est isolée, avec des groupes de sécurité et un routage minimal.',
      },
      {
        title: 'Les services',
        body: 'DNS avec dnsmasq, FTP anonyme avec vsftpd, Apache avec un site de test et une instance Nextcloud, et une supervision Prometheus, Node Exporter et Grafana sur les deux serveurs.',
      },
      {
        title: 'Ce que ça m’a appris',
        body: 'Tout doit être cohérent. Une règle de firewall oubliée se voit tout de suite, et tcpdump devient votre meilleur ami.',
      },
    ],
    stack: ['OpenStack', 'Rocky Linux 9', 'dnsmasq', 'vsftpd', 'Apache', 'Nextcloud', 'Prometheus', 'Grafana'],
    links: [],
  },
  {
    id: 'vacataires',
    figure: 'grid',
    figureCaption: 'Un calendrier, généré',
    short: 'Emplois du temps',
    title: 'Automatiser les emplois du temps des vacataires',
    status: 'online',
    hostname: 'edt-script-01',
    tagline: 'Un besoin réel de l’IUT : la gestion manuelle des plannings prenait du temps et créait des erreurs.',
    description: 'Un besoin réel de l’IUT : la gestion manuelle des plannings prenait du temps et créait des erreurs.',
    context: 'SAÉ 105 — BUT1',
    facts: [
      { label: 'Durée', value: '40 h' },
      { label: 'Rôle', value: 'Développeur principal' },
      { label: 'Stack', value: 'Python 3, matplotlib' },
    ],
    sections: [
      {
        title: 'Le script',
        body:
          'Il lit un CSV d’emplois du temps, filtre les événements d’un module et d’un groupe, trie les créneaux par date, puis produit deux sorties : un tableau Markdown prêt pour un rapport et un calendrier PNG.\n\n' +
          'Il gère les cas limites : créneaux qui passent minuit, chevauchements, séparation des vacataires et des permanents. Chaque fonction se teste seule.',
      },
    ],
    stack: ['Python 3', 'matplotlib', 'csv', 'Git'],
    links: [],
  },

  // ── plus anciens (pas de baie dans la salle 3D) ────────────
  {
    id: 'packet-tracer',
    short: 'Packet Tracer',
    title: 'Réseau d’entreprise sous Packet Tracer',
    status: 'online',
    archived: true,
    hostname: 'pt-lab-01',
    tagline: 'Simuler un réseau complet, du poste utilisateur jusqu’au WAN, entièrement en ligne de commande.',
    description:
      'Des commutateurs Cisco 2960 segmentés en VLAN, des routeurs 1841 pour relier les réseaux, des serveurs DNS et web, et une liaison vers un réseau « public » pour simuler Internet.\n\n' +
      'Toute la configuration passe par la CLI Cisco IOS : interfaces, VLAN, routes, services.',
    context: 'Réseau — BUT1',
    stack: ['Cisco IOS', 'VLAN', 'Commutation', 'Routage', 'DNS'],
    links: [],
  },
  {
    id: 'ransomwares',
    short: 'Affiche ransomwares',
    title: 'Les ransomwares, en une affiche',
    status: 'online',
    archived: true,
    hostname: 'poster-01',
    tagline: 'Expliquer en un coup d’œil ce qu’est un rançongiciel, ce qu’il coûte et comment s’en protéger.',
    description:
      'Un ransomware chiffre les données d’un système et réclame une rançon pour les rendre. L’affiche oppose deux colonnes.\n\n' +
      'Danger : perte de fichiers importants, activité à l’arrêt, réputation abîmée, données sensibles exposées, argent perdu.\n\n' +
      'Conseil : ne pas payer, éviter les téléchargements illégaux, consulter un expert au moindre doute, sauvegarder régulièrement.\n\n' +
      'En parallèle, j’ai suivi le MOOC SecNumacadémie de l’ANSSI sur l’hygiène et la sécurité informatique.',
    context: 'Cybersécurité — BUT1',
    stack: ['Sensibilisation', 'Design graphique', 'ANSSI'],
    links: [],
  },
  {
    id: 'voiture',
    short: 'Voiture télécommandée',
    title: 'Voiture télécommandée',
    status: 'online',
    archived: true,
    hostname: 'rc-car-01',
    tagline: 'Quatre mois pour concevoir, budgéter et construire une voiture radiocommandée en équipe.',
    description:
      'Projet de fin d’année du bac STI2D, spécialité SIN : châssis, servomoteur de direction, motorisation et électronique embarquée.\n\n' +
      'Mon rôle allait au-delà de la technique : j’ai géré le budget, la planification et l’organisation de l’équipe.',
    context: 'Bac STI2D',
    year: '2024',
    stack: ['Gestion de budget', 'Gestion d’équipe', 'Planification', 'Électronique'],
    links: [],
  },
];

/** Projets qui ont une baie dans la salle 3D (et une carte dans l'allée A de la page 2D). */
export const racked = projects.filter((p) => !p.archived);
/** Projets plus anciens (liste compacte en 2D). */
export const archived = projects.filter((p) => p.archived);
