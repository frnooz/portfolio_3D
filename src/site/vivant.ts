/**
 * L'accueil vivant : la photo de la salle devient un film en boucle (salle-film.mjs), l'horloge donne l'heure, le bandeau défile,
 * et le robot, détouré, vient voir ce que pointe la souris. Sans souris, il se promène.
 * Pas de Three.js : le sol de la salle et l'image sont reliés par une projection calculée au tournage (vivant.json).
 * Chargé après la page (boot.ts). Si quoi que ce soit manque, la photo reste en place.
 */
import data from './vivant.json';
import { store } from '../shared/env';

const { sheet, ticker, views } = data;
type View = (typeof views)['accueil'];
interface Point {
  x: number;
  z: number;
}

const TAU = Math.PI * 2;
const SPEED = 3.4; // unités par seconde (le robot de la salle 3D : 3,9)
/** Le sol libre, et le bureau à contourner (avec la place du robot autour). */
const FLOOR = { x: 6.2, z0: 0.7, z1: 6.9 };
const DESK = { x: 3, z: 5.9 };
/** Où il s'arrête en promenade : jamais sur le nom. */
const STOPS: Point[] = [
  { x: -3.5, z: 4.2 }, { x: 3.7, z: 4.4 }, { x: -4.6, z: 1.6 }, { x: 4.4, z: 1.4 }, { x: -5.4, z: 3.4 }, { x: 5.2, z: 3.2 },
];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);
/** Écart entre deux angles, ramené entre −π et π. */
const turn = (a: number) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

