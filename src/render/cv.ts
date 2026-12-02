/**
 * Rendu statique de `/cv/` : le serveur legacy (terminal ambre).
 * Le CV complet, en HTML, généré depuis `src/data/` (rien n'est inventé ici) :
 * lisible, indexable, imprimable. Le PDF n'est proposé que s'il existe (profile.cvPdf).
 */
import { profile } from '../data/profile.ts';
import { archived, racked } from '../data/projects.ts';
import { skillDomains } from '../data/skills.ts';
import type { Step } from '../data/types.ts';
import { cvInfo, esc, ext, prettyUrl, tidy } from './shared.ts';

export function renderCv(): string {
  const pdf = profile.cvPdf;
  const user = esc(profile.firstName.toLowerCase());
  const prompt = `${user}@legacy-01:~$`;
  const cmd = (c: string, id: string, title: string) =>
    `<p class="tl" aria-hidden="true"><span class="pr">${prompt}</span> <span class="cmd">${esc(c)}</span></p>
      <h2 class="cv-h" id="${id}">${esc(title)}</h2>`;
  const steps = (list: Step[]) =>
    `<ol class="cv-steps">${list
      .map(
        (t) =>
          `<li><p class="cv-when">${esc(t.when)}</p><div><p class="cv-what"><strong>${esc(t.title)}</strong> · ${esc(t.org)}</p><p class="cv-text">${esc(t.text)}</p></div></li>`,
      )
      .join('')}</ol>`;
  const done = [...racked, ...archived].filter((p) => p.status === 'online');
  const info: [string, string][] = [
    ['Formation', `${profile.facts.find((f) => f.label === 'Formation')?.value ?? ''}, IUT 1 de Grenoble`],
    ['Alternance', profile.facts.find((f) => f.label === 'Alternance')?.value ?? ''],
  ];
  return tidy(`
<a class="skip-link" href="#contenu">Aller au contenu</a>
<header class="cv-hd">
  <a class="cv-back" href="../"><span aria-hidden="true">←</span> Retour au portfolio</a>
  <p class="cv-hd-tag" aria-hidden="true"><span>DC-01</span><span>legacy-01 · tty1</span></p>
</header>
<main id="contenu" class="cv-main" tabindex="-1">
  <div class="crt">
    <div class="crt-screen">
      <p class="crt-banner" aria-hidden="true">LEGACY-01 · serveur de documents · ${user}@legacy-01</p>
      <h1 class="cv-title">${esc(profile.name)}</h1>
      <p class="cv-role">${esc(profile.role)}</p>
      <dl class="cv-info">
        ${info.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}
        ${profile.email ? `<div><dt>E-mail</dt><dd><a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a></dd></div>` : ''}
        ${profile.links.map((l) => `<div><dt>${esc(l.label)}</dt><dd>${ext(l, prettyUrl(l.url))}</dd></div>`).join('')}
      </dl>
      <p class="cv-act">
        <button class="cv-btn" type="button" data-print hidden>Imprimer / PDF</button>
        ${pdf ? `<a class="cv-btn cv-btn-alt" href="../${esc(pdf.path)}" download="${esc(pdf.fileName)}">Télécharger le PDF <span class="dim">(${esc(cvInfo().label)})</span></a>` : ''}
      </p>

      ${cmd('cat experiences.log', 'experiences', 'Expériences')}
      ${steps(profile.timeline.filter((t) => t.kind === 'experience'))}

      ${cmd('cat formation.log', 'formation', 'Formation')}
      ${steps(profile.timeline.filter((t) => t.kind === 'formation'))}

      ${cmd('ls projets/', 'projets', 'Projets')}
      <ul class="cv-list">${done
        .map((p) => `<li><a href="../#${esc(p.id)}">${esc(p.title)}</a> <span class="dim">— ${esc([p.context, p.year].filter(Boolean).join(', '))}</span></li>`)
        .join('')}</ul>

      ${cmd('cat competences.conf', 'competences', 'Compétences')}
      <dl class="cv-info cv-skills">${skillDomains
        .map((d) => `<div><dt>${esc(d.title)}</dt><dd>${d.skills.map((s) => esc(s.name)).join(', ')}</dd></div>`)
        .join('')}
        <div><dt>Langues</dt><dd>${profile.languages.map(esc).join(', ')}</dd></div>
        <div><dt>Hors ligne</dt><dd>${profile.interests.map(esc).join(', ')}</dd></div>
      </dl>
      <p class="tl tl-end" aria-hidden="true"><span class="pr">${prompt}</span> <span class="caret"></span></p>
    </div>
  </div>
</main>
<footer class="cv-ft">
  <p>© 2026 ${esc(profile.name)}</p>
  <ul>
    <li><a href="../#contact">Contact</a></li>
    ${profile.links.map((l) => `<li>${ext(l)}</li>`).join('')}
  </ul>
</footer>`);
}
