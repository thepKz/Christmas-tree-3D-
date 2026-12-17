import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { registerHooks } from 'node:module';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier.endsWith('.json')) return { ...next(specifier, context), importAttributes: { type: 'json' } };
    if (/^(?:\.\/|\.\.\/(?:village|core|ui)\/)\w+$/.test(specifier)) specifier += '.ts';
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    return next(url, context);
  },
});
export const { createSound } = await import('./index.ts');
export const { performanceFor } = await import('./performance.ts');
hooks.deregister();

export function decode() {
  const bytes = execFileSync('ffmpeg', ['-v', 'error', '-i', 'public/sound/winter.mp3', '-f', 'f32le', '-ac', '1', '-ar', '32000', '-'], { maxBuffer: 16e6 });
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
}

function param(value = 0) {
  return {
    value, points: [],
    setValueAtTime(target, time) { this.points.push({ target, time }); },
    linearRampToValueAtTime(target, time) { this.points.push({ target, time, linear: true }); },
    setTargetAtTime(target, time, tau) { this.points.push({ target, time, tau }); },
    cancelScheduledValues(time) { this.points = this.points.filter(point => point.time < time); },
  };
}

function automate(data, gain, rate, start = 0) {
  let value = gain.value, frame = 0, step = 0, target = value;
  for (const point of [...gain.points, { time: Infinity }]) {
    const end = Math.min(data.length, Math.round(point.time * rate) - start);
    const slope = (point.target - value) / (end - frame);
    for (; frame < end; frame++) {
      data[frame] *= value;
      value += point.linear ? slope : (target - value) * step;
    }
    target = point.target;
    if (!point.tau) value = target;
    step = point.tau ? 1 - Math.exp(-1 / (rate * point.tau)) : 0;
  }
}

function convolve(input, impulse) {
  const frames = input[0].length;
  const code = [
    'import numpy as np, sys',
    'frames=int(sys.argv[1])',
    'pcm=np.frombuffer(sys.stdin.buffer.read(),dtype="<f4").reshape(2,-1)',
    'size=pcm.shape[1]',
    'spectrum=np.fft.rfft(pcm[:,:frames],size)*np.fft.rfft(pcm[:,frames:],size)',
    'sys.stdout.buffer.write(np.fft.irfft(spectrum,size)[:,:frames].astype("<f4").tobytes())',
  ].join('\n');
  const bytes = execFileSync('python', ['-c', code, String(frames)], {
    input: Buffer.concat(input.flatMap((channel, index) => [Buffer.from(channel.buffer), Buffer.from(impulse.getChannelData(index).buffer)])),
    maxBuffer: frames * 8 + 1024,
  });
  return input.map((_, index) => new Float32Array(bytes.buffer, bytes.byteOffset + frames * 4 * index, frames));
}

function lowpass(data, filter, rate) {
  const frequencies = new Float32Array(data.length).fill(1);
  automate(frequencies, filter.frequency, rate);
  let direct, first, second;
  let recent = 0, older = 0;
  for (let frame = 0; frame < data.length; frame++) {
    if (frame % 32 === 0) {
      const omega = 2 * Math.PI * frequencies[frame] / rate;
      const alpha = Math.sin(omega) / (2 * 10 ** (filter.Q.value / 20));
      direct = (1 - Math.cos(omega)) / (2 + 2 * alpha);
      first = 2 * Math.cos(omega) / (1 + alpha);
      second = (alpha - 1) / (1 + alpha);
    }
    const filtered = data[frame] * direct + recent;
    recent = 2 * direct * data[frame] + first * filtered + older;
    older = direct * data[frame] + second * filtered;
    data[frame] = filtered;
  }
}

