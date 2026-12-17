const rate = 22050;
const tau = Math.PI * 2;
const durations = { santa: 1.32, door: .78, wood: .3, hoof: .23, train: .94, firework: 1.69, choir: 1.52, projector: 1 };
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

function choir() {
  const throat = resonator(535, 155), lips = resonator(890, 185), air = resonator(2390, 820);
  let phase = 0;
  return (time: number, noise: number) => {
    const breath = Math.min(1, time * 12);
    const vibrato = Math.min(1, time * 3) * .005 * Math.sin(31 * time);
    phase += tau * 293.665 * (1 - .026 * (1 - breath) + vibrato) / rate;
    const source = Math.sin(phase) + .41 * Math.sin(2 * phase) + .26 * Math.sin(3 * phase) + .1 * Math.sin(4 * phase);
    const vowel = .46 * source + throat(source) + lips(source) * (.36 + .46 * breath);
    return breath * (vowel + air(noise) * (.058 + .42 * (1 - breath))) * (1 - .18 * time);
  };
}

function projector() {
  const gate = resonator(1550, 680), reel = resonator(376, 160);
  return (time: number, noise: number) => {
    const turn = tau * time;
    const frame = (.5 + 18 * time + .013 * Math.sin(2 * turn)) % 1;
    const tooth = Math.exp(-22 * frame) + .42 * Math.exp(-36 * ((frame + .64) % 1));
    const click = tooth * noise * (.8 + .15 * Math.sin(3 * turn) + .05 * Math.cos(9 * turn));
    const motor = Math.sin(90 * turn + .12 * Math.sin(turn)) + .47 * Math.sin(180 * turn);
    return gate(click) + 1.6 * reel(click) + .014 * motor;
  };
}

function hoof() {
  const rim = resonator(1420, 480), shell = resonator(485, 136);
  return (time: number, noise: number) => {
    const tap = noise * (Math.exp(-time * 88) + .56 * arch((time - .018) / .019));
    const heel = Math.sin(tau * (142 + 53 * Math.exp(-time * 31)) * time);
    return .32 * heel * Math.exp(-time * 23) + 2.6 * shell(tap) + rim(tap);
  };
}

const voices = { santa: laugh, door: hinge, wood: board, hoof, train: whistle, firework: burst, choir, projector };

export function renderFoley(audio: BaseAudioContext, name: Foley) {
  const buffer = audio.createBuffer(1, Math.ceil(rate * durations[name]), rate);
  const data = buffer.getChannelData(0);
  const generate = voices[name]();
  const tail = name === 'projector' ? 33 : 740;
  let peak = 0;
  for (let frame = 0; frame < data.length; frame++) {
    const fade = Math.min(1, frame / 33, (data.length - 1 - frame) / tail);
    data[frame] = generate(frame / rate, 2 * Math.random() - 1) * fade;
    peak = Math.max(peak, Math.abs(data[frame]));
  }
  for (let frame = 0; frame < data.length; frame++) data[frame] *= .74 / peak;
  return buffer;
}
