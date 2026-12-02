/**
 * Figures tramées — la signature graphique de la page 2D.
 * Un champ de lignes horizontales fines ; la forme apparaît là où les lignes s'épaississent.
 * Tout est déterministe et en SVG pur (aucune image, aucune requête).
 */
import type { FigureKind } from '../data/types.ts';

/** Motifs partagés, à insérer une seule fois en haut de la page. */
export const figureDefs = (): string =>
  `<svg class="fig-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
  <pattern id="st-thin" width="8" height="8" patternUnits="userSpaceOnUse"><rect class="st" width="8" height="1.1"/></pattern>
  <pattern id="st-thick" width="8" height="8" patternUnits="userSpaceOnUse"><rect class="st" width="8" height="5.2"/></pattern>
</defs></svg>`;

type Shape = string; // fragment SVG décrivant une forme (rect, circle, path…) sans `fill`

const thick = (s: Shape) => s.replace(/^<(\w+)/, '<$1 fill="url(#st-thick)"');
/** Évide une forme : fond plein, puis lignes fines par-dessus. */
const cut = (s: Shape) => s.replace(/^<(\w+)/, '<$1 class="fig-bg"') + s.replace(/^<(\w+)/, '<$1 fill="url(#st-thin)"');
const r = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const c = (cx: number, cy: number, rad: number) => `<circle cx="${cx}" cy="${cy}" r="${rad}"/>`;

function rack(x: number, y: number, w: number, h: number, units: number[]): string {
  const parts = [thick(r(x, y, w, h)), cut(r(x + 8, y + 10, w - 16, h - 20))];
  let uy = y + 18;
  let k = 0;
  for (const u of units) {
    if (uy + u > y + h - 16) break;
    // une unité = un serveur ; la classe `u` sert à l'animation « mise en baie »
    if (u > 0) parts.push(`<rect class="u" style="--i:${k++}" fill="url(#st-thick)" x="${x + 14}" y="${uy}" width="${w - 28}" height="${u}"/>`);
    uy += Math.abs(u) + 8;
  }
  return parts.join('');
}

const SHAPES: Record<FigureKind, () => string> = {
  rack: () => rack(140, 24, 120, 252, [16, 16, 32, -16, 16, 24, 16, -24, 16]),
  radar: () =>
    [thick(c(200, 150, 128)), cut(c(200, 150, 100)), thick(c(200, 150, 72)), cut(c(200, 150, 44)), thick(c(200, 150, 16)),
      thick('<path d="M200 145 L306 78 L313 89 L200 155 Z"/>')].join(''),
  route: () =>
    [thick('<path d="M60 250 L300 54 L340 54 L100 250 Z"/>'), thick(c(80, 236, 30)), cut(c(80, 236, 12)), thick(c(322, 64, 30))].join(''),
  twin: () => [rack(70, 40, 112, 236, [16, 24, -16, 16, 16, 32, 16]), rack(218, 40, 112, 236, [16, 24, -16, 16, 16, 32, 16]), thick(r(126, 16, 148, 16))].join(''),
  pair: () => [thick(c(140, 150, 92)), thick(c(270, 150, 92)), cut(c(270, 150, 64))].join(''),
  tiers: () => [thick(r(40, 32, 200, 64)), thick(r(160, 118, 200, 64)), thick(r(40, 204, 200, 64)), thick(r(236, 56, 8, 72)), thick(r(156, 174, 8, 40))].join(''),
  grid: () => {
    const cells: string[] = [];
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 7; col++) {
        const x = 46 + col * 46;
        const y = 48 + row * 52;
        const on = (row * 7 + col * 3) % 5 < 2;
        cells.push(on ? thick(r(x, y, 38, 44)) : '');
      }
    return [thick(r(40, 16, 320, 16)), ...cells].join('');
  },
};

/** Figure d'un projet (viewBox 400×300). */
export function figure(kind: FigureKind = 'rack'): string {
  return `<svg class="fig-svg fig-${kind}" viewBox="0 0 400 300" aria-hidden="true" focusable="false"><rect class="fig-field" width="400" height="300" fill="url(#st-thin)"/>${SHAPES[kind]()}</svg>`;
}

/** Figure d'ouverture : une baie, avec un seul point d'accent (viewBox 400×500). */
export function heroFigure(): string {
  return `<svg class="fig-svg" viewBox="0 0 400 500" aria-hidden="true" focusable="false"><rect class="fig-field" width="400" height="500" fill="url(#st-thin)"/>${rack(
    96, 32, 208, 436, [16, 16, 40, 16, -16, 16, 24, 16, 16, -24, 40, 16, 16],
  )}<rect class="fig-accent" x="270" y="104" width="10" height="10"/></svg>`;
}

/** Le sas vers la salle 3D : deux vantaux qui s'écartent au survol (viewBox 400×500). */
export function sasFigure(): string {
  return `<svg class="fig-svg fig-sas" viewBox="0 0 400 500" aria-hidden="true" focusable="false"><rect class="fig-field" width="400" height="500" fill="url(#st-thin)"/>${thick(
    r(48, 24, 304, 452),
  )}${cut(r(64, 40, 272, 436))}<g class="leaf leaf-l">${thick(r(72, 48, 124, 428))}${cut(r(86, 76, 96, 120))}</g><g class="leaf leaf-r">${thick(
    r(204, 48, 124, 428),
  )}${cut(r(218, 76, 96, 120))}</g><rect class="fig-accent" x="364" y="236" width="10" height="28"/></svg>`;
}
