const rate = 22050;
const tau = Math.PI * 2;
const durations = { santa: 1.32, door: .78, wood: .3, train: .94, firework: 1.69 };
export type Foley = keyof typeof durations;

function resonator(hz: number, width: number) {
  const radius = Math.exp(-Math.PI * width / rate);
  const coefficient = 2 * radius * Math.cos(tau * hz / rate);
  const gain = (1 - radius) * Math.sin(tau * hz / rate);
  let recent = 0, older = 0;
  return (input: number) => {
    const next = gain * input + coefficient * recent - radius * radius * older;
    older = recent;
    recent = next;
    return next;
  };
}

function arch(fraction: number) {
  return fraction <= 0 || fraction >= 1 ? 0 : Math.sin(Math.PI * fraction) ** 2;
}

function laugh() {
  const throat = resonator(436, 95), mouth = resonator(792, 115), breath = resonator(2170, 530);
  let phase = 0;
  return (time: number, noise: number) => {
    const part = time < .38 ? 0 : time < .76 ? 1 : 2;
    const age = (time - part * .38) / (part === 2 ? .54 : .36);
    const pitch = (part === 1 ? 139 : part === 0 ? 126 : 114) * (1 + .12 * arch(age * 1.7) - .23 * age);
    phase += pitch / rate;
    const voice = 2 * (phase % 1) - 1;
    const air = noise * arch(age * 2.85);
    const vowel = voice * arch((age - .09) * 1.13) * (1 - .35 * age);
    const source = vowel + .21 * air;
    return .26 * vowel + throat(source) + .68 * mouth(source) + .24 * breath(air + vowel);
  };
}

function whistle() {
  const pipe = resonator(1180, 870);
  let phase = 0;
  return (time: number, noise: number) => {
    const age = time < .31 ? time / .29 : (time - .31) / .61;
    phase += tau * 587.33 * (1 - .067 * Math.exp(-Math.max(0, age) * 13) + .005 * Math.sin(35 * time)) / rate;
    return arch(age) ** .35 * (Math.sin(phase) + .46 * Math.sin(phase * 1.5) + .18 * Math.sin(phase * 2.01) + .7 * pipe(noise));
  };
}

function hinge() {
  let phase = 0;
  const oak = resonator(312, 92);
  return (time: number, noise: number) => {
    const age = time / .78;
    const grain = .6 + .28 * Math.sin(43 * time) + .12 * noise;
    phase += tau / rate * (197 + 81 * Math.sin(age * 4) + grain * 28);
    const scrape = Math.sin(phase) + .44 * Math.sin(phase * 2.02) + .19 * Math.sin(phase * 4.12);
    return arch(age) * grain * (scrape + oak(noise) * 3);
  };
}

function board() {
  const grain = resonator(980, 670);
  return (time: number, noise: number) => {
    const age = time < .097 ? time : time - .097;
    const body = Math.sin(741 * age) + .63 * Math.sin(1362 * age) + .24 * Math.sin(2169 * age);
    return (time < .097 ? 1 : .47) * (body * Math.exp(-age * 28) + grain(noise) * 5 * Math.exp(-age * 62));
  };
}

function burst() {
  const boom = resonator(90, 72), air = resonator(380, 420), flecks = resonator(2030, 1430);
  let crackle = 0;
  return (time: number, noise: number) => {
    const shell = Math.sin(tau * (62 * time + 3.1 * (1 - Math.exp(-time * 41))));
    if (noise > .997) crackle = arch((time - .09) / 1.25);
    crackle *= .995;
    return shell * Math.exp(-time * 9) + 9 * boom(noise) * Math.exp(-time * 2.6)
      + air(noise) * (2 * Math.exp(-time * 19) + .54 * arch(time / .98)) + .75 * flecks(noise) * crackle;
  };
}

const voices = { santa: laugh, door: hinge, wood: board, train: whistle, firework: burst };

export function renderFoley(audio: BaseAudioContext, name: Foley) {
  const buffer = audio.createBuffer(1, Math.ceil(rate * durations[name]), rate);
  const data = buffer.getChannelData(0);
  const generate = voices[name]();
  let peak = 0;
  for (let frame = 0; frame < data.length; frame++) {
    const fade = Math.min(1, frame / 33, (data.length - 1 - frame) / 740);
    data[frame] = generate(frame / rate, 2 * Math.random() - 1) * fade;
    peak = Math.max(peak, Math.abs(data[frame]));
  }
  for (let frame = 0; frame < data.length; frame++) data[frame] *= .74 / peak;
  return buffer;
}