export function vivant(room: HTMLElement) {
  const scene = room.querySelector<HTMLElement>('.scene')!;
  const portrait = window.matchMedia('(max-aspect-ratio: 1/1)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let view: View = views.accueil;
  let raf = 0;
  let last = 0;
  let paused = store.get('dc01-pause') === 'oui';

  const make = (tag: string, cls: string) => {
    const el = document.createElement(tag);
    el.className = cls;
    el.setAttribute('aria-hidden', 'true');
    return el;
  };
  const film = make('video', 'film') as HTMLVideoElement;
  Object.assign(film, { muted: true, loop: true, playsInline: true, disablePictureInPicture: true, tabIndex: -1 });
  const clock = make('span', 'heure');
  const band = make('span', 'bandeau');
  band.append(document.createElement('span'));
  band.firstElementChild!.textContent = ticker + ticker;
  const glow = make('span', 'bot-sol');
  const bot = make('span', 'bot');
  const skin = new Image();
  skin.src = './salle/robot.webp';
  scene.querySelector('picture')!.append(film); // sous le fondu des bords (picture::after)
  scene.append(clock, band, glow, bot);

  // ── projection ─────────────────────────────────────────
  let W = 1;
  let H = 1;
  let left = 0;
  const shown = { w: 1 };
  /** Un point du sol → sa place dans la scène (px) et sa profondeur. */
  const project = (p: Point) => {
    const [x, y, w] = view.floor.map((r) => r[0] * p.x + r[1] * p.z + r[2]);
    return { x: (x / w) * W, y: (y / w) * H, w };
  };
  /** L'inverse : ce que pointe la souris → un point du sol. */
  const unproject = (px: number, py: number): Point => {
    const [X, Y, D] = view.floor;
    const u = px / W;
    const v = py / H;
    // la salle est vue bien de face : la hauteur dans l'image ne dépend que de z
    const z = (v * D[2] - Y[2]) / (Y[1] - v * D[1]);
    return { x: (u * (D[1] * z + D[2]) - X[1] * z - X[2]) / X[0], z };
  };
  /** Le point du sol libre et visible le plus proche. */
  const free = (p: Point): Point => {
    const z = clamp(p.z, FLOOR.z0, FLOOR.z1);
    const { w } = project({ x: 0, z });
    // moitié de la largeur visible, en unités du sol, moins la place du robot
    const edge = ((shown.w / 2 / W) * w) / view.floor[0][0] - 0.75;
    const x = clamp(p.x, -Math.min(FLOOR.x, edge), Math.min(FLOOR.x, edge));
    if (Math.abs(x) >= DESK.x || z >= DESK.z) return { x, z };
    // dans le bureau : on sort par le côté le plus proche, s'il est à l'écran
    const side = (x < 0 ? -1 : 1) * DESK.x;
    return edge > DESK.x && DESK.x - Math.abs(x) < DESK.z - z ? { x: side, z } : { x, z: DESK.z };
  };

  // ── robot ──────────────────────────────────────────────
  const pos: Point = { x: 0, z: 0 };
  const vel: Point = { x: 0, z: 0 };
  let goal: Point = { x: 0, z: 0 };
  let look: Point | null = null; // ce que pointe la souris
  let heading = 0;
  let seen = -1e9; // dernier mouvement de souris
  let restUntil = 0;
  let hop = 0;
  let blink = 2;
  let lean = 0;

  /** Le bureau est entre les deux : on passe par son coin avant. */
  const next = (): Point => {
    const crosses = pos.z < DESK.z - 0.05 && Math.abs(pos.x) >= DESK.x - 0.05 && (Math.sign(goal.x) !== Math.sign(pos.x) || Math.abs(goal.x) < DESK.x);
    if (crosses) return { x: Math.sign(pos.x) * (DESK.x + 0.1), z: DESK.z + 0.1 };
    const enters = pos.z >= DESK.z - 0.05 && goal.z < DESK.z && Math.sign(goal.x) * pos.x < DESK.x;
    if (enters) return { x: Math.sign(goal.x) * (DESK.x + 0.1), z: DESK.z + 0.1 };
    return goal;
  };

  const step = (dt: number, now: number) => {
    const awake = look && now - seen < 6000;
    if (awake) {
      const at = free(look!);
      // il s'arrête à côté du pointeur, pas dessous
      if (Math.hypot(at.x - goal.x, at.z - goal.z) > 0.5) goal = at;
    } else if (now > restUntil && Math.hypot(goal.x - pos.x, goal.z - pos.z) < 0.3) {
      const spots = STOPS.map(free).filter((s) => Math.hypot(s.x - pos.x, s.z - pos.z) > 1);
      if (spots.length) goal = spots[Math.floor(Math.random() * spots.length)];
      restUntil = now + 5000 + Math.random() * 4000;
    }
    const to = next();
    const dx = to.x - pos.x;
    const dz = to.z - pos.z;
    const d = Math.hypot(dx, dz);
    const speed = to === goal ? Math.min(SPEED, d * 2.6) : SPEED;
    const go = d > (to === goal && awake ? 0.12 : 0.05) ? speed / d : 0;
    const vx = vel.x;
    vel.x = damp(vel.x, dx * go, 6, dt);
    vel.z = damp(vel.z, dz * go, 6, dt);
    pos.x += vel.x * dt;
    pos.z += vel.z * dt;
    lean = damp(lean, clamp(((vel.x - vx) / dt) * 0.9, -9, 9), 8, dt);

    const [cx, , cz] = view.camera;
    const front = Math.atan2(cx - pos.x, cz - pos.z); // face à nous
    const v = Math.hypot(vel.x, vel.z);
    let want = front;
    if (v > 0.35) want = Math.atan2(vel.x, vel.z);
    else if (awake) want = front + clamp(turn(Math.atan2(look!.x - pos.x, look!.z - pos.z) - front), -0.7, 0.7);
    heading += turn(want - heading) * (1 - Math.exp(-7 * dt));
    hop = Math.max(0, hop - dt);
    blink -= dt;
    if (blink < -0.13) blink = 2 + Math.random() * 3.5;
    draw(turn(heading - front), now / 1000);
  };

  const draw = (yaw: number, t: number) => {
    const p = project(pos);
    const flat = view.camera[2] - pos.z;
    const pitch = Math.atan2(view.camera[1] - sheet.center, Math.hypot(pos.x, flat));
    const row = Math.abs((pitch * 180) / Math.PI - sheet.pitches[0]) < Math.abs((pitch * 180) / Math.PI - sheet.pitches[1]) ? 0 : 1;
    const i = Math.round((yaw / TAU) * sheet.yaws);
    const closed = blink < 0 && Math.abs(i) <= sheet.blinks;
    const cell = closed
      ? sheet.pitches.length * sheet.yaws + row * (sheet.blinks * 2 + 1) + i + sheet.blinks
      : row * sheet.yaws + ((i + sheet.yaws) % sheet.yaws);
    const unit = (view.zoom * H) / (p.w - sheet.center * Math.sin(pitch)); // une unité de la salle, en px, à cet endroit
    const size = unit * sheet.world;
    const up = (0.03 * Math.sin(t * 3.1) + Math.sin((1 - hop / 0.62) * Math.PI) * (hop > 0 ? 0.5 : 0)) * Math.cos(pitch) * unit;
    const k = size / 100; // .bot fait 100 px : on ne change que sa transformation
    const cy = p.y - sheet.center * Math.cos(pitch) * unit - up;
    bot.style.transform = `translate3d(${p.x - 50}px,${cy - 50}px,0) scale(${k}) rotate(${lean}deg)`;
    bot.style.backgroundPosition = `${-(cell % sheet.cols) * 100}px ${-Math.floor(cell / sheet.cols) * 100}px`;
    glow.style.transform = `translate3d(${p.x - 50}px,${p.y - 50}px,0) scale(${(unit * 3) / 100},${(unit * 3 * Math.sin(pitch)) / 100})`;
  };

  // ── horloge ────────────────────────────────────────────
  let time = '';
  const tell = () => {
    const now = new Date().toLocaleTimeString('fr-FR');
    if (now !== time) clock.textContent = time = now;
  };

  const measure = () => {
    const r = scene.getBoundingClientRect();
    W = r.width;
    H = r.height;
    left = r.left;
    shown.w = Math.min(room.clientWidth, W);
    // l'écran est vu d'en haut : ses textes sont un peu écrasés (scaleY)
    const fit = ([[x0, y0], [x1, y1]]: number[][], w: number, h: number) => {
      const kx = ((x1 - x0) * W) / w;
      return { x0, x1, y0, y1, kx, squash: ((y1 - y0) * H) / h / kx };
    };
    const c = fit(view.clock, 212, 44);
    clock.style.fontSize = `${44 * c.kx}px`;
    clock.style.transform = `translate(${c.x1 * W}px,${((c.y0 + c.y1) / 2) * H}px) translate(-100%,-50%) scaleY(${c.squash})`;
    const b = fit(view.band, 1024, 56);
    band.style.width = `${(b.x1 - b.x0) * W}px`;
    band.style.fontSize = `${22 * b.kx}px`;
    band.style.transform = `translate(${b.x0 * W}px,${((b.y0 + b.y1) / 2) * H}px) translateY(-50%) scaleY(${b.squash})`;
    goal = free(goal);
  };

  // ── marche, arrêt ──────────────────────────────────────
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (dt <= 0) return;
    step(dt, now);
    tell();
  };
  const run = () => {
    if (raf || paused || calm.matches) return;
    film.play().then(
      () => {
        if (raf || paused || calm.matches) return film.pause();
        scene.classList.add('vit');
        scene.classList.remove('fige');
        last = performance.now();
        raf = requestAnimationFrame(loop);
      },
      () => {}, // lecture refusée (économie d'énergie…) : la photo reste
    );
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    scene.classList.add('fige');
    film.pause();
  };

  /** Installe la vue (paysage ou portrait) : la photo revient le temps de charger le film. */
  const setup = () => {
    stop();
    scene.classList.remove('vit');
    const name = portrait.matches ? 'accueil-portrait' : 'accueil';
    view = views[name];
    [pos.x, pos.z, heading] = view.robot; // là où il est sur la photo
    vel.x = vel.z = 0;
    goal = { ...pos };
    restUntil = performance.now() + 2500;
    measure();
    if (paused || calm.matches) return;
    film.src = `./salle/${name}.mp4`;
    film.addEventListener('canplay', () => skin.decode().then(run, () => {}), { once: true });
  };

  // ce qui bouge tout seul doit pouvoir s'arrêter (WCAG 2.2.2)
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pause';
  const label = () => {
    btn.setAttribute('aria-label', paused ? 'Relancer l’animation' : 'Mettre l’animation en pause');
    btn.dataset.on = String(!paused);
  };
  btn.addEventListener('click', () => {
    paused = !paused;
    store.set('dc01-pause', paused ? 'oui' : 'non');
    label();
    if (paused) stop();
    else if (film.src) run();
    else setup();
  });
  label();
  scene.after(btn);

  room.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    look = unproject(e.clientX - left, e.clientY);
    seen = performance.now();
  });
  room.addEventListener('pointerleave', () => (seen = -1e9));
  for (const tag of scene.querySelectorAll('.tag')) {
    for (const on of ['pointerenter', 'focus']) tag.addEventListener(on, () => (hop ||= 0.62));
  }
  window.addEventListener('resize', measure);
  portrait.addEventListener('change', setup);
  calm.addEventListener('change', () => {
    btn.hidden = calm.matches;
    setup();
  });
  // retour arrière du navigateur : la page revient telle quelle, le film en pause
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted || paused) return;
    stop();
    run();
  });
  setup();
}
