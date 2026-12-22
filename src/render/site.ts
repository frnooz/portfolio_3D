/**
 * Rendu statique de la page 2D (`/`) — identité « Peint au sol ».
 * La salle serveur en photo, le nom peint sur son sol, une couleur : le jaune du marquage.
 * Toute la page est générée ici depuis `src/data/` : lisible et navigable sans JavaScript.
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

/** Pas de styles dépendant des données : tout est dans site.css. */
export function renderSiteHead(): string {
  return '';
}

export function renderSite(): string {
  return tidy(
    [
      '<a class="skip-link" href="#contenu">Aller au contenu</a>',
      renderHeader(),
      '<main id="contenu" tabindex="-1">',
      renderHero(),
      renderProjects(),
      renderSkills(),
      renderAbout(),
      renderContact(),
      renderSas(),
      '</main>',
      renderFooter(),
      '<div class="toast" role="status" aria-live="polite" aria-atomic="true"></div>',
      '<div class="gate" aria-hidden="true"><i></i><i></i></div>',
    ].join('\n'),
  );
}

// ── en-tête ─────────────────────────────────────────────────────────────────
const SECTIONS = [
  ['projets', 'Projets'],
  ['competences', 'Compétences'],
  ['a-propos', 'À propos'],
  ['contact', 'Contact'],
] as const;

