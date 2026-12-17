import { Group, type Vector3 } from 'three';
import type { BusEvents, Ctx, SceneModule } from '../types';
import type { VfxCue } from '../vfx/cue';
import { performanceFor, type Phase } from './performance';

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
  let muted = false, preparing = false;
  let inside = false, wings = false;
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
  let preload: Promise<ArrayBuffer | null> | undefined = load().catch(() => null);

  async function prepare(context: AudioContext) {
    preparing = true;
    try {
      const bytes = await preload ?? await load();
      const bank = await context.decodeAudioData(bytes);
      if (signal.aborted) return;
      player = performanceFor(ctx, context, bank, muted);
      timer = window.setInterval(player.schedule, 40);
      playback();
      player.enter(phase);
      if (inside) player.interior(true);
      if (wings) player.glide(true);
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

  function enter(next: Phase) {
    if (signal.aborted) return;
    phase = next;
    if (phase === 'reveal') unlock();
    if (phase === 'intro') {
      closeVideo();
      pocket = null;
      inside = wings = false;
    }
    player?.enter(phase);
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
    if (!player) return;
    if (name === 'sleigh-bells') event.preventDefault();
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
    wings = false;
    player?.interior(inside);
    player?.cue('door');
  }
  ctx.bus.addEventListener('world:enter', () => doorway(true), { signal });
  ctx.bus.addEventListener('world:exit', () => doorway(false), { signal });
  ctx.bus.addEventListener('wings:open', () => {
    wings = !inside;
    player?.glide(wings);
  }, { signal });
  ctx.bus.addEventListener('wings:close', () => {
    wings = false;
    player?.glide(false);
  }, { signal });
  on('mode:change', ({ mode }) => {
    if (mode === 'walk') return;
    pocket = null;
    wings = false;
    player?.glide(false);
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
    const pair = (event as CustomEvent).detail;
    if (pair?.active && (pair.kind === 'dance' || pair.kind === 'hug')) player?.cue(pair.kind);
  }, { signal });
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('.noel-talk[open] .noel-next')) player?.cue('dialogue');
  }, { signal });
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('.walk-controls button:not(.walk-jump), button.qs-icon, button.ui-tab')) {
      player?.cue('tick');
    }
  }, { signal, capture: true });

  return {
    name: 'sound', object,
    update() {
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
