// Contrôle de mise en page, pour des bugs qu'axe ne voit pas :
//  - le nom du hero tient sur 2 lignes au plus (normal, animations réduites, sans JS) ;
//  - aucune page ne défile en largeur.
// Largeurs : 320, 390, 768 et 1440 px. Sort en erreur au premier problème trouvé (après avoir tout listé).
// Usage : npm run build && node scripts/layout.mjs   (Edge ou Chrome installé requis)
import { chromium } from 'playwright-core';
import { launchOptions, serve } from './serve.mjs';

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

async function check(mode, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, ...mode.opts });
  const out = [];
  for (const path of ['', 'cv/']) {
    const page = await ctx.newPage();
    await page.goto(url + path, { waitUntil: 'networkidle' });
    if (mode.name === 'normal') await page.waitForTimeout(2200); // séquence d'ouverture terminée
    const problems = [];
    if (path === '') {
      const { lines, height } = await page.evaluate(nameLines);
      if (!lines || lines > MAX_LINES) problems.push(`le nom occupe ${lines} ligne(s), h1 haut de ${height} px (maximum ${MAX_LINES} lignes)`);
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

await browser.close();
close();
if (failures) console.error(`\n${failures} problème(s) de mise en page.`);
process.exit(failures ? 1 : 0);
