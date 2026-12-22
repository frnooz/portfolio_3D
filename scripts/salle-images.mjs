// Photographie la salle 3D pour la page 2D → public/salle/*.webp (à relancer quand la salle ou les projets changent).
//  - accueil.webp / accueil-portrait.webp : la salle vue de haut ; les étiquettes de l'accueil sont posées dessus (.tag-* dans src/site/site.css)
//  - sas.webp : ce qu'on voit derrière la porte
//  - photo-<id>.webp : la baie du projet, ouverte, dans la salle
// Usage : npm run build && node scripts/salle-images.mjs && npm run build   (Edge ou Chrome installé requis)
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ACCUEIL, bytes, openSalle } from './salle.mjs';

const out = resolve(import.meta.dirname, '../public/salle');
mkdirSync(out, { recursive: true });
const { page, close } = await openSalle(4326);

const save = (name, data) => {
  const buf = bytes(data);
  writeFileSync(resolve(out, `${name}.webp`), buf);
  console.log(`${(buf.length / 1024).toFixed(0).padStart(5)} Ko  ${name}.webp`);
};

// ── vues d'ensemble ──
const SAS = { w: 1600, h: 900, cam: [-0.6, 4.4, 8.2, -6.4, 0.9, 0.4, 44], robot: [-4.6, 3.4, 0.9] };
for (const [name, view] of Object.entries({ ...ACCUEIL, sas: SAS })) {
  save(name, await page.evaluate((v) => (window.__xp.place(v.robot), window.__xp.photo(v.w, v.h, v.cam)), view));
}

// ── chaque baie ouverte, dans la salle ──
const ids = await page.evaluate(() => window.__xp.items.filter((i) => i.kind === 'project' && i.project.status !== 'slot').map((i) => i.id));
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

await close();
