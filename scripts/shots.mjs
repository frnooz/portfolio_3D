// Captures de contrôle de toutes les pages 2D : 1440×900 et 390×844, sombre et clair, reduced-motion, sans JS,
// plus une fiche projet ouverte. Sort en erreur si une page écrit une erreur dans la console.
// Usage : npm run build && node scripts/shots.mjs [dossier de sortie]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { launchOptions, PAGES, serve } from './serve.mjs';

const out = resolve(process.argv[2] ?? 'shots');
mkdirSync(out, { recursive: true });

const { url, close } = await serve(4323);
const browser = await chromium.launch(launchOptions());

const DESKTOP = { viewport: { width: 1440, height: 900 } };
const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const name = (path) => path.replace('/', '') || 'accueil';

/** Une page : le haut de l'écran, puis la page entière (parcourue d'abord, pour jouer les apparitions). */
async function shoot(mode, opts, path) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(url + path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1800);
  const file = `${out}/${name(path)}-${mode}`;
  await page.screenshot({ path: `${file}.png` });
  if (path) {
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 500) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      await page.waitForTimeout(60);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${file}-entiere.png`, fullPage: true });
  }
  if (path === 'projets/' && opts.javaScriptEnabled !== false) {
    await page.locator('[data-open]').first().click();
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/fiche-${mode}.png` });
  }
  await ctx.close();
  console.log(`${errors.length ? '✗' : '✓'} ${name(path)} ${mode}${errors.length ? ` : ${errors.join(' | ')}` : ''}`);
  if (errors.length) process.exitCode = 1;
}

const MODES = {
  'desktop-sombre': { ...DESKTOP, colorScheme: 'dark' },
  'desktop-clair': { ...DESKTOP, colorScheme: 'light' },
  'mobile-sombre': { ...MOBILE, colorScheme: 'dark' },
  'mobile-clair': { ...MOBILE, colorScheme: 'light' },
  'desktop-reduit': { ...DESKTOP, colorScheme: 'dark', reducedMotion: 'reduce' },
  'mobile-reduit': { ...MOBILE, colorScheme: 'light', reducedMotion: 'reduce' },
  'desktop-sans-js': { ...DESKTOP, colorScheme: 'dark', javaScriptEnabled: false },
  'mobile-sans-js': { ...MOBILE, colorScheme: 'light', javaScriptEnabled: false },
};

// un mode à la fois, les pages en parallèle
for (const [mode, opts] of Object.entries(MODES)) await Promise.all(PAGES.map((path) => shoot(mode, opts, path)));

await browser.close();
close();
