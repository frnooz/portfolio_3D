# DC-01 — portfolio de Noah Guglielmino

Un portfolio sur le thème de la **salle serveur**, en deux versions :
une page 2D courte et calme (une baie illustrée, des cartes projet avec écran, une couleur
d'ambiance), et au bout, une porte de sas qui ouvre sur la **salle 3D** où l'on pilote un robot
de maintenance.

![Le hero de la page 2D : le nom à côté d'une baie de serveurs illustrée](docs/2d-hero.jpg)

| Projets | Compétences |
| --- | --- |
| ![Les projets en cartes avec un écran-terminal](docs/2d-projets.jpg) | ![Les compétences en trois colonnes](docs/2d-competences.jpg) |

| Le sas vers la 3D | La salle 3D |
| --- | --- |
| ![La porte du sas vers la salle 3D](docs/2d-sas.jpg) | ![L'arrivée dans la salle serveur : les sept baies projet, le poste NOC et le robot](docs/salle.jpg) |

| Page | Rôle |
| --- | --- |
| `/` | **La page 2D complète**, HTML pré-rendu au build depuis `src/data/`. |
| `/cv/` | Le CV sur un « serveur legacy » (terminal ambre ; papier listing en thème clair). |
| `/3d/` | La salle serveur interactive (Three.js, chargée seulement ici). Accès : la porte en bas de `/`, ou le bouton « 3D » de la navigation. |
| `/classique/` | Ancienne adresse : redirige vers `/` (en gardant l'ancre `#projets`…). |

---

## Lancer en local

```bash
npm install
npm run dev        # http://localhost:5173
```

## Vérifier (avant chaque commit)

```bash
npm run build          # tsc --noEmit + vite build
npm run validate       # html-validate + validateur W3C Nu (Java 11 ou plus)
npm run budget         # JS de la page 2D, gzip, librairies comprises (échoue > 80 Ko)
npm run a11y           # axe-core sur / et /cv/, thèmes sombre et clair, avec et sans animations
npm run layout         # nom sur 2 lignes au plus et aucun débordement, à 320, 390, 768 et 1440 px (normal, reduced-motion, sans JS)
npm run shots          # captures 1440×900, 390×844, reduced-motion, sans JS → ./shots/
npm run lighthouse     # Lighthouse desktop sur / et /cv/
```

`a11y`, `layout`, `shots` et `lighthouse` pilotent le Edge ou le Chrome **déjà installé** (aucun navigateur
téléchargé) ; un autre chemin se donne avec `BROWSER_PATH=…`. Le site est servi sous `/portfolio_3d/`,
comme sur GitHub Pages.

## Ajouter / modifier un projet

Tout le contenu vit dans `src/data/` — **ni la page 2D ni la scène 3D ne se touchent** :

| Fichier | Contenu |
| --- | --- |
| `src/data/projects.ts` | Une entrée = une carte projet (2D) et une baie dans la salle (3D). `archived: true` : listé dans « Plus anciens » (2D), sans baie. |
| `src/data/skills.ts` | Un domaine = une colonne (2D) / une baie (3D) ; une compétence = une ligne avec l'endroit où je m'en suis servi et les projets liés (pas de jauge). |
| `src/data/profile.ts` | Hero, À propos, parcours, contact, CV. |
| `src/data/perso.ts` | Le coin perso de la salle 3D : textes des panneaux (Saint Jean, escalade, guitare, Gris Poil). |

```ts
// src/data/projects.ts
{
  id: 'mon-projet',               // ancre de la fiche : /#mon-projet (2D) et /3d/#mon-projet
  title: 'Mon projet',
  short: 'Mon projet',            // nom court : liens depuis les compétences, étiquettes 3D
  status: 'online',               // 'online' (LED verte) | 'building' (ambre) | 'slot' (baie vide)
  hostname: 'mon-projet-prod-01', // affiché dans l'écran de la carte
  tagline: 'Une phrase d’accroche.',
  description: 'Paragraphe 1.\n\nParagraphe 2.',
  context: 'SAE / alternance / perso',
  year: '2026',
  facts: [{ label: 'Durée', value: '40 h' }, { label: 'Rôle', value: 'Dev' }],
  sections: [                     // rubriques de la fiche ; une rubrique vide est masquée
    { title: 'Le contexte', body: '…' },
    { title: 'Ce que j’ai fait', list: ['…', '…'] },
  ],
  stack: ['Docker', 'Kubernetes'],
  links: [{ label: 'Code source', url: 'https://github.com/…', kind: 'github' }],
  cover: 'projets/mon-projet.webp', // optionnel : capture dans public/projets/, format ~16:10
  coverAlt: 'Écran d’accueil de Mon projet',
},
```

Sans `cover`, l'écran de la carte affiche un terminal généré depuis les données (hostname,
statut, stack). Les emplacements `slot` sont regroupés en une seule carte « N emplacements libres ».

**Le CV** (`/cv/`) est généré en HTML depuis `profile.ts`, `projects.ts` et `skills.ts` : lisible,
indexable et imprimable (bouton « Imprimer / PDF »). Pour proposer aussi un PDF, dépose-le dans
`public/cv/` et renseigne `cvPdf` dans `profile.ts` : les boutons « Télécharger » apparaissent tout seuls.

**Rien de confidentiel** : pas de ville, d'adresse, de téléphone, d'adresses IP ni de configuration
de l'entreprise dans `src/data/`.

### À compléter

- [ ] Fiches d'**UbeRTaxi** et de l'**alternance** quand les projets avancent (`projects.ts`)
- [ ] Les **captures** des projets (`cover` dans `projects.ts`, fichiers dans `public/projets/`)
- [ ] Un **CV PDF** à jour (optionnel, voir plus haut)

## Structure

```
index.html               coquille de /  (<!--SITE--> remplacé au build)
cv/index.html            coquille de /cv/
classique/index.html     redirection vers /
3d/index.html            la salle 3D
src/data/                SEULE source de contenu
src/render/              rendu HTML statique, exécuté par Vite (Node) au build
  site.ts                  toutes les sections de /
  figures.ts               les figures tramées (SVG déterministes)
  cv.ts                    /cv/
  shared.ts                statuts, codes d'inventaire, liens externes
src/site/                page 2D côté navigateur
  boot.ts                  un seul petit script, sans librairie (~2 Ko gzip)
  site.css                 toute la page (thème sombre/clair, impression)
src/cv/                  styles de /cv/ (aucun JS utile)
src/three/               la salle 3D
scripts/                 vérifications (captures, axe, mise en page, Lighthouse, budget)
```

## La page 2D — « DC-01 — Technical Archive »

Swiss design × documentation industrielle × portfolio éditorial. La 2D a sa propre identité
(une archive claire, typographique) ; le spectacle est réservé à la 3D.

**Système.** Grille 12 colonnes (4 en mobile), largeur max 1360 px, marges 64 px / 20 px,
sections espacées de 96–144 px, filets de 1 px, arrondis 0–2 px, **aucune ombre, aucun dégradé**,
transitions de 150–250 ms, alignement à gauche.

| Rôle | Police | Valeur |
| --- | --- | --- |
| Titres | Space Grotesk | hero jusqu'à 196 px (suit la largeur : toujours 2 lignes), sections 40–64 px, projets 24–32 px |
| Texte | IBM Plex Sans | 16–18 px |
| Métadonnées | IBM Plex Mono | 11–12 px, capitales — jamais pour le texte courant |

| Couleur | Clair | Sombre |
| --- | --- | --- |
| Fond | `#F2F1ED` | `#131513` |
| Texte | `#171917` | `#ECEBE6` |
| Texte secondaire | `#565A53` | `#A7ABA2` |
| Séparateurs | `#CECEC6` | `#2C302B` |
| Accent (signature, rare) | `#315D46` | `#8FC2A5` |

**Signature graphique : les figures tramées** (`src/render/figures.ts`). Un champ de lignes
fines ; la forme apparaît là où elles s'épaississent. Une figure par projet (`figure` dans
`projects.ts` : baie, radar, trajet, cluster…), numérotée « FIG. 0n ». Une vraie capture
(`cover`) la remplace dès qu'elle existe.

| Bloc | Contenu |
| --- | --- |
| En-tête | `NG.` + une ligne de liens texte. Section courante soulignée. Sous 560 px, un bouton « Menu » ouvre la liste de toutes les sections (`Échap`, tap dehors ou choix : il se referme). |
| Ouverture | Le nom en très grand, un sommaire paginé (P.01…, à droite du nom ; sous le nom sur petit écran), une bande de métadonnées, un texte et FIG. 01 en composition asymétrique. |
| 01 / Index | Les projets en lignes numérotées (n°, figure, titre, métadonnées). Clic → étude de cas dans un panneau latéral (`<dialog>`) : métadonnées, figure, rubriques. Archives en lignes simples. |
| 02 / Expertise | Trois colonnes typographiques ; chaque compétence renvoie au projet qui la montre. |
| 03 / À propos | Texte, faits, parcours en tableau. |
| 04 / Contact | L'e-mail en grand (+ copier), GitHub, CV. |
| 05 / DC-01 | Le sas vers la 3D : une figure de porte dont les vantaux s'écartent au survol. |

**Motion design — une seule grammaire, empruntée à la salle serveur.**
- Ouverture : le nom monte lettre par lettre, le filet se trace, les métadonnées « se tapent »,
  FIG. 01 s'imprime ligne à ligne (barre de scan) puis les serveurs glissent dans la baie.
- Le nom suit le pointeur : la graisse de Space Grotesk (police variable) passe de 500 à 700
  autour de la souris.
- Barre de lecture dans le filet de l'en-tête (`animation-timeline: scroll()`).
- À l'entrée à l'écran, une fois : filets tracés, titres qui sortent d'un masque, lignes de
  l'index en cascade, figures imprimées, compétences qui s'allument une à une.
- Survol d'un projet : la ligne se sélectionne, la figure se rescanne, le titre avance.
- Fiche : le panneau glisse, puis son contenu en cascade ; fermeture animée (Échap compris).
- Vers la 3D : un store à lamelles (la trame des figures) se ferme sur la page.

Tout est en CSS, déclenché par un `IntersectionObserver` ; sans JS ou avec
`prefers-reduced-motion`, rien n'est caché et rien ne bouge.

`/cv/` suit la même direction : un document en grille, imprimable tel quel.

### Décisions

- **Le HTML est complet sans JS.** Tout est pré-rendu ; sans JS, le détail des projets est
  affiché directement dans les cartes.
- **Aucune librairie** : GSAP et Lenis ont été retirés avec l'ancienne version, trop chargée.
  JS de la page : ~2 Ko gzip.
- **Aucun contenu inventé** : tout vient de `src/data/` ; seuls des repères d'interface
  (numéros, « FIG. », « DC-01 ») sont ajoutés.
- **Sans WebGL 2** : la porte reste fermée (ce n'est plus un lien), avec un message clair, et le
  bouton « 3D » disparaît. `/3d/` sans WebGL renvoie sur `/` avec un avis.

## Dans la salle (3D)

| Action | Clavier | Souris / tactile |
| --- | --- | --- |
| Se déplacer | `ZQSD`, `WASD` ou flèches (AZERTY et QWERTY sans réglage) | glisser au doigt (joystick flottant) |
| Turbo | `Maj` | — |
| Aller vers une baie | `M` → plan de salle → `Entrée` | clic / tap sur la baie ou le sol |
| Lire le panneau | `Entrée` ou `E` | — |
| Fermer le panneau | `Échap` | bouton × |
| Ping | `Espace` | — |

À l'arrivée, le robot, le poste NOC et la première allée tiennent dans l'image : **allée A = les projets**,
juste devant l'entrée ; **allée B = les compétences**, derrière ; le CV (legacy) au fond.
Le nom de chaque baie est écrit au-dessus d'elle ; si deux étiquettes se gênent, la plus loin du robot se
réduit à son code. Au survol, la baie s'allume et son étiquette passe devant.

Approche une baie : elle s'ouvre, ses serveurs glissent hors des rails et le panneau apparaît.
En pilote automatique, le robot n'ouvre que sa destination : les baies croisées en route restent fermées
et ne comptent pas dans l'inventaire. Il se gare à côté de l'objet, pour ne pas le cacher, et les néons
s'effacent devant lui tant que la fiche est ouverte.
Il y a aussi un inventaire de visite, des liens directs vers chaque baie (`/3d/#scanopy`)… et une commande à ne pas taper.

### L'appart (coin perso)

Au centre, le datacenter. Sur les côtés, « l'appart » : une bande de 2,4 m le long de chaque mur,
avec parquet, murs chauds (enduit, soubassement bois) et guirlande lumineuse. Les climatiseurs sont
contre le mur du fond.

- **Mur gauche** (du fond vers l'entrée) : raviole Saint Jean et bibliothèque, coin lecture
  (fauteuil, guéridon, galerie de cadres), salon (canapé, table basse, lampadaire, posters),
  Gris Poil sur son arbre à chat avec ses étagères murales, meuble vinyles (platine, enceintes,
  pochettes encadrées), coin musique, porte-manteau et chaussures à l'entrée.
- **Mur droit** : mur de bloc au fond, banquette sous la fenêtre, bureau avec homelab et cartons
  de câbles, coin TV (console, pouf, étagère, horloge), coin café (machine, frigo, bocaux).
- Des plantes un peu partout.

Quatre objets, cliquables comme les baies, réagissent quand le robot s'en approche (textes dans `src/data/perso.ts`) :

| Objet | Réaction |
| --- | --- |
| Raviole géante (Saint Jean, l'alternance) | tourne sur son socle, fume plus fort |
| Pan d'escalade, bloc violet 6C–7A | les prises violettes s'allument, le robot tente un saut |
| Strat vert turquoise, ampli, pedalboard | le voyant de l'ampli s'emballe ; avec le son, un accord saturé (synthétisé) |
| Gris Poil, sur son arbre à chat | ouvre les yeux et miaule ; un ping (Espace) le réveille |

Un compteur « Coin perso 0/4 » apparaît au premier objet trouvé. Tout le mobilier est généré en
code et fusionné par matériau (une quinzaine de draw calls), sans aucun modèle à télécharger.

## Sous le capot (3D)

- **Vite + TypeScript + Three.js** sans framework (le repo n'était pas en React → pas de R3F,
  bundle plus léger).
- **Zéro modèle, zéro texture à télécharger** : robot, baies, câbles et décor sont générés
  en code (low-poly) ; façades de serveurs, LEDs, sol technique et câbles lumineux sont
  dessinés dans les shaders ; écrans et étiquettes en Canvas 2D. Les polices sont auto-hébergées
  en woff2 (sous-ensembles chargés à la demande).
- **InstancedMesh** pour toutes les baies : 5 draw calls quel que soit le nombre de projets.
  Clignotement des LEDs 100 % GPU.
- **Physique maison** : cercle contre boîtes, avec glissement le long des obstacles.
  **Pathfinding A\*** sur grille de 25 cm pour le pilote automatique.
- **Post-process** : bloom en demi-résolution, vignette légère, grain. **Qualité adaptative**
  sur 3 niveaux selon les fps mesurés (résolution, bloom, effets volumétriques) : elle descend tout de
  suite si ça rame, et remonte d'un cran après 10 s stables. Chaque remontée ratée double l'attente, et la
  troisième est la dernière : pas d'oscillation (`systems/quality.ts`).
  Une alerte propose la version 2D si l'appareil n'arrive pas à suivre.
- **Son 100 % Web Audio** (ventilation, ronflement 50 Hz, turbine du robot), coupé par défaut.
- **Écran de boot honnête** : chaque `[ OK ]` attend une vraie étape (import de three.js,
  polices, construction de la scène, compilation des shaders), puis il reste au plus 0,7 s de mise en scène.
  Dès la deuxième visite : pas d'attente ajoutée et intro accélérée (1,6 s au lieu de 3,9 s).

> Une réécriture « perf » du post-process 3D a été tentée (commit `6dcc2c0`) puis retirée :
> hors périmètre de la refonte 2D, et rendu flou (résolution tombée à 50 %) sur les machines lentes.
> Elle reste récupérable dans l'historique git si on veut la retravailler dans une PR dédiée.

| | |
| --- | --- |
| Chunk 3D (three.js inclus), chargé seulement dans `/3d/` | ~173 Ko gzip |
| Rendu de la salle | ~67 draw calls, ~7 300 triangles |

## Accessibilité et standards

- HTML **valide W3C** sur toutes les pages (validateur Nu, 0 erreur) et `html-validate`.
- **0 violation axe-core** (WCAG 2.2 A/AA + bonnes pratiques), thèmes sombre et clair.
- Contrastes ≥ 4,5:1 sur tous les textes, dans les deux thèmes.
- Page 2D :
  - landmarks (`header`, `nav`, `main`, `footer`), un `h1`, un `h2` par section ;
  - lien d'évitement ; les ancres internes donnent le focus au titre de la section ;
  - la fiche projet est un `<dialog>` natif : focus sur le titre, `Échap`, focus rendu au bouton ;
  - aucune information portée seulement par la couleur : chaque LED a son texte (« En ligne »,
    « En pratique »…) ;
  - le décor (baie, écrans-terminaux, porte) est `aria-hidden` ;
  - rien ne clignote seul plus de 5 s (WCAG 2.2.2).
- Navigation clavier complète dans la 3D (plan de salle en `<dialog>`, panneaux en vrai HTML,
  focus rendu à la fermeture).
- **Animations réduites dans la 3D** : un avertissement propose d'abord la version 2D, d'où que vienne le
  visiteur. S'il entre quand même, la salle passe en mode calme : pas d'intro, de secousse, de
  clignotement ni de mouvement décoratif ; le robot et la caméra se déplacent normalement.
- HUD de la salle : texte de 12 px minimum sur fond sombre presque opaque (≥ 4,5:1 quel que soit le
  décor). Les notifications s'affichent en bas, au-dessus de l'aide (et de la fiche en mobile).
- Thème clair automatique (`prefers-color-scheme`) et styles d'impression sur `/` et `/cv/`.

## Déploiement

Les chemins sont relatifs (`base: './'`) : le site marche sur GitHub Pages, Vercel, Netlify ou un domaine perso.

Le workflow `.github/workflows/deploy.yml` construit, valide (HTML + budget JS) et publie sur
**GitHub Pages** à chaque push sur `main`. À faire une seule fois : *Settings → Pages → Source : GitHub Actions*.

## Crédits

Three.js (MIT) · Archivo et IBM Plex Mono (SIL Open Font License) via Fontsource.
