import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../core/math';
import { FONT_DISPLAY, FONT_MONO } from '../core/screen';
import type { Layout } from './layout';
import { boxFromCenter, type Physics } from '../systems/physics';

/**
 * « L'appart » : les deux côtés de la salle, comme chez soi.
 * Au centre le datacenter, sur les côtés du parquet, un canapé, des plantes, des lampes,
 * une guirlande, des étagères, des posters et une fenêtre sur la nuit.
 * Tout est fusionné par matériau : une quinzaine de draw calls pour tout le mobilier.
 */

type Geo = THREE.BufferGeometry;

/** Texture canvas utilitaire. */
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

function radialTex() {
  return canvasTex(64, 64, (g) => {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  });
}

export class Cozy {
  readonly group = new THREE.Group();
  private readonly parts = new Map<THREE.Material, Geo[]>();
  private readonly bulbs: THREE.InstancedMesh;
  private readonly bulbMat: THREE.MeshBasicMaterial;
  private readonly glow = radialTex();
  private t = 0;

  // matériaux partagés
  private readonly M = {
    wood: new THREE.MeshStandardMaterial({ color: '#8a5a36', roughness: 0.7 }),
    woodDark: new THREE.MeshStandardMaterial({ color: '#4e321f', roughness: 0.75 }),
    sofa: new THREE.MeshStandardMaterial({ color: '#56735f', roughness: 0.95 }),
    mustard: new THREE.MeshStandardMaterial({ color: '#d39a2c', roughness: 0.95 }),
    rust: new THREE.MeshStandardMaterial({ color: '#b0533a', roughness: 0.95 }),
    cream: new THREE.MeshStandardMaterial({ color: '#e8dcc4', roughness: 0.9 }),
    black: new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: 0.5, metalness: 0.4 }),
    pot: new THREE.MeshStandardMaterial({ color: '#b8674a', roughness: 0.85, flatShading: true }),
    leaf: new THREE.MeshStandardMaterial({ color: '#3f7d3c', roughness: 0.8, flatShading: true }),
    leaf2: new THREE.MeshStandardMaterial({ color: '#5c9b45', roughness: 0.8, flatShading: true }),
    shade: new THREE.MeshStandardMaterial({
      color: '#f3dfb6',
      roughness: 0.9,
      emissive: '#ffb45c',
      emissiveIntensity: 0.9,
      side: THREE.DoubleSide,
    }),
  };

  constructor(layout: Layout, private readonly physics: Physics) {
    const { minX, maxX, minZ, maxZ } = layout.room;

    this.livingRoom(minX);
    this.musicExtras(minX);
    this.backLeft(minX, minZ);
    this.desk(maxX);
    this.chill(maxX);
    this.window(maxX);
    this.kitchen(maxX);
    this.plants(minX, maxX, maxZ);

    // fusion par matériau
    for (const [mat, geos] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geos)!, mat);
      this.group.add(mesh);
    }

    // guirlande lumineuse le long des deux murs latéraux
    this.bulbMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
    const pts: THREE.Vector3[] = [];
    const wire: Geo[] = [];
    for (const side of [-1, 1]) {
      const x = side * (maxX - 0.12);
      const hooks: number[] = [];
      for (let z = minZ + 0.8; z <= maxZ - 0.4; z += 2.6) hooks.push(z);
      for (let h = 0; h < hooks.length - 1; h++) {
        const z0 = hooks[h];
        const z1 = hooks[h + 1];
        const curve: THREE.Vector3[] = [];
        for (let k = 0; k <= 8; k++) {
          const u = k / 8;
          const y = 3.35 - Math.sin(u * Math.PI) * 0.38;
          const p = new THREE.Vector3(x, y, z0 + (z1 - z0) * u);
          curve.push(p);
          if (k < 8) pts.push(p.clone().add(new THREE.Vector3(0, -0.06, 0)));
        }
        wire.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve), 12, 0.008, 4));
      }
    }
    this.group.add(new THREE.Mesh(mergeGeometries(wire)!, this.M.black));
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 6, 5), this.bulbMat, pts.length);
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    const warm = ['#ffcf7a', '#ffb45c', '#ffe1a8'];
    pts.forEach((p, i) => {
      m.makeTranslation(p.x, p.y, p.z);
      this.bulbs.setMatrixAt(i, m);
      this.bulbs.setColorAt(i, c.set(warm[i % 3]).multiplyScalar(2.4));
    });
    this.bulbs.frustumCulled = false;
    this.group.add(this.bulbs);
    // halo chaud sous la guirlande, sur les murs
    for (const side of [-1, 1]) {
      const wash = this.glowPlane((maxZ - minZ) * 0.95, 1.6, '#ffb45c', 0.1);
      wash.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      wash.position.set(side * (maxX - 0.02), 3.0, (minZ + maxZ) / 2);
      this.group.add(wash);
    }
  }

  private add(mat: THREE.Material, g: Geo) {
    // toutes les géométries fusionnées doivent avoir les mêmes attributs
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const list = this.parts.get(mat) ?? [];
    list.push(g);
    this.parts.set(mat, list);
  }

  private box(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) {
    this.add(mat, new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z));
  }

  private cyl(mat: THREE.Material, rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 12) {
    this.add(mat, new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z));
  }

  private glowPlane(w: number, h: number, color: string, opacity: number) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: this.glow,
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

  private pool(x: number, z: number, size: number, color: string, opacity: number) {
    const p = this.glowPlane(size, size, color, opacity);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, 0.014, z);
    this.group.add(p);
  }

  private textured(w: number, h: number, tex: THREE.Texture, x: number, y: number, z: number, ry: number, lit = true) {
    const mat = lit
      ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })
      : new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    this.group.add(m);
    return m;
  }

  private rug(x: number, z: number, w: number, d: number, round = false) {
    const tex = canvasTex(256, 256, (g) => {
      g.fillStyle = '#d9c7a3';
      g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#b0533a';
      g.lineWidth = 10;
      g.strokeRect(14, 14, 228, 228);
      g.lineWidth = 3;
      g.strokeStyle = '#3f4f45';
      g.strokeRect(30, 30, 196, 196);
      g.fillStyle = '#b0533a';
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 6; j++) {
          if ((i + j) % 2) continue;
          g.save();
          g.translate(48 + i * 32, 48 + j * 32);
          g.rotate(Math.PI / 4);
          g.fillRect(-7, -7, 14, 14);
          g.restore();
        }
      }
      g.fillStyle = 'rgba(0,0,0,0.06)';
      for (let y = 0; y < 256; y += 3) g.fillRect(0, y, 256, 1);
    });
    const geo = round ? new THREE.CircleGeometry(w / 2, 40) : new THREE.PlaneGeometry(w, d);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.012, z);
    m.renderOrder = 1;
    this.group.add(m);
  }

  private poster(x: number, y: number, z: number, ry: number, draw: (g: CanvasRenderingContext2D) => void) {
    const tex = canvasTex(256, 360, draw);
    this.box(this.M.woodDark, 0.82, 1.12, 0.03, x, y, z, ry);
    const nx = Math.sin(ry) * 0.02;
    const nz = Math.cos(ry) * 0.02;
    this.textured(0.74, 1.04, tex, x + nx, y, z + nz, ry);
  }

  private plant(x: number, z: number, h: number, seed: number) {
    const r = rng(seed);
    this.cyl(this.M.pot, 0.22, 0.17, 0.36, x, 0.18, z, 10);
    this.cyl(this.M.woodDark, 0.2, 0.2, 0.02, x, 0.355, z, 10);
    const n = 7 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r();
      const len = h * (0.55 + r() * 0.5);
      const leaf = new THREE.ConeGeometry(0.09, len, 4)
        .scale(1.6, 1, 0.35)
        .translate(0, len / 2, 0)
        .rotateZ(0.35 + r() * 0.35)
        .rotateY(a)
        .translate(x, 0.34, z);
      this.add(i % 2 ? this.M.leaf : this.M.leaf2, leaf);
    }
    this.physics.add(boxFromCenter(x, z, 0.5, 0.5));
  }

  // ── salon : canapé, tapis, table basse, lampadaire, posters ─────────────
  private livingRoom(minX: number) {
    const z = -4.6;
    const L = 2.7;
    const sx = minX + 0.55;
    // canapé dos au mur, face à la salle
    this.box(this.M.sofa, 0.95, 0.42, L, sx, 0.21, z);
    this.box(this.M.sofa, 0.28, 0.62, L, minX + 0.17, 0.62, z);
    for (const s of [-1, 1]) this.box(this.M.sofa, 0.95, 0.58, 0.24, sx, 0.29, z + s * (L / 2 - 0.12));
    for (let k = 0; k < 3; k++) this.box(this.M.sofa, 0.62, 0.14, (L - 0.5) / 3 - 0.04, sx + 0.12, 0.49, z - L / 2 + 0.25 + ((L - 0.5) / 3) * (k + 0.5));
    // coussins + plaid
    this.add(this.M.mustard, new THREE.BoxGeometry(0.14, 0.36, 0.38).rotateZ(-0.25).rotateY(0.2).translate(minX + 0.4, 0.74, z - 0.75));
    this.add(this.M.rust, new THREE.BoxGeometry(0.14, 0.34, 0.36).rotateZ(-0.25).rotateY(-0.15).translate(minX + 0.4, 0.72, z + 0.8));
    this.box(this.M.rust, 0.7, 0.03, 0.6, sx + 0.08, 0.58, z + 0.25);
    this.physics.add(boxFromCenter(sx, z, 1.1, L));

    this.rug(minX + 2.9, z, 3.6, 3.2);
    this.pool(minX + 2.4, z, 5.2, '#ffb45c', 0.2);

    // table basse : plateau bois, livres, mug, petite plante
    const tx = minX + 2.55;
    this.box(this.M.wood, 0.7, 0.05, 1.2, tx, 0.42, z);
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(this.M.woodDark, 0.05, 0.4, 0.05, tx + a * 0.3, 0.2, z + b * 0.55);
    this.box(this.M.rust, 0.22, 0.04, 0.3, tx - 0.1, 0.465, z + 0.25, 0.2);
    this.box(this.M.cream, 0.2, 0.035, 0.28, tx - 0.1, 0.5, z + 0.25, 0.1);
    this.cyl(this.M.mustard, 0.045, 0.04, 0.1, tx + 0.15, 0.5, z - 0.3, 10);
    this.physics.add(boxFromCenter(tx, z, 0.8, 1.3));

    // lampadaire en arc, abat-jour lumineux
    const lx = minX + 0.6;
    const lz = z - 2.0;
    this.cyl(this.M.black, 0.18, 0.2, 0.04, lx, 0.02, lz, 14);
    this.cyl(this.M.black, 0.015, 0.015, 1.7, lx, 0.87, lz, 6);
    this.add(this.M.shade, new THREE.CylinderGeometry(0.16, 0.28, 0.3, 14, 1, true).translate(lx, 1.8, lz));
    this.pool(lx + 0.4, lz, 3.2, '#ffb45c', 0.32);
    const wash = this.glowPlane(2.6, 2.6, '#ffb45c', 0.2);
    wash.rotation.y = Math.PI / 2;
    wash.position.set(minX + 0.02, 1.9, lz);
    this.group.add(wash);
    this.physics.add(boxFromCenter(lx, lz, 0.4, 0.4));

    // posters au-dessus du canapé
    this.poster(minX + 0.02, 2.1, z - 0.6, Math.PI / 2, (g) => {
      g.fillStyle = '#1d2b3a';
      g.fillRect(0, 0, 256, 360);
      g.fillStyle = '#e8dcc4';
      g.beginPath();
      g.moveTo(0, 300);
      g.lineTo(70, 170);
      g.lineTo(110, 220);
      g.lineTo(170, 110);
      g.lineTo(256, 260);
      g.lineTo(256, 360);
      g.lineTo(0, 360);
      g.fill();
      g.fillStyle = '#d39a2c';
      g.beginPath();
      g.arc(196, 70, 26, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#1d2b3a';
      g.font = `800 40px ${FONT_DISPLAY}`;
      g.fillText('GRIMPE', 20, 330);
    });
    this.poster(minX + 0.02, 2.1, z + 0.6, Math.PI / 2, (g) => {
      g.fillStyle = '#b0533a';
      g.fillRect(0, 0, 256, 360);
      g.fillStyle = '#f3e6c8';
      g.font = `800 58px ${FONT_DISPLAY}`;
      g.fillText('LIVE', 20, 80);
      g.font = `600 22px ${FONT_MONO}`;
      g.fillText('samedi · 21h', 22, 116);
      // une Strat stylisée
      g.save();
      g.translate(150, 230);
      g.rotate(-0.5);
      g.fillStyle = '#25b9a8';
      g.beginPath();
      g.ellipse(0, 40, 44, 52, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#d9b27c';
      g.fillRect(-6, -130, 12, 140);
      g.fillRect(-10, -160, 20, 34);
      g.restore();
    });
  }

  // ── coin musique : un petit tapis rond et un poster ─────────────────────
  private musicExtras(minX: number) {
    this.rug(minX + 1.6, 5.1, 2.6, 2.6, true);
    this.poster(minX + 0.02, 2.2, 6.6, Math.PI / 2, (g) => {
      g.fillStyle = '#121212';
      g.fillRect(0, 0, 256, 360);
      g.strokeStyle = '#25b9a8';
      g.lineWidth = 6;
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.moveTo(20, 60 + i * 34);
        for (let x = 20; x <= 236; x += 8) g.lineTo(x, 60 + i * 34 + Math.sin(x * 0.08 + i) * (6 + i * 2));
        g.stroke();
      }
      g.fillStyle = '#f3e6c8';
      g.font = `800 44px ${FONT_DISPLAY}`;
      g.fillText('LOUD', 20, 310);
      g.font = `500 20px ${FONT_MONO}`;
      g.fillText('gain : 11', 22, 340);
    });
  }

  // ── fond gauche : bibliothèque à côté de la raviole ─────────────────────
  private backLeft(minX: number, minZ: number) {
    const x = minX + 4.1;
    const z = minZ + 0.25;
    const W = 1.6;
    const H = 2.2;
    this.box(this.M.wood, W, 0.04, 0.32, x, H, z);
    for (const s of [-1, 1]) this.box(this.M.wood, 0.04, H, 0.32, x + (s * W) / 2, H / 2, z);
    this.box(this.M.woodDark, W, H, 0.02, x, H / 2, z - 0.15);
    const r = rng(7);
    const colors = [this.M.rust, this.M.mustard, this.M.sofa, this.M.cream, this.M.woodDark];
    for (let s = 0; s < 4; s++) {
      const y = 0.06 + s * 0.54;
      this.box(this.M.wood, W, 0.03, 0.3, x, y, z);
      let bx = x - W / 2 + 0.06;
      while (bx < x + W / 2 - 0.12) {
        const bw = 0.04 + r() * 0.05;
        const bh = 0.28 + r() * 0.16;
        if (r() < 0.12) {
          bx += 0.12;
          continue;
        }
        this.box(colors[Math.floor(r() * colors.length)], bw, bh, 0.22, bx + bw / 2, y + 0.015 + bh / 2, z + 0.02);
        bx += bw + 0.008;
      }
    }
    this.physics.add(boxFromCenter(x, z, W + 0.1, 0.5));
  }

  // ── côté droit : bureau, homelab, lampe de bureau ───────────────────────
  private desk(maxX: number) {
    const x = maxX - 0.5;
    const z = -3.4;
    this.box(this.M.wood, 0.85, 0.05, 1.9, x, 0.76, z);
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(this.M.black, 0.04, 0.74, 0.04, x + a * 0.36, 0.37, z + b * 0.88);
    // écran + clavier
    this.box(this.M.black, 0.05, 0.42, 0.72, x + 0.12, 1.12, z + 0.2);
    this.cyl(this.M.black, 0.02, 0.02, 0.2, x + 0.18, 0.88, z + 0.2, 6);
    const screen = canvasTex(256, 150, (g) => {
      g.fillStyle = '#0b1116';
      g.fillRect(0, 0, 256, 150);
      g.font = `500 12px ${FONT_MONO}`;
      const lines = ['$ ssh homelab', 'pve1  up 41d', 'k3s   3/3 nodes', '$ ping gris-poil', '64 bytes: miaou'];
      lines.forEach((l, i) => {
        g.fillStyle = i % 2 ? '#7ef0b5' : '#e7f0eb';
        g.fillText(l, 12, 24 + i * 22);
      });
    });
    this.textured(0.68, 0.38, screen, x + 0.092, 1.12, z + 0.2, -Math.PI / 2, false);
    this.box(this.M.black, 0.16, 0.02, 0.48, x - 0.2, 0.795, z + 0.2);
    // homelab : trois mini-PC empilés, LEDs vertes
    for (let k = 0; k < 3; k++) this.box(this.M.black, 0.2, 0.05, 0.2, x + 0.18, 0.81 + k * 0.055, z - 0.65);
    const led = new THREE.MeshBasicMaterial({ color: new THREE.Color('#3fe08f').multiplyScalar(2.2), toneMapped: false });
    for (let k = 0; k < 3; k++) this.add(led, new THREE.BoxGeometry(0.01, 0.012, 0.012).translate(x + 0.075, 0.81 + k * 0.055, z - 0.6));
    // lampe de bureau
    this.cyl(this.M.black, 0.07, 0.08, 0.02, x + 0.15, 0.79, z + 0.78, 10);
    this.add(this.M.black, new THREE.CylinderGeometry(0.01, 0.01, 0.42, 5).rotateZ(-0.35).translate(x + 0.08, 0.99, z + 0.78));
    this.add(this.M.shade, new THREE.ConeGeometry(0.1, 0.14, 10, 1, true).rotateZ(0.9).translate(x - 0.02, 1.18, z + 0.78));
    this.pool(x - 0.3, z + 0.5, 2.2, '#ffcf7a', 0.32);
    // chaise
    this.box(this.M.black, 0.46, 0.06, 0.46, x - 0.75, 0.46, z + 0.1);
    this.box(this.M.black, 0.06, 0.55, 0.42, x - 0.98, 0.76, z + 0.1);
    this.cyl(this.M.black, 0.025, 0.025, 0.42, x - 0.75, 0.22, z + 0.1, 6);
    this.cyl(this.M.black, 0.24, 0.24, 0.03, x - 0.75, 0.02, z + 0.1, 10);
    this.physics.add(boxFromCenter(x - 0.3, z, 1.5, 2.0));
    // poster au-dessus du bureau
    this.poster(maxX - 0.02, 2.15, z + 0.1, -Math.PI / 2, (g) => {
      g.fillStyle = '#e8dcc4';
      g.fillRect(0, 0, 256, 360);
      g.fillStyle = '#1d2b3a';
      g.font = `800 30px ${FONT_DISPLAY}`;
      ['IL N’Y A', 'PAS DE', 'CLOUD.'].forEach((l, i) => g.fillText(l, 22, 70 + i * 40));
      g.font = `500 18px ${FONT_MONO}`;
      g.fillStyle = '#b0533a';
      ['juste l’ordi', 'de quelqu’un', 'd’autre.'].forEach((l, i) => g.fillText(l, 22, 230 + i * 26));
    });
  }

  // ── côté droit : pouf, tapis rond, étagère ──────────────────────────────
  private chill(maxX: number) {
    this.rug(maxX - 2.8, 0.6, 3.0, 3.0, true);
    this.pool(maxX - 2.8, 0.6, 4.2, '#ffb45c', 0.16);
    // pouf
    const bean = new THREE.SphereGeometry(0.5, 14, 10).scale(1, 0.62, 1);
    const pos = bean.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0) pos.setY(i, pos.getY(i) * 0.35);
    bean.computeVertexNormals();
    this.add(this.M.mustard, bean.translate(maxX - 2.6, 0.3, 1.0));
    this.physics.add(boxFromCenter(maxX - 2.6, 1.0, 0.9, 0.9));
    // étagère murale : plantes + vinyles
    const x = maxX - 0.2;
    for (const y of [1.3, 1.85]) this.box(this.M.wood, 0.28, 0.04, 1.6, x, y, 2.6);
    for (let k = 0; k < 5; k++) this.box(k % 2 ? this.M.rust : this.M.black, 0.26, 0.26, 0.012, x, 1.46, 2.0 + k * 0.03);
    this.cyl(this.M.pot, 0.08, 0.06, 0.14, x, 1.94, 2.2, 8);
    for (let i = 0; i < 5; i++) {
      this.add(this.M.leaf, new THREE.ConeGeometry(0.04, 0.3, 4).rotateZ(Math.PI - 0.4).rotateY(i * 1.3).translate(x, 1.86, 2.2));
    }
    this.cyl(this.M.cream, 0.06, 0.06, 0.2, x, 1.97, 3.1, 8);
  }

  // ── côté droit, près de l'entrée : coin café ────────────────────────────
  private kitchen(maxX: number) {
    const x = maxX - 0.35;
    const z0 = 4.9;
    const L = 2.6;
    // meuble bas + plan de travail
    this.box(this.M.cream, 0.62, 0.86, L, x, 0.43, z0);
    this.box(this.M.wood, 0.68, 0.05, L + 0.06, x, 0.885, z0);
    for (let k = 0; k < 3; k++) this.box(this.M.woodDark, 0.012, 0.018, 0.22, x - 0.315, 0.62, z0 - L / 2 + 0.45 + k * 0.85);
    // machine à café, tasses, corbeille de fruits
    this.box(this.M.black, 0.34, 0.42, 0.3, x + 0.05, 1.12, z0 - 0.8);
    this.box(this.M.black, 0.16, 0.05, 0.22, x - 0.12, 0.94, z0 - 0.8);
    this.cyl(this.M.cream, 0.04, 0.035, 0.08, x - 0.14, 0.95, z0 - 0.8, 10);
    this.cyl(this.M.rust, 0.04, 0.035, 0.08, x - 0.12, 0.95, z0 - 0.45, 10);
    this.cyl(this.M.mustard, 0.04, 0.035, 0.08, x - 0.02, 0.95, z0 - 0.32, 10);
    this.cyl(this.M.woodDark, 0.16, 0.1, 0.07, x - 0.02, 0.945, z0 + 0.35, 12);
    for (const [c, dx, dz] of [[this.M.mustard, -0.05, 0.3], [this.M.rust, 0.04, 0.4], [this.M.leaf2, 0.0, 0.28]] as const) {
      this.add(c, new THREE.SphereGeometry(0.05, 8, 6).translate(x + dx, 1.0, z0 + dz));
    }
    // petit frigo, magnets
    this.box(this.M.cream, 0.62, 1.35, 0.62, x, 0.675, z0 + L / 2 + 0.36);
    this.box(this.M.black, 0.02, 0.4, 0.03, x - 0.315, 0.95, z0 + L / 2 + 0.6);
    for (const [c, yy, zz] of [[this.M.rust, 1.05, 0.25], [this.M.mustard, 0.85, 0.42], [this.M.sofa, 1.18, 0.5]] as const) {
      this.box(c, 0.015, 0.06, 0.06, x - 0.315, yy, z0 + L / 2 + zz);
    }
    // étagère : bocaux
    this.box(this.M.wood, 0.25, 0.04, 1.6, x + 0.18, 1.7, z0 - 0.2);
    for (let k = 0; k < 4; k++) this.cyl(k % 2 ? this.M.cream : this.M.mustard, 0.055, 0.055, 0.16, x + 0.18, 1.8, z0 - 0.75 + k * 0.32, 10);
    // suspension au-dessus
    this.cyl(this.M.black, 0.004, 0.004, 1.2, x - 0.7, 3.0, z0, 4);
    this.add(this.M.shade, new THREE.ConeGeometry(0.2, 0.18, 14, 1, true).translate(x - 0.7, 2.32, z0));
    this.pool(x - 0.7, z0, 2.8, '#ffcf7a', 0.3);
    this.physics.add(boxFromCenter(x, z0 + 0.3, 0.75, L + 0.8));
  }

  // ── une fenêtre sur la nuit (côté droit) ────────────────────────────────
  private window(maxX: number) {
    const z = -8.2;
    const tex = canvasTex(320, 220, (g) => {
      const sky = g.createLinearGradient(0, 0, 0, 220);
      sky.addColorStop(0, '#0b1a33');
      sky.addColorStop(1, '#2b3f5c');
      g.fillStyle = sky;
      g.fillRect(0, 0, 320, 220);
      const r = rng(3);
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 70; i++) g.fillRect(r() * 320, r() * 130, 1.5, 1.5);
      g.fillStyle = '#fff1c9';
      g.beginPath();
      g.arc(250, 50, 18, 0, Math.PI * 2);
      g.fill();
      // falaises et montagnes au loin
      g.fillStyle = '#16233a';
      g.beginPath();
      g.moveTo(0, 220);
      g.lineTo(0, 150);
      g.lineTo(60, 120);
      g.lineTo(90, 128);
      g.lineTo(150, 96);
      g.lineTo(200, 104);
      g.lineTo(230, 100);
      g.lineTo(320, 140);
      g.lineTo(320, 220);
      g.fill();
      g.fillStyle = '#0d1626';
      g.fillRect(0, 175, 320, 45);
      g.fillStyle = '#ffcf7a';
      for (let i = 0; i < 18; i++) g.fillRect(r() * 320, 182 + r() * 30, 2, 2);
    });
    this.textured(2.2, 1.5, tex, maxX - 0.01, 2.0, z, -Math.PI / 2, false);
    // cadre + croisillon + rebord
    this.box(this.M.cream, 0.08, 0.08, 2.36, maxX - 0.04, 2.78, z);
    this.box(this.M.cream, 0.08, 0.08, 2.36, maxX - 0.04, 1.22, z);
    for (const s of [-1, 0, 1]) this.box(this.M.cream, 0.08, 1.6, s === 0 ? 0.05 : 0.08, maxX - 0.04, 2.0, z + s * 1.14);
    this.box(this.M.cream, 0.06, 0.05, 2.2, maxX - 0.04, 2.0, z);
    this.box(this.M.wood, 0.3, 0.05, 2.5, maxX - 0.14, 1.17, z);
    this.cyl(this.M.pot, 0.09, 0.07, 0.16, maxX - 0.15, 1.27, z - 0.7, 8);
    for (let i = 0; i < 6; i++) this.add(this.M.leaf2, new THREE.ConeGeometry(0.04, 0.28, 4).rotateZ(0.3).rotateY(i).translate(maxX - 0.15, 1.45, z - 0.7));
    const moon = this.glowPlane(3.0, 2.4, '#9fc0ff', 0.12);
    moon.rotation.y = -Math.PI / 2;
    moon.position.set(maxX - 0.03, 2.0, z);
    this.group.add(moon);
  }

  // ── plantes : coins, entrée, bords de l'appart ──────────────────────────
  private plants(minX: number, maxX: number, maxZ: number) {
    this.plant(minX + 0.5, -7.6, 1.2, 1);
    this.plant(minX + 0.45, maxZ - 0.6, 1.0, 2);
    this.plant(maxX - 0.5, maxZ - 0.6, 1.3, 3);
    this.plant(maxX - 0.5, 3.1, 0.9, 4);
    this.plant(maxX - 0.55, -6.4, 1.1, 5);
    this.plant(minX + 5.3, -11.7, 0.9, 6);
  }

  update(dt: number) {
    this.t += dt;
    // guirlande : scintillement très doux
    this.bulbMat.color.setScalar(0.92 + Math.sin(this.t * 1.3) * 0.08);
  }
}
