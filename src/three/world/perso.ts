import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { PersoId } from '../../data/perso';
import { damp, rng } from '../core/math';
import { FONT_DISPLAY, FONT_MONO, PAINT, textTexture } from '../core/screen';
import type { Layout } from './layout';
import { boxFromCenter, type Physics } from '../systems/physics';

/**
 * Coin perso, le long des murs : tout est généré en code (low-poly), aucun modèle à télécharger.
 *  - Saint Jean : une raviole géante en trophée, qui tourne sur son socle et fume
 *  - escalade : un pan de bloc en dévers, prises de couleur, crash pad
 *  - guitare : Strat vert turquoise sur son pied, ampli et pedalboard
 *  - Gris Poil : le chat, endormi sur le toit d'une baie de l'allée chaude
 */

function radial(inner: string, outer: string, size = 64): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, inner);
  grd.addColorStop(1, outer);
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

/** Flaque de lumière au sol + halo sur le mur : un faux éclairage d'appoint, quasi gratuit. */
function glowPlane(w: number, h: number, color: string, opacity: number): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      map: radial('rgba(255,255,255,1)', 'rgba(255,255,255,0)'),
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  m.renderOrder = 3;
  return m;
}

function sprite(tex: THREE.Texture, color: string, size: number, additive = true): THREE.Sprite {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      color,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    }),
  );
  s.scale.setScalar(size);
  return s;
}

export class Perso {
  readonly group = new THREE.Group();
  private readonly pick = new Map<THREE.Object3D, PersoId>();

  // raviole
  private readonly ravioli = new THREE.Group();
  private readonly steam: { s: THREE.Sprite; seed: number }[] = [];
  // escalade
  private readonly holdMat: THREE.MeshStandardMaterial;
  // guitare
  private readonly ampLeds: THREE.MeshBasicMaterial;
  private readonly grill: THREE.Mesh;
  // chat
  private readonly cat = new THREE.Group();
  private readonly catBody: THREE.Mesh;
  private readonly catHead = new THREE.Group();
  private readonly catTail = new THREE.Group();
  private readonly catFace: CanvasRenderingContext2D;
  private readonly catFaceTex: THREE.CanvasTexture;
  private catFaceKey = '';
  private readonly zzz: { s: THREE.Sprite; seed: number }[] = [];
  private awake = 0;
  private awakeTarget = 0;
  private stretch = 0;
  private readonly tmp = new THREE.Vector3();

  private t = 0;