function renderHeader(): string {
  const links = `${SECTIONS.map(([id, label]) => `<li><a href="#${id}" data-nav="${id}">${esc(label)}</a></li>`).join('')}
        <li><a href="./cv/">CV</a></li>
        <li class="needs-webgl"><a href="./3d/">Salle 3D</a></li>`;
  return `
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="#top">${esc(profile.name)}<span class="sr-only">, haut de page</span></a>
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

// ── ouverture : la salle, le nom peint au sol, l'entrée ─────────────────────
/** Un mot, lettre par lettre (peinture à l'arrivée + graisse qui suit le pointeur). */
const letters = (word: string, from: number) =>
  `<span class="w">${[...word].map((ch, i) => `<span class="ch" style="--i:${from + i}">${esc(ch)}</span>`).join('')}</span>`;

function renderHero(): string {
  return `
<section id="top" class="hero" aria-labelledby="h-top">
  <picture class="hero-room">
    <source media="(max-aspect-ratio: 1/1)" srcset="./salle/accueil-portrait.webp" width="800" height="1732">
    <img src="./salle/accueil.webp" alt="La salle serveur du portfolio, en 3D : les baies, le poste de supervision et le robot." width="1920" height="1200" fetchpriority="high">
  </picture>
  <h1 id="h-top" class="hero-name" tabindex="-1"><span class="sr-only">${esc(profile.name)}</span><span aria-hidden="true">${letters(profile.firstName, 0)} ${letters(
    profile.name.replace(profile.firstName, '').trim(),
    profile.firstName.length,
  )}</span></h1>
  <p id="notice" class="notice wrap" role="status" hidden></p>
  <div class="wrap hero-foot">
    <p>${esc(profile.headline)}</p>
    <a class="btn needs-webgl" href="./3d/">Entrer dans le datacenter</a>
  </div>
</section>`;
}

// ── projets : une baie par ligne, la fiche s'ouvre en grand ─────────────────
const status = (p: Project) => `<span class="status" data-status="${p.status}">${STATUS[p.status]}</span>`;

/** Image de la fiche : la vraie capture si elle existe, sinon la baie du projet, ouverte, dans la salle. */
function photo(p: Project): string {
  const file = p.cover ?? publicFile(`salle/photo-${p.id}.webp`);
  if (!file) return '';
  return `<img class="cs-photo" src="./${esc(file)}" alt="${esc(p.cover ? (p.coverAlt ?? '') : 'La baie de ce projet, ouverte, dans la salle 3D.')}" width="1200" height="900" loading="lazy" decoding="async">`;
}

function caseStudy(p: Project): string {
  const intro = p.description && p.description !== p.tagline ? paras(p.description) : '';
  const sections = (p.sections ?? [])
    .filter((x) => x.body || x.list?.length)
    .map(
      (x) =>
        `<section class="cs-sec"><h4>${esc(x.title)}</h4><div>${x.body ? paras(x.body) : ''}${
          x.list?.length ? `<ul>${x.list.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''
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

function entry(p: Project, i: number): string {
  const id = esc(p.id);
  const rack = p.archived ? undefined : publicFile(`salle/baie-${p.id}.webp`);
  const meta = [p.context, p.year].filter(Boolean).map((s) => esc(s!));
  return `
      <li class="entry${p.archived ? ' entry-old' : ''}" id="${id}" data-m style="--i:${i}">
        ${rack ? `<img class="entry-rack" src="./${esc(rack)}" alt="" width="240" height="300" loading="lazy" decoding="async">` : ''}
        <div class="entry-main">
          <h3 class="entry-title"><button type="button" data-open="${id}" aria-haspopup="dialog">${esc(p.title)}</button><span class="entry-title-text">${esc(p.title)}</span></h3>
          <p class="entry-tag">${esc(p.tagline)}</p>
        </div>
        <p class="entry-meta">${meta.join('<br>')}</p>
        <p class="entry-status">${status(p)}</p>
        <div class="entry-detail">
          ${photo(p)}
          ${caseStudy(p)}
        </div>
      </li>`;
}

const sectionHead = (id: string, title: string) => `
    <h2 id="${id}" class="sec-title" tabindex="-1" data-m><span class="mask"><span>${esc(title)}</span></span></h2>`;

function renderProjects(): string {
  return `
<section id="projets" class="sec" aria-labelledby="h-projets">
  <div class="wrap">
    ${sectionHead('h-projets', 'Projets sélectionnés.')}
    <ul class="index">
      ${racked.filter((p) => p.status !== 'slot').map(entry).join('')}
    </ul>
    ${
      archived.length
        ? `<h3 class="sub">Archives</h3>
    <ul class="index">
      ${archived.map(entry).join('')}
    </ul>`
        : ''
    }
  </div>
</section>`;
}

// ── compétences ─────────────────────────────────────────────────────────────
function domain(d: SkillDomain, i: number): string {
  const id = esc(d.id);
  return `
      <section class="dom" aria-labelledby="t-${id}" data-m style="--i:${i}">
        <h3 id="t-${id}">${esc(d.title)}</h3>
        <p class="dom-sum">${esc(d.summary)}</p>
        <ul class="skills">
          ${d.skills
            .map(
              (s) => `
          <li><span class="skill-name">${esc(s.name)}</span>${
            s.projects?.length
              ? `<span class="used"><span class="sr-only">Vu dans : </span>${s.projects.map((pid) => `<a href="#${esc(pid)}" data-sheet="${esc(pid)}">${esc(titleOf(pid))}</a>`).join('')}</span>`
              : ''
          }</li>`,
            )
            .join('')}
        </ul>
      </section>`;
}

function renderSkills(): string {
  return `
<section id="competences" class="sec" aria-labelledby="h-competences">
  <div class="wrap">
    ${sectionHead('h-competences', 'Ce que je sais faire.')}
    <p class="sec-note">Chaque compétence renvoie au projet qui la montre</p>
    <div class="doms">${skillDomains.map(domain).join('')}</div>
  </div>
</section>`;
}

// ── à propos & parcours ─────────────────────────────────────────────────────
function renderAbout(): string {
  return `
<section id="a-propos" class="sec" aria-labelledby="h-a-propos">
  <div class="wrap">
    ${sectionHead('h-a-propos', 'À propos.')}
    <div class="about" data-m>
      <div class="about-text">
        ${profile.about.map((p, i) => `<p${i === 0 ? ' class="lead"' : ''}>${esc(p)}</p>`).join('')}
      </div>
      <dl class="facts">
        ${profile.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}
      </dl>
    </div>
    <h3 class="sub">Parcours</h3>
    <ol class="path">
      ${profile.timeline
        .map(
          (t) => `
      <li><p class="path-when">${esc(t.when)}</p><p class="path-what"><strong>${esc(t.title)}</strong><br>${esc(t.org)}</p><p class="path-text">${esc(t.text)}</p></li>`,
        )
        .join('')}
    </ol>
  </div>
</section>`;
}

// ── contact ─────────────────────────────────────────────────────────────────
function renderContact(): string {
  const rows = [
    ...profile.links.map((l) => `<li><span>${esc(l.label)}</span>${ext(l, prettyUrl(l.url))}</li>`),
    '<li><span>CV</span><a href="./cv/">Lire le CV</a></li>',
  ];
  const mail = profile.email
    ? `<p class="mail"><a href="mailto:${esc(profile.email)}">${esc(profile.email)
        .split('@')
        .map((part, i) => `<span class="nw">${i ? '@' : ''}${part}</span>`)
        .join('<wbr>')}</a><button class="btn copy" type="button" data-copy="${esc(profile.email)}">Copier<span class="sr-only"> l'adresse e-mail</span></button></p>`
    : '';
  return `
<section id="contact" class="sec" aria-labelledby="h-contact">
  <div class="wrap">
    ${sectionHead('h-contact', 'Contact.')}
    <div data-m>
      ${mail}
      <ul class="rows">${rows.join('')}</ul>
    </div>
  </div>
</section>`;
}

// ── le sas : une porte, la salle derrière ───────────────────────────────────
function renderSas(): string {
  return `
<section id="acces" class="sec sas" aria-labelledby="h-acces" data-m>
  <div class="sas-view" aria-hidden="true">
    <img src="./salle/sas.webp" alt="" width="1600" height="900" loading="lazy" decoding="async">
    <i class="leaf leaf-l"></i><i class="leaf leaf-r"></i>
  </div>
  <div class="wrap sas-in">
    <div>
      <h2 id="h-acces" class="sec-title" tabindex="-1">Salle 3D</h2>
      <p class="lead">Le même portfolio, en 3D : tu pilotes un petit robot de maintenance entre les baies d’une salle serveur.</p>
      <p>Clavier, souris ou tactile. Chaque baie ouvre la fiche d’un projet ; le coin perso est le long des murs.</p>
      <p class="door-off">La salle 3D a besoin de WebGL 2, indisponible sur cet appareil : la porte reste fermée. Tout le contenu est sur cette page.</p>
    </div>
    <a class="btn door needs-webgl" href="./3d/">Entrer dans le datacenter<span class="sr-only"> (version 3D)</span></a>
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
