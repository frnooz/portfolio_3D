/**
 * Rendu statique de la page 2D (`/`) — direction « DC-01 — Technical Archive ».
 * Une archive éditoriale : grille 12 colonnes, typographie, filets de 1 px, figures tramées.
 * Toute la page est générée ici depuis `src/data/` : lisible et navigable sans JavaScript.
 * Le thème datacenter reste en signature (figures, numérotation), le spectacle est réservé à la 3D.
 */
import { profile } from '../data/profile.ts';
import { archived, projects, racked } from '../data/projects.ts';
import { skillDomains } from '../data/skills.ts';
import type { Project, SkillDomain } from '../data/types.ts';
import { figure, figureDefs, heroFigure, sasFigure } from './figures.ts';
import { esc, ext, pad2, prettyUrl, tidy } from './shared.ts';

const paras = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((d) => `<p>${esc(d.trim())}</p>`)
    .join('');

const titleOf = (id: string) => {
  const p = projects.find((x) => x.id === id);
  return p?.short ?? p?.title ?? id;
};

const fact = (label: string) => profile.facts.find((f) => f.label === label)?.value ?? '';

/** Pas de styles dépendant des données : tout est dans site.css. */
export function renderSiteHead(): string {
  return '';
}

export function renderSite(): string {
  return tidy(
    [
      figureDefs(),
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
      `<div class="wipe" aria-hidden="true">${Array.from({ length: 14 }, (_, k) => `<i style="--i:${k}"></i>`).join('')}</div>`,
    ].join('\n'),
  );
}

// ── en-tête : une ligne, du texte ───────────────────────────────────────────
const SECTIONS = [
  ['projets', 'Projets'],
  ['competences', 'Compétences'],
  ['a-propos', 'À propos'],
  ['contact', 'Contact'],
  ['acces', 'Salle 3D'],
] as const;

function renderHeader(): string {
  return `
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="#top">NG.<span class="sr-only"> ${esc(profile.name)}, haut de page</span></a>
    <p class="top-meta meta">Portfolio — 2026</p>
    <nav class="top-nav" aria-label="Navigation principale">
      <ul class="top-links">
        <li><a href="#projets" data-nav="projets">Projets</a></li>
        <li><a href="#a-propos" data-nav="a-propos">À propos</a></li>
        <li><a href="#contact" data-nav="contact">Contact</a></li>
        <li><a href="./cv/">CV<span class="arr" aria-hidden="true">↗</span></a></li>
        <li class="needs-webgl"><a href="./3d/">3D<span class="sr-only"> : la salle serveur</span><span class="arr" aria-hidden="true">↗</span></a></li>
      </ul>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
      <ul id="menu" class="menu" hidden>
        ${SECTIONS.map(([id, label]) => `<li><a href="#${id}" data-nav="${id}">${esc(label)}</a></li>`).join('')}
      </ul>
    </nav>
  </div>
</header>`;
}

// ── ouverture : le nom, une bande de métadonnées, un texte, une figure ─────
/** Un mot, lettre par lettre (animation d'entrée + graisse qui suit le pointeur). */
const letters = (word: string, from: number) =>
  `<span class="w">${[...word].map((ch, i) => `<span class="ch" style="--i:${from + i}">${esc(ch)}</span>`).join('')}</span>`;
const frame = (svg: string) => `<div class="fig-frame">${svg}</div>`;
function renderHero(): string {
  const strip = [profile.name, fact('Formation'), fact('École'), `Alternance ${profile.timeline[0]?.when ?? ''}`];
  return `
<section id="top" class="hero" aria-labelledby="h-top">
  <div class="wrap grid">
    <h1 id="h-top" class="hero-name" tabindex="-1"><span class="sr-only">${esc(profile.name)}</span><span aria-hidden="true">${letters(profile.firstName, 0)}${letters(
      profile.name.replace(profile.firstName, '').trim(),
      profile.firstName.length,
    )}</span></h1>
    <ol class="hero-index meta" aria-label="Sommaire">
      ${SECTIONS.map(([id, label], i) => `<li style="--i:${i}"><a href="#${id}"><span>${esc(label)}</span><span>P.${pad2(i + 1)}</span></a></li>`).join('')}
    </ol>
    <ul class="hero-strip meta" aria-label="En bref">
      ${strip.map((s, i) => `<li style="--i:${i}">${esc(s)}</li>`).join('')}
    </ul>
    <div class="hero-text">
      <p class="hero-line">${esc(profile.headline)}</p>
      <p>${esc(profile.about[0])}</p>
      <p id="notice" class="notice" role="status" hidden></p>
    </div>
    <figure class="hero-fig fig" data-m>
      ${frame(heroFigure())}
      <figcaption class="meta"><span>FIG. 01 — Une baie, quatorze unités</span><span>DC-01</span></figcaption>
    </figure>
    <p class="hero-years">${esc(fact('Promo'))}</p>
    <a class="hero-go" href="#projets">Projets<span class="arr" aria-hidden="true">↘</span></a>
  </div>
</section>`;
}

