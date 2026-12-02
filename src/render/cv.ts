/**
 * Rendu statique de `/cv/` — même direction que la page 2D (« Technical Archive »).
 * Le CV complet, en HTML, généré depuis `src/data/` (rien n'est inventé ici) :
 * lisible, indexable, imprimable. Le PDF n'est proposé que s'il existe (profile.cvPdf).
 */
import { profile } from '../data/profile.ts';
import { archived, racked } from '../data/projects.ts';
import { skillDomains } from '../data/skills.ts';
import type { Step } from '../data/types.ts';
import { cvInfo, esc, ext, pad2, prettyUrl, tidy } from './shared.ts';

export function renderCv(): string {
  const pdf = profile.cvPdf;
  const fact = (l: string) => profile.facts.find((f) => f.label === l)?.value ?? '';
  const head = (n: number, id: string, title: string) =>
    `<div class="cv-sh"><p class="meta">${pad2(n)}</p><h2 id="${id}">${esc(title)}</h2></div>`;
  const steps = (list: Step[]) =>
    `<ol class="cv-rows">${list
      .map(
        (t) =>
          `<li><p class="meta cv-when">${esc(t.when)}</p><div><p class="cv-what"><strong>${esc(t.title)}</strong> — ${esc(t.org)}</p><p class="cv-text">${esc(t.text)}</p></div></li>`,
      )
      .join('')}</ol>`;
  const done = [...racked, ...archived].filter((p) => p.status === 'online');
  const info: [string, string][] = [
    ['Formation', `${fact('Formation')}, ${fact('École')}`],
    ['Promo', fact('Promo')],
    ['Alternance', fact('Alternance')],
  ];
  return tidy(`
<a class="skip-link" href="#contenu">Aller au contenu</a>
<header class="cv-top">
  <div class="cv-wrap cv-top-in">
    <a class="cv-brand" href="../">NG.<span class="sr-only"> Retour au portfolio</span></a>
    <p class="meta cv-top-meta">Curriculum vitæ — 2026</p>
    <p class="cv-top-act"><a href="../">← Portfolio</a><button class="cv-print" type="button" data-print hidden>Imprimer / PDF</button>${
      pdf ? `<a href="../${esc(pdf.path)}" download="${esc(pdf.fileName)}">PDF <span class="meta">(${esc(cvInfo().label)})</span></a>` : ''
    }</p>
  </div>
</header>
<main id="contenu" class="cv-wrap cv-main" tabindex="-1">
  <h1 class="cv-name">${esc(profile.name)}</h1>
  <p class="cv-role">${esc(profile.role)}</p>
  <dl class="cv-info">
    ${info.map(([k, v]) => `<div><dt class="meta">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}
    ${profile.email ? `<div><dt class="meta">E-mail</dt><dd><a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a></dd></div>` : ''}
    ${profile.links.map((l) => `<div><dt class="meta">${esc(l.label)}</dt><dd>${ext(l, prettyUrl(l.url))}</dd></div>`).join('')}
  </dl>

  <section aria-labelledby="experiences">${head(1, 'experiences', 'Expériences')}${steps(profile.timeline.filter((t) => t.kind === 'experience'))}</section>
  <section aria-labelledby="formation">${head(2, 'formation', 'Formation')}${steps(profile.timeline.filter((t) => t.kind === 'formation'))}</section>
  <section aria-labelledby="projets">${head(3, 'projets', 'Projets')}
    <ol class="cv-rows">${done
      .map((p) => `<li><p class="meta cv-when">${esc([p.context, p.year].filter(Boolean).join(' · '))}</p><div><p class="cv-what"><a href="../#${esc(p.id)}">${esc(p.title)}</a></p><p class="cv-text">${esc(p.tagline)}</p></div></li>`)
      .join('')}</ol>
  </section>
  <section aria-labelledby="competences">${head(4, 'competences', 'Compétences')}
    <dl class="cv-rows cv-dl">${skillDomains
      .map((d) => `<div><dt class="meta cv-when">${esc(d.title)}</dt><dd>${d.skills.map((s) => esc(s.name)).join(', ')}</dd></div>`)
      .join('')}
      <div><dt class="meta cv-when">Langues</dt><dd>${profile.languages.map(esc).join(', ')}</dd></div>
      <div><dt class="meta cv-when">Hors ligne</dt><dd>${profile.interests.map(esc).join(', ')}</dd></div>
    </dl>
  </section>
</main>
<footer class="cv-wrap">
  <div class="cv-foot meta">
    <p>© 2026 ${esc(profile.name)}</p>
    <p><a href="../#contact">Contact</a></p>
  </div>
</footer>`);
}
