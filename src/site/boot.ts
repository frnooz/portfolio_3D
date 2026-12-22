/**
 * Page 2D — un seul petit script, sans librairie.
 * La page est complète sans lui ; il ajoute :
 *  - le déclenchement du motion design (classe `.in` quand un bloc entre à l'écran)
 *  - la graisse du nom qui suit le pointeur (police variable)
 *  - la fiche projet en <dialog> natif (étude de cas), avec lien direct /#id
 *  - la copie de l'e-mail (annoncée aux lecteurs d'écran)
 *  - la section courante dans la navigation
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
  const name = $('.hero-name');
  const chars = name ? $$<HTMLSpanElement>('.ch', name) : [];
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (name && chars.length && fine && !reduced()) {
    let centers: { x: number; y: number }[] = [];
    let px = 0;
    let py = 0;
    let raf = 0;
    const measure = () => {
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
    name.addEventListener('pointerenter', measure);
    name.addEventListener('pointermove', (e) => {
      px = e.clientX;
      py = e.clientY;
      if (!centers.length) measure();
      if (!raf) raf = requestAnimationFrame(paint);
    });
    name.addEventListener('pointerleave', () => {
      cancelAnimationFrame(raf);
      raf = 0;
      chars.forEach((c) => (c.style.fontWeight = ''));
      centers = [];
    });
    window.addEventListener('scroll', () => (centers = []), { passive: true });
  }
}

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

// ── menu des petits écrans : bouton + liste (Échap, clic dehors ou choix = fermé) ──
{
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
{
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
    cs?.querySelectorAll('h4').forEach((h) => h.setAttribute('aria-level', '3')); // ici, juste sous le h2 de la fiche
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

  // clic pour entrer : on précharge la salle pendant que le sas se referme (~0,8 s).
  // Seulement au clic : un simple survol du lien « Salle 3D » du menu ne télécharge rien.
  // Rien non plus en mode économie de données.
  let warmed = false;
  const warm = (a: HTMLAnchorElement) => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (warmed || saveData || !a.href || !a.dataset.salle) return;
    warmed = true;
    for (const href of a.dataset.salle.split(' ')) {
      const l = document.createElement('link');
      l.rel = 'prefetch';
      l.href = href;
      l.crossOrigin = ''; // comme les <link>/<script> de la salle (même origine : réutilisés depuis le cache)
      document.head.appendChild(l);
    }
  };

  // le sas se referme sur la page, puis on entre
  for (const a of $$<HTMLAnchorElement>('a[href^="./3d/"]')) {
    a.addEventListener('click', (e) => {
      // nouvel onglet, ou animations réduites (on entre tout de suite) : pas de sas, pas de préchargement
      if (reduced() || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !a.href) return;
      e.preventDefault();
      warm(a);
      document.body.classList.add('leaving');
      window.setTimeout(() => (location.href = a.href), 760);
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
