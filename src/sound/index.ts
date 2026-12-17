import { Group, type Vector3 } from 'three';
import type { BusEvents, Ctx, SceneModule } from '../types';
import type { VfxCue } from '../vfx/cue';
import type { Duet, Wing } from './moments';
import { performanceFor, type Phase } from './performance';

function preferences() {
  try {
    const url = new URL(location.href);
    const key = 'gift:visit:1:' + url.pathname + '?r=' + encodeURIComponent(url.searchParams.get('r') || '');
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    const volume = saved?.volume;
    return { muted: saved?.muted === true, volume: Number.isFinite(volume) && volume >= 0 && volume <= 1 ? volume : 1 };
  } catch { return { muted: false, volume: 1 }; }
}

export async function createSound(ctx: Ctx): Promise<SceneModule> {
  const object = new Group();
  const Context = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return { name: 'sound', object };

  const controller = new AbortController();
  const { signal } = controller;
  let audio: AudioContext | undefined;
  let timer: number | undefined;
  let player: ReturnType<typeof performanceFor> | undefined;
  let phase: Phase = 'intro';
  const saved = preferences();
  let music = 1, effects = 1;
  ctx.bus.addEventListener('sound:volume', event => {
    const detail = (event as CustomEvent<{ music: number; effects: number }>).detail;
    if (!Number.isFinite(detail?.music) || !Number.isFinite(detail?.effects)) return;
    music = Math.max(0, Math.min(1, detail.music));
    effects = Math.max(0, Math.min(1, detail.effects));
    player?.levels(music, effects);
  }, { signal });
  let muted = saved.muted, preparing = false;
  let filmStart: number | undefined;
  let inside = false;
  let wings: Wing | undefined;
  let ride: HTMLDialogElement | null = null;
  let social: HTMLElement | null = null;
  let pair: Duet | undefined;
  let touch: BusEvents['tree:touch'] | undefined;
  let video: number | undefined;
  let projecting = false;
  let film: HTMLVideoElement | undefined;
  let pocket: HTMLElement | null = null;

  function playback() {
    player?.video(video !== undefined && (!projecting || !!film), projecting);
  }

  function closeVideo() {
    video = undefined;
    film = undefined;
    projecting = false;
    playback();
  }

  async function load() {
    const response = await fetch(`${ctx.base}sound/winter.mp3`, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.arrayBuffer();
  }
  let preload: Promise<ArrayBuffer | null> | undefined = ctx.quality.isMobile ? undefined : load().catch(() => null);

  async function prepare(context: AudioContext) {
    preparing = true;
    try {
      const bytes = await preload ?? await load();
      const bank = await context.decodeAudioData(bytes);
      if (signal.aborted) return;
      player = performanceFor(ctx, context, bank, muted, saved.volume);
      player.levels(music, effects, true);
      timer = window.setInterval(player.schedule, 40);
      playback();
      player.enter(phase, filmStart);
      if (inside) player.interior(true);
      if (ride?.open) player.ride(true);
      else if (wings) player.glide(true, wings);
    } catch (error) {
      if (!signal.aborted) console.warn('Chưa thể phát âm thanh', error);
    } finally {
      preload = undefined;
      preparing = false;
    }
  }

  function unlock() {
    if (signal.aborted || document.hidden) return;
    try {
      audio ??= new Context({ latencyHint: 'interactive' });
      if (audio.state !== 'running') {
        void audio.resume().catch(() => {});
        const silent = audio.createBufferSource();
        silent.buffer = audio.createBuffer(1, 1, audio.sampleRate);
        silent.connect(audio.destination);
        silent.start();
      }
      if (!player && !preparing) void prepare(audio);
    } catch (error) {
      console.warn('Chưa thể mở âm thanh', error);
    }
  }

  function enter(next: Phase, replay = false) {
    if (signal.aborted) return;
    if (next !== 'finale') filmStart = undefined;
    else if (phase !== 'finale' || replay) filmStart = ctx.uniforms.uTime?.value ?? audio?.currentTime;
    phase = next;
    if (phase === 'reveal') unlock();
    if (phase === 'intro') {
      closeVideo();
      pocket = null;
      inside = false;
      wings = pair = undefined;
      ride = null;
    }
    player?.enter(phase, filmStart);
  }

  for (const event of ['pointerdown', 'touchend', 'keydown']) {
    document.addEventListener(event, unlock, { signal, passive: true, capture: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (!audio) return;
    if (document.hidden) {
      void audio.suspend().then(() => { if (!document.hidden) unlock(); }).catch(() => {});
    } else unlock();
  }, { signal });

  function on<Name extends keyof BusEvents>(name: Name, handle: (detail: BusEvents[Name], event: Event) => void) {
    ctx.bus.addEventListener(name, event => handle((event as CustomEvent<BusEvents[Name]>).detail, event), { signal });
  }
  on('story:phase', detail => enter(detail.phase));
  ctx.bus.addEventListener('sound:cue', event => {
    if ((event as CustomEvent).detail?.name === 'finale') enter('finale', true);
  }, { signal });
  on('finale:heart', () => enter('finale'));
  on('tree:touch', detail => {
    touch = detail;
    queueMicrotask(() => {
      if (touch !== detail) return;
      touch = undefined;
      player?.touch(detail);
    });
  });
  on('ornament:tap', detail => {
    touch = undefined;
    player?.ornament(detail.object, detail.pitch);
  });
  on('memory:open', ({ index, object }) => {
    video = ctx.config.memories[index]?.type === 'video' ? index : undefined;
    projecting = video !== undefined && object?.name === 'attic-cinema';
    film = undefined;
    playback();
  });
  on('memory:close', ({ index }) => {
    if (video === index) closeVideo();
  });
  document.addEventListener('playing', event => {
    const target = event.target;
    if (!projecting || !(target instanceof HTMLVideoElement) || !target.closest('.memories-view[data-projecting]')) return;
    film = target;
    playback();
  }, { capture: true, signal });
  for (const type of ['waiting', 'seeking', 'pause', 'ended', 'error', 'emptied']) {
    document.addEventListener(type, event => {
      if (event.target !== film) return;
      film = undefined;
      playback();
    }, { capture: true, signal });
  }
  on('sound:mute', detail => {
    muted = detail.muted;
    if (!muted) unlock();
    player?.mute(muted);
  });
  on('sound:sfx', ({ name, position }: BusEvents['sound:sfx'] & { position?: Vector3 }, event) => {
    if (name === 'santa') pocket = document.querySelector?.('.noel-pocket');
    if (name === 'sleigh-bells') {
      ride = document.querySelector?.<HTMLDialogElement>('.noel-ride[open]') ?? null;
      if (player || ride) event.preventDefault();
      if (ride) return player?.ride(true);
    }
    if (!player) return;
    if (name === 'carol' && position) player.carol(position);
    else player.cue(name);
  });
  ctx.bus.addEventListener('inventory:add', event => {
    if ((event as CustomEvent).detail?.id !== 'santa-moonlight') return;
    pocket = null;
    player?.cue('gift');
  }, { signal });

  function doorway(value: boolean) {
    if (inside === value) return;
    inside = value;
    pocket = null;
    if (!inside && projecting) closeVideo();
    wings = undefined;
    player?.interior(inside);
    player?.cue('door');
  }
  ctx.bus.addEventListener('world:enter', () => doorway(true), { signal });
  ctx.bus.addEventListener('world:exit', () => doorway(false), { signal });
  ctx.bus.addEventListener('wings:open', event => {
    if (inside || ride) return;
    const who = (event as CustomEvent).detail?.character;
    const actor = who && ctx.scene.getObjectByName('character')?.getObjectByName(who);
    wings = actor?.getObjectByName('wardrobe:gold') ? 'gold' : actor?.getObjectByName('wardrobe:silk') ? 'silk' : 'ice';
    player?.glide(true, wings);
  }, { signal });
  ctx.bus.addEventListener('wings:close', () => {
    const walker = ctx.player as (Ctx['player'] & { anim?: string }) | null;
    const feet = walker?.position;
    const roof = !!(wings && walker?.active && walker.anim === 'land' && feet &&
      feet.y > (ctx.world?.groundHeight(feet.x, feet.z) ?? 0) + 2);
    wings = undefined;
    player?.glide(false, undefined, roof);
  }, { signal });
  ctx.bus.addEventListener('net:send', event => {
    const message = (event as CustomEvent).detail;
    if (message?.action !== 'sleigh' || inside) return;
    if (message.phase === 'exit') ride = null;
    player?.ride(message.phase === 'start');
  }, { signal });
  on('mode:change', ({ mode }) => {
    if (mode === 'walk') return;
    pocket = null;
    wings = pair = undefined;
    ride = null;
    player?.reset();
    doorway(false);
  });
  ctx.bus.addEventListener('vfx:cue', event => {
    const cue = (event as CustomEvent<VfxCue>).detail;
    if (cue.kind === 'step') player?.cue('step-snow', 0, cue.left ? -.18 : .18);
    else if (cue.kind === 'door' || cue.kind === 'hug') player?.cue(cue.kind);
  }, { signal });
  ctx.bus.addEventListener('net:emote', event => {
    const { emote } = (event as CustomEvent).detail;
    if (emote === 'hug' || emote === 'dance') player?.cue(emote);
  }, { signal });
  ctx.bus.addEventListener('social:pair', event => {
    const detail = (event as CustomEvent).detail;
    if (detail?.active && (detail.kind === 'dance' || detail.kind === 'hug')) player?.cue(detail.kind);
    pair = detail?.active && ['carry', 'gift', 'stars', 'kiss'].includes(detail.kind) ? detail.kind : undefined;
    player?.duet(pair);
  }, { signal });
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('.noel-talk[open] .noel-next')) player?.cue('dialogue');
  }, { signal });
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('.walk-controls button:not(.walk-jump), button.qs-icon, button.ui-tab')) {
      player?.cue('tick');
    }
  }, { signal, capture: true });

  function activeDuet(): Duet | undefined {
    if (inside || ride || phase !== 'explore') return;
    if (pair) return pair;
    if (!ctx.player?.active) return;
    social ??= document.querySelector?.('.qs');
    if (!social || social.hidden || !social.classList?.contains('qs-duet')) return;
    if (social.classList.contains('qs-ride')) return 'carry';
    if (social.classList.contains('qs-gift')) return 'gift';
    const pose = ctx.scene.getObjectByName('character')?.getObjectByName('her')?.quaternion;
    if (pose) return pose.x ** 2 + pose.z ** 2 > .25 ? 'stars' : 'kiss';
  }

  return {
    name: 'sound', object,
    update() {
      if (ride && !ride.open) {
        ride = null;
        player?.ride(false);
      }
      player?.duet(activeDuet());
      if (pocket && !pocket.hidden) {
        pocket = null;
        player?.cue('gift');
      }
      player?.update();
    },
    dispose() {
      controller.abort();
      clearInterval(timer);
      player = undefined;
      preload = undefined;
      void audio?.close().catch(() => {});
      audio = undefined;
    },
  };
}
