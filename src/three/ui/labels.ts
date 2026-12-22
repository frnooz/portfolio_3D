import * as THREE from 'three';
import type { Item } from '../world/layout';
import { RACK } from '../world/layout';

interface Entry {
  item: Item;
  el: HTMLElement;
  pos: THREE.Vector3;
  /** Tailles à l'écran : avec le nom, puis avec le code seul. Mesurées une fois par format d'écran. */
  full: [number, number];
  short: [number, number];
  x: number;
  y: number;
  d: number;
  mode: 'full' | 'short' | 'off';
}

const GAP = 2;

/**
 * Étiquettes flottantes au-dessus des baies (purement visuelles, aria-hidden).
 * Le nom s'affiche dès qu'il y a la place, sans survol : la plus proche du robot passe d'abord,
 * puis les autres se réduisent à leur code, ou s'effacent, si elles la recouvrent.
 */
export class Labels {
  private readonly entries: Entry[] = [];
  private readonly v = new THREE.Vector3();
  private measured = '';
  private hover: string | null = null;

  constructor(items: Item[], container: HTMLElement) {
    for (const item of items) {
      const el = document.createElement('div');
      el.className = `rack-label rack-label--${item.kind}`;
      el.dataset.status = item.project?.status ?? item.kind;
      el.innerHTML = `<span class="rl-code"></span><span class="rl-name"></span>`;
      el.querySelector('.rl-code')!.textContent = item.code;
      el.querySelector('.rl-name')!.textContent = item.label;
      container.appendChild(el);
      const y = item.labelY ?? (item.kind === 'about' ? 3.75 : item.kind === 'cv' ? 2.55 : RACK.h + 0.38);
      this.entries.push({
        item, el, pos: new THREE.Vector3(item.fx, y, item.fz),
        full: [0, 0], short: [0, 0], x: 0, y: 0, d: 0, mode: 'full',
      });
    }
  }

  markVisited(id: string) {
    this.entries.find((e) => e.item.id === id)?.el.classList.add('is-visited');
    this.measured = ''; // la coche change la largeur
  }

  /** Étiquette de l'objet survolé : toujours entière, devant les autres. */
  setHover(id: string | null) {
    if (id === this.hover) return;
    this.hover = id;
    for (const e of this.entries) e.el.classList.toggle('is-hover', e.item.id === id);
  }

  private measure(w: number, h: number) {
    const key = `${w}x${h}`;
    if (key === this.measured) return;
    this.measured = key;
    for (const e of this.entries) {
      e.el.classList.remove('is-far');
      e.full = [e.el.offsetWidth, e.el.offsetHeight];
      e.el.classList.add('is-far');
      e.short = [e.el.offsetWidth, e.el.offsetHeight];
      e.el.classList.toggle('is-far', e.mode !== 'full');
    }
  }

  update(camera: THREE.Camera, robot: THREE.Vector3, activeId: string | null, w: number, h: number, power: number) {
    this.measure(w, h);
    const shown: Entry[] = [];
    for (const e of this.entries) {
      this.v.copy(e.pos).project(camera);
      e.x = (this.v.x * 0.5 + 0.5) * w;
      e.y = (-this.v.y * 0.5 + 0.5) * h;
      e.d = e.item.id === this.hover ? -1 : Math.hypot(robot.x - e.item.x, robot.z - e.item.z);
      const off = this.v.z > 1 || e.item.id === activeId || e.x < -60 || e.x > w + 60 || e.y < 0 || e.y > h + 60;
      if (off) e.mode = 'off';
      else shown.push(e);
    }
    shown.sort((a, b) => a.d - b.d);

    // placement glouton : on garde le nom tant qu'il ne recouvre pas une étiquette déjà posée
    const placed: number[][] = [];
    const box = (e: Entry, [bw, bh]: [number, number]) => [e.x - bw / 2 - GAP, e.y - bh - GAP, e.x + bw / 2 + GAP, e.y + GAP];
    const clear = (r: number[]) => placed.every((q) => r[2] < q[0] || r[0] > q[2] || r[3] < q[1] || r[1] > q[3]);
    for (const e of shown) {
      const full = box(e, e.full);
      const short = box(e, e.short);
      e.mode = clear(full) ? 'full' : clear(short) ? 'short' : 'off';
      if (e.mode !== 'off') placed.push(e.mode === 'full' ? full : short);
    }

    for (const e of this.entries) {
      const near = Math.max(0, Math.min(1, 1.2 - e.d / 9));
      e.el.style.opacity = e.mode === 'off' ? '0' : ((0.8 + near * 0.2) * power).toFixed(2);
      if (e.mode !== 'off') e.el.classList.toggle('is-far', e.mode === 'short');
      e.el.style.transform = `translate3d(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }
}