  constructor(layout: Layout, physics: Physics) {
    this.buildRavioli(layout, physics);
    this.holdMat = this.buildClimbing(layout, physics);
    const amp = this.buildMusic(layout, physics);
    this.ampLeds = amp.leds;
    this.grill = amp.grill;
    const cat = this.buildCat(layout, physics);
    this.catBody = cat.body;
    this.catFace = cat.face;
    this.catFaceTex = cat.faceTex;

    // marquage au sol, côté entrée : le ton est donné
    const tex = textTexture(
      [
        { text: 'ZONE PERSO', font: `expanded 800 96px ${FONT_DISPLAY}`, color: PAINT, y: 60, x: 8 },
        { text: 'hors SLA · ne pas redémarrer', font: `expanded 700 44px ${FONT_DISPLAY}`, color: PAINT, y: 142, x: 12 },
      ],
      1024,
      176,
    );
    const paint = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.414),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    paint.rotation.x = -Math.PI / 2;
    paint.position.set(layout.room.minX + 1.9, 0.006, layout.room.maxZ - 0.75);
    paint.renderOrder = 1;
    this.group.add(paint);
  }

  private tag(obj: THREE.Object3D, id: PersoId) {
    obj.traverse((o) => {
      if (o instanceof THREE.Mesh) this.pick.set(o, id);
    });
  }

  /** Identifiant de l'objet perso visé par un rayon (clic / tap), sinon null. */
  pickId(obj: THREE.Object3D): PersoId | null {
    return this.pick.get(obj) ?? null;
  }

  // ── Saint Jean : la raviole trophée ─────────────────────────────────────
  private buildRavioli(layout: Layout, physics: Physics) {
    const { x, z } = layout.perso['saint-jean'];
    const root = new THREE.Group();
    root.position.set(x, 0, z);

    const metal = new THREE.MeshStandardMaterial({ color: '#4a525a', roughness: 0.45, metalness: 0.4, flatShading: true });
    const gold = new THREE.MeshStandardMaterial({ color: '#caa14a', roughness: 0.3, metalness: 0.9 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.18, 10), metal);
    base.position.y = 0.09;
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.78, 10), metal);
    column.position.y = 0.57;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.5, 0.08, 10), gold);
    top.position.y = 1.0;
    root.add(base, column, top);

    // plaque gravée, face au visiteur
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.24),
      new THREE.MeshStandardMaterial({
        map: textTexture(
          [
            { text: 'SAINT JEAN', font: `800 62px ${FONT_DISPLAY}`, color: '#2a2008', y: 46, x: 256, align: 'center' },
            { text: 'raviole · format serveur', font: `500 30px ${FONT_MONO}`, color: '#3a2d0c', y: 104, x: 256, align: 'center' },
          ],
          512,
          140,
        ),
        color: '#e7c66f',
        roughness: 0.35,
        metalness: 0.6,
      }),
    );
    plate.position.set(0, 0.6, 0.47);
    plate.rotation.x = -0.12;
    root.add(plate);

    // la raviole : un coussin de pâte, bords festonnés
    const dough = new THREE.MeshStandardMaterial({
      color: '#f0d798',
      roughness: 0.75,
      flatShading: true,
      emissive: '#3a2a08',
      emissiveIntensity: 0.25,
    });
    const S = 0.56;
    const pillow = new THREE.BoxGeometry(S * 2, 0.34, S * 2, 10, 3, 10);
    const pos = pillow.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const nx = pos.getX(i) / S;
      const nz = pos.getZ(i) / S;
      const bulge = Math.max(0, (1 - nx ** 4) * (1 - nz ** 4));
      pos.setY(i, pos.getY(i) * (0.18 + 0.82 * bulge));
    }
    pillow.computeVertexNormals();
    const body = new THREE.Mesh(pillow, dough);
    // bord pincé : de petites dents tout autour
    const teeth: THREE.BufferGeometry[] = [];
    const n = 9;
    for (let side = 0; side < 4; side++) {
      for (let k = 0; k < n; k++) {
        const u = -S + ((k + 0.5) / n) * S * 2;
        const tooth = new THREE.BoxGeometry(0.11, 0.035, 0.12);
        tooth.rotateY(Math.PI / 4);
        const [tx, tz] = side === 0 ? [u, S + 0.04] : side === 1 ? [u, -S - 0.04] : side === 2 ? [S + 0.04, u] : [-S - 0.04, u];
        tooth.translate(tx, 0, tz);
        teeth.push(tooth);
      }
    }
    const rim = new THREE.Mesh(mergeGeometries(teeth)!, dough);
    this.ravioli.add(body, rim);
    // une deuxième raviole, plus petite, posée en biais : elles vont par plaques
    const small = this.ravioli.clone();
    small.scale.setScalar(0.42);
    small.position.set(0.5, -0.12, 0.35);
    small.rotation.set(0.25, 0.6, -0.15);
    this.ravioli.add(small);
    this.ravioli.position.y = 1.55;
    this.ravioli.rotation.x = 0.35;
    root.add(this.ravioli);

    // vapeur
    const puff = radial('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)');
    for (let i = 0; i < 7; i++) {
      const s = sprite(puff, '#fff4dc', 0.5, false);
      (s.material as THREE.SpriteMaterial).opacity = 0;
      root.add(s);
      this.steam.push({ s, seed: i / 7 });
    }

    // éclairage d'appoint chaud
    const pool = glowPlane(3.2, 3.2, '#ffb15c', 0.35);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.01;
    const wash = glowPlane(3.4, 3.6, '#ffb15c', 0.18);
    wash.position.set(0, 1.9, -(z - layout.room.minZ) + 0.02);
    root.add(pool, wash);

    this.group.add(root);
    this.tag(root, 'saint-jean');
    physics.add(boxFromCenter(x, z, 1.5, 1.5));
  }

  // ── escalade : pan de bloc en dévers, contre le mur du fond ────────────
  private buildClimbing(layout: Layout, physics: Physics): THREE.MeshStandardMaterial {
    const { x, z } = layout.perso.escalade;
    const W = 4.6;
    const H = 3.7;
    const root = new THREE.Group();
    root.position.set(x, 0, z);

    // contreplaqué percé d'inserts
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#c9a272';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(120,80,40,0.18)';
    for (let i = 0; i < 40; i++) g.fillRect(0, (i * 37) % 128, 128, 1);
    g.fillStyle = '#5a4026';
    for (let yy = 8; yy < 128; yy += 21) for (let xx = 8; xx < 128; xx += 21) g.fillRect(xx, yy, 3, 3);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(W / 0.9, H / 0.9);
    tex.colorSpace = THREE.SRGBColorSpace;

    const edge = new THREE.MeshStandardMaterial({ color: '#8a6a45', roughness: 0.9 });
    const wall = new THREE.Group();
    wall.rotation.x = 0.2; // dévers : le haut penche vers la salle
    const panel = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.12).translate(0, H / 2, 0), [
      edge,
      edge,
      edge,
      edge,
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }),
      edge,
    ]);
    wall.add(panel);

    // prises : quatre blocs de couleur ; le violet (6C) est celui qui s'allume
    const r = rng(42);
    const holdGeo = new THREE.IcosahedronGeometry(0.1, 0);
    const colors = ['#3fbf6a', '#ffd23f', '#ff5252', '#3a8cff'];
    const others = new THREE.InstancedMesh(holdGeo, new THREE.MeshStandardMaterial({ roughness: 0.7, flatShading: true }), 48);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const col = new THREE.Color();
    for (let i = 0; i < 48; i++) {
      const s = 0.7 + r() * 1.4;
      e.set(r() * 6, r() * 6, r() * 6);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(-W / 2 + 0.3 + r() * (W - 0.6), 0.3 + r() * (H - 0.5), 0.09), q, new THREE.Vector3(s, s, s * 0.7));
      others.setMatrixAt(i, m);
      others.setColorAt(i, col.set(colors[i % colors.length]));
    }
    wall.add(others);
    const violet = new THREE.MeshStandardMaterial({
      color: '#8b5cf6',
      roughness: 0.6,
      flatShading: true,
      emissive: '#8b5cf6',
      emissiveIntensity: 0.15,
    });
    const line = new THREE.InstancedMesh(holdGeo, violet, 9);
    for (let i = 0; i < 9; i++) {
      const s = 1.1 + r() * 0.8;
      e.set(r() * 6, r() * 6, r() * 6);
      q.setFromEuler(e);
      const xx = Math.sin(i * 0.9) * 0.8 - 0.6;
      m.compose(new THREE.Vector3(xx, 0.35 + (i / 8) * (H - 0.6), 0.1), q, new THREE.Vector3(s, s, s * 0.8));
      line.setMatrixAt(i, m);
    }
    wall.add(line);

    // étiquette du bloc
    const topo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.36),
      new THREE.MeshBasicMaterial({
        map: textTexture(
          [
            { text: 'BLOC VIOLET', font: `800 44px ${FONT_DISPLAY}`, color: '#ffffff', y: 40, x: 16 },
            { text: '6C – 7A', font: `600 44px ${FONT_MONO}`, color: '#c9b3ff', y: 100, x: 16 },
          ],
          320,
          140,
        ),
      }),
    );
    topo.position.set(1.7, 0.55, 0.075);
    wall.add(topo);
    root.add(wall);

    // crash pad + sac à magnésie
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.2, 0.3, 1.5).translate(0, 0.15, 1.05),
      new THREE.MeshStandardMaterial({ color: '#244a86', roughness: 0.9 }),
    );
    const seam = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.02, 1.52).translate(0, 0.31, 1.05),
      new THREE.MeshStandardMaterial({ color: '#16305a' }),
    );
    const chalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.08, 0.16, 8).translate(W / 2 - 0.5, 0.38, 1.5),
      new THREE.MeshStandardMaterial({ color: '#d93a3a', roughness: 0.9 }),
    );
    root.add(pad, seam, chalk);

    const wash = glowPlane(6.2, 4.6, '#ffe2b8', 0.16);
    wash.position.set(0, 2.2, 0.5);
    const pool = glowPlane(6.4, 3.6, '#ffe2b8', 0.24);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.012, 1.4);
    root.add(wash, pool);

    this.group.add(root);
    this.tag(root, 'escalade');
    physics.add(boxFromCenter(x, z + 0.35, W, 1.0));
    return violet;
  }

  // ── musique : Strat turquoise, ampli, pedalboard ────────────────────────
  private buildMusic(layout: Layout, physics: Physics) {
    const { x, z } = layout.perso.guitare;
    const root = new THREE.Group();
    root.position.set(x, 0, z);
    root.rotation.y = -0.6; // coin tourné vers la caméra

    // ampli (façade vers la salle, +x)
    const tolex = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.8 });
    const amp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.92, 0.78).translate(-0.3, 0.46, -0.9), tolex);
    const gc = document.createElement('canvas');
    gc.width = 128;
    gc.height = 160;
    const gg = gc.getContext('2d')!;
    gg.fillStyle = '#2a2a26';
    gg.fillRect(0, 0, 128, 160);
    gg.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let i = -160; i < 160; i += 4) {
      gg.beginPath();
      gg.moveTo(i, 0);
      gg.lineTo(i + 160, 160);
      gg.stroke();
    }
    gg.fillStyle = '#d8d3c0';
    gg.font = `italic 700 22px ${FONT_DISPLAY}`;
    gg.textAlign = 'center';
    gg.fillText('DC-01', 64, 144);
    const gtex = new THREE.CanvasTexture(gc);
    gtex.colorSpace = THREE.SRGBColorSpace;
    const grill = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.68), new THREE.MeshStandardMaterial({ map: gtex, roughness: 0.9 }));
    grill.rotation.y = Math.PI / 2;
    grill.position.set(-0.065, 0.4, -0.9);
    // panneau de commandes : potards + voyants
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.14, 0.72).translate(-0.065, 0.83, -0.9),
      new THREE.MeshStandardMaterial({ color: '#c9a44a', roughness: 0.35, metalness: 0.8 }),
    );
    const knobs: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 6; k++) {
      knobs.push(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 8).rotateZ(Math.PI / 2).translate(-0.045, 0.83, -1.18 + k * 0.09));
    }
    const knobMesh = new THREE.Mesh(mergeGeometries(knobs)!, new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.4 }));
    const leds = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3b30').multiplyScalar(1.2), toneMapped: false });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 4), leds);
    led.position.set(-0.05, 0.83, -0.62);
    root.add(amp, grill, panel, knobMesh, led);

    // la Strat : corps en forme, vert turquoise
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.24);
    shape.bezierCurveTo(0.17, -0.24, 0.2, -0.1, 0.15, -0.02);
    shape.bezierCurveTo(0.12, 0.04, 0.13, 0.08, 0.15, 0.14);
    shape.bezierCurveTo(0.16, 0.2, 0.12, 0.24, 0.09, 0.2);
    shape.bezierCurveTo(0.06, 0.15, 0.045, 0.12, 0.03, 0.12);
    shape.lineTo(-0.03, 0.12);
    shape.bezierCurveTo(-0.05, 0.15, -0.08, 0.25, -0.12, 0.26);
    shape.bezierCurveTo(-0.16, 0.26, -0.16, 0.18, -0.14, 0.12);
    shape.bezierCurveTo(-0.12, 0.05, -0.13, 0.02, -0.16, -0.03);
    shape.bezierCurveTo(-0.21, -0.12, -0.16, -0.24, 0, -0.24);
    const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 10 });
    bodyGeo.translate(0, 0, -0.0225);
    const turquoise = new THREE.MeshStandardMaterial({ color: '#25b9a8', roughness: 0.25, metalness: 0.35 });
    const guitar = new THREE.Group();
    const gbody = new THREE.Mesh(bodyGeo, turquoise);
    const guard = new THREE.Mesh(
      new THREE.ShapeGeometry(shape, 10).scale(0.7, 0.72, 1).translate(0.02, 0.0, 0.032),
      new THREE.MeshStandardMaterial({ color: '#f2efe6', roughness: 0.5 }),
    );
    const metalChrome = new THREE.MeshStandardMaterial({ color: '#d0d4d8', roughness: 0.2, metalness: 1 });
    const cream = new THREE.MeshStandardMaterial({ color: '#f4ecd2', roughness: 0.5 });
    const parts: THREE.Mesh[] = [];
    for (let k = 0; k < 3; k++) {
      const pu = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.01), cream);
      pu.position.set(0, 0.06 - k * 0.07, 0.036);
      pu.rotation.z = k === 2 ? -0.15 : 0;
      parts.push(pu);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.012), metalChrome);
    bridge.position.set(0, -0.15, 0.036);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.022), new THREE.MeshStandardMaterial({ color: '#d9b27c', roughness: 0.6 }));
    neck.position.set(0, 0.36, 0.02);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.17, 0.016), new THREE.MeshStandardMaterial({ color: '#d9b27c', roughness: 0.6 }));
    head.position.set(0.012, 0.67, 0.016);
    head.rotation.z = -0.08;
    const tuners: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 6; k++) tuners.push(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 6).rotateX(Math.PI / 2).translate(0.03, 0.6 + k * 0.025, 0.02));
    const tunerMesh = new THREE.Mesh(mergeGeometries(tuners)!, metalChrome);
    guitar.add(gbody, guard, ...parts, bridge, neck, head, tunerMesh);
    guitar.scale.setScalar(1.75);

    const lean = new THREE.Group();
    lean.rotation.x = -0.22; // appuyée contre son pied, vers le mur
    guitar.position.y = 0.34;
    lean.add(guitar);
    const holder = new THREE.Group();
    holder.position.set(0.15, 0, 0.1);
    holder.rotation.y = Math.PI / 2; // façade vers la salle
    holder.add(lean);
    // pied en A
    const stand = new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.5, metalness: 0.5 });
    const legs: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1]) legs.push(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5).rotateZ(s * 0.35).translate(s * 0.09, 0.24, -0.08));
    legs.push(new THREE.CylinderGeometry(0.012, 0.012, 0.8, 5).rotateX(0.2).translate(0, 0.4, -0.16));
    holder.add(new THREE.Mesh(mergeGeometries(legs)!, stand));
    root.add(holder);

    // pedalboard
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.66).translate(0.75, 0.025, 0.65), new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.8 }));
    root.add(board);
    [['#2f9e44', 0.42], ['#1971c2', 0.65], ['#f08c00', 0.88]].forEach(([c, zz]) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.12), new THREE.MeshStandardMaterial({ color: c as string, roughness: 0.4, metalness: 0.3 }));
      p.position.set(0.75, 0.08, zz as number);
      const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 8), metalChrome);
      sw.position.set(0.72, 0.12, zz as number);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 4), leds);
      l.position.set(0.8, 0.115, zz as number);
      root.add(p, sw, l);
    });

    // câble jack : guitare → pédales → ampli
    const cable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.2, 0.32, 0.18),
      new THREE.Vector3(0.45, 0.02, 0.4),
      new THREE.Vector3(0.72, 0.06, 0.4),
      new THREE.Vector3(0.6, 0.02, 1.0),
      new THREE.Vector3(0.1, 0.02, 0.2),
      new THREE.Vector3(-0.05, 0.02, -0.6),
      new THREE.Vector3(-0.07, 0.15, -0.6),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(cable, 60, 0.008, 5), new THREE.MeshStandardMaterial({ color: '#0d0d0d', roughness: 0.6 })));

    const pool = glowPlane(3.8, 4.2, '#5cf0d8', 0.3);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0.9, 0.012, 0.1);
    const wash = glowPlane(3.2, 3.2, '#5cf0d8', 0.12);
    wash.rotation.y = Math.PI / 2;
    wash.position.set(-0.53, 1.5, 0);
    root.add(pool, wash);

    this.group.add(root);
    this.tag(root, 'guitare');
    physics.add(boxFromCenter(x + 0.3, z - 0.1, 1.6, 2.6));
    return { leds, grill };
  }

  // ── Gris Poil : un chat « en pain », tout rond, sur son arbre à chat ────
  private buildCat(layout: Layout, physics: Physics) {
    const { x, z } = layout.perso.chat;
    const fur = new THREE.MeshStandardMaterial({ color: '#8b5a36', roughness: 0.92 });
    const furDark = new THREE.MeshStandardMaterial({ color: '#5e3a22', roughness: 0.92 });
    const furLight = new THREE.MeshStandardMaterial({ color: '#e3c29b', roughness: 0.92 });
    const pink = new THREE.MeshStandardMaterial({ color: '#f0a3a8', roughness: 0.8 });

    // arbre à chat : socle moquette, poteau en sisal, plateau, coussin
    const carpet = new THREE.MeshStandardMaterial({ color: '#c9b79a', roughness: 1 });
    const sisalTex = (() => {
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 64;
      const g = c.getContext('2d')!;
      g.fillStyle = '#b89a6a';
      g.fillRect(0, 0, 16, 64);
      g.fillStyle = '#8f7346';
      for (let y = 0; y < 64; y += 4) g.fillRect(0, y, 16, 1.5);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(4, 6);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.7).translate(0, 0.035, 0), carpet);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 12).translate(0, 0.57, 0), new THREE.MeshStandardMaterial({ map: sisalTex, roughness: 1 }));
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 20).translate(0, 1.1, 0), carpet);
    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.07, 8, 22).rotateX(Math.PI / 2).translate(0, 1.18, 0), new THREE.MeshStandardMaterial({ color: '#c76b5a', roughness: 1 }));
    const cushionIn = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.05, 20).translate(0, 1.16, 0), new THREE.MeshStandardMaterial({ color: '#e0a08f', roughness: 1 }));
    // une balle qui pend au bout d'une ficelle
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.42, 4).translate(0.3, 0.86, 0.12), new THREE.MeshStandardMaterial({ color: '#ddd' }));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8).translate(0.3, 0.63, 0.12), new THREE.MeshStandardMaterial({ color: '#e0457b', roughness: 0.6 }));
    tree.add(base, post, deck, cushion, cushionIn, string, ball);
    this.group.add(tree);
    this.tag(tree, 'chat');
    physics.add(boxFromCenter(x, z, 0.75, 0.75));

    // le chat, sur le coussin, tourné vers la salle (+x) et un peu vers la caméra
    this.cat.position.set(x, 1.19, z);
    this.cat.rotation.y = 0.55; // face à la caméra, un peu tourné vers la salle
    this.cat.scale.setScalar(1.35);
    // corps « en pain »
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 18), fur);
    body.scale.set(1.0, 0.74, 1.28);
    body.position.y = 0.13;
    const saddle = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2.4), furDark);
    saddle.scale.set(0.82, 0.62, 1.1);
    saddle.position.set(0, 0.155, -0.04);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), furLight);
    chest.scale.set(1.0, 0.85, 0.55);
    chest.position.set(0, 0.11, 0.17);
    for (const s of [-1, 1]) {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), furLight);
      paw.scale.set(1, 0.65, 1.3);
      paw.position.set(s * 0.065, 0.03, 0.23);
      this.cat.add(paw);
    }
    this.cat.add(body, saddle, chest);

    // tête : ronde, joues, museau clair, oreilles roses, visage dessiné
    this.catHead.position.set(0, 0.3, 0.19);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 20), fur);
    skull.scale.set(1.12, 0.95, 0.98);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 12), furLight);
    muzzle.scale.set(1.35, 0.85, 0.75);
    muzzle.position.set(0, -0.045, 0.11);
    this.catHead.add(skull, muzzle);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.11, 16), fur);
      ear.position.set(s * 0.085, 0.13, -0.005);
      ear.rotation.z = -s * 0.32;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.075, 12), pink);
      inner.position.set(s * 0.083, 0.124, 0.022);
      inner.rotation.z = -s * 0.32;
      this.catHead.add(ear, inner);
      // moustaches
      for (let k = 0; k < 3; k++) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.13, 3), new THREE.MeshStandardMaterial({ color: '#d8cfc2', roughness: 0.6 }));
        w.rotation.z = Math.PI / 2 + s * (k - 1) * 0.18;
        w.position.set(s * 0.12, -0.04 + (k - 1) * 0.012, 0.135);
        this.catHead.add(w);
      }
    }
    // visage en canvas (yeux, nez, bouche), plaqué devant la tête
    const fc = document.createElement('canvas');
    fc.width = 256;
    fc.height = 160;
    const face = fc.getContext('2d')!;
    const faceTex = new THREE.CanvasTexture(fc);
    faceTex.colorSpace = THREE.SRGBColorSpace;
    const facePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.16),
      new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false }),
    );
    facePlane.position.set(0, 0.0, 0.155);
    facePlane.renderOrder = 4;
    this.catHead.add(facePlane);
    this.cat.add(this.catHead);

    // queue : enroulée devant les pattes, bout plus foncé
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.08, -0.25),
      new THREE.Vector3(0.2, 0.05, -0.18),
      new THREE.Vector3(0.23, 0.04, 0.05),
      new THREE.Vector3(0.12, 0.04, 0.24),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 24, 0.045, 10), fur);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.047, 12, 8), furDark);
    tip.position.copy(tailCurve.getPoint(1));
    this.catTail.add(tail, tip);
    this.cat.add(this.catTail);

    this.group.add(this.cat);
    this.tag(this.cat, 'chat');

    // les « z » du sommeil
    const zc = document.createElement('canvas');
    zc.width = zc.height = 64;
    const zg = zc.getContext('2d')!;
    zg.fillStyle = '#ffffff';
    zg.font = `800 52px ${FONT_DISPLAY}`;
    zg.textAlign = 'center';
    zg.textBaseline = 'middle';
    zg.fillText('z', 32, 34);
    const ztex = new THREE.CanvasTexture(zc);
    for (let i = 0; i < 3; i++) {
      const s = sprite(ztex, '#ffe9c4', 0.16, false);
      this.group.add(s);
      this.zzz.push({ s, seed: i / 3 });
    }

    // sa gamelle, au pied de l'arbre
    const bowlTex = textTexture([{ text: 'GRIS POIL', font: `800 40px ${FONT_DISPLAY}`, color: '#ffffff', y: 32, x: 128, align: 'center' }], 256, 64);
    bowlTex.wrapS = THREE.RepeatWrapping;
    bowlTex.repeat.set(2, 1);
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.12, 0.09, 20, 1, true),
      new THREE.MeshStandardMaterial({ map: bowlTex, color: '#e0457b', roughness: 0.5, side: THREE.DoubleSide }),
    );
    bowl.position.set(x + 0.62, 0.045, z + 0.35);
    const kibble = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.02, 14), new THREE.MeshStandardMaterial({ color: '#8a5a2a', roughness: 0.9, flatShading: true }));
    kibble.position.set(bowl.position.x, 0.07, bowl.position.z);
    this.group.add(bowl, kibble);
    this.tag(bowl, 'chat');

    return { body, face, faceTex };
  }

  /** Visage de Gris Poil : endormi (^ ^), réveillé (grands yeux), ou qui miaule. */
  private drawCatFace(mode: 'sleep' | 'awake' | 'meow', look: number) {
    const key = `${mode}|${look}`;
    if (key === this.catFaceKey) return;
    this.catFaceKey = key;
    const g = this.catFace;
    g.clearRect(0, 0, 256, 160);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const L = 78 + look * 6;
    const R = 178 + look * 6;
    if (mode === 'sleep') {
      g.strokeStyle = '#2a1608';
      g.lineWidth = 9;
      for (const cx of [L, R]) {
        g.beginPath();
        g.arc(cx, 58, 20, Math.PI * 0.15, Math.PI * 0.85);
        g.stroke();
      }
    } else {
      for (const cx of [L, R]) {
        g.fillStyle = '#c8e86a';
        g.beginPath();
        g.ellipse(cx, 62, 24, 28, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#1a1208';
        g.beginPath();
        g.ellipse(cx + look * 3, 64, 9, 22, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(cx - 8, 52, 6, 0, Math.PI * 2);
        g.fill();
      }
    }
    // nez
    g.fillStyle = '#e88a94';
    g.beginPath();
    g.moveTo(116, 98);
    g.lineTo(140, 98);
    g.lineTo(128, 112);
    g.closePath();
    g.fill();
    // bouche
    g.strokeStyle = '#3a2010';
    g.lineWidth = 5;
    if (mode === 'meow') {
      g.fillStyle = '#7a2a30';
      g.beginPath();
      g.ellipse(128, 130, 14, 16, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      g.beginPath();
      g.arc(116, 116, 12, 0.1 * Math.PI, 0.9 * Math.PI);
      g.arc(140, 116, 12, 0.1 * Math.PI, 0.9 * Math.PI);
      g.stroke();
    }
    this.catFaceTex.needsUpdate = true;
  }

  /** Un ping réveille Gris Poil : il s'étire, puis se rendort. */
  ping() {
    this.stretch = 1;
    this.awake = 1;
  }

  update(dt: number, active: PersoId | null, calm = false) {
    if (!calm) this.t += dt; // mode calme : tout ce qui oscille s'arrête, les objets réagissent encore
    const t = this.t;

    // raviole : tourne doucement, flotte, fume plus fort quand on s'approche
    const hot = active === 'saint-jean' ? 1 : 0.35;
    if (!calm) this.ravioli.rotation.y += dt * (active === 'saint-jean' ? 1.4 : 0.35);
    this.ravioli.position.y = 1.55 + Math.sin(t * 1.6) * 0.05;
    for (const p of this.steam) {
      const k = (t * 0.32 + p.seed) % 1;
      p.s.position.set(Math.sin((p.seed + k) * 9) * 0.25, 1.75 + k * 1.3, Math.cos((p.seed + k) * 7) * 0.2);
      p.s.scale.setScalar(0.35 + k * 0.7);
      (p.s.material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * 0.32 * hot;
    }

    // escalade : le bloc violet s'allume quand le robot est au pied du mur
    const climb = active === 'escalade';
    this.holdMat.emissiveIntensity = damp(this.holdMat.emissiveIntensity, climb ? 1.6 + Math.sin(t * 5) * 0.5 : 0.15, 4, dt);

    // ampli : voyant qui respire, grille qui « pousse » au rythme quand on joue
    const play = active === 'guitare';
    this.ampLeds.color.set('#ff3b30').multiplyScalar(play ? 2.6 + Math.sin(t * 12) * 0.8 : 1.1);
    const beat = play ? Math.max(0, Math.sin(t * 9.4)) ** 6 * 0.04 : 0;
    this.grill.scale.set(1, 1 + beat, 1 + beat);

    // Gris Poil
    this.awakeTarget = active === 'chat' ? 1 : 0;
    if (this.stretch > 0) this.stretch = Math.max(0, this.stretch - dt * 0.45);
    this.awake = damp(this.awake, Math.max(this.awakeTarget, this.stretch > 0 ? 1 : 0), 3, dt);
    const breath = 1 + Math.sin(t * (this.awake > 0.5 ? 2.2 : 1.3)) * 0.03;
    const st = calm ? 0 : Math.sin(this.stretch * Math.PI);
    this.catBody.scale.set(1.0, 0.74 * breath + this.awake * 0.04, 1.28 + st * 0.22);
    this.catHead.position.y = 0.3 + this.awake * 0.06 + st * 0.04;
    this.catHead.rotation.z = Math.sin(t * 0.7) * 0.05 * (1 - this.awake) + this.awake * Math.sin(t * 1.1) * 0.12;
    this.catHead.rotation.x = (1 - this.awake) * 0.18;
    this.catTail.rotation.y = Math.sin(t * (1.1 + this.awake * 2.5)) * (0.05 + this.awake * 0.1);
    const meowing = this.stretch > 0.6 || (this.awakeTarget === 1 && this.awake < 0.8);
    this.drawCatFace(this.awake > 0.5 ? (meowing ? 'meow' : 'awake') : 'sleep', this.awake > 0.5 ? Math.round(Math.sin(t * 0.8) * 2) : 0);
    const head = this.catHead.getWorldPosition(this.tmp);
    for (const z of this.zzz) {
      const k = (t * 0.28 + z.seed) % 1;
      z.s.position.set(head.x + 0.12 + k * 0.15, head.y + 0.18 + k * 0.5, head.z + Math.sin(k * 6) * 0.05);
      z.s.scale.setScalar(0.09 + k * 0.13);
      (z.s.material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * (1 - this.awake) * 0.9;
    }
  }
}
