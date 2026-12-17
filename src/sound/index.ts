import { Group } from 'three';
import type { Ctx, SceneModule } from '../types';
import { performanceFor, type Phase } from './performance';

export async function createSound(ctx: Ctx): Promise<SceneModule> {
  const object = new Group();
  const Context = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return { name: 'sound', object };

  const controller = new AbortController();
  const { signal } = controller;
  let audio: AudioContext | undefined;
  let player: ReturnType<typeof performanceFor> | undefined;
  let phase: Phase = 'intro';
  let muted = false, preparing = false;
  let video: number | undefined;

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
      player.video(video !== undefined);
      player.enter(phase);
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
      video = undefined;
      player?.video(false);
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

  ctx.on('story:phase', detail => enter(detail.phase));
  ctx.on('finale:heart', () => enter('finale'));
  ctx.on('ornament:tap', detail => player?.ornament(detail.object, detail.pitch));
  ctx.on('memory:open', ({ index }) => {
    video = ctx.config.memories[index]?.type === 'video' ? index : undefined;
    player?.video(video !== undefined);
  });
  ctx.on('memory:close', ({ index }) => {
    if (video !== index) return;
    video = undefined;
    player?.video(false);
  });
  ctx.on('sound:mute', detail => {
    muted = detail.muted;
    if (!muted) unlock();
    player?.mute(muted);
  });
  ctx.on('sound:sfx', ({ name }) => player?.cue(name));

  return {
    name: 'sound', object,
    update: () => player?.update(),
    dispose() {
      controller.abort();
      player?.dispose();
      player = undefined;
      preload = undefined;
      void audio?.close().catch(() => {});
      audio = undefined;
    },
  };
}