// ── projets : un index numéroté, la fiche s'ouvre en étude de cas ──────────
const statusText = (p: Project) => (p.status === 'building' ? 'En cours' : p.status === 'slot' ? 'À venir' : 'Terminé');

function caseStudy(p: Project, figN: string): string {
  const meta = [
    ['Type', p.context ?? ''],
    ['Année', p.year ?? ''],
    ['Statut', statusText(p)],
    ...(p.facts ?? []).map((f) => [f.label, f.value]),
  ].filter(([, v]) => v);
  const intro = p.description && p.description !== p.tagline ? paras(p.description) : '';
  const sections = (p.sections ?? [])
    .filter((x) => x.body || x.list?.length)
    .map(
      (x) =>
        `<section class="cs-sec"><h4>${esc(x.title.replace(/[.:]?$/, '.'))}</h4><div>${x.body ? paras(x.body) : ''}${
          x.list?.length ? `<ul>${x.list.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''
        }</div></section>`,
    )
    .join('');
  const fig = p.archived
    ? ''
    : `<figure class="cs-fig fig">${p.cover ? `<img src="./${esc(p.cover)}" alt="${esc(p.coverAlt ?? '')}" loading="lazy" decoding="async" width="1600" height="1200">` : frame(figure(p.figure))}<figcaption class="meta"><span>FIG. ${figN} — ${esc(p.figureCaption ?? p.title)}</span></figcaption></figure>`;
  return `
          <div class="cs" data-sheet-body>
            <dl class="cs-meta">${meta.map(([k, v]) => `<div><dt class="meta">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
            ${fig}
            ${intro ? `<div class="cs-intro">${intro}</div>` : ''}
            ${sections}
            ${p.stack.length ? `<p class="cs-stack"><span class="meta">Outils</span> ${p.stack.map(esc).join(', ')}</p>` : ''}
            ${p.links.length ? `<ul class="cs-links">${p.links.map((l) => `<li>${ext(l)}</li>`).join('')}</ul>` : ''}
          </div>`;
}

function entry(p: Project, i: number, old = false): string {
  const id = esc(p.id);
  const n = old ? '' : pad2(i + 1);
  const meta = [p.context, p.year].filter(Boolean).map((s) => esc(s!));
  return `
      <li class="entry${old ? ' entry-old' : ''}" id="${id}" data-m style="--i:${i}">
        <p class="entry-n meta" aria-hidden="true">${old ? '—' : n}</p>
        ${old ? '' : `<div class="entry-fig fig">${p.cover ? `<img src="./${esc(p.cover)}" alt="" loading="lazy" decoding="async" width="1600" height="1200">` : frame(figure(p.figure))}</div>`}
        <div class="entry-main">
          <h3 class="entry-title"><button type="button" data-open="${id}" aria-haspopup="dialog">${esc(p.title)}</button><span class="entry-title-text">${esc(p.title)}</span></h3>
          <p class="entry-tag">${esc(p.tagline)}</p>
        </div>
        <p class="entry-meta meta">${meta.join('<br>')}${p.status === 'building' ? '<br><span class="entry-live">En cours</span>' : ''}</p>
        <span class="entry-arr" aria-hidden="true">→</span>
        <div class="entry-detail">
          <p class="cs-kicker meta">${old ? 'Archive' : `Projet ${n}`}${p.year ? ` / ${esc(p.year)}` : ''}</p>
          <p class="cs-tag">${esc(p.tagline)}</p>
          ${caseStudy(p, pad2(i + 2))}
        </div>
      </li>`;
}

function sectionHead(n: string, label: string, id: string, title: string, aside = ''): string {
  return `
    <div class="sec-head" data-m>
      <p class="meta sec-n">${esc(n)} / ${esc(label)}</p>
      <h2 id="${id}" tabindex="-1"><span class="mask"><span>${title}</span></span></h2>
      ${aside ? `<p class="meta sec-aside">${aside}</p>` : ''}
    </div>`;
}

function renderProjects(): string {
  const real = racked.filter((p) => p.status !== 'slot');
  const years = projects
    .map((p) => p.year ?? '')
    .join(' ')
    .match(/20\d\d/g)
    ?.map(Number)
    .sort((a, b) => a - b);
  const span = years?.length ? `${years[0]} — ${years[years.length - 1]}` : '';
  return `
<section id="projets" class="sec" aria-labelledby="h-projets">
  <div class="wrap">
    ${sectionHead('01', 'Index', 'h-projets', 'Projets sélectionnés.', `${real.length} projets · ${archived.length} archives${span ? `<br>${span}` : ''}`)}
    <ol class="index" data-m>
      ${real.map((p, i) => entry(p, i)).join('')}
    </ol>
    ${
      archived.length
        ? `<h3 class="sub meta" data-m>Archives</h3>
    <ul class="index index-old">
      ${archived.map((p, i) => entry(p, i, true)).join('')}
    </ul>`
        : ''
    }
  </div>
</section>`;
}

// ── compétences : trois colonnes typographiques ────────────────────────────
function domain(d: SkillDomain, i: number): string {
  const id = esc(d.id);
  return `
      <section class="dom" aria-labelledby="t-${id}" data-m style="--i:${i}">
        <p class="meta">${pad2(i + 1)}</p>
        <h3 id="t-${id}">${esc(d.title)}</h3>
        <p class="dom-sum">${esc(d.summary)}</p>
        <ul class="skills">
          ${d.skills
            .map(
              (s, k) => `
          <li style="--i:${k}"><span class="skill-name">${esc(s.name)}</span>${
            s.projects?.length
              ? `<span class="used meta"><span class="sr-only">Vu dans : </span>${s.projects.map((pid) => `<a href="#${esc(pid)}" data-sheet="${esc(pid)}">${esc(titleOf(pid))}</a>`).join('')}</span>`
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
    ${sectionHead('02', 'Expertise', 'h-competences', 'Ce que je sais faire.', 'Chaque compétence renvoie<br>au projet qui la montre')}
    <div class="doms">${skillDomains.map(domain).join('')}</div>
  </div>
</section>`;
}

// ── à propos & parcours ─────────────────────────────────────────────────────
function renderAbout(): string {
  return `
<section id="a-propos" class="sec" aria-labelledby="h-a-propos">
  <div class="wrap">
    ${sectionHead('03', 'À propos', 'h-a-propos', 'À propos.')}
    <div class="about grid" data-m>
      <div class="about-text">
        ${profile.about.map((p, i) => `<p${i === 0 ? ' class="lead"' : ''}>${esc(p)}</p>`).join('')}
      </div>
      <dl class="facts">
        ${profile.facts.map((f) => `<div><dt class="meta">${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}
      </dl>
    </div>
    <h3 class="sub meta" data-m>Parcours</h3>
    <ol class="path">
      ${profile.timeline
        .map(
          (t, i) => `
      <li data-m style="--i:${i}"><p class="path-when meta">${esc(t.when)}</p><p class="path-what"><strong>${esc(t.title)}</strong><br>${esc(t.org)}</p><p class="path-text">${esc(t.text)}</p></li>`,
        )
        .join('')}
    </ol>
  </div>
</section>`;
}

// ── contact ────────────────────────────────────────────────────────────────
function renderContact(): string {
  const rows: string[] = [];
  for (const l of profile.links) rows.push(`<li><span class="meta">${esc(l.label)}</span>${ext(l, prettyUrl(l.url))}</li>`);
  rows.push(`<li><span class="meta">CV</span><a href="./cv/">Lire le CV<span class="arr" aria-hidden="true">→</span></a></li>`);
  const mail = profile.email
    ? `<p class="mail"><a href="mailto:${esc(profile.email)}">${esc(profile.email)
        .split('@')
        .map((part, i) => `<span class="nw">${i ? '@' : ''}${part}</span>`)
        .join('<wbr>')}</a><button class="copy" type="button" data-copy="${esc(profile.email)}">Copier<span class="sr-only"> l'adresse e-mail</span></button></p>`
    : '';
  return `
<section id="contact" class="sec" aria-labelledby="h-contact">
  <div class="wrap">
    ${sectionHead('04', 'Contact', 'h-contact', 'Contact.')}
    <div class="contact" data-m>
      ${mail}
      <ul class="rows">${rows.join('')}</ul>
    </div>
  </div>
</section>`;
}

// ── le sas vers la salle 3D ────────────────────────────────────────────────
function renderSas(): string {
  return `
<section id="acces" class="sec sas" aria-labelledby="h-acces">
  <div class="wrap">
    ${sectionHead('05', 'Expérience interactive', 'h-acces', 'DC-01.')}
    <div class="sas-in grid" data-m>
      <div class="sas-text">
        <p class="lead">Le même portfolio, en 3D : tu pilotes un petit robot de maintenance entre les baies d’une salle serveur.</p>
        <p>Clavier, souris ou tactile. Chaque baie ouvre la fiche d’un projet ; le coin perso est le long des murs.</p>
        <p class="sas-go"><a class="door" href="./3d/">Entrer dans le datacenter<span class="sr-only"> (version 3D)</span><span class="arr" aria-hidden="true">↗</span></a></p>
        <p class="door-off">La salle 3D a besoin de WebGL 2, indisponible sur cet appareil : la porte reste fermée. Tout le contenu est sur cette page.</p>
      </div>
      <figure class="sas-fig fig">
        ${frame(sasFigure())}
        <figcaption class="meta"><span>FIG. ${pad2(racked.filter((p) => p.status !== 'slot').length + 2)} — Sas d’accès, salle serveur</span><span>DC-01</span></figcaption>
      </figure>
    </div>
  </div>
</section>`;
}

function renderFooter(): string {
  return `
<footer class="foot">
  <div class="wrap foot-in meta">
    <p>© 2026 ${esc(profile.name)}</p>
    <p>DC-01 — Technical Archive</p>
    <p><a href="#top">Haut de page<span class="arr" aria-hidden="true">↑</span></a></p>
  </div>
</footer>`;
}
