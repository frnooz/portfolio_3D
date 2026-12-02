import type { SkillDomain } from './types';

/**
 * COMPÉTENCES — un domaine = une baie dans l'allée « Compétences ».
 * Chaque compétence = un serveur (1U) dans la baie, avec l'endroit où je l'ai utilisée
 * et les projets liés (ids de `projects.ts`) : pas de jauge, des preuves.
 */
export const skillDomains: SkillDomain[] = [
  {
    id: 'reseau',
    title: 'Réseau & infra',
    hostname: 'core-net-01',
    color: '#39e58c',
    summary: 'Concevoir, segmenter, filtrer et superviser des réseaux, et les machines qui tournent dessus.',
    skills: [
      { name: 'VLAN', note: 'Quatre VLANs segmentés (DMZ, Serveurs, Admin, LAN) dans l’infra Proxmox, et supervision SNMP multi-VLAN en stage.', projects: ['proxmox-opnsense', 'scanopy'] },
      { name: 'Routage', note: 'Routage inter-VLAN, NAT et redirections de ports sur routeur Cisco, trois routeurs virtuels sous OpenStack, OSPF en cours.', projects: ['proxmox-opnsense', 'openstack'] },
      { name: 'Cisco IOS', note: 'Configuration en ligne de commande : interfaces, routage inter-VLAN, NAT.', projects: ['proxmox-opnsense', 'packet-tracer'] },
      { name: 'OPNsense', note: 'Firewall entre VLANs : matrice des flux, règles par interface, NAT et redirections vers la DMZ.', projects: ['proxmox-opnsense'] },
      { name: 'Proxmox', note: 'Cluster haute disponibilité sur deux serveurs DELL, ZFS RAIDZ-1, stockage iSCSI partagé, conteneurs LXC.', projects: ['proxmox-opnsense'] },
      { name: 'OpenStack', note: 'Réseau virtuel multi-segments : trois routeurs, groupes de sécurité, services DNS, FTP et web.', projects: ['openstack'] },
      { name: 'VMware', note: 'VM vSphere qui héberge Scanopy, déployée pendant mon stage chez Saint-Jean.', projects: ['scanopy'] },
      { name: 'Linux', note: 'Serveurs Rocky Linux 9 : DNS, FTP, Apache, Nextcloud, conteneurs LXC.', projects: ['openstack', 'proxmox-opnsense'] },
      { name: 'DNS', note: 'dnsmasq sous OpenStack, Bind9 en double vue (redirecteur et autoritaire) sous Proxmox.', projects: ['openstack', 'proxmox-opnsense'] },
      { name: 'Active Directory', note: 'Contrôleur de domaine Windows Server 2022 et postes Windows 10 intégrés au domaine.', projects: ['proxmox-opnsense'] },
      { name: 'SNMP', note: 'SNMP activé sur des switches Huawei et Extreme pour remonter les équipements dans Scanopy.', projects: ['scanopy'] },
      { name: 'Supervision', note: 'Prometheus, Node Exporter et Grafana pour surveiller les ressources des serveurs.', projects: ['openstack'] },
      { name: 'Nmap', note: 'Scans Nmap et ARP-scan avant chaque ajout de sous-réseau dans Scanopy.', projects: ['scanopy'] },
    ],
  },
  {
    id: 'dev',
    title: 'Dev & automatisation',
    hostname: 'dev-build-01',
    color: '#ffb020',
    summary: 'Écrire le code qui automatise, relie et fait tourner le reste.',
    skills: [
      { name: 'Python', note: 'Lecture de CSV, tri chronologique, export Markdown et calendrier PNG avec matplotlib.', projects: ['vacataires'] },
      { name: 'Java', note: 'Serveur de chat multi-clients et client JavaFX qui échangent en JSON.', projects: ['chat-java'] },
      { name: 'PowerShell', note: 'Clonage de VMs et déploiement de 10 postes via l’API REST Proxmox, plus une appli WPF.', projects: ['proxmox-opnsense'] },
      { name: 'Bash', note: 'Scripts et administration Linux en ligne de commande.' },
      { name: 'Docker', note: 'Scanopy déployé en Docker Compose sur une VM VMware.', projects: ['scanopy'] },
      { name: 'Git', note: 'Une branche par fonctionnalité sur la SAÉ 302, versionnage dès le premier jour.', projects: ['chat-java'] },
    ],
  },
  {
    id: 'methode',
    title: 'Sécurité & méthodes',
    hostname: 'ops-desk-01',
    color: '#5ce1ff',
    summary: 'Ce qui fait qu’une infra tient dans le temps : sécurité, support et documentation.',
    skills: [
      { name: 'Hygiène IT', note: 'MOOC SecNumacadémie de l’ANSSI : hygiène et sécurité informatique.', projects: ['ransomwares'] },
      { name: 'Support IT', note: 'Support utilisateur et tickets Gestsup au service informatique de Saint-Jean.', projects: ['scanopy'] },
      { name: 'Documentation', note: 'Procédure de déploiement de Scanopy rédigée dans BookStack pour que l’équipe puisse la reprendre.', projects: ['scanopy'] },
      { name: 'Anglais B1-B2', note: 'Lecture de documentation technique et échanges à l’oral.' },
    ],
  },
];
