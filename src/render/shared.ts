/**
 * Briques communes du rendu statique (exécuté par Vite au build, côté Node).
 * Rien ici n'invente de contenu : tout vient de `src/data/`.
 */
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { profile } from '../data/profile.ts';
import type { ProjectLink } from '../data/types.ts';
import { esc, nbsp } from '../shared/html.ts';

export { esc };

const publicDir = resolve(import.meta.dirname, '../../public');

/** Espaces insécables, puis espaces de fin de ligne et lignes vides supprimés (sortie HTML compacte et stable). */
export const tidy = (html: string): string => nbsp(html).replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n');

/** Un fichier de `public/` : son chemin s'il existe, sinon rien (un projet tout neuf n'a pas encore d'image). */
export const publicFile = (path: string): string | undefined => (existsSync(resolve(publicDir, path)) ? path : undefined);

/** Lien externe : nouvel onglet annoncé aux lecteurs d'écran. */
export const ext = (l: ProjectLink, text = l.label): string =>
  `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(text)}<span class="sr-only"> (nouvel onglet)</span><span class="arr" aria-hidden="true">↗</span></a>`;

/** URL lisible : `https://github.com/frnooz` → `github.com/frnooz`. */
export const prettyUrl = (url: string): string => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

/** Format et poids du CV PDF (lu sur le disque au build). */
export function cvLabel(): string {
  const file = profile.cvPdf && publicFile(profile.cvPdf.path);
  if (!file) return 'PDF';
  const kb = statSync(resolve(publicDir, file)).size / 1024;
  return `PDF, ${kb < 1024 ? `${Math.max(1, Math.round(kb))} Ko` : `${(kb / 1024).toFixed(1).replace('.', ',')} Mo`}`;
}
