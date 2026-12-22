import '../styles/tokens.css';
import './ui/hud.css';
import './ui/boot.css';
import { hasWebGL, prefersReducedMotion, store } from '../shared/env';
import { Boot } from './ui/boot';
import { racked } from '../data/projects';
import { skillDomains } from '../data/skills';

/**
 * Point d'entrée de la salle 3D.
 * 1. pas de WebGL 2 → version 2D, direct
 * 2. animations réduites demandées → on propose la version 2D, d'où que vienne le visiteur ;
 *    s'il entre quand même, la salle passe en mode calme (voir `calm` dans experience.ts)
 * 3. écran de boot pendant le chargement réel de three.js et de la scène
 */

function reducedMotionGate(): Promise<void> {
  return new Promise((resolve) => {
    const gate = document.getElementById('motion-gate')!;
    gate.hidden = false;
    document.getElementById('boot')!.classList.add('is-gated');
    const go = gate.querySelector<HTMLButtonElement>('[data-enter]')!;
    gate.querySelector<HTMLAnchorElement>('.primary')?.focus();
    go.addEventListener('click', () => {
      gate.hidden = true;
      document.getElementById('boot')!.classList.remove('is-gated');
      resolve();
    });
  });
}

async function run() {
  if (!hasWebGL()) {
    window.location.replace('../?depuis=3d&raison=webgl');
    return;
  }
  if (prefersReducedMotion()) await reducedMotionGate();

  const racksCount = racked.length + skillDomains.length;
  // déjà venu : boot sans mise en scène, intro accélérée
  const known = store.get('dc01-visited') === '1';
  const boot = new Boot(5, known);
  void boot.post(racksCount);

  // la scène (et three.js) n'est chargée qu'ici, à la demande
  const engine = boot.task('Chargement du moteur 3D (three.js)');
  const modPromise = import('./experience');

  const fonts = boot.task('Montage des polices');
  await Promise.all([
    document.fonts.load('500 20px "IBM Plex Mono"'),
    document.fonts.load('600 20px "IBM Plex Mono"'),
    document.fonts.load('800 40px "Archivo Variable"'),
  ]).catch(() => undefined);
  await fonts.ok('IBM Plex Mono, Archivo');

  const { Experience } = await modPromise;
  await engine.ok();

  const build = boot.task('Construction de la salle');
  await new Promise((r) => requestAnimationFrame(r));
  const xp = new Experience();
  (window as unknown as { __xp: unknown }).__xp = xp;
  await build.ok(`${xp.layout.racks.length} baies, ${xp.layout.items.length} points d'intérêt`);

  const shaders = boot.task('Compilation des shaders');
  await xp.compile();
  boot.loaded(700);
  await shaders.ok();

  await boot.service('Started <b>led-blink.service</b> — 100 % GPU');
  await boot.service('Started <b>cooling.service</b> — 18,4 °C');
  const robot = boot.task('Réveil du robot de maintenance');
  await robot.ok('rob-01 en ligne');
  await boot.login();
  await boot.atLeast(1000);

  xp.start({ intro: !boot.wasSkipped && !prefersReducedMotion(), short: known });
  store.set('dc01-visited', '1');
  await boot.close();
}

void run().catch((err) => {
  console.error(err);
  const log = document.querySelector('.boot-log');
  if (log) {
    log.insertAdjacentHTML(
      'beforeend',
      `<div class="bl bl-warn">[FAILED] La salle n'a pas pu démarrer. <a href="../">Ouvrir la version 2D</a></div>`,
    );
  }
});
