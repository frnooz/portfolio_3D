import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/**
 * Passe finale, en une seule passe plein écran au lieu de trois :
 *   1. image + bloom (ce que faisait le mélange additif d'UnrealBloomPass)
 *   2. finition « caméra » : vignette, grain, léger décalage chromatique sur les bords
 *   3. sortie : tone mapping ACES (exposition du renderer) puis sRGB (ce que faisait OutputPass)
 * Mêmes calculs, dans le même ordre, sans aller-retour par des textures intermédiaires.
 */
const FinalShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tBloom: { value: null as THREE.Texture | null },
    toneMappingExposure: { value: 1 },
    uTime: { value: 0 },
    uGrain: { value: 0.016 },
    uVignette: { value: 0.9 },
    uAberration: { value: 0.012 },
  },
  vertexShader: /* glsl */ `
    precision highp float;
    uniform mat4 modelViewMatrix;
    uniform mat4 projectionMatrix;
    attribute vec3 position;
    attribute vec2 uv;
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    precision highp float;
    uniform sampler2D tDiffuse; uniform sampler2D tBloom;
    uniform float uTime; uniform float uGrain; uniform float uVignette; uniform float uAberration;
    #include <tonemapping_pars_fragment>
    #include <colorspace_pars_fragment>
    varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec4 lit(vec2 uv){ return texture2D(tDiffuse, uv) + texture2D(tBloom, uv); }
    void main(){
      vec2 c = vUv - 0.5;
      float r2 = dot(c, c);
      vec2 off = c * r2 * uAberration;
      vec4 col = lit(vUv);
      col.r = lit(vUv + off).r;
      col.b = lit(vUv - off).b;
      col.rgb *= 1.0 - r2 * uVignette;
      col.rgb += (h(vUv * 800.0 + fract(uTime * 13.0)) - 0.5) * uGrain;
      gl_FragColor = col;
      gl_FragColor.rgb = ACESFilmicToneMapping(gl_FragColor.rgb);
      gl_FragColor = sRGBTransferOETF(gl_FragColor);
    }`,
};

// UnrealBloomPass.BlurDirectionX / Y (non déclarées dans les types)
const BLUR_X = new THREE.Vector2(1, 0);
const BLUR_Y = new THREE.Vector2(0, 1);

/** Champs internes d'UnrealBloomPass (three r187) utilisés ci-dessous. */
interface BloomInternals {
  renderTargetsHorizontal: THREE.WebGLRenderTarget[];
  renderTargetsVertical: THREE.WebGLRenderTarget[];
  renderTargetBright: THREE.WebGLRenderTarget;
  nMips: number;
  highPassUniforms: Record<string, THREE.IUniform>;
  materialHighPassFilter: THREE.ShaderMaterial;
  separableBlurMaterials: THREE.ShaderMaterial[];
  compositeMaterial: THREE.ShaderMaterial;
  bloomTintColors: THREE.Vector3[];
  clearColor: THREE.Color;
  threshold: number;
  strength: number;
  radius: number;
}

/**
 * UnrealBloomPass sans son dernier pas : seuil, flous et composition sont ceux de three (code repris
 * de r187), mais au lieu de mélanger le bloom sur l'image dans une passe plein écran de plus, on laisse
 * la texture de bloom à la passe finale, qui l'additionne en la lisant.
 */
class BloomLayer extends UnrealBloomPass {
  private readonly quad = new FullScreenQuad();
  private readonly oldClear = new THREE.Color();

  get texture(): THREE.Texture {
    return (this as unknown as BloomInternals).renderTargetsHorizontal[0].texture;
  }

