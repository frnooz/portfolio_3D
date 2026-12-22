/**
 * Pages 2D (accueil, /projets/, /competences/, /a-propos/) — un seul petit script, sans librairie.
 * Chaque page est complète sans lui, et chaque bloc ne s'active que si la page a ce qu'il lui faut :
 *  - le déclenchement du motion design (classe `.in` quand un bloc entre à l'écran)
 *  - la graisse du nom qui suit le pointeur (police variable)
 *  - l'accueil vivant (vivant.ts), chargé après la page
 *  - la fiche projet en <dialog> natif (étude de cas), avec lien direct /projets/#id
 *  - la copie de l'e-mail (annoncée aux lecteurs d'écran)
 *  - le menu des petits écrans (sans JS, les liens restent affichés)
 *  - la porte vers la 3D et son repli sans WebGL 2
 * Toute l'animation est en CSS ; en reduced-motion, rien ne bouge et rien n'est caché.
 */
import '../styles/tokens.css';
import './site.css';
import { hasWebGL } from '../shared/env';

const root = document.documentElement;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

// ── motion : chaque bloc s'anime une fois, quand il entre à l'écran ───────
{
  const items = $$('[data-m]');
  const reveal = (el: Element) => el.classList.add('in');
  if (reduced() || !('IntersectionObserver' in window)) {
    items.forEach(reveal);
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          reveal(en.target);
          io.unobserve(en.target);
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
    );
    items.forEach((el) => io.observe(el));
    // filet de sécurité : rien ne reste masqué à l'impression
    window.addEventListener('beforeprint', () => items.forEach(reveal));
  }
}

// ── le nom : la peinture s'épaissit sous le pointeur (Archivo variable) ─────
{
  const room = $('.room');
  const name = $('.hero-name');
  const chars = name ? $$<HTMLSpanElement>('.ch', name) : [];
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (room && name && chars.length && fine && !reduced()) {
    let centers: { x: number; y: number }[] = [];
    let box = new DOMRect();
    let px = 0;
    let py = 0;
    let raf = 0;
    const measure = () => {
      box = name.getBoundingClientRect();
      centers = chars.map((c) => {
        const r = c.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
    };
    const paint = () => {
      raf = 0;
      chars.forEach((c, i) => {
        const d = Math.hypot(px - centers[i].x, (py - centers[i].y) * 1.4);
        // repos : 800 (site.css) ; la lettre pointée monte à 900, ses voisines s'amincissent
        const k = Math.max(0, 1 - d / 420);
        c.style.fontWeight = String(Math.round(900 - 500 * (1 - k)));
      });
    };
    const rest = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      chars.forEach((c) => (c.style.fontWeight = ''));
      centers = [];
    };
    // on écoute toute la salle : le lien vers la 3D couvre l'image, le nom compris
    room.addEventListener('pointermove', (e) => {
      if (!centers.length) measure();
      px = e.clientX;
      py = e.clientY;
      if (px < box.left || px > box.right || py < box.top || py > box.bottom) return rest();
      if (!raf) raf = requestAnimationFrame(paint);
    });
    room.addEventListener('pointerleave', rest);
  }
}

// ── l'accueil s'anime, une fois la page affichée ──────────────────────────
{
  const room = $('.room');
  const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (room && !reduced() && !net?.saveData && !/2g/.test(net?.effectiveType ?? '')) {
    const start = () => window.setTimeout(() => void import('./vivant').then((m) => m.vivant(room)), 1200); // après l'allumage des néons
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
  }
}

// ── menu des petits écrans : bouton + liste (Échap, clic dehors ou choix = fermé) ──
if ($('.menu-btn')) {
  const btn = $<HTMLButtonElement>('.menu-btn')!;
  const menu = $('#menu')!;
  const header = $('.top')!;
  const set = (open: boolean) => {
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  };
  btn.addEventListener('click', () => set(menu.hidden));
  // le lien choisi : les ancres (ci-dessous) font défiler et donnent le focus au titre de la section
  menu.addEventListener('click', (e) => (e.target as Element).closest('a') && set(false));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || menu.hidden) return;
    set(false);
    btn.focus();
  });
  document.addEventListener('pointerdown', (e) => !header.contains(e.target as Node) && set(false));
  header.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !header.contains(e.relatedTarget as Node)) set(false);
  });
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
const toastEl = $('.toast');
let toastTimer = 0;
function toast(msg: string) {
  if (!toastEl) return;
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
      const label = btn.firstChild;
      if (label?.nodeType === Node.TEXT_NODE) {
        label.textContent = 'Copié ✓';
        btn.classList.add('done');
        window.setTimeout(() => {
          label.textContent = 'Copier';
          btn.classList.toggle('done', false);
        }, 2000);
      }
    } catch {
      const link = btn.parentElement?.querySelector('a');
      if (link) window.getSelection()?.selectAllChildren(link);
      toast('Copie automatique impossible : l’adresse est sélectionnée, fais Ctrl + C.');
    }
  });
}

