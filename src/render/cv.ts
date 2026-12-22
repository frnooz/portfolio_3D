/**
 * Rendu statique de `/cv/` — même identité que les pages 2D (« Peint au sol »).
 * Le CV complet, en HTML, généré depuis `src/data/` (rien n'est inventé ici) :
 * lisible, indexable, imprimable. Le PDF n'est proposé que s'il existe (profile.cvPdf).
 */
import { profile } from '../data/profile.ts';
import { archived, racked } from '../data/projects.ts';
import { skillDomains } from '../data/skills.ts';
import type { Step } from '../data/types.ts';
import { cvLabel, esc, ext, prettyUrl, tidy } from './shared.ts';

export function renderCv(): string {
  const pdf = profile.cvPdf;
  const fact = (l: string) => profile.facts.find((f) => f.label === l)?.value ?? '';
  const row = (left: string, right: string) => `<li><p class="cv-when">${left}</p><div>${right}</div></li>`;
  const block = (id: string, title: string, rows: string[]) =>
    `<section aria-labelledby="${id}"><h2 id="${id}">${esc(title)}</h2><ul class="cv-rows">${rows.join('')}</ul></section>`;
  const steps = (kind: Step['kind']) =>
    profile.timeline
      .filter((t) => t.kind === kind)
      .map((t) => row(esc(t.when), `<p><strong>${esc(t.title)}</strong> — ${esc(t.org)}</p><p class="cv-text">${esc(t.text)}</p>`));
  const done = [...racked, ...archived].filter((p) => p.status === 'online');
  const info: [string, string][] = [
    ['Formation', esc(`${fact('Formation')}, ${fact('École')}`)],
    ['Promo', esc(fact('Promo'))],
    ['Alternance', esc(fact('Alternance'))],
    ...(profile.email ? [['E-mail', `<a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>`] as [string, string]] : []),
    ...profile.links.map((l): [string, string] => [esc(l.label), ext(l, prettyUrl(l.url))]),
  ];
  return tidy(`
<a class="skip-link" href="#contenu">Aller au contenu</a>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="../">${esc(profile.name)}<span class="sr-only">, retour au portfolio</span></a>
    <p class="top-nav cv-act"><a href="../">Portfolio</a>${
      pdf ? `<a href="../${esc(pdf.path)}" download="${esc(pdf.fileName)}">${esc(cvLabel())}</a>` : ''
    }<button type="button" data-print hidden>Imprimer / PDF</button></p>
  </div>
</header>
<main id="contenu" class="wrap cv-main" tabindex="-1">
  <div class="cv-head">
    <div>
      <h1>${esc(profile.name)}</h1>
      <p class="cv-role">${esc(profile.role)}</p>
    </div>
    <dl class="facts">${info.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
  </div>
  ${block('experiences', 'Expériences', steps('experience'))}
  ${block('formation', 'Formation', steps('formation'))}
  ${block(
    'projets',
    'Projets',
    done.map((p) =>
      row(
        esc([p.context, p.year].filter(Boolean).join(' · ')),
        `<p><strong><a href="../projets/#${esc(p.id)}">${esc(p.title)}</a></strong></p><p class="cv-text">${esc(p.tagline)}</p>`,
      ),
    ),
  )}
  ${block('competences', 'Compétences', [
    ...skillDomains.map((d) => row(esc(d.title), `<p>${d.skills.map((s) => esc(s.name)).join(', ')}</p>`)),
    row('Langues', `<p>${profile.languages.map(esc).join(', ')}</p>`),
    row('Hors ligne', `<p>${profile.interests.map(esc).join(', ')}</p>`),
  ])}
</main>
<footer class="wrap foot">
  <p>© 2026 ${esc(profile.name)}</p>
  <p><a href="../a-propos/#contact">Contact</a></p>
</footer>`);
}
