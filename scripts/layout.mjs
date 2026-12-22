// Contrôle de mise en page, pour des bugs qu'axe ne voit pas :
//  - le nom du hero tient sur 2 lignes au plus (normal, animations réduites, sans JS) ;
//  - l'accueil tient sur un écran, et ses accès ne se chevauchent pas ;
//  - aucune page ne défile en largeur ;
//  - les anciennes adresses (/#projets, /#scanopy…) mènent à la bonne page.
// Largeurs : 320, 390, 768 et 1440 px. Sort en erreur au premier problème trouvé (après avoir tout listé).
// Usage : npm run build && node scripts/layout.mjs   (Edge ou Chrome installé requis)
import { chromium } from 'playwright-core';
import { launchOptions, PAGES, serve } from './serve.mjs';

const WIDTHS = [320, 390, 768, 1440];
const MAX_LINES = 2;
const MODES = [
  { name: 'normal', opts: { reducedMotion: 'no-preference' } },
  { name: 'reduced-motion', opts: { reducedMotion: 'reduce' } },
  { name: 'sans JS', opts: { javaScriptEnabled: false } },
];

const { url, close } = await serve(4325);
const browser = await chromium.launch(launchOptions());
let failures = 0;

/** Lignes réellement occupées par le texte visible du h1 (une ligne = des lettres à la même hauteur). */
const nameLines = () => {
  const h1 = document.querySelector('h1');
  const size = parseFloat(getComputedStyle(h1).fontSize);
  const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
  const tops = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.data.trim() || node.parentElement.closest('.sr-only')) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) if (r.width) tops.push(r.top + r.height / 2);
  }
  tops.sort((a, b) => a - b);
  const lines = tops.filter((y, i) => i === 0 || y - tops[i - 1] > size * 0.4).length;
  return { lines, height: Math.round(h1.getBoundingClientRect().height) };
};

/** Dépassement horizontal de la page, et les éléments les plus à droite qui en sont la cause. */
const overflow = () => {
  const vw = document.documentElement.clientWidth;
  const extra = document.documentElement.scrollWidth - vw;
  if (extra <= 0) return { extra: 0, who: [] };
  const who = [...document.body.querySelectorAll('*')]
    .map((el) => ({ el, right: el.getBoundingClientRect().right }))
    .filter(({ el, right }) => right > vw + 0.5 && !el.children.length)
    .sort((a, b) => b.right - a.right)
    .slice(0, 3)
    .map(({ el, right }) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.') || '-'} (+${Math.round(right - vw)} px)`);
  return { extra, who };
};

/** L'accueil : pas de défilement ; étiquettes, nom et bouton entiers à l'écran et séparés. */
const oneScreen = () => {
  const out = [];
  const h = document.documentElement.scrollHeight - innerHeight;
  if (h > 0) out.push(`l'accueil défile de ${h} px`);
  // le nom et le bouton sont peints devant l'image, pas derrière
  for (const sel of ['.hero-name', '.enter .btn']) {
    const el = document.querySelector(sel);
    const r = el.getBoundingClientRect();
    const stack = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const at = stack.findIndex((e) => el.contains(e));
    if (at < 0 || at > stack.findIndex((e) => e.closest('.scene'))) out.push(`${sel} est derrière l'image`);
  }
  const els = [...document.querySelectorAll('.tag, .hero-name, .enter .btn')].map((el) => [el.textContent.trim().slice(0, 20), el.getBoundingClientRect()]);
  els.forEach(([n, a], i) => {
    if (a.left < 0 || a.top < 0 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) out.push(`« ${n} » sort de l'écran`);
    for (const [m, b] of els.slice(i + 1)) if (a.left < b.right && b.left < a.right && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(`« ${n} » chevauche « ${m} »`);
  });
  return out;
};

async function check(mode, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, ...mode.opts });
  const out = [];
  for (const path of PAGES) {
    const page = await ctx.newPage();
    await page.goto(url + path, { waitUntil: 'networkidle' });
    if (mode.name === 'normal') await page.waitForTimeout(2200); // séquence d'ouverture terminée
    const problems = [];
    if (path === '') {
      const { lines, height } = await page.evaluate(nameLines);
      if (!lines || lines > MAX_LINES) problems.push(`le nom occupe ${lines} ligne(s), h1 haut de ${height} px (maximum ${MAX_LINES} lignes)`);
      problems.push(...(await page.evaluate(oneScreen)));
    }
    const { extra, who } = await page.evaluate(overflow);
    if (extra) problems.push(`la page déborde de ${extra} px en largeur : ${who.join(', ')}`);
    out.push({ label: `/${path} · ${width} px · ${mode.name}`, problems });
    await page.close();
  }
  await ctx.close();
  return out;
}

// un mode à la fois, les largeurs en parallèle
for (const mode of MODES) {
  for (const { label, problems } of (await Promise.all(WIDTHS.map((w) => check(mode, w)))).flat()) {
    failures += problems.length;
    console.log(`${problems.length ? '✗' : '✓'} ${label}${problems.map((p) => `\n    ${p}`).join('')}`);
  }
}

// ── l'accueil à d'autres formats (paysage, tablette, très large) ──
for (const [width, height] of [[844, 390], [667, 375], [320, 568], [390, 664], [1024, 768], [2560, 1080], [900, 900]]) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  await page.goto(url, { waitUntil: 'networkidle' });
  const problems = await page.evaluate(oneScreen);
  failures += problems.length;
  console.log(`${problems.length ? '✗' : '✓'} accueil ${width}×${height}${problems.map((p) => `\n    ${p}`).join('')}`);
  await page.close();
}

// ── anciennes adresses ──
for (const [from, to] of [
  ['#projets', 'projets/'], ['#scanopy', 'projets/#scanopy'], ['#voiture', 'projets/#voiture'], ['#acces', 'projets/#acces'], ['#competences', 'competences/'],
  ['#a-propos', 'a-propos/'], ['#contact', 'a-propos/#contact'], ['classique/#scanopy', 'projets/#scanopy'], ['classique/', ''], ['#inconnu', '#inconnu'],
]) {
  const page = await browser.newPage();
  await page.goto(url + from);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(300);
  const got = page.url().replace(url, '');
  // une adresse de projet ouvre sa fiche
  const sheet = /#(scanopy|voiture)$/.test(to) ? await page.evaluate(() => document.querySelector('.sheet')?.open === true) : true;
  const ok = got === to && sheet;
  if (!ok) failures++;
  console.log(`${ok ? '✓' : '✗'} /${from} → /${got}${sheet ? '' : ' (fiche fermée)'}`);
  await page.close();
}

await browser.close();
close();
if (failures) console.error(`\n${failures} problème(s) de mise en page.`);
process.exit(failures ? 1 : 0);
