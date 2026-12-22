// Filme la salle 3D pour l'accueil (à relancer avec salle-images.mjs, quand la salle ou les projets changent) :
//  - public/salle/accueil*.mp4 : le décor en boucle, sans le robot, sans l'heure ni le bandeau
//  - public/salle/robot.webp : le robot détouré, sous toutes ses faces
//  - src/site/vivant.json : la géométrie, et le texte du bandeau, pour tout poser au bon endroit (src/site/vivant.ts)
// Usage : npm run build && npm run film && npm run build   (Edge ou Chrome, et ffmpeg installés)
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { ACCUEIL, bytes, openSalle } from './salle.mjs';

const FPS = 24;
const LOOP = 8; // secondes
const FADE = 0.5; // la fin se fond dans le début : la boucle ne se voit pas
const out = resolve(import.meta.dirname, '../public/salle');
const only = process.argv[2]; // un seul morceau : « robot », « accueil » ou « accueil-portrait »
mkdirSync(out, { recursive: true });
const { page, close } = await openSalle(4327 + ['robot', 'accueil', 'accueil-portrait'].indexOf(only) + 1);
const size = (f) => console.log(`${(statSync(resolve(out, f)).size / 1024).toFixed(0).padStart(5)} Ko  ${f}`);

// ce que la page affiche elle-même sur le grand écran : l'heure et le bandeau (noc.ts)
await page.evaluate(() => {
  const write = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (s, ...a) {
    if (/^A-01 /.test(s)) window.__xp.ticker = s.slice(0, s.length / 2);
    else if (!/^\d\d:\d\d:\d\d$/.test(s)) write.call(this, s, ...a);
  };
  window.__xp.run(1);
});

