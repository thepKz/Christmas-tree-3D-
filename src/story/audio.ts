const bars = [
  [60, 67, 76, 79, 84, 0], [55, 62, 74, 79, 83, 0],
  [57, 64, 72, 76, 81, 84], [52, 59, 71, 76, 79, 0],
  [53, 60, 69, 72, 76, 81], [48, 55, 67, 72, 79, 76],
  [50, 57, 69, 74, 77, 0], [55, 62, 71, 74, 79, 0],
];
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

export function createScore(url: string | undefined, onBlocked: () => void) {
  const context = new AudioContext();
  const master = context.createGain();
  const music = context.createGain();
  music.connect(master);
  master.connect(context.destination);
  let track: HTMLAudioElement | undefined;
  let beat = 0;
  let next = 0;
  let muted = false;
  let ending = false;
  let ducked = false;

  if (url) {
    track = new Audio(url);
    track.loop = true;
    context.createMediaElementSource(track).connect(music);
    track.onerror = () => { track = undefined; };
  }

  function volume() {
    const now = context.currentTime;
    master.gain.setTargetAtTime(muted ? 0 : 1, now, 0.015);
    music.gain.setTargetAtTime(ending ? 0 : ducked ? 10 ** (-6 / 20) : 1, now, ending ? 0.38 : 0.08);
  }

  function resume() {
    if (document.hidden) return;
    context.resume().catch(onBlocked);
    const current = track;
    current?.play().catch(() => {
      if (!document.hidden && track === current) track = undefined;
    });
  }

  function visibility() {
    if (document.hidden) {
      track?.pause();
      void context.suspend();
    } else resume();
  }
  document.addEventListener('visibilitychange', visibility);

  function strike(frequency: number, time: number, gain: number, output = master) {
    if (!Number.isFinite(frequency) || frequency <= 0 || muted) return;
    for (const [partial, level, decay] of [[1, gain, 2.35], [2.012, gain * 0.23, 0.84], [4.16, gain * 0.08, 0.18]]) {
      const tone = context.createOscillator();
      const envelope = context.createGain();
      tone.frequency.value = frequency * partial;
      envelope.gain.setValueAtTime(0, time);
      envelope.gain.linearRampToValueAtTime(level, time + 0.008);
      envelope.gain.exponentialRampToValueAtTime(0.00001, time + decay);
      tone.connect(envelope).connect(output);
      tone.start(time);
      tone.stop(time + decay);
    }
  }

  function start(silent: boolean) {
    muted = silent;
    ducked = ending = false;
    if (track) track.currentTime = 0;
    beat = 0;
    next = context.currentTime + 0.28;
    master.gain.value = muted ? 0 : 1;
    volume();
    resume();
    strike(hz(84), context.currentTime, 0.055);
  }

  return {
    start,
    mute(silent: boolean) {
      muted = silent;
      volume();
      if (!silent) resume();
    },
    duck(video: boolean) {
      ducked = video;
      volume();
    },
    chime(pitch: number) {
      strike(pitch, context.currentTime, 0.086);
    },
    resolve() {
      ending = true;
      volume();
      const now = context.currentTime;
      [55, 62, 71, 74, 79, 72, 76, 79, 84].forEach((note, index) => {
        strike(hz(note), now + index * 0.38, 0.056);
      });
      for (const note of [60, 67, 76, 84]) strike(hz(note), now + 4.25, 0.042);
    },
    update() {
      if (track || ending || context.state !== 'running') return;
      const now = context.currentTime;
      if (next > now + 0.15) return;
      const note = bars[Math.floor(beat / 6)][beat % 6];
      next = Math.max(next, now);
      if (note) strike(hz(note), next, beat % 6 === 0 ? 0.046 : 0.034, music);
      next += beat % 2 ? 0.36 : 0.4;
      beat = (beat + 1) % (bars.length * 6);
    },
    dispose() {
      document.removeEventListener('visibilitychange', visibility);
      if (track) {
        track.pause();
        track.removeAttribute('src');
        track.load();
      }
      void context.close();
    },
  };
}
