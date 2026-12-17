// Shared contracts between lanes. Owned by the coordinator: lanes must NOT change this file
// (ask in result.md if you need a new field).
import type * as THREE from 'three';
import type { World } from './core/world';

export type Tier = 0 | 1 | 2; // 0 = low phone, 1 = mid phone / laptop, 2 = desktop GPU

export interface Quality {
  tier: Tier;
  isMobile: boolean;
  /** Current render scale applied on top of devicePixelRatio (adaptive, 0.6..1). */
  scale: number;
}

export interface MemoryItem {
  type: 'image' | 'video';
  src: string;          // relative to /gift/
  poster?: string;      // for video
  caption: string;      // one specific sentence
  date?: string;        // e.g. "24.12.2025"
  place?: string;
}

export interface GiftConfig {
  herName: string;
  fromName: string;
  initials: string;     // shown on the envelope seal, e.g. "A ♥ B"
  dateTogether?: string;
  /** Optional passcode (e.g. her birthday 'ddmm'); empty = no lock. */
  passcode?: string;
  letter: string[];     // paragraphs
  finale: string;       // final line, e.g. "Giáng sinh an lành, em yêu"
  music?: string;       // relative to /gift/, optional mp3
  memories: MemoryItem[];
}

/** Events on ctx.bus (CustomEvent detail types). */
export interface BusEvents {
  'story:phase': { phase: 'intro' | 'reveal' | 'explore' | 'letter' | 'finale' };
  'memory:open': { index: number; object: THREE.Object3D };
  'memory:close': { index: number };
  'finale:heart': { name: string };
  'ornament:tap': { object: THREE.Object3D; pitch: number };
  /** Chain reaction (research lane 15): something on the tree was touched at `point` (world). Tree dips the branch,
   *  particles drop snow powder, lights send a golden ripple, sound plays a bell. strength 0..1. */
  'tree:touch': { point: THREE.Vector3; strength: number };
  /** Musical clock from the sound module, once per beat while music plays. */
  'sound:beat': { beat: number; bar: number; bpm: number };
  /** Switch between the guided story camera and free walking with a character (round 3). */
  'mode:change': { mode: 'story' | 'walk' };
  /** UI asks the sound module to mute/unmute (story lane owns the button). */
  'sound:mute': { muted: boolean };
  /** Generic one-shot SFX request from any lane, e.g. 'seal', 'paper', 'page', 'sparkle', 'tick', 'lights-on'. */
  'sound:sfx': { name: string };
}

export interface Ctx {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  quality: Quality;
  config: GiftConfig;
  /** Shared uniforms: uTime (s), uReveal (0..1 light-up progress, driven by story), uWind (0..1). */
  uniforms: { uTime: { value: number }; uReveal: { value: number }; uWind: { value: number } };
  /** Environment map (PMREM) for reflective materials; set by the environment module, may be null early. */
  envMap: THREE.Texture | null;
  /** Objects that should react to taps; modules push into this list. */
  interactive: THREE.Object3D[];
  bus: EventTarget;
  emit<K extends keyof BusEvents>(type: K, detail: BusEvents[K]): void;
  on<K extends keyof BusEvents>(type: K, fn: (detail: BusEvents[K]) => void): void;
  /** Static colliders + ground height for walking (see src/core/world.ts). */
  world: World;
  /** Set by the character lane while walking: the player's feet position (others may react to it). */
  player: { position: THREE.Vector3; active: boolean } | null;
  /** Base URL for public assets (import.meta.env.BASE_URL). */
  base: string;
}

/** Every lane's module returns this. */
export interface SceneModule {
  name: string;
  object: THREE.Object3D;
  update?(dt: number, t: number): void;
  dispose?(): void;
}