  render(renderer: THREE.WebGLRenderer, _writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    const b = this as unknown as BloomInternals;
    renderer.getClearColor(this.oldClear);
    const oldAlpha = renderer.getClearAlpha();
    const oldAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setClearColor(b.clearColor, 0);

    // 1. zones lumineuses
    b.highPassUniforms['tDiffuse'].value = readBuffer.texture;
    b.highPassUniforms['luminosityThreshold'].value = b.threshold;
    this.quad.material = b.materialHighPassFilter;
    renderer.setRenderTarget(b.renderTargetBright);
    renderer.clear();
    this.quad.render(renderer);

    // 2. flou progressif de chaque niveau
    let input = b.renderTargetBright;
    for (let i = 0; i < b.nMips; i++) {
      const m = b.separableBlurMaterials[i];
      this.quad.material = m;
      m.uniforms['colorTexture'].value = input.texture;
      m.uniforms['direction'].value = BLUR_X;
      renderer.setRenderTarget(b.renderTargetsHorizontal[i]);
      renderer.clear();
      this.quad.render(renderer);
      m.uniforms['colorTexture'].value = b.renderTargetsHorizontal[i].texture;
      m.uniforms['direction'].value = BLUR_Y;
      renderer.setRenderTarget(b.renderTargetsVertical[i]);
      renderer.clear();
      this.quad.render(renderer);
      input = b.renderTargetsVertical[i];
    }

    // 3. composition des niveaux → renderTargetsHorizontal[0], lue par la passe finale
    this.quad.material = b.compositeMaterial;
    b.compositeMaterial.uniforms['bloomStrength'].value = b.strength;
    b.compositeMaterial.uniforms['bloomRadius'].value = b.radius;
    b.compositeMaterial.uniforms['bloomTintColors'].value = b.bloomTintColors;
    renderer.setRenderTarget(b.renderTargetsHorizontal[0]);
    renderer.clear();
    this.quad.render(renderer);

    renderer.setClearColor(this.oldClear, oldAlpha);
    renderer.autoClear = oldAutoClear;
  }
}

export type QualityLevel = 0 | 1 | 2;

/**
 * Chaîne de rendu + qualité adaptative.
 *   2 : bloom + finition, DPR jusqu'à 2
 *   1 : bloom demi-résolution, DPR 1.5
 *   0 : rendu direct, DPR 1 (mobiles modestes)
 * On mesure les fps en continu et on descend d'un cran si ça rame.
 */
export class Post {
  readonly composer: EffectComposer;
  private readonly bloom: BloomLayer;
  private readonly finish: ShaderPass;
  level: QualityLevel;
  private frames = 0;
  private acc = 0;
  private settle = 3; // on laisse le temps aux shaders de compiler
  private lowStrikes = 0;
  onChange?: (level: QualityLevel, dpr: number) => void;
  onStruggle?: () => void;
  private w = 1;
  private h = 1;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly scene: THREE.Scene,
    private camera: THREE.Camera,
    initial: QualityLevel,
  ) {
    this.level = initial;
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));
    this.bloom = new BloomLayer(new THREE.Vector2(256, 256), 0.6, 0.42, 0.78);
    this.composer.addPass(this.bloom);
    // le renderer est réglé en ACES + sRGB (experience.ts) : la passe finale applique les mêmes réglages
    this.finish = new ShaderPass(new THREE.RawShaderMaterial(FinalShader));
    this.composer.addPass(this.finish);
  }

  get dpr() {
    const max = this.level === 2 ? 2 : this.level === 1 ? 1.5 : 1;
    return Math.min(window.devicePixelRatio || 1, max);
  }

  setSize(w: number, h: number) {
    this.w = w;
    this.h = h;
    const dpr = this.dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    // le bloom n'a pas besoin de la pleine résolution
    const s = this.level === 2 ? 0.5 : 0.35;
    this.bloom.resolution.set(w * s, h * s);
    this.bloom.setSize(Math.round(w * dpr * s), Math.round(h * dpr * s));
  }

  setLevel(level: QualityLevel) {
    if (level === this.level) return;
    this.level = level;
    this.setSize(this.w, this.h);
    this.onChange?.(level, this.dpr);
  }

  /** Accentue le bloom (allumage de la salle, ping…). */
  set bloomBoost(v: number) {
    this.bloom.strength = 0.6 + v;
  }

  render(dt: number, t: number) {
    this.finish.uniforms.uTime.value = t;
    this.finish.uniforms.toneMappingExposure.value = this.renderer.toneMappingExposure;
    this.finish.uniforms.tBloom.value = this.bloom.texture;
    if (this.level === 0) this.renderer.render(this.scene, this.camera);
    else this.composer.render(dt);
    this.measure(dt);
  }

  private measure(dt: number) {
    if (document.hidden) return;
    this.acc += dt;
    this.frames++;
    if (this.acc < 2) return;
    const fps = this.frames / this.acc;
    this.acc = 0;
    this.frames = 0;
    if (this.settle > 0) {
      this.settle--;
      return;
    }
    if (fps < 42 && this.level > 0) {
      this.setLevel((this.level - 1) as QualityLevel);
      this.settle = 1;
    } else if (fps < 24 && this.level === 0) {
      if (++this.lowStrikes === 2) this.onStruggle?.();
    }
  }
}
