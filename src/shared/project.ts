import type { Project, ProjectStatus } from '../data/types.ts';

/** Statut d'un projet : les mêmes mots partout (pages 2D, fiches, panneaux et écrans de la salle). */
export const STATUS: Record<ProjectStatus, string> = {
  online: 'Terminé',
  building: 'En cours',
  slot: 'À venir',
};

/** Les faits d'une fiche, dans le même ordre en 2D et dans la salle 3D (une ligne vide est masquée). */
export const projectFacts = (p: Project): [string, string][] =>
  (
    [
      ['Type', p.context ?? ''],
      ['Année', p.year ?? ''],
      ...(p.facts ?? []).map((f) => [f.label, f.value]),
      ['Outils', p.stack.join(', ')],
    ] as [string, string][]
  ).filter(([, v]) => v);
