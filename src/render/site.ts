/**
 * Rendu statique des pages 2D — identité « Peint au sol » : l'accueil (`/`), `/projets/`, `/competences/`
 * et `/a-propos/`. Tout est généré ici depuis `src/data/` : lisible et navigable sans JavaScript.
 */
import { profile } from '../data/profile.ts';
import { archived, projects, racked } from '../data/projects.ts';
import { skillDomains } from '../data/skills.ts';
import type { Project, SkillDomain } from '../data/types.ts';
import { projectFacts, STATUS } from '../shared/project.ts';
import { esc, ext, prettyUrl, publicFile, tidy } from './shared.ts';

const paras = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((d) => `<p>${esc(d.trim())}</p>`)
    .join('');

const titleOf = (id: string) => {
  const p = projects.find((x) => x.id === id);
  return p?.short ?? p?.title ?? id;
};

/** Pages intérieures (chacune a sa coquille `<nom>/index.html`). */
export type PageName = 'projets' | 'competences' | 'a-propos';
const BODIES: Record<PageName, () => string> = {
  projets: renderProjects,
  competences: renderSkills,
  'a-propos': renderAbout,
};

export function renderPage(name: PageName): string {
  return tidy(
    [
      '<a class="skip-link" href="#contenu">Aller au contenu</a>',
      renderHeader(name),
      '<main id="contenu" tabindex="-1">',
      BODIES[name](),
      '</main>',
      renderFooter(),
      '<div class="toast" role="status" aria-live="polite" aria-atomic="true"></div>',
      GATE,
    ].join('\n'),
  );
}

/** Les deux vantaux qui se referment quand on part vers la salle 3D (boot.ts). */
const GATE = '<div class="gate" aria-hidden="true"><i></i><i></i></div>';

// ── accueil : un écran, la salle, le nom, les accès ─────────────────────────
/** Un mot, lettre par lettre (peinture à l'arrivée + graisse qui suit le pointeur). */
const letters = (word: string, from: number) =>
  `<span class="w">${[...word].map((ch, i) => `<span class="ch" style="--i:${from + i}">${esc(ch)}</span>`).join('')}</span>`;

/** Chaque accès est posé sur son objet dans l'image (positions : site.css, `.tag-*`). */
const ACCESS: [PageName, string][] = [
  ['projets', 'Projets'],
  ['competences', 'Compétences'],
  ['a-propos', 'À propos et contact'],
];

export function renderHome(): string {
  return tidy(`
<main class="room">
  <h1 class="hero-name"><span class="sr-only">${esc(profile.name)}</span><span aria-hidden="true">${letters(profile.firstName, 0)} ${letters(
    profile.name.replace(profile.firstName, '').trim(),
    profile.firstName.length,
  )}</span></h1>
  <div class="scene">
    <picture>
      <source media="(max-aspect-ratio: 1/1)" srcset="./salle/accueil-portrait.webp" width="1120" height="1400">
      <img src="./salle/accueil.webp" alt="La salle serveur du portfolio, en 3D : les baies, le poste de supervision et le robot." width="2016" height="960" fetchpriority="high">
    </picture>
    <nav aria-label="Navigation principale">
      <ul>${ACCESS.map(([page, label]) => `<li><a class="tag tag-${page}" href="./${page}/">${esc(label)}</a></li>`).join('')}</ul>
    </nav>
  </div>
  <div class="enter">
    <p id="notice" class="notice" role="status" hidden></p>
    <a class="btn needs-webgl" href="./3d/">Entrer dans le datacenter</a>
  </div>
</main>
${GATE}`);
}

/**
 * Les anciennes adresses de l'accueil d'une seule page (`/#projets`, `/#scanopy`…) mènent à la bonne page.
 * GitHub Pages ne voit pas ce qui suit le `#` : la redirection se fait ici, avant le premier affichage.
 */
export function renderHomeHead(): string {
  const moved: Record<string, string> = {
    projets: 'projets/',
    acces: 'projets/#acces',
    competences: 'competences/',
    'a-propos': 'a-propos/',
    contact: 'a-propos/#contact',
    ...Object.fromEntries(projects.map((p) => [p.id, `projets/#${p.id}`])),
  };
  return `<script>
      (function (w, moved) {
        function go() {
          var id = w.location.hash.slice(1);
          if (Object.prototype.hasOwnProperty.call(moved, id)) w.location.replace('./' + moved[id]);
        }
        go();
        w.addEventListener('hashchange', go);
      })(window, ${JSON.stringify(moved)});
    </script>`;
}