export class NodeOfflineContext {
  currentTime = 0;
  state = 'suspended';
  nodes = [];
  listener = { setPosition: (...coords) => { this.position = coords; }, setOrientation() {} };
  position = [0, 0, 0];
  constructor(channels = 2, length = 0, rate = 24000) {
    assert.equal(channels, 2);
    this.length = length;
    this.sampleRate = rate;
    this.destination = this.node('output');
  }
  node(kind, properties = {}) {
    const node = { kind, inputs: [],
      connect(target) { target.inputs.push(this); this.target = target; return target; },
      disconnect() { this.target.inputs = this.target.inputs.filter(input => input !== this); }, ...properties };
    this.nodes.push(node);
    return node;
  }
  createBuffer(count, length, sampleRate) {
    const channels = Array.from({ length: count }, () => new Float32Array(length));
    return { sampleRate, duration: length / sampleRate, getChannelData: index => channels[index] };
  }
  createBufferSource() {
    return this.node('source', { playbackRate: param(1), loopStart: 0, loopEnd: 0,
      start(at = 0, offset = 0) { this.at = at; this.offset = offset; }, stop(end) { this.end = end; } });
  }
  createGain() { return this.node('gain', { gain: param(1) }); }
  createBiquadFilter() { return this.node('filter', { frequency: param(), Q: param(1) }); }
  createStereoPanner() { return this.node('stereo', { pan: param() }); }
  createPanner() {
    return this.node('spatial', { position: [0, 0, 0], panningModel: 'equalpower', refDistance: 1,
      setPosition(...coords) { this.position = coords; } });
  }
  createConvolver() { return this.node('reverb'); }
  createWaveShaper() { return this.node('ceiling'); }
  createDynamicsCompressor() {
    return this.node('compressor', { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
  }
  async startRendering() {
    const rate = this.sampleRate;
    const voice = node => {
      const branch = node.kind === 'stereo' ? node.inputs[0] : node;
      const source = branch.kind === 'gain' && branch.inputs.length === 1 ? branch.inputs[0] : branch;
      if (source.kind === 'source' && !source.loop && Number.isFinite(source.end)) return source;
    };
    const mix = node => {
      if (node.pcm) return node.pcm;
      const hit = voice(node);
      const start = hit ? Math.min(this.length, Math.round(hit.at * rate)) : 0;
      const length = (hit ? Math.min(this.length, Math.round(hit.end * rate)) : this.length) - start;
      node.startFrame = start;
      const output = [new Float32Array(length), new Float32Array(length)];
      for (const source of node.inputs) mix(source).forEach((data, side) => {
        const offset = source.startFrame - start;
        for (let frame = 0; frame < data.length; frame++) output[side][frame + offset] += data[frame];
      });
      if (node.kind === 'source') {
        const pcm = node.buffer.getChannelData(0);
        const end = Math.min(length, Math.round((node.end ?? Infinity) * rate));
        const first = Math.round(node.at * rate) - start;
        const speed = new Float32Array(length).fill(1);
        automate(speed, node.playbackRate, rate, start);
        let time = node.offset;
        for (let frame = first; frame < end; frame++) {
          if (node.loop && time >= node.loopEnd) time = node.loopStart + (time - node.loopStart) % (node.loopEnd - node.loopStart);
          const cursor = time * node.buffer.sampleRate, base = Math.floor(cursor);
          if (base >= pcm.length) break;
          output[0][frame] = pcm[base] + (cursor - base) * ((pcm[base + 1] ?? 0) - pcm[base]);
          time += speed[frame] / rate;
        }
        output[1].set(output[0]);
      }
      if (node.kind === 'reverb' && output.some(channel => channel.some(Boolean))) return node.pcm = convolve(output, node.buffer);
      let pan = node.pan?.value, level = 1;
      if (node.kind === 'spatial') {
        const [east, height, south] = node.position.map((coord, axis) => coord - this.position[axis]);
        const range = Math.hypot(east, height, south);
        level = 1 / (1 + node.rolloffFactor * Math.max(0, range / node.refDistance - 1));
        pan = east / Math.max(.001, Math.hypot(east, south));
      }
      output.forEach((data, side) => {
        if (node.gain) automate(data, node.gain, rate, start);
        if (pan !== undefined) automate(data, param(level * Math.cos((1 + (side ? -pan : pan)) * Math.PI / 4)), rate);
        if (node.frequency && data.some(Boolean)) lowpass(data, node, rate);
        if (node.kind === 'compressor') {
          const knee = 10 ** ((node.threshold.value - node.knee.value / 2) / 20);
          assert(data.every(value => Math.abs(value) < knee), 'cue requires native dynamics processing');
        }
        if (node.curve) for (let frame = 0; frame < length; frame++) {
          const index = (1 + data[frame]) * (node.curve.length - 1) / 2, base = Math.floor(index);
          data[frame] = node.curve[base] + (index - base) * (node.curve[base + 1] - node.curve[base]);
        }
      });
      return node.pcm = output;
    };
    const output = mix(this.destination);
    return { getChannelData: side => output[side], sampleRate: rate, length: this.length };
  }
}
