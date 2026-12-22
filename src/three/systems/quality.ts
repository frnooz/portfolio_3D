export type QualityLevel = 0 | 1 | 2;

/** Durée d'une mesure (s) : une décision au plus par fenêtre. */
export const WINDOW = 2;
const LOW = 42; // en dessous : on descend
const GOOD = 48; // au-dessus (et proche du maximum observé) : fenêtre « stable »
const FIRST_WAIT = 5; // fenêtres stables avant de remonter (10 s)
const PROBATION = 8; // après une remontée, une rechute dans ce délai compte comme un échec (16 s)
const MAX_FAILS = 3; // ensuite on n'essaie plus : l'appareil ne tient pas ce niveau

/**
 * Décide du niveau de qualité à partir des fps mesurés, une fenêtre de 2 s à la fois.
 * Descend tout de suite si ça rame ; remonte d'un cran après une période stable.
 * Pas d'oscillation : chaque remontée ratée double l'attente avant la suivante, et la troisième est la dernière.
 */
export class Quality {
  private best = 0;
  private stable = 0;
  private sinceUp = Infinity;
  private fails = 0;
  private skip = 3; // premières fenêtres ignorées : les shaders compilent encore

  constructor(
    public level: QualityLevel,
    private readonly max: QualityLevel = level,
  ) {}

  /** Une fenêtre de mesure ; renvoie `true` si le niveau a changé. */
  feed(fps: number): boolean {
    if (this.skip > 0) {
      this.skip--;
      return false;
    }
    this.sinceUp++;
    this.best = Math.max(this.best, fps);

    if (fps < LOW) {
      this.stable = 0;
      if (this.level === 0) return false;
      if (this.sinceUp <= PROBATION) this.fails++;
      this.sinceUp = Infinity;
      return this.change(-1);
    }

    // proche du rafraîchissement de l'écran (50, 60, 120 Hz…) : il y a de la marge
    this.stable = fps >= Math.max(GOOD, this.best * 0.92) ? this.stable + 1 : 0;
    if (this.level < this.max && this.fails < MAX_FAILS && this.stable >= FIRST_WAIT * 2 ** this.fails) {
      this.sinceUp = 0;
      return this.change(1);
    }
    return false;
  }

  private change(step: 1 | -1): boolean {
    this.level = (this.level + step) as QualityLevel;
    this.stable = 0;
    this.skip = 1; // le changement de résolution coûte lui-même une saccade
    return true;
  }
}
