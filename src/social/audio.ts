import type { Vector3 } from 'three';
import type { Notice, Send } from './channel';

function meter(context: AudioContext, track: MediaStreamTrack) {
  const source = context.createMediaStreamSource(new MediaStream([track]));
  const analyser = context.createAnalyser();
  analyser.fftSize = 256;
  source.connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  let level = 0;
  return {
    source,
    read() {
      analyser.getFloatTimeDomainData(samples);
      let power = 0;
      for (const sample of samples) power += sample * sample;
      level = Math.max(level * .83, Math.min(1, Math.sqrt(power / samples.length) * 7));
      return level;
    },
  };
}

export type VoiceState = 'off' | 'ring' | 'calling' | 'talk' | 'listen';
export function audio(send: Send, changed: (state: VoiceState, speaking: boolean) => void) {
  let context: AudioContext | undefined, peer: RTCPeerConnection | undefined, sender: RTCRtpSender | undefined;
  let mic: MediaStreamTrack | undefined, local: ReturnType<typeof meter> | undefined, remote: typeof local;
  let pan: StereoPannerNode | undefined, volume: GainNode | undefined, output: HTMLAudioElement | undefined;
  let expiry = 0, generation = 0, call = '', state: VoiceState = 'off';
  let held = false, toggle = false, pending = false, muted = false;
  let score: GainNode | undefined;
  const levels = [0, 0];
  const supported = Boolean(window.RTCPeerConnection && window.AudioContext && navigator.mediaDevices?.getUserMedia);
  function report(next = state) {
    state = next;
    changed(state, Boolean(mic));
  }
  function unlock() {
    if (!window.AudioContext) return;
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume().catch(() => {});
  }
  function stopMic() {
    generation++;
    pending = false;
    mic?.stop();
    mic = undefined;
    local?.source.disconnect();
    local = undefined;
    void sender?.replaceTrack(null).catch(() => {});
  }
  function stop(notify = true) {
    clearTimeout(expiry);
    if (notify && state !== 'off') send('hangup');
    toggle = held = false;
    stopMic();
    peer?.close();
    remote?.source.disconnect();
    pan?.disconnect();
    volume?.disconnect();
    if (output) output.srcObject = null;
    output = peer = sender = remote = volume = pan = undefined;
    call = '';
    signalIn = undefined;
    report('off');
  }
  function request() {
    unlock();
    if (state !== 'off' && state !== 'ring') return;
    if (!supported || !send('voice')) return stop();
    report('calling');
    clearTimeout(expiry);
    expiry = window.setTimeout(stop, 25000);
  }
  async function capture() {
    if (!held && !toggle) {
      stopMic();
      report(peer ? 'listen' : state);
      return;
    }
    if (mic || pending || !supported) return;
    const epoch = ++generation;
    pending = true;
    try {
      unlock();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (generation !== epoch) { stream.getTracks().forEach(track => track.stop()); return; }
      pending = false;
      mic = stream.getAudioTracks()[0];
      mic.onended = () => { if (generation === epoch) stop(); };
      local = meter(context!, mic);
      request();
      if (sender) await sender.replaceTrack(mic);
      if (generation === epoch) report(peer ? 'talk' : state);
    } catch { if (generation === epoch) stop(); }
  }
  let queue = Promise.resolve();
  function receive(message: Notice) {
    if (message.op === 'hangup') return stop(false);
    if (message.op === 'ring') {
      if (state !== 'off') return;
      if (!supported) { send('hangup'); return; }
      report('ring');
      expiry = window.setTimeout(stop, 20000);
    }
    if (message.op === 'voice' && state === 'calling' && context) {
      const { id, offer, turn } = message;
      call = id;
      const iceServers: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];
      if (turn) iceServers.push(turn);
      try {
        const current = peer = new RTCPeerConnection({ iceServers });
        const engine = context;
        sender = current.addTransceiver(mic ?? 'audio', { direction: 'sendrecv' }).sender;
        current.onicecandidate = event => {
          if (peer === current && event.candidate?.candidate) send('signal', { id, signal: event.candidate.toJSON() });
        };
        current.onconnectionstatechange = () => {
          if (peer !== current) return;
          if (current.connectionState === 'failed') stop();
          if (current.connectionState === 'connected') {
            clearTimeout(expiry);
            report(mic ? 'talk' : 'listen');
          }
        };
        current.ontrack = event => {
          if (peer !== current) return;
          output = new Audio();
          output.muted = true;
          output.srcObject = new MediaStream([event.track]);
          void output.play().catch(() => {});
          remote = meter(engine, event.track);
          pan = engine.createStereoPanner();
          volume = engine.createGain();
          remote.source.connect(pan).connect(volume).connect(engine.destination);
        };
        queue = Promise.resolve();
        const candidates: RTCIceCandidateInit[] = [];
        async function describe() {
          await current.setLocalDescription();
          if (current === peer) send('signal', { id, signal: current.localDescription });
        }
        const fail = () => { if (current === peer) stop(); };
        if (offer) queue = describe().catch(fail);
        signalIn = signal => {
          queue = queue.then(async () => {
            if (current !== peer) return;
            if ('type' in signal) {
              await current.setRemoteDescription(signal);
              if (signal.type === 'offer') await describe();
              for (const candidate of candidates.splice(0)) await current.addIceCandidate(candidate);
            } else if (current.remoteDescription) await current.addIceCandidate(signal);
            else if (candidates.length < 24) candidates.push(signal);
          }).catch(fail);
        };
      } catch { stop(); }
    }
    if (message.op === 'signal' && message.id === call) signalIn?.(message.signal);
  }
  let signalIn: ((value: RTCSessionDescriptionInit | RTCIceCandidateInit) => void) | undefined;
  function hush() {
    if (score && context) {
      score.gain.cancelScheduledValues(context.currentTime);
      score.gain.setTargetAtTime(0, context.currentTime, .06);
    }
  }
  function effect(laugh: boolean) {
    if (!context || muted) return;
    hush();
    const engine = context, start = engine.currentTime;
    score = engine.createGain();
    score.connect(engine.destination);
    score.gain.value = .075;
    const pitches = laugh ? [354, 432, 387, 319] : [196, 293.66, 369.99, 440, 493.88, 587.33];
    pitches.forEach((pitch, index) => {
      const at = start + index * (laugh ? .142 : .15), end = at + (laugh ? .138 : 3.4);
      const tone = engine.createOscillator(), envelope = engine.createGain();
      tone.type = laugh ? 'triangle' : 'sine';
      tone.frequency.setValueAtTime(pitch, at);
      if (laugh) {
        tone.frequency.exponentialRampToValueAtTime(pitch * 1.17, at + .036);
        tone.frequency.exponentialRampToValueAtTime(pitch * .77, end);
      }
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(laugh ? .64 : .29, at + (laugh ? .025 : .85));
      envelope.gain.exponentialRampToValueAtTime(.0001, end);
      tone.connect(envelope).connect(score!);
      tone.start(at);
      tone.stop(end);
    });
  }
  return {
    supported, receive, stop, request, unlock, effect, hush,
    mute(value: boolean) { muted = value; if (value) hush(); },
    press(value: boolean) { if (held !== value) { held = value; void capture(); } },
    toggle() { toggle = !toggle; void capture(); },
    update(delta: Vector3, right: Vector3) {
      if (volume && pan && context) {
        const distance = delta.length();
        volume.gain.setTargetAtTime(Math.min(1, 2 / Math.max(1, distance)), context.currentTime, .08);
        pan.pan.setTargetAtTime(delta.dot(right) / Math.max(1, distance), context.currentTime, .08);
      }
      levels[0] = local?.read() ?? 0;
      levels[1] = remote?.read() ?? 0;
      return levels;
    },
    dispose() { stop(); void context?.close(); },
  };
}
