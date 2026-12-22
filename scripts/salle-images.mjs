// Photographie la salle 3D pour la page 2D → public/salle/*.webp (à relancer quand la salle ou les projets changent).
//  - accueil.webp / accueil-portrait.webp : la salle vue de l'entrée, derrière le nom
//  - sas.webp : ce qu'on voit derrière la porte
//  - baie-<id>.webp : la baie du projet, détourée ; photo-<id>.webp : la même, ouverte, dans la salle
// Usage : npm run build && node scripts/salle-images.mjs && npm run build   (Edge ou Chrome installé requis)
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launchOptions, serve } from './serve.mjs';

const out = resolve(import.meta.dirname, '../public/salle');
mkdirSync(out, { recursive: true });

const { url, close } = await serve(4326);
const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => console.log('erreur :', e.message));
await page.goto(url + '3d/');
await page.waitForFunction(() => window.__xp?.introOn, null, { timeout: 90000 });

// on pilote l'horloge à la main : l'image ne dépend pas de la vitesse de la machine
const ids = await page.evaluate(() => {
  const x = window.__xp;
  x.renderer.setAnimationLoop(null);
  x.post.measure = () => {};
  x.post.finish.uniforms.uGrain.value = 0; // le grain double le poids des images
  const render = x.post.render.bind(x.post);
  x.post.render = () => {};
  let now = performance.now();
  x.run = (s) => {
    for (let k = 0; k < s * 20; k++) x.tick((now += 50));
  };
  x.introT = 99;
  x.run(4);
  x.aim = (w, h, [px, py, pz, lx, ly, lz, fov]) => {
    x.post.setSize(w, h);
    const c = x.rig.camera;
    c.fov = fov;
    c.aspect = w / h;
    c.updateProjectionMatrix();
    c.position.set(px, py, pz);
    c.lookAt(lx, ly, lz);
    c.updateMatrixWorld(true);
  };
  // rendu à la taille du canvas, réduit à `w` px, en WebP
  x.webp = (source, w, h, q) => {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(source, 0, 0, w, h);
    return cv.toDataURL('image/webp', q);
  };
  x.photo = (w, h, cam, q = 0.76) => {
    x.aim(w, h, cam);
    render(0, x.decorTime);
    return x.webp(x.canvas, w, h, q);
  };
  return x.items.filter((i) => i.kind === 'project' && i.project.status !== 'slot').map((i) => i.id);
});

const save = (name, data) => {
  const buf = Buffer.from(data.split(',')[1], 'base64');
  writeFileSync(resolve(out, `${name}.webp`), buf);
  console.log(`${(buf.length / 1024).toFixed(0).padStart(5)} Ko  ${name}.webp`);
};

// ── vues d'ensemble ──
const VIEWS = [
  ['accueil', 1920, 1200, [0, 4.6, 14.3, 0, 0.75, 1.6, 41], [3.5, 4.6, -0.3]],
  ['accueil-portrait', 800, 1732, [0, 7.4, 17.4, 0, 0.9, 1.2, 41], [1.35, 4.7, -0.3]],
  ['sas', 1600, 900, [-0.6, 4.4, 8.2, -6.4, 0.9, 0.4, 44], [-4.6, 3.4, 0.9]],
];
for (const [name, w, h, cam, robot] of VIEWS) {
  save(name, await page.evaluate(([w, h, cam, [rx, rz, ry]]) => {
    const x = window.__xp;
    x.robot.position.set(rx, 0, rz);
    x.robot.group.position.set(rx, x.robot.group.position.y, rz);
    x.robot.group.rotation.y = ry;
    return x.photo(w, h, cam);
  }, [w, h, cam, robot]));
}

// ── chaque baie ouverte, dans la salle ──
for (const id of ids) {
  save(`photo-${id}`, await page.evaluate((id) => {
    const x = window.__xp;
    const it = x.items.find((i) => i.id === id);
    x.goToId(id);
    x.run(16);
    x.robot.group.visible = false;
    return x.photo(1200, 900, [it.fx + 1.8, 2.3, it.fz + 4.0, it.fx, 1.15, it.fz - 0.6, 34]);
  }, id));
}

// ── chaque baie, détourée : deux rendus (fond noir, fond blanc) donnent la transparence ──
const cut = await page.evaluate((ids) => {
  const x = window.__xp;
  const W = 720;
  const H = 900;
  const Plane = x.floorPlane.constructor;
  const V3 = x.focus.constructor;
  const Color = x.scene.background.constructor;
  x.scene.fog = null;
  x.uniforms.uActiveAmt.value = 0;
  x.scene.traverse((o) => {
    if (o.isHemisphereLight) o.intensity = 2.4;
  });
  x.keyLight.intensity = 3.2;
  x.keyLight.position.set(3, 8, 10);
  const items = ids.map((id) => x.items.find((i) => i.id === id));
  for (const it of items) x.racks.setOpen(it.rackIndex, true);
  for (let i = 0; i < 40; i++) x.racks.update(0.1);
  const { bodies, doorFrames, doorPanels, sleds } = x.racks;
  const keep = new Set([bodies, doorFrames, doorPanels, sleds]);
  x.scene.traverse((o) => {
    if ((o.isMesh || o.isSprite || o.isPoints) && !keep.has(o)) o.visible = false;
  });
  const shot = (bg) => {
    x.scene.background = new Color(bg);
    x.renderer.render(x.scene, x.rig.camera);
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d');
    g.drawImage(x.canvas, 0, 0, W, H);
    return { cv, g, d: g.getImageData(0, 0, W, H) };
  };
  const res = {};
  for (const it of items) {
    x.renderer.clippingPlanes = [
      new Plane(new V3(1, 0, 0), -(it.fx - 0.56)), new Plane(new V3(-1, 0, 0), it.fx + 0.57),
      new Plane(new V3(0, 0, 1), -(it.fz - 0.8)), new Plane(new V3(0, 0, -1), it.fz + 2.2),
    ];
    x.aim(W, H, [it.fx + 1.7, 3.1, it.fz + 5.4, it.fx - 0.18, 1.16, it.fz + 0.2, 27]);
    const black = shot('#000000').d.data;
    const white = shot('#ffffff');
    const o = white.d.data;
    for (let i = 0; i < o.length; i += 4) {
      const a = 255 - Math.max(0, Math.min(255, Math.max(o[i] - black[i], o[i + 1] - black[i + 1], o[i + 2] - black[i + 2])));
      o[i + 3] = a;
      for (let k = 0; k < 3; k++) o[i + k] = a ? Math.min(255, (black[i + k] * 255) / a) : 0;
    }
    white.g.putImageData(white.d, 0, 0);
    res[it.id] = x.webp(white.cv, 240, 300, 0.82);
  }
  return res;
}, ids);
for (const id of ids) save(`baie-${id}`, cut[id]);

await browser.close();
close();
