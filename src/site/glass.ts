/**
 * Liquid glass — le verre des commandes flottantes (en-tête, boutons, barre de fiche, toast, loupe).
 *
 * Ce qui fait l'effet « liquide », c'est la réfraction des bords : chaque élément `[data-glass]`
 * reçoit une carte de déplacement calculée à sa taille (distance signée au bord d'un rectangle
 * arrondi), appliquée au fond par un filtre SVG `feDisplacementMap` via `backdrop-filter`.
 * Le contenu derrière se courbe sur le pourtour, comme à travers une lentille.
 *
 * `backdrop-filter: url(#…)` n'existe que dans Chromium : ailleurs, le CSS garde un verre
 * dépoli simple (flou + saturation). Rien de tout cela n'est nécessaire pour lire la page.
 */
const SVGNS = 'http://www.w3.org/2000/svg';

type Mode = 'bezel' | 'lens';

interface GlassOpts {
  /** Largeur du biseau qui réfracte (px). */
  bezel: number;
  /** Force du déplacement (px). */
  scale: number;
  mode: Mode;
}

function chromium(): boolean {
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands;
  return !!brands?.some((b) => /Chromium/i.test(b.brand));
}

/** Distance signée au bord d'un rectangle arrondi centré (négative à l'intérieur). */
function sdf(px: number, py: number, hw: number, hh: number, r: number): number {
  const qx = Math.abs(px) - (hw - r);
  const qy = Math.abs(py) - (hh - r);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

/** Carte de déplacement (R = x, G = y, 128 = immobile), en data URL. */
function displacementMap(w: number, h: number, radius: number, o: GlassOpts): string {
  const cw = Math.max(2, Math.min(w, 1400));
  const ch = Math.max(2, Math.min(h, 600));
  const sx = w / cw;
  const sy = h / ch;
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const g = c.getContext('2d')!;
  const img = g.createImageData(cw, ch);
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(radius, hw, hh);
  for (let j = 0; j < ch; j++) {
    for (let i = 0; i < cw; i++) {
      const x = (i + 0.5) * sx - hw;
      const y = (j + 0.5) * sy - hh;
      let dx = 0;
      let dy = 0;
      if (o.mode === 'lens') {
        // loupe : tout l'intérieur grossit, les bords se tordent fort
        const R = Math.min(hw, hh);
        const k = Math.min(1, Math.hypot(x, y) / R);
        const f = 0.55 + 0.45 * k ** 4;
        dx = (-x / R) * f;
        dy = (-y / R) * f;
      } else {
        const d = -sdf(x, y, hw, hh, r); // profondeur depuis le bord (positive dedans)
        if (d >= 0 && d < o.bezel) {
          const t = 1 - d / o.bezel;
          const s = t * t * (3 - 2 * t); // courbe douce, comme une bille de verre
          const e = 0.75;
          const nx = sdf(x + e, y, hw, hh, r) - sdf(x - e, y, hw, hh, r);
          const ny = sdf(x, y + e, hw, hh, r) - sdf(x, y - e, hw, hh, r);
          const len = Math.hypot(nx, ny) || 1;
          dx = (-nx / len) * s;
          dy = (-ny / len) * s;
        }
      }
      const p = (j * cw + i) * 4;
      img.data[p] = 128 + Math.round(dx * 127);
      img.data[p + 1] = 128 + Math.round(dy * 127);
      img.data[p + 2] = 128;
      img.data[p + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}

export function initGlass(): void {
  const els = [...document.querySelectorAll<HTMLElement>('[data-glass]')];
  if (!els.length || !chromium()) return;
  if (window.matchMedia('(prefers-reduced-transparency: reduce)').matches) return;
  document.documentElement.classList.add('lg-refract');

  const host = document.createElementNS(SVGNS, 'svg');
  host.setAttribute('aria-hidden', 'true');
  host.setAttribute('focusable', 'false');
  host.setAttribute('width', '0');
  host.setAttribute('height', '0');
  host.style.position = 'absolute';
  host.style.pointerEvents = 'none';
  const defs = document.createElementNS(SVGNS, 'defs');
  host.append(defs);
  document.body.append(host);

  let n = 0;
  const build = (el: HTMLElement) => {
    const w = Math.round(el.offsetWidth);
    const h = Math.round(el.offsetHeight);
    if (w < 4 || h < 4) return;
    const key = `${w}x${h}`;
    if (el.dataset.glassKey === key) return;
    el.dataset.glassKey = key;
    const mode = (el.dataset.glass === 'lens' ? 'lens' : 'bezel') as Mode;
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const o: GlassOpts = {
      mode,
      bezel: Number(el.dataset.glassBezel) || Math.min(h * 0.5, 28),
      scale: Number(el.dataset.glassScale) || (mode === 'lens' ? 70 : 36),
    };
    const id = el.dataset.glassId || `lg-${n++}`;
    el.dataset.glassId = id;
    defs.querySelector(`#${id}`)?.remove();
    const f = document.createElementNS(SVGNS, 'filter');
    f.id = id;
    f.setAttribute('x', '0');
    f.setAttribute('y', '0');
    f.setAttribute('width', String(w));
    f.setAttribute('height', String(h));
    f.setAttribute('filterUnits', 'userSpaceOnUse');
    f.setAttribute('color-interpolation-filters', 'sRGB');
    const im = document.createElementNS(SVGNS, 'feImage');
    im.setAttribute('href', displacementMap(w, h, radius, o));
    im.setAttribute('x', '0');
    im.setAttribute('y', '0');
    im.setAttribute('width', String(w));
    im.setAttribute('height', String(h));
    im.setAttribute('preserveAspectRatio', 'none');
    im.setAttribute('result', 'map');
    const dm = document.createElementNS(SVGNS, 'feDisplacementMap');
    dm.setAttribute('in', 'SourceGraphic');
    dm.setAttribute('in2', 'map');
    dm.setAttribute('scale', String(o.scale));
    dm.setAttribute('xChannelSelector', 'R');
    dm.setAttribute('yChannelSelector', 'G');
    f.append(im, dm);
    defs.append(f);
    el.style.setProperty('--lg-filter', `url(#${id})`);
  };

  let pending = new Set<HTMLElement>();
  let raf = 0;
  const ro = new ResizeObserver((entries) => {
    for (const e of entries) pending.add(e.target as HTMLElement);
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const todo = pending;
      pending = new Set();
      todo.forEach(build);
    });
  });
  els.forEach((el) => ro.observe(el));

  // éléments ajoutés plus tard (la fiche projet est créée par le script)
  new MutationObserver((muts) => {
    for (const m of muts)
      m.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        const found = node.matches('[data-glass]') ? [node] : [...node.querySelectorAll<HTMLElement>('[data-glass]')];
        found.forEach((el) => ro.observe(el));
      });
  }).observe(document.body, { childList: true, subtree: true });

  // la loupe suit le pointeur sur la figure d'ouverture
  const lens = document.querySelector<HTMLElement>('.lens');
  const area = lens?.parentElement;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (lens && area && fine && !still) {
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let loop = 0;
    const tick = () => {
      // un peu de retard, comme une goutte qui suit le doigt
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      lens.style.transform = `translate(${x}px, ${y}px)`;
      loop = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    area.addEventListener('pointerenter', (e) => {
      const r = area.getBoundingClientRect();
      x = tx = e.clientX - r.left - lens.offsetWidth / 2;
      y = ty = e.clientY - r.top - lens.offsetHeight / 2;
      lens.style.transform = `translate(${x}px, ${y}px)`;
      lens.classList.add('on');
    });
    area.addEventListener('pointermove', (e) => {
      const r = area.getBoundingClientRect();
      tx = e.clientX - r.left - lens.offsetWidth / 2;
      ty = e.clientY - r.top - lens.offsetHeight / 2;
      if (!loop) loop = requestAnimationFrame(tick);
    });
    area.addEventListener('pointerleave', () => lens.classList.toggle('on', false));
  }
}
