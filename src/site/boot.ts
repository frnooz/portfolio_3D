/**
 * Page 2D — un seul petit script, sans librairie.
 * La page est complète sans lui ; il ajoute quatre choses, pas plus :
 *  - la fiche projet en <dialog> natif (étude de cas), avec lien direct /#id
 *  - la copie de l'e-mail (annoncée aux lecteurs d'écran)
 *  - la section courante dans la navigation (soulignement)
 *  - le sas vers la 3D (transition courte) et son repli sans WebGL 2
 * Aucune apparition au scroll : le contenu est là, tout de suite.
 */
import '../styles/tokens.css';
import './site.css';
import { hasWebGL } from '../shared/env';

const root = document.documentElement;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

// ── section courante dans la navigation ───────────────────────────────────
{
  const links = $$<HTMLAnchorElement>('[data-nav]');
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        for (const l of links) {
          if (l.dataset.nav === en.target.id) l.setAttribute('aria-current', 'true');
          else l.removeAttribute('aria-current');
        }
      }
    },
    { rootMargin: '-45% 0px -54% 0px' },
  );
  $$('main > section[id]').forEach((s) => io.observe(s));
}

// ── ancres : le focus suit le défilement (lecteurs d'écran, clavier) ──────
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!a || a.classList.contains('skip-link') || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const target = document.getElementById(decodeURIComponent(a.hash.slice(1)));
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  history.pushState(null, '', a.hash);
  const heading = target.querySelector<HTMLElement>('h1[tabindex], h2[tabindex]');
  (heading ?? target).focus({ preventScroll: true });
});

// ── toast ─────────────────────────────────────────────────────────────────
const toastEl = $('.toast')!;
let toastTimer = 0;
function toast(msg: string) {
  toastEl.textContent = msg;
  requestAnimationFrame(() => toastEl.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove('show');
    toastTimer = window.setTimeout(() => (toastEl.textContent = ''), 400);
  }, 3000);
}

// ── copier l'e-mail ───────────────────────────────────────────────────────
for (const btn of $$<HTMLButtonElement>('[data-copy]')) {
  btn.addEventListener('click', async () => {
    const value = btn.dataset.copy!;
    try {
      await navigator.clipboard.writeText(value);
      toast(`Adresse copiée : ${value}`);
    } catch {
      const link = btn.parentElement?.querySelector('a');
      if (link) window.getSelection()?.selectAllChildren(link);
      toast('Copie automatique impossible : l’adresse est sélectionnée, fais Ctrl + C.');
    }
  });
}

// ── fiche projet : une étude de cas dans un panneau (dialog natif) ────────
{
  const dlg = document.createElement('dialog');
  dlg.className = 'sheet';
  dlg.setAttribute('aria-labelledby', 'sheet-title');
  dlg.innerHTML = `<div class="sheet-in">
    <div class="sheet-bar"><p class="meta sheet-kicker"></p>
    <button class="sheet-close" type="button">Fermer<span class="sr-only"> la fiche</span></button></div>
    <h2 id="sheet-title" tabindex="-1"></h2>
    <p class="cs-tag"></p>
    <div class="sheet-body"></div></div>`;
  document.body.append(dlg);
  const title = $('#sheet-title', dlg)!;
  const kicker = $('.sheet-kicker', dlg)!;
  const tag = $('.cs-tag', dlg)!;
  const body = $('.sheet-body', dlg)!;
  let trigger: HTMLElement | null = null;

  const open = (id: string, from: HTMLElement | null) => {
    const entry = document.getElementById(id);
    if (!entry) return;
    trigger = from;
    title.textContent = $('.entry-title-text', entry)?.textContent ?? '';
    kicker.textContent = $('.cs-kicker', entry)?.textContent ?? '';
    tag.textContent = $('.cs-tag', entry)?.textContent ?? '';
    const cs = $('[data-sheet-body]', entry);
    body.replaceChildren(...(cs ? [cs.cloneNode(true)] : []));
    dlg.showModal();
    dlg.scrollTop = 0;
    title.focus();
    history.replaceState(null, '', `#${id}`);
  };
  dlg.addEventListener('close', () => {
    history.replaceState(null, '', location.pathname + location.search);
    trigger?.focus();
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || (e.target as Element).closest('.sheet-close')) dlg.close();
  });
  for (const b of $$<HTMLButtonElement>('[data-open]')) b.addEventListener('click', () => open(b.dataset.open!, b));
  // compétence → projet : le lien ouvre directement la fiche
  for (const l of $$<HTMLAnchorElement>('[data-sheet]')) {
    l.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      if (dlg.open) dlg.close();
      open(l.dataset.sheet!, l);
    });
  }
  // lien direct vers un projet (/#scanopy) : on ouvre sa fiche
  const hash = decodeURIComponent(location.hash.slice(1));
  const btn = hash ? $<HTMLButtonElement>(`[data-open="${CSS.escape(hash)}"]`) : null;
  if (btn) open(hash, btn);
}

// ── WebGL 2 et sas vers la 3D ─────────────────────────────────────────────
{
  const door = $<HTMLAnchorElement>('.door');
  const idle = (cb: () => void) =>
    typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(cb, { timeout: 1500 }) : globalThis.setTimeout(cb, 300);
  idle(() => {
    if (hasWebGL()) return;
    root.classList.add('no-webgl');
    door?.removeAttribute('href'); // plus un lien : ni focus, ni lien mort
  });

  // le sas se referme sur la page, puis on entre
  for (const a of $$<HTMLAnchorElement>('a[href^="./3d/"]')) {
    a.addEventListener('click', (e) => {
      if (reduced() || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !a.href) return;
      e.preventDefault();
      document.body.classList.add('leaving');
      window.setTimeout(() => (location.href = a.href), 420);
    });
  }
  // retour arrière depuis la 3D (bfcache) : on rouvre
  window.addEventListener('pageshow', () => document.body.classList.remove('leaving'));

  const notice = $('#notice');
  if (notice && new URLSearchParams(location.search).get('raison') === 'webgl') {
    notice.textContent = "WebGL 2 n'est pas disponible sur cet appareil : la salle 3D ne peut pas démarrer. Tout le contenu est sur cette page.";
    notice.hidden = false;
  }
}