// ── fiche projet : une étude de cas dans un panneau (dialog natif) ────────
if ($('[data-open]')) {
  const dlg = document.createElement('dialog');
  dlg.className = 'sheet';
  dlg.setAttribute('aria-labelledby', 'sheet-title');
  dlg.innerHTML = `<div class="sheet-bar"><button class="sheet-close" type="button">Fermer<span class="sr-only"> la fiche</span></button></div>
    <div class="sheet-head"><div><h2 id="sheet-title" tabindex="-1"></h2><p></p></div></div>
    <div class="sheet-body"></div>`;
  document.body.append(dlg);
  const title = $('#sheet-title', dlg)!;
  const bar = $('.sheet-bar', dlg)!;
  const head = $('.sheet-head', dlg)!;
  const tag = $('p', head)!;
  const body = $('.sheet-body', dlg)!;
  let trigger: HTMLElement | null = null;

  const open = (id: string, from: HTMLElement | null) => {
    const entry = document.getElementById(id);
    if (!entry) return;
    trigger = from;
    title.textContent = $('.entry-title-text', entry)?.textContent ?? '';
    tag.textContent = $('.entry-tag', entry)?.textContent ?? '';
    // statut, photo et contenu : ceux de la page, déjà écrits dans le HTML
    const copy = (sel: string) => $(sel, entry)?.cloneNode(true) as HTMLElement | undefined;
    $('.status', bar)?.remove();
    bar.prepend(...[copy('.status')].filter((x) => !!x));
    $('.cs-photo', head)?.remove();
    head.append(...[copy('.cs-photo')].filter((x) => !!x));
    const cs = copy('[data-sheet-body]');
    cs?.querySelectorAll('.cs-h').forEach((h) => h.setAttribute('aria-level', '3')); // ici, juste sous le h2 de la fiche
    body.replaceChildren(...(cs ? [cs] : []));
    dlg.classList.toggle('closing', false);
    dlg.showModal();
    dlg.scrollTop = 0;
    title.focus();
    history.replaceState(null, '', `#${id}`);
  };
  dlg.addEventListener('close', () => {
    history.replaceState(null, '', location.pathname + location.search);
    trigger?.focus();
  });
  // fermeture animée (bouton, clic sur le fond, Échap)
  const close = () => {
    if (!dlg.open || dlg.classList.contains('closing')) return;
    if (reduced()) return dlg.close();
    dlg.classList.add('closing');
    window.setTimeout(() => {
      dlg.close();
      dlg.classList.toggle('closing', false);
    }, 270);
  };
  dlg.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || (e.target as Element).closest('.sheet-close')) close();
  });
  for (const b of $$<HTMLButtonElement>('[data-open]')) b.addEventListener('click', () => open(b.dataset.open!, b));
  // lien direct vers un projet (/projets/#scanopy, liens des compétences et du CV) : on ouvre sa fiche
  const hash = decodeURIComponent(location.hash.slice(1));
  const btn = hash ? $<HTMLButtonElement>(`[data-open="${CSS.escape(hash)}"]`) : null;
  if (btn) {
    open(hash, btn);
    // le navigateur suit l'ancre après nous et reprend le focus : on le rend au titre de la fiche
    window.addEventListener('load', () => window.setTimeout(() => dlg.open && title.focus(), 100));
  }
}

// ── WebGL 2 et sas vers la 3D ─────────────────────────────────────────────
{
  const idle = (cb: () => void) =>
    typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(cb, { timeout: 1500 }) : globalThis.setTimeout(cb, 300);
  idle(() => {
    // la porte reste fermée et les liens vers la salle disparaissent (site.css)
    if (!hasWebGL()) root.classList.add('no-webgl');
  });

  // clic pour entrer : on précharge la salle pendant que la porte se referme (~0,8 s).
  // Seulement au clic : un simple survol du lien ne télécharge rien.
  // Rien non plus en mode économie de données.
  let warmed = false;
  const warm = () => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const files = document.body.dataset.salle;
    if (warmed || saveData || !files) return;
    warmed = true;
    for (const href of files.split(' ')) {
      const l = document.createElement('link');
      l.rel = 'prefetch';
      l.href = href;
      l.crossOrigin = ''; // comme les <link>/<script> de la salle (même origine : réutilisés depuis le cache)
      document.head.appendChild(l);
    }
  };

  // la porte se referme sur la page, puis on entre
  for (const a of $$<HTMLAnchorElement>('a[href$="./3d/"]')) {
    a.addEventListener('click', (e) => {
      // nouvel onglet, ou animations réduites (on entre tout de suite) : pas de porte, pas de préchargement
      if (reduced() || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      warm();
      document.body.classList.add('leaving');
      window.setTimeout(() => (location.href = a.href), 760);
    });
  }
  // retour arrière depuis la 3D (bfcache) : on rouvre
  window.addEventListener('pageshow', () => document.body.classList.remove('leaving'));

  const notice = $('#notice');
  if (notice && new URLSearchParams(location.search).get('raison') === 'webgl') {
    notice.textContent = "WebGL 2 n'est pas disponible sur cet appareil : la salle 3D ne peut pas démarrer. Tout le contenu est dans les pages du site.";
    notice.hidden = false;
  }
}
