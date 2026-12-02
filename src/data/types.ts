/**
 * Modèle de données du portfolio.
 * La scène 3D ET la version classique lisent ces mêmes types :
 * ajouter un élément dans un fichier de `src/data/` suffit à le faire apparaître partout.
 */

export type ProjectStatus =
  /** Terminé / en service : LEDs vertes. */
  | 'online'
  /** En cours : LEDs ambre. */
  | 'building'
  /** Emplacement réservé : baie vide, LED ambre qui pulse. */
  | 'slot';

export interface ProjectLink {
  label: string;
  url: string;
  kind: 'github' | 'demo' | 'doc' | 'other';
}

/** Une rubrique de fiche projet : un titre, un texte et/ou une liste. Rubrique vide = rubrique masquée. */
export interface ProjectSection {
  title: string;
  /** Paragraphes séparés par une ligne vide. */
  body?: string;
  list?: string[];
}

/** Figure de la fiche (page 2D) : une composition de lignes, une par projet. */
export type FigureKind = 'rack' | 'radar' | 'route' | 'twin' | 'pair' | 'tiers' | 'grid';

export interface Project {
  /** Identifiant unique, utilisé dans l'URL (ex : `#scanopy`). Minuscules, sans espace. */
  id: string;
  title: string;
  /** Nom court (liens depuis les compétences, listes). */
  short?: string;
  status: ProjectStatus;
  /** Nom d'hôte affiché sur l'étiquette de la baie. */
  hostname: string;
  /** Une phrase d'accroche. */
  tagline: string;
  /** Introduction de la fiche (paragraphes séparés par une ligne vide). */
  description: string;
  /** Contexte : SAÉ, stage, alternance… */
  context?: string;
  year?: string;
  /** Faits rapides de la fiche (durée, rôle, matériel…). */
  facts?: { label: string; value: string }[];
  /** Rubriques détaillées (contexte, ce que j'ai fait, ce que j'ai appris…). */
  sections?: ProjectSection[];
  stack: string[];
  links: ProjectLink[];
  /**
   * Projet plus ancien : listé en bas de la page 2D (fiche complète au clic),
   * mais sans baie dans la salle 3D.
   */
  archived?: boolean;
  /**
   * Capture du projet (optionnel), affichée dans l'écran de la carte.
   * Chemin relatif au dossier `public/` (ex : `projets/scanopy.webp`), format paysage ~16:9.
   * Sans capture, l'écran affiche un terminal généré depuis les données.
   */
  cover?: string;
  /** Texte alternatif de la capture (obligatoire si `cover` est renseigné). */
  coverAlt?: string;
  /** Figure tramée affichée sans capture (page 2D). */
  figure?: FigureKind;
  /** Légende de la figure (« FIG. 02 — … »). */
  figureCaption?: string;
}

export interface Skill {
  name: string;
  /** Où je l'ai utilisée, en une phrase. */
  note?: string;
  /** Projets (ids de `projects.ts`) où elle a servi. */
  projects?: string[];
}

export interface SkillDomain {
  id: string;
  title: string;
  /** Étiquette de baie. */
  hostname: string;
  summary: string;
  /** Couleur d'accent de la baie et des LEDs de ses serveurs (hex). */
  color: string;
  skills: Skill[];
}

/** Une étape du parcours (formation ou expérience). */
export interface Step {
  kind: 'formation' | 'experience';
  when: string;
  title: string;
  /** Établissement ou entreprise. */
  org: string;
  text: string;
}

export interface Profile {
  name: string;
  firstName: string;
  role: string;
  /** Ligne courte sous le nom. */
  headline: string;
  /** Paragraphes « À propos ». */
  about: string[];
  /** Faits rapides affichés sur le poste de supervision. */
  facts: { label: string; value: string }[];
  /** Parcours, du plus récent au plus ancien. */
  timeline: Step[];
  languages: string[];
  interests: string[];
  links: ProjectLink[];
  email?: string;
  /**
   * CV en PDF (optionnel). Sans PDF, la page `/cv/` reste un CV complet en HTML,
   * généré depuis ces données, et les boutons « Télécharger » disparaissent.
   */
  cvPdf?: {
    /** Chemin relatif depuis la racine du site (dossier `public/`). */
    path: string;
    fileName: string;
    updated: string;
  };
}