// ── en-tête des pages intérieures ───────────────────────────────────────────
function renderHeader(current: PageName): string {
  const link = (page: PageName, label: string) =>
    `<li><a href="${page === current ? './' : `../${page}/`}"${page === current ? ' aria-current="page"' : ''}>${esc(label)}</a></li>`;
  const links = `${link('projets', 'Projets')}${link('competences', 'Compétences')}${link('a-propos', 'À propos')}
        <li><a href="${current === 'a-propos' ? '' : '../a-propos/'}#contact">Contact</a></li>
        <li><a href="../cv/">CV</a></li>
        <li class="needs-webgl"><a href="../3d/">Salle 3D</a></li>`;
  return `
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="../">${esc(profile.name)}<span class="sr-only">, accueil</span></a>
    <nav class="top-nav" aria-label="Navigation principale">
      <ul class="top-links">
        ${links}
      </ul>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
      <ul id="menu" class="menu" hidden>
        ${links}
      </ul>
    </nav>
  </div>
</header>`;
}

const pageTitle = (title: string) => `
    <h1 class="sec-title" tabindex="-1" data-m><span class="mask"><span>${esc(title)}</span></span></h1>`;

// ── projets : trois en avant, les autres sur une ligne ; la fiche s'ouvre en grand ──
/** Au plus trois projets `featured: true`, dans l'ordre de projects.ts. */
const FEATURED_MAX = 3;

const status = (p: Project) => `<span class="status" data-status="${p.status}">${STATUS[p.status]}</span>`;

/** Image du projet : la vraie capture si elle existe, sinon sa baie, ouverte, dans la salle. */
function photo(p: Project, attrs = 'loading="lazy"'): string {
  const file = p.cover ?? publicFile(`salle/photo-${p.id}.webp`);
  if (!file) return '';
  return `<img class="cs-photo" src="../${esc(file)}" alt="${esc(p.cover ? (p.coverAlt ?? '') : 'La baie de ce projet, ouverte, dans la salle 3D.')}" width="1200" height="900" ${attrs} decoding="async">`;
}

