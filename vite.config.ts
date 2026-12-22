import { defineConfig, type Plugin, type ViteDevServer } from 'vite';
import { resolve } from 'node:path';
import * as siteRender from './src/render/site.ts';
import * as cvRender from './src/render/cv.ts';

const root = import.meta.dirname;
const PAGES: siteRender.PageName[] = ['projets', 'competences', 'a-propos'];

/**
 * Pré-rendu : l'accueil, les pages intérieures et /cv/ sont générés en HTML statique depuis src/data/
 * → valides W3C, lisibles sans JavaScript, indexables, et le LCP n'attend pas le JS.
 */
function prerender(): Plugin {
  let server: ViteDevServer | undefined;
  const load = async () => {
    if (!server) return { site: siteRender, cv: cvRender };
    return {
      site: (await server.ssrLoadModule('/src/render/site.ts')) as typeof siteRender,
      cv: (await server.ssrLoadModule('/src/render/cv.ts')) as typeof cvRender,
    };
  };
  return {
    name: 'dc01-prerender',
    configureServer(s) {
      server = s;
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        const file = ctx.filename.replace(/\\/g, '/');
        const r = await load();
        if (file.endsWith('/cv/index.html')) return html.replace(/[ \t]*<!--CV-->/, r.cv.renderCv());
        if (isRoot(file)) return html.replace('<!--SITE-HEAD-->', r.site.renderHomeHead()).replace(/[ \t]*<!--SITE-->/, r.site.renderHome());
        const page = PAGES.find((p) => file.endsWith(`/${p}/index.html`));
        return page ? html.replace(/[ \t]*<!--SITE-->/, r.site.renderPage(page)) : html;
      },
    },
    handleHotUpdate({ file, server: s }) {
      if (file.includes('/src/data/') || file.includes('/src/render/')) s.ws.send({ type: 'full-reload' });
    },
  };
}

/**
 * Précharge la police du premier écran des pages 2D et du CV (Archivo, la seule) : elle arrive avant le premier
 * rendu → pas de changement de police visible ni de décalage.
 *  - /3d/ : rien. Mesuré : précharger polices et scène y passait devant ce qui conditionne le premier
 *    affichage de l'écran de boot (FCP et LCP plus tardifs), pour un gain nul à la fermeture.
 *  Les polices de la salle (FONTS_3D) servent au préchargement depuis / (voir salleAssets).
 */
const FONTS_2D = [/archivo-latin-wdth-normal-.*\.woff2$/];
const FONTS_3D = [...FONTS_2D, /ibm-plex-mono-latin-[56]00-normal-.*\.woff2$/];

/** Ce dont on a besoin du bundle (chunks et assets de Rolldown). */
type Bundle = Record<
  string,
  {
    type: string;
    fileName: string;
    imports?: string[];
    dynamicImports?: string[];
    isEntry?: boolean;
    facadeModuleId?: string | null;
    viteMetadata?: { importedCss: Set<string> };
  }
>;
const isRoot = (file: string) => file === `${root.replace(/\\/g, '/')}/index.html`;

const fontFiles = (bundle: Bundle, wanted: RegExp[]) => Object.keys(bundle).filter((f) => wanted.some((re) => re.test(f)));

/** Tous les fichiers JS atteignables depuis `file` par imports statiques. */
function staticClosure(bundle: Bundle, file: string, seen = new Set<string>()): Set<string> {
  const c = bundle[file];
  if (!c || c.type !== 'chunk' || seen.has(file)) return seen;
  seen.add(file);
  for (const i of c.imports ?? []) staticClosure(bundle, i, seen);
  return seen;
}

function preloadFonts(): Plugin {
  return {
    name: 'dc01-preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const file = ctx.filename.replace(/\\/g, '/');
        if (!ctx.bundle || file.includes('/3d/') || file.includes('/classique/')) return html;
        const prefix = isRoot(file) ? './' : '../';
        const links = fontFiles(ctx.bundle, FONTS_2D).map(
          (f) => `<link rel="preload" href="${prefix}${f}" as="font" type="font/woff2" crossorigin>`,
        );
        if (!links.length) return html;
        return html.replace('</title>', `</title>\n    ${links.join('\n    ')}`);
      },
    },
  };
}

/**
 * Les pages 2D portent (sur <body>) la liste des fichiers de la salle 3D, aux noms hachés :
 * src/site/boot.ts les précharge au clic, pendant que la porte se referme. Rien n'est téléchargé au
 * chargement de la page ni au simple survol.
 */
function salleAssets(): Plugin {
  return {
    name: 'dc01-salle-assets',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const file = ctx.filename.replace(/\\/g, '/');
        const home = isRoot(file);
        if (!ctx.bundle || !(home || PAGES.some((p) => file.endsWith(`/${p}/index.html`)))) return html;
        const bundle: Bundle = ctx.bundle;
        const salle = Object.values(bundle).find(
          (c) => c.type === 'chunk' && c.isEntry && c.facadeModuleId?.replace(/\\/g, '/').endsWith('/3d/index.html'),
        );
        if (!salle) return html;
        const js = staticClosure(bundle, salle.fileName);
        for (const d of salle.dynamicImports ?? []) staticClosure(bundle, d, js);
        const css = new Set<string>();
        for (const f of js) for (const s of bundle[f].viteMetadata?.importedCss ?? []) css.add(s);
        const list = [...css, ...js, ...fontFiles(bundle, FONTS_3D)].map((f) => `${home ? './' : '../'}${f}`).join(' ');
        return html.replace('<body ', `<body data-salle="${list}" `);
      },
    },
  };
}

export default defineConfig({
  // Chemins relatifs : le site marche sur GitHub Pages (/portfolio_3d/), Vercel ou un domaine perso.
  base: './',
  plugins: [prerender(), preloadFonts(), salleAssets()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 2048,
    // sert à scripts/budget.mjs pour mesurer tout le JS atteignable depuis chaque page 2D
    manifest: true,
    // le chunk three.js (~175 Ko gzip) n'est chargé que dans /3d/, jamais sur les pages 2D
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: {
        site: resolve(root, 'index.html'),
        ...Object.fromEntries(PAGES.map((p) => [p, resolve(root, `${p}/index.html`)])),
        salle: resolve(root, '3d/index.html'),
        cv: resolve(root, 'cv/index.html'),
        classique: resolve(root, 'classique/index.html'),
      },
    },
  },
});