// ── géométrie : sol → image, et place de l'heure et du bandeau sur le grand écran ──
if (!only || only === 'robot') {
  const { ticker, views } = await page.evaluate((views) => {
    const x = window.__xp;
    let board;
    x.noc.group.traverse((o) => o.geometry?.parameters?.width === 3.3 && (board = o));
    board.updateWorldMatrix(true, false);
    const all = Object.entries(views).map(([name, v]) => {
      x.aim(v.cam, v.w / v.h);
      const c = x.rig.camera;
      const m = c.projectionMatrix.clone().multiply(c.matrixWorldInverse).elements;
      // (x, z) au sol → (X, Y, W) : la position dans l'image est X/W, Y/W (0 à 1), la profondeur W
      const row = (i) => [m[i], m[8 + i], m[12 + i]];
      const [X, Y, W] = [row(0), row(1), row(3)];
      const floor = [X.map((a, i) => (a + W[i]) / 2), Y.map((a, i) => (W[i] - a) / 2), W];
      // l'écran fait 1024 × 256 px : l'heure occupe 784-996 × 54-98, le bandeau les 56 px du bas
      const at = (px, py) => {
        const p = x.robot.position.clone().set((px / 1024 - 0.5) * 3.3, (0.5 - py / 256) * 0.8, 0).applyMatrix4(board.matrixWorld).project(c);
        return [(p.x + 1) / 2, (1 - p.y) / 2];
      };
      return [name, { ratio: v.w / v.h, floor, zoom: 1 / Math.tan((v.cam[6] * Math.PI) / 360) / 2, robot: v.robot, camera: v.cam.slice(0, 3), clock: [at(784, 54), at(996, 98)], band: [at(0, 200), at(1024, 256)] }];
    });
    return { ticker: x.ticker, views: Object.fromEntries(all) };
  }, ACCUEIL);

  // ── le robot : une planche de vues. Fond noir puis fond blanc : la différence donne la transparence ──
  const SHEET = { cell: 256, cols: 16, yaws: 32, pitches: [42, 55], world: 1.6, center: 0.76, blinks: 4 };
  const png = await page.evaluate((S) => {
    const x = window.__xp;
    const r = x.robot;
    const gl = x.renderer;
    for (const o of x.scene.children) if (!o.isLight && o !== r.group) o.visible = false;
    r.shadow.visible = false; // l'ombre est dessinée par la page : elle reste au sol quand il saute
    r.light.visible = false;
    r.rig.rotation.set(0, 0, 0);
    r.rig.position.y = 0.05;
    r.head.rotation.set(0, 0, 0);
    x.scene.fog = null;
    gl.toneMappingExposure *= 1.35; // sans la lampe du bureau ni le halo, il serait terne
    const n = S.cell * 2;
    gl.setPixelRatio(1);
    gl.setSize(n, n, false);
    const cam = x.rig.camera.clone();
    const dist = 11;
    cam.fov = (2 * Math.atan(S.world / 2 / dist) * 180) / Math.PI;
    cam.aspect = 1;
    cam.updateProjectionMatrix();
    r.group.position.set(0, 0, 5);
    const cells = S.pitches.length * (S.yaws + S.blinks * 2 + 1);
    const sheet = document.createElement('canvas');
    sheet.width = S.cols * S.cell;
    sheet.height = Math.ceil(cells / S.cols) * S.cell;
    const g = sheet.getContext('2d');
    g.imageSmoothingQuality = 'high';
    const tmp = document.createElement('canvas');
    tmp.width = tmp.height = n;
    const t = tmp.getContext('2d', { willReadFrequently: true });
    const shoot = (bg) => {
      x.scene.background.set(bg);
      gl.render(x.scene, cam);
      t.drawImage(x.canvas, 0, 0);
      return t.getImageData(0, 0, n, n);
    };
    let k = 0;
    const cell = (pitch, yaw) => {
      const a = (pitch * Math.PI) / 180;
      cam.position.set(0, S.center + Math.sin(a) * dist, 5 + Math.cos(a) * dist);
      cam.lookAt(0, S.center, 5);
      cam.updateMatrixWorld(true);
      r.group.rotation.y = yaw;
      const b = shoot('#000000');
      const w = shoot('#ffffff');
      for (let i = 0; i < b.data.length; i += 4) {
        const alpha = Math.min(1, Math.max(0, 1 - (w.data[i + 1] - b.data[i + 1]) / 255));
        for (let c = 0; c < 3; c++) b.data[i + c] = alpha ? Math.min(255, b.data[i + c] / alpha) : 0;
        b.data[i + 3] = alpha * 255;
      }
      t.putImageData(b, 0, 0);
      g.drawImage(tmp, (k % S.cols) * S.cell, Math.floor(k / S.cols) * S.cell, S.cell, S.cell);
      k++;
    };
    const step = (Math.PI * 2) / S.yaws;
    for (const p of S.pitches) for (let i = 0; i < S.yaws; i++) cell(p, i * step);
    // les yeux fermés, de face et de trois quarts
    r.blinking = 1;
    r.mood = 'idle';
    r.drawFace();
    for (const p of S.pitches) for (let i = -S.blinks; i <= S.blinks; i++) cell(p, i * step);
    return sheet.toDataURL('image/webp', 0.86);
  }, SHEET);
  writeFileSync(resolve(out, 'robot.webp'), bytes(png));
  size('robot.webp');
  const round = (_, v) => (typeof v === 'number' ? +v.toFixed(5) : v);
  writeFileSync(resolve(import.meta.dirname, '../src/site/vivant.json'), JSON.stringify({ sheet: SHEET, ticker, views }, round, 1) + '\n');
}

// ── le décor ──
for (const [name, v] of Object.entries(ACCUEIL)) {
  if (only && only !== name) continue;
  const dir = mkdtempSync(join(tmpdir(), 'salle-'));
  await page.evaluate((v) => {
    const x = window.__xp;
    x.robot.group.visible = false;
    x.room.setRobot = () => x.room.floorUniforms.uRobot.value.set(99, 99); // ni reflet ni lumière de son passage
    x.post.setSize(v.w, v.h);
    x.post.setSize = () => {};
  }, v);
  const frames = (LOOP + FADE) * FPS;
  for (let f = 0; f < frames; f++) {
    const img = await page.evaluate(([v, step]) => {
      const x = window.__xp;
      x.run(step / 1000, step);
      return x.photo(v.w, v.h, v.cam, 'image/jpeg', 0.97);
    }, [v, 1000 / FPS]);
    writeFileSync(join(dir, `${String(f).padStart(4, '0')}.jpg`), bytes(img));
  }
  const loop =
    `split[a][b];[a]trim=start=${FADE},setpts=PTS-STARTPTS[main];[b]trim=end=${FADE},setpts=PTS-STARTPTS[head];` +
    `[main][head]xfade=transition=fade:duration=${FADE}:offset=${LOOP - FADE},` +
    'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p';
  const color = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
  // un seul format, lu partout (là où il ne l'est pas, la photo reste)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%04d.jpg'), '-vf', loop,
    '-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-tune', 'film', '-movflags', '+faststart', ...color, '-an', resolve(out, `${name}.mp4`)], { stdio: 'inherit' });
  size(`${name}.mp4`);
  rmSync(dir, { recursive: true });
}

await close();
