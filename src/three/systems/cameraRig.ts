import * as THREE from 'three';
import { damp, smoothstep } from '../core/math';

/**
 * Caméra 3/4 façon maquette : angle fixe (pas de mal de mer), suit le robot avec
 * un léger temps de retard, anticipe sa direction, se rapproche quand une baie est ouverte.
 */
export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  private readonly target = new THREE.Vector3();
  private readonly desired = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly dir = new THREE.Vector3(0, 1.45, 1).normalize();
  private distance = 15;
  private baseDistance = 15;
  private zoom = 1;
  private shakeAmt = 0;
  private t = 0;
  /** Décalage écran quand le panneau latéral est ouvert (en mètres monde). */
  private sideShift = 0;
  private sideTarget = 0;
  /** Override cinématique (intro) : 0 = rig normal, 1 = pose libre. */
  cinematic = 0;
  readonly cinePos = new THREE.Vector3();
  readonly cineLook = new THREE.Vector3();

  /** `south` : bord de la salle côté entrée ; la caméra ne cadre pas le vide au-delà. */
  constructor(aspect: number, private readonly south: number) {
    this.camera = new THREE.PerspectiveCamera(34, aspect, 0.5, 120);
  }

  resize(w: number, h: number) {
    const aspect = w / h;
    this.camera.aspect = aspect;
    // portrait : on recule pour garder la largeur de l'allée à l'écran
    this.baseDistance = aspect < 1 ? 17 + (1 - aspect) * 16 : aspect < 1.4 ? 18 : 17;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Recule la cible vers le fond si le bas de l'image dépasse le bord sud de la salle.
   * En portrait on tolère un peu plus de marge : la notification et l'aide tactile s'y posent.
   */
  private keepInside(p: THREE.Vector3) {
    const half = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const down = Math.atan2(this.dir.y, this.dir.z) + half; // pente du rayon du bas de l'image
    const reach = this.distance * this.dir.z - (p.y + this.distance * this.dir.y) / Math.tan(down);
    p.z = Math.min(p.z, this.south + (this.camera.aspect < 1 ? 2.4 : 0.4) - reach);
  }

  private wide(z: number) {
    return this.camera.aspect < 1 ? 1 : 1 + 0.17 * smoothstep(this.south - 3.6, this.south - 1.4, z);
  }

  snap(to: THREE.Vector3) {
    this.target.copy(to);
    this.zoom = this.wide(to.z);
    this.distance = this.baseDistance * this.zoom;
    this.keepInside(this.target);
    this.camera.position.copy(this.target).addScaledVector(this.dir, this.distance);
    this.camera.lookAt(this.target);
  }

  shake(amount: number) {
    this.shakeAmt = Math.min(0.35, this.shakeAmt + amount);
  }

  /** `focus` : point d'intérêt (baie ouverte), `side` : panneau ouvert à droite. */
  update(dt: number, robot: THREE.Vector3, vel: THREE.Vector3, focus: THREE.Vector3 | null, side: boolean, compact: boolean) {
    this.t += dt;
    this.desired.copy(robot).addScaledVector(vel, 0.28);
    this.desired.y = 0.6;
    // portrait : on cadre plus loin vers le fond de la salle (sinon la moitié basse est vide)
    if (this.camera.aspect < 0.85) this.desired.z -= (0.85 - this.camera.aspect) * 9;
    if (focus) {
      // le robot est garé à côté : on cadre surtout l'objet
      this.desired.lerp(focus, 0.6);
      this.desired.y = 0.9;
    }
    this.keepInside(this.desired);
    // à l'entrée, en paysage, on recule un peu : le robot, le NOC et la rangée de projets tiennent dans l'image
    this.zoom = damp(this.zoom, focus ? (compact ? 0.86 : 0.78) : this.wide(robot.z), 2.5, dt);
    this.sideTarget = side ? 1 : 0;
    this.sideShift = damp(this.sideShift, this.sideTarget, 3, dt);

    this.target.x = damp(this.target.x, this.desired.x, 3.2, dt);
    this.target.y = damp(this.target.y, this.desired.y, 3.2, dt);
    this.target.z = damp(this.target.z, this.desired.z, 3.2, dt);
    this.distance = damp(this.distance, this.baseDistance * this.zoom, 2.5, dt);

    const cam = this.camera;
    cam.position.copy(this.target).addScaledVector(this.dir, this.distance);
    // panneau à droite (desktop) : on décale le cadre pour garder la baie visible à gauche
    // panneau en bas (mobile) : on remonte le sujet dans le haut de l'écran
    const look = this.look.copy(this.target);
    if (compact) {
      look.z += this.sideShift * 2.8;
      cam.position.z += this.sideShift * 2.8;
    } else {
      look.x += this.sideShift * 2.1;
      cam.position.x += this.sideShift * 2.1;
    }

    if (this.shakeAmt > 0.001) {
      const s = this.shakeAmt;
      cam.position.x += Math.sin(this.t * 61) * s * 0.3;
      cam.position.y += Math.sin(this.t * 53 + 1) * s * 0.3;
      this.shakeAmt = damp(this.shakeAmt, 0, 9, dt);
    }

    if (this.cinematic > 0.0001) {
      cam.position.lerp(this.cinePos, this.cinematic);
      look.lerp(this.cineLook, this.cinematic);
    }
    cam.lookAt(look);
  }
}
