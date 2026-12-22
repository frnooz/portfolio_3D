// Photographie la salle 3D pour la page 2D → public/salle/*.webp (à relancer quand la salle ou les projets changent).
//  - accueil.webp / accueil-portrait.webp : la salle vue de haut ; les étiquettes de l'accueil sont posées dessus (.tag-* dans src/site/site.css)
//  - sas.webp : ce qu'on voit derrière la porte
//  - photo-<id>.webp : la baie du projet, ouverte, dans la salle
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
  ['accueil', 2016, 960, [0, 10.2, 14.4, 0, 0.2, 0.3, 40], [-3.5, 4.2, 0.35]],
  ['accueil-portrait', 1120, 1400, [0, 13.2, 16.4, 0, 0, 0.6, 44], [-1.6, 5.95, 0.3]],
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

await browser.close();
close();
