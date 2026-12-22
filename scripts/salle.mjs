// La salle 3D pilotée à la main, pour la photographier et la filmer (salle-images.mjs, salle-film.mjs).
// L'horloge avance d'un pas fixe : le résultat ne dépend pas de la vitesse de la machine.
import { chromium } from 'playwright-core';
import { launchOptions, serve } from './serve.mjs';

/** Les vues de l'accueil : largeur, hauteur, caméra [position, cible, angle], robot [x, z, orientation]. */
export const ACCUEIL = {
  accueil: { w: 2016, h: 960, cam: [0, 10.2, 14.4, 0, 0.2, 0.3, 40], robot: [-3.5, 4.2, 0.35] },
  'accueil-portrait': { w: 1120, h: 1400, cam: [0, 13.2, 16.4, 0, 0, 0.6, 44], robot: [-1.6, 5.95, 0.3] },
};

export async function openSalle(port) {
  const { url, close } = await serve(port);
  const browser = await chromium.launch(launchOptions());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => console.log('erreur :', e.message));
  await page.goto(url + '3d/');
  await page.waitForFunction(() => window.__xp?.introOn, null, { timeout: 90000 });
  await page.evaluate(() => {
    const x = window.__xp;
    x.renderer.setAnimationLoop(null);
    x.post.measure = () => {};
    x.post.finish.uniforms.uGrain.value = 0; // le grain double le poids des images
    x.draw = x.post.render.bind(x.post);
    x.post.render = () => {};
    let now = performance.now();
    x.run = (s, step = 50) => {
      for (let k = 0; k < Math.round((s * 1000) / step); k++) x.tick((now += step));
    };
    x.introT = 99;
    x.run(4);
    x.aim = ([px, py, pz, lx, ly, lz, fov], aspect) => {
      const c = x.rig.camera;
      c.fov = fov;
      c.aspect = aspect;
      c.updateProjectionMatrix();
      c.position.set(px, py, pz);
      c.lookAt(lx, ly, lz);
      c.updateMatrixWorld(true);
    };
    x.place = ([rx, rz, ry]) => {
      x.robot.group.position.set(rx, x.robot.group.position.y, rz);
      x.robot.group.rotation.y = ry;
    };
    x.photo = (w, h, cam, type = 'image/webp', q = 0.76) => {
      x.post.setSize(w, h);
      x.aim(cam, w / h);
      x.draw(0, x.decorTime);
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      cv.getContext('2d').drawImage(x.canvas, 0, 0, w, h);
      return cv.toDataURL(type, q);
    };
  });
  return { page, close: async () => (await browser.close(), close()) };
}

export const bytes = (data) => Buffer.from(data.split(',')[1], 'base64');