/** Le contenu de la fiche. `h` : niveau de titre des rubriques, juste sous celui du projet. */
function caseStudy(p: Project, h: number): string {
  const intro = p.description && p.description !== p.tagline ? paras(p.description) : '';
  const sections = (p.sections ?? [])
    .filter((x) => x.body || x.list?.length)
    .map(
      (x) =>
        `<section class="cs-sec"><h${h} class="cs-h">${esc(x.title)}</h${h}><div>${x.body ? paras(x.body) : ''}${
          x.list?.length ? `<ul>${x.list.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''
        }</div></section>`,
    )
    .join('');
  return `
          <div class="cs" data-sheet-body>
            <dl class="facts">${projectFacts(p)
              .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
              .join('')}</dl>
            <div class="cs-text">
              ${intro ? `<div class="cs-intro">${intro}</div>` : ''}
              ${sections}
              ${p.links.length ? `<ul class="cs-links">${p.links.map((l) => `<li>${ext(l)}</li>`).join('')}</ul>` : ''}
            </div>
          </div>`;
}

/** Avec JS, le titre est un bouton qui ouvre la fiche ; sans JS, la fiche est écrite sous le projet. */
const title = (p: Project, h: number) =>
  `<h${h} class="entry-title"><button type="button" data-open="${esc(p.id)}" aria-haspopup="dialog">${esc(p.title)}</button><span class="entry-title-text">${esc(p.title)}</span></h${h}>`;
const tagline = (p: Project) => (p.tagline ? `<p class="entry-tag">${esc(p.tagline)}</p>` : '');

function featured(p: Project, i: number): string {
  const img = photo(p, i ? 'loading="lazy"' : 'fetchpriority="high"');
  return `
      <li class="entry ft${img ? '' : ' ft-noimg'}" id="${esc(p.id)}" data-m>
        ${img}
        <div class="ft-main">
          ${title(p, 2)}
          ${tagline(p)}
          <p class="ft-meta"><span>${esc([p.context, p.year].filter(Boolean).join(' · '))}</span>${status(p)}</p>
        </div>
        <div class="entry-detail">
          ${caseStudy(p, 3)}
        </div>
      </li>`;
}

const row = (h: number) => (p: Project) => `
      <li class="entry rw" id="${esc(p.id)}" data-m>
        ${title(p, h)}
        <p class="rw-type">${esc(p.context ?? '')}</p>
        <p class="rw-year">${esc(p.year ?? '')}</p>
        <p class="rw-status">${status(p)}</p>
        <div class="entry-detail">
          ${tagline(p)}
          ${photo(p)}
          ${caseStudy(p, h + 1)}
        </div>
      </li>`;

function renderProjects(): string {
  const shown = racked.filter((p) => p.status !== 'slot');
  const top = shown.filter((p) => p.featured).slice(0, FEATURED_MAX);
  const rest = shown.filter((p) => !top.includes(p));
  const list = (cls: string, items: string[]) => (items.length ? `<ul class="${cls}">${items.join('')}\n    </ul>` : '');
  return `
<div class="wrap inner" id="top">
    ${pageTitle('Projets sélectionnés.')}
    ${list(`fts fts-${top.length}`, top.map(featured))}
    ${list('rws', rest.map(row(2)))}
    ${archived.length ? `<h2 class="sub">Archives</h2>${list('rws', archived.map(row(3)))}` : ''}
</div>
${renderSas()}`;
}

// ── compétences : le domaine à gauche, une liste dense à droite ───────────────
function domain(d: SkillDomain, i: number): string {
  const id = esc(d.id);
  return `
    <section class="dom" aria-labelledby="t-${id}" data-m style="--i:${i}">
      <div>
        <h2 id="t-${id}">${esc(d.title)}</h2>
        <p>${esc(d.summary)}</p>
      </div>
      <ul>
        ${d.skills
          .map(
            (s) => `
        <li><span class="skill-name">${esc(s.name)}</span>${
          s.projects?.length
            ? `<span class="used"><span class="sr-only">Vu dans : </span>${s.projects.map((pid) => `<a href="../projets/#${esc(pid)}">${esc(titleOf(pid))}</a>`).join('')}</span>`
            : ''
        }</li>`,
          )
          .join('')}
      </ul>
    </section>`;
}

function renderSkills(): string {
  return `
<div class="wrap inner" id="top">
    ${pageTitle('Ce que je sais faire.')}
    <p class="sec-note">Chaque compétence renvoie au projet qui la montre</p>
    ${skillDomains.map(domain).join('')}
</div>`;
}

// ── à propos, parcours et contact ───────────────────────────────────────────
function renderAbout(): string {
  const mail = profile.email
    ? `<p class="mail"><a href="mailto:${esc(profile.email)}">${esc(profile.email)
        .split('@')
        .map((part, i) => `<span class="nw">${i ? '@' : ''}${part}</span>`)
        .join('<wbr>')}</a><button class="btn copy" type="button" data-copy="${esc(profile.email)}">Copier<span class="sr-only"> l'adresse e-mail</span></button></p>`
    : '';
  return `
<div class="wrap inner" id="top">
    ${pageTitle('À propos.')}
    <div class="about" data-m>
      <div class="about-text">
        ${profile.about.map((p, i) => `<p${i === 0 ? ' class="lead"' : ''}>${esc(p)}</p>`).join('')}
        <p><a class="btn btn--quiet" href="../cv/">Lire le CV</a></p>
      </div>
      <dl class="facts">
        ${profile.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}
      </dl>
    </div>
    <h2 class="sub">Parcours</h2>
    <ol class="path">
      ${profile.timeline
        .map(
          (t) => `
      <li><p class="path-when">${esc(t.when)}</p><p class="path-what"><strong>${esc(t.title)}</strong><br>${esc(t.org)}</p><p class="path-text">${esc(t.text)}</p></li>`,
        )
        .join('')}
    </ol>
    <section id="contact" aria-labelledby="h-contact">
      <h2 id="h-contact" class="sec-title" tabindex="-1" data-m><span class="mask"><span>Contact.</span></span></h2>
      <div data-m>
        ${mail}
        <ul class="rows">${profile.links.map((l) => `<li><span>${esc(l.label)}</span>${ext(l, prettyUrl(l.url))}</li>`).join('')}</ul>
      </div>
    </section>
</div>`;
}

// ── le sas : une porte, la salle derrière ───────────────────────────────────
function renderSas(): string {
  return `
<section id="acces" class="sas" aria-labelledby="h-acces" data-m>
  <div class="sas-view" aria-hidden="true">
    <img src="../salle/sas.webp" alt="" width="1600" height="900" loading="lazy" decoding="async">
    <i class="leaf leaf-l"></i><i class="leaf leaf-r"></i>
  </div>
  <div class="wrap sas-in">
    <div>
      <h2 id="h-acces" class="sec-title" tabindex="-1">Salle 3D</h2>
      <p class="lead">Le même portfolio, en 3D : tu pilotes un petit robot de maintenance entre les baies d’une salle serveur.</p>
      <p>Clavier, souris ou tactile. Chaque baie ouvre la fiche d’un projet ; le coin perso est le long des murs.</p>
      <p class="door-off">La salle 3D a besoin de WebGL 2, indisponible sur cet appareil : la porte reste fermée. Tout le contenu est dans les pages du site.</p>
    </div>
    <a class="btn door needs-webgl" href="../3d/">Entrer dans le datacenter<span class="sr-only"> (version 3D)</span></a>
  </div>
</section>`;
}

function renderFooter(): string {
  return `
<footer class="wrap foot">
  <p>© 2026 ${esc(profile.name)}</p>
  <p><a href="#top">Haut de page</a></p>
</footer>`;
}
