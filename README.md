# DC-01 — portfolio de Noah Guglielmino

Un portfolio sur le thème de la **salle serveur**, en deux versions :
une page 2D avec la salle en photo et le nom peint sur son sol, et la **salle 3D**, où l'on pilote
un robot de maintenance entre les baies.

![L'ouverture de la page 2D : le nom peint en jaune sur le sol de la salle serveur](docs/2d-hero.jpg)

| Projets | Une fiche |
| --- | --- |
| ![Les projets, une baie par ligne ; la ligne survolée est peinte en jaune](docs/2d-projets.jpg) | ![La fiche d'un projet, avec sa baie ouverte en photo](docs/2d-fiche.jpg) |

| La porte vers la 3D | La salle 3D |
| --- | --- |
| ![La porte ouverte sur la salle 3D](docs/2d-sas.jpg) | ![L'arrivée dans la salle serveur : les sept baies projet, le poste NOC et le robot](docs/salle.jpg) |

| Page | Rôle |
| --- | --- |
| `/` | **La page 2D complète**, HTML pré-rendu au build depuis `src/data/`. |
| `/cv/` | Le CV complet, en HTML : même identité que `/`, imprimable tel quel. |
| `/3d/` | La salle serveur interactive (Three.js, chargée seulement ici). Accès : le bouton de l'ouverture, la porte en bas de `/`, ou « Salle 3D » dans la navigation. |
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
npm run images         # re-photographie la salle 3D → public/salle/ (voir « Les images »)
```

`a11y`, `layout`, `shots`, `images` et `lighthouse` pilotent le Edge ou le Chrome **déjà installé** (aucun navigateur
téléchargé) ; un autre chemin se donne avec `BROWSER_PATH=…`. Le site est servi sous `/portfolio_3d/`,
comme sur GitHub Pages.

## Ajouter / modifier un projet

Tout le contenu vit dans `src/data/` — **ni la page 2D ni la scène 3D ne se touchent** :

| Fichier | Contenu |
| --- | --- |
| `src/data/projects.ts` | Une entrée = une ligne (2D) et une baie dans la salle (3D). `archived: true` : listé dans « Archives » (2D), sans baie. |
| `src/data/skills.ts` | Un domaine = une colonne (2D) / une baie (3D) ; une compétence = une ligne avec l'endroit où je m'en suis servi et les projets liés (pas de jauge). |
| `src/data/profile.ts` | Hero, À propos, parcours, contact, CV. |
| `src/data/perso.ts` | Le coin perso de la salle 3D : textes des panneaux (Saint Jean, escalade, guitare, Gris Poil). |

```ts
// src/data/projects.ts
{
  id: 'mon-projet',               // ancre de la fiche : /#mon-projet (2D) et /3d/#mon-projet
  title: 'Mon projet',
  short: 'Mon projet',            // nom court : liens depuis les compétences, étiquettes 3D
  status: 'online',               // 'online' (Terminé) | 'building' (En cours) | 'slot' (À venir)
  hostname: 'mon-projet-prod-01', // ticker du poste de supervision et ping (3D)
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
  cover: 'projets/mon-projet.webp', // optionnel : capture dans public/projets/, format 4:3
  coverAlt: 'Écran d’accueil de Mon projet',
},
```

**Les images.** Les baies et la salle ne sont pas dessinées : ce sont des photos de la vraie salle 3D, faites par
`scripts/salle-images.mjs` (rangées dans `public/salle/`, à committer). Après avoir ajouté un projet, ou changé la salle :

```bash
npm run build && npm run images && npm run build
```

Un projet sans image s'affiche quand même (la ligne et la fiche n'ont alors que du texte). Dès que `cover` est renseigné,
la vraie capture remplace la photo de la baie dans la fiche.

**Les statuts** sont écrits à un seul endroit, `src/shared/project.ts` : « En cours », « Terminé », « À venir », en 2D
comme dans la salle.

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
  cv.ts                    /cv/
  shared.ts                images de public/, liens externes, espaces insécables
src/shared/              commun à la 2D et à la salle : statuts et faits d'un projet
src/styles/              l'identité : tokens.css (partout), page.css (/ et /cv/)
src/site/                page 2D côté navigateur
  boot.ts                  un seul petit script, sans librairie (~2 Ko gzip)
  site.css                 toute la page (thème sombre/clair, impression)
src/cv/                  styles de /cv/ (aucun JS utile)
public/salle/            photos de la salle 3D (npm run images)
src/three/               la salle 3D
scripts/                 vérifications (captures, axe, mise en page, Lighthouse, budget) et photos de la salle
```

## L'identité — « Peint au sol »

Elle vient de la salle elle-même : la peinture jaune des marquages au sol, les plaques sombres, les baies.
Les mêmes couleurs, la même police et les mêmes composants servent à `/`, `/cv/` et à l'interface de la salle 3D
(`src/styles/tokens.css`).

- **Une police** : Archivo, en largeur 125 % et graisse 800 pour les titres, normale pour le texte. IBM Plex Mono ne sert
  qu'aux terminaux de la salle 3D.
- **Une couleur d'accent** : le jaune. En aplat sous un texte sombre, ou en texte sur fond sombre ; jamais en texte sur
  fond clair. Les LED, néons et écrans de la salle sont du décor, ils gardent leurs couleurs.
- **Des traits de 2 px**, une bande jaune de 6 px pour ouvrir une fiche ou un panneau. Pas d'arrondi, pas d'ombre.
- **Pas d'étiquette décorative** : ni numéro de figure, ni numéro de section, ni code de baie.

| Couleur | Sombre | Clair |
| --- | --- | --- |
| Fond | `#0B0E11` | `#DFE1DE` |
| Texte | `#EEF0EE` | `#14171A` |
| Texte secondaire | `#A9B0B3` | `#4A5154` |
| Séparateurs | `#2B3237` | `#B3B8B4` |
| Peinture (accent) | `#EAC54F` | `#EAC54F` |

| Composant | En 2D | Dans la salle |
| --- | --- | --- |
| Plaque sombre | en-tête, barre de la fiche, notification | boutons, inventaire, aide, notification |
| Plaque jaune | projet « En cours », lien courant, ligne survolée | étiquettes des baies, destination survolée du plan |
| Bande de 6 px | sous le titre de la fiche | en haut du panneau et du plan |
| `.btn`, `.status`, `.facts` | boutons, statut, faits d'une fiche | les mêmes |

## La page 2D

| Bloc | Contenu |
| --- | --- |
| En-tête | Le nom et les liens ; la section courante est peinte. Sous 820 px, un bouton « Menu » ouvre la liste (`Échap`, tap dehors ou choix : il se referme). |
| Ouverture | La salle en photo (une image par format, en largeur et en hauteur), le nom peint en perspective sur le sol, l'accroche et le bouton vers la salle 3D. |
| Projets | Une ligne par projet, avec sa baie. Clic → la fiche dans un panneau (`<dialog>`) : titre, photo de la baie ouverte, faits, rubriques. |
| Compétences | Trois colonnes ; chaque compétence renvoie au projet qui la montre. |
| À propos, Contact | Texte, faits, parcours ; l'e-mail en grand (+ copier), GitHub, CV. |
| Salle 3D | Une porte à deux vantaux entrouverte sur la vraie salle ; elle s'ouvre au survol ou au focus du bouton (au doigt : quand on arrive devant). |

**Motion design — deux gestes : la lumière s'allume, la peinture se pose.**
- Ouverture : les néons s'allument, puis le nom se peint lettre par lettre.
- Le nom suit le pointeur : la lettre pointée reste grasse, les autres s'amincissent (police variable).
- Survol d'un projet : un coup de rouleau jaune passe sur la ligne.
- Vers la 3D : la porte se referme sur la page.

Tout est en CSS, déclenché par un `IntersectionObserver` ; sans JS ou avec
`prefers-reduced-motion`, rien n'est caché et rien ne bouge.

### Décisions

- **Le HTML est complet sans JS.** Tout est pré-rendu ; sans JS, le détail des projets est
  affiché directement sous chaque ligne.
- **Aucune librairie** : GSAP et Lenis ont été retirés avec l'ancienne version, trop chargée.
  JS de la page : ~3 Ko gzip.
- **Aucun contenu inventé** : tout vient de `src/data/`, et les images sont celles de la salle.
- **Sans WebGL 2** : la porte reste fermée, avec un message clair, et les liens vers la salle
  disparaissent. `/3d/` sans WebGL renvoie sur `/` avec un avis.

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
réduit à une pastille. Au survol, la baie s'allume et son étiquette passe devant.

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
  - aucune information portée seulement par la couleur : chaque statut est écrit (« En cours »,
    « Terminé ») ;
  - les images de décor (baies des lignes, porte) sont ignorées des lecteurs d'écran ;
  - rien ne clignote seul plus de 5 s (WCAG 2.2.2).
- Navigation clavier complète dans la 3D (plan de salle en `<dialog>`, panneaux en vrai HTML,
  focus rendu à la fermeture).
- **Animations réduites dans la 3D** : un avertissement propose d'abord la version 2D, d'où que vienne le
  visiteur. S'il entre quand même, la salle passe en mode calme : pas d'intro, de secousse, de
  clignotement ni de mouvement décoratif ; le robot et la caméra se déplacent normalement.
- HUD de la salle : texte de 12 px minimum sur plaque sombre presque opaque (≥ 4,5:1 quel que soit le
  décor). Les notifications s'affichent en bas, au-dessus de l'aide (et de la fiche en mobile).
- Thème clair automatique (`prefers-color-scheme`) et styles d'impression sur `/` et `/cv/`.

## Déploiement

Les chemins sont relatifs (`base: './'`) : le site marche sur GitHub Pages, Vercel, Netlify ou un domaine perso.

Le workflow `.github/workflows/deploy.yml` construit, valide (HTML + budget JS) et publie sur
**GitHub Pages** à chaque push sur `main`. À faire une seule fois : *Settings → Pages → Source : GitHub Actions*.

## Crédits

Three.js (MIT) · Archivo et IBM Plex Mono (SIL Open Font License) via Fontsource.
