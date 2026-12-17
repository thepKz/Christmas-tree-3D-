"""Rebuild the original mono sampler with Python, NumPy, SciPy, Pillow and FFmpeg."""

import json
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image
from scipy.signal import butter, sosfilt

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
RATE = 32000
TAU = 2 * np.pi
rng = np.random.default_rng(2412)
uniform = rng.uniform
samples = {}
chunks = []


def clock(seconds):
    return np.arange(round(RATE * seconds)) / RATE


def band(signal, low, high):
    return sosfilt(butter(2, (low, high), fs=RATE, btype='bandpass', output='sos'), signal)


def noise(time, low, high):
    signal = band(rng.normal(size=time.size), low, high)
    return signal / signal.std()


def swell(time, start, length):
    return np.sin(np.pi * np.clip((time - start) / length, 0, 1)) ** 2


def strike(time, decay, rise=.001):
    return (1 - np.exp(-time / rise)) * np.exp(-time / decay)


def pulses(signal, offsets, layer):
    for offset in offsets:
        start = round(offset * RATE)
        event = layer()[:len(signal) - start]
        signal[start:start + len(event)] += event


def save(name, signal, fade=.055):
    time = np.arange(signal.size) / RATE
    signal = signal * np.minimum(1, time / .001) * np.minimum(1, time[::-1] / fade) ** 2
    samples[name] = [round(sum(map(len, chunks)) / RATE, 5), len(signal) / RATE]
    chunks.extend([signal * (.78 / np.max(np.abs(signal))), np.zeros(round(.07 * RATE))])


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def piano(midi, felt):
    time = clock(2.35 - (midi - 55) * .025)
    phase = TAU * hz(midi) * time
    signal = np.zeros_like(time)
    stiffness = .00012 * 2 ** ((midi - 60) / 15)
    for partial, level in enumerate([1, .68, .34, .11, .19, .13, .045, .082, .045, .03, .026, .012], 1):
        stretch = partial * np.sqrt((1 + stiffness * partial**2) / (1 + stiffness))
        decay = .93 * 2 ** ((62 - midi) / 36) / partial ** .64
        hammer = (.78 if felt else .92) * np.exp(-time / .075) + 1.03
        weight = level * uniform(.87, 1.08) * (.76 if felt else .978) ** (partial - 1)
        for detune in [-.00088, 0, .00114]:
            signal += weight * hammer * np.sin(phase * stretch * (1 + detune) + uniform(-.3, .3)) * np.exp(-time / decay)
    signal *= 1 - np.exp(-time / (.007 if felt else .003))
    signal += noise(time, 170, 1100 if felt else 3600) * strike(time, .012) * .27
    signal += .09 * noise(time, 78, 330) * strike(time, .032)
    return signal


def pluck(midi, bass):
    time = clock(1.1 if bass else .72)
    fundamental = hz(midi)
    phase = TAU * fundamental * (time + .00034 * (1 - np.exp(-time / .024)))
    signal = np.zeros_like(time)
    for partial in range(1, 23):
        frequency = fundamental * partial
        body = 1 + .92 * np.exp(-((frequency - (160 if bass else 480)) / 135) ** 2)
        level = np.sin(partial * .69) / partial ** 1.14
        decay = (.39 if bass else .19) / partial ** .54
        signal += body * level * np.sin(phase * partial * (1 + .00004 * partial**2)) * strike(time, decay, .003)
    signal += .14 * strike(time, .016) * noise(time, 440, 1930 if bass else 4100)
    signal += .12 * strike(time, .045) * np.sin(TAU * (94 if bass else 260) * time)
    return signal


def section(midi):
    time = clock(3.35)
    signal = np.zeros_like(time)
    for cents in [-10, -7, -3, 0, 4, 7, 11]:
        vibrato = np.sin(TAU * uniform(4.2, 5.8) * time + uniform(0, TAU))
        drift = np.interp(time, np.arange(36) / 10, uniform(-2, 2, 36))
        frequency = hz(midi) * 2 ** ((cents + drift + vibrato * uniform(4, 9)) / 1200)
        phase = TAU * np.cumsum(frequency) / RATE + uniform(0, TAU)
        bow = np.interp(time, np.arange(18) / 5, uniform(.71, 1, 18))
        for partial in range(1, 14):
            signal += bow * np.sin(phase * partial) * uniform(.7, 1.2) / partial ** 1.45
    signal += .044 * noise(time, 1050, 4300)
    return signal * np.interp(time, [0, .12, .46, 1.25, 2.3, 3.35], [0, .32, .78, 1, .76, 0])


def bell(frequency, duration, modes, rise=.002):
    time = clock(duration)
    signal = noise(time, 1100, 5400) * strike(time, .007) * .09
    for ratio, level, decay in modes:
        phase = TAU * time * ratio * frequency
        signal += level * (np.sin(phase) + .29 * np.sin(phase * 1.0017)) * strike(time, decay, rise)
    return signal


def sleigh():
    signal = np.zeros_like(clock(.44))
    time = clock(.27)

    def collision():
        response = .17 * noise(time, 3300, 9800) * strike(time, .008, .0003)
        for frequency in [2160, 2530, 3870, 5320, 6550, 8240]:
            angle = TAU * time * frequency * uniform(.96, 1.04)
            response += np.sin(angle) * uniform(.06, .42) * strike(time, uniform(.023, .07), .0004)
        return response * uniform(.35, 1)

    pulses(signal, rng.triangular(0, .04, .15, 31), collision)
    return signal


def brushes():
    time = clock(.48)
    fibres = noise(time, 1400, 9400) * (.33 + .67 * rng.random(len(time)))
    swish = fibres * (swell(time, .01, .43) * .37 + strike(time, .067, .005))
    return swish + .32 * (np.sin(TAU * 194 * time) + noise(time, 340, 1300)) * strike(time, .045)


def crack(length, low, high):
    time = clock(length)
    return noise(time, low, high) * strike(time, length / 5, .00055) * uniform(.4, 1)


def knock(time, frequency, slope, decay):
    return np.sin(TAU * (time * frequency + slope * (1 - np.exp(-time / .026)))) * strike(time, decay)


def paper(page):
    time = clock(.39 if page else .84)
    humps = [(0, .16), (.06, .25), (.19, .15)] if page else [(0, .2), (.16, .36), (.48, .31)]
    signal = np.zeros_like(time)
    for (start, length), (low, high) in zip(humps, [(630, 2100), (1500, 6700), (560, 1800)]):
        signal += noise(time, low, high) * swell(time, start, length) * uniform(.1, .24)
    pulses(signal, uniform(.005, time[-1] - .04, 13 if page else 36), lambda: crack(uniform(.01, .045), 760, 5600))
    landing = knock(clock(.12), 172, 2, .024)
    signal[-len(landing):] += landing * .42
    return signal


def step():
    time = clock(.47)
    signal = noise(time, 185, 510) * strike(time, .058, .009) + .45 * knock(time, 87, 1.4, .08)
    signal += noise(time, 360, 810) * swell(time, .064, .27) * .45
    pulses(signal, rng.triangular(0, .12, .34, 130), lambda: crack(uniform(.006, .037), 1100, 4400))
    return signal


def wind():
    raw = ROOT / 'assets-src/I-sound/spindrift.png'
    map_file = HERE / 'spindrift.webp'
    if raw.exists():
        Image.open(raw).convert('L').resize((128, 8), Image.Resampling.BOX).save(map_file, lossless=True)
    density = np.asarray(Image.open(map_file).convert('L')) / 255
    time = clock(13.75)
    signal = np.zeros_like(time)
    for row, level, frequency in zip(density, [1, .8, .59, .45, .3, .24, .14, .085], [120, 185, 260, 360, 470, 650, 920, 1290]):
        gust = np.interp(time, np.linspace(0, time[-1], len(row)), row)
        signal += noise(time, .7 * frequency, 1.3 * frequency) * level * (.09 + gust**2)
    return signal


def fire():
    time = clock(7.93)
    signal = .09 * noise(time, 83, 320)
    pulses(signal, uniform(0, 7.9, 31), lambda: crack(uniform(.018, .083), 725, 3250))
    return band(signal, 75, 1220)


def render():
    for midi in [55, 62, 69, 76]:
        if midi != 55:
            save(f'piano{midi}', piano(midi, False), .21)
        save(f'felt{midi}', piano(midi, True), .21)
    for midi in [38, 45]:
        save(f'bass{midi}', pluck(midi, True))
    for midi in [57, 64, 71]:
        save(f'pizz{midi}', pluck(midi, False))
    for midi in [60, 67]:
        save(f'strings{midi}', section(midi))
    save('celesta', bell(hz(78), 1.72, [(1, 1, .51), (2, .18, .26), (4.06, .27, .11), (9.19, .05, .033)]))
    save('glock', bell(hz(86), 1.93, [(1, 1, .63), (2.76, .29, .19), (5.4, .09, .056)]))
    save('glass', bell(784, 1.62, [(1, 1, .41), (2.32, .22, .17), (4.25, .08, .09), (6.63, .025, .04)]))
    save('church', bell(220, 5.4, [(.5, .7, 1.6), (1, 1, 1.24), (1.189, .34, .86), (1.499, .43, .63), (2, .28, .44)], .018), .5)
    for variant in range(3):
        save(f'sleigh{variant}', sleigh())
        save(f'brush{variant}', brushes())
        save(f'step{variant}', step())
    time = clock(.36)
    save('kick', knock(time, 68, 2.7, .083) + .1 * noise(time, 560, 1950) * strike(time, .015))
    time = clock(.19)
    seal = .82 * knock(time, 130, 3, .028)
    pulses(seal, [0, .007, .019, .032, .064], lambda: crack(uniform(.02, .06), 1130, 5400))
    save('seal', seal)
    save('paper', paper(False))
    save('page', paper(True))
    save('tick', knock(clock(.07), 432, 6.2, .012) + .3 * crack(.07, 800, 3200), .016)
    time = clock(.77)
    save('air', sum(noise(time, low, high) * swell(time, start, width) * level for low, high, start, width, level in [
        (170, 540, 0, .59, .76), (550, 2200, .18, .45, .83), (2100, 5500, .32, .29, .52), (400, 1200, .39, .37, .4)]))
    save('wind', wind(), .11)
    save('fire', fire(), .08)
    target = ROOT / 'public/sound/winter.mp3'
    target.parent.mkdir(exist_ok=True)
    pcm = np.concatenate(chunks).astype('<f4')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-',
                    '-codec:a', 'libmp3lame', '-b:a', '112k', '-map_metadata', '-1', str(target)], input=pcm.tobytes(), check=True)
    manifest = ',\n'.join(f'  "{name}": {json.dumps(region)}' for name, region in samples.items())
    (HERE / 'samples.json').write_text('{\n' + manifest + '\n}\n', encoding='utf-8', newline='\n')
    print(f'{len(samples)} samples, {len(pcm) / RATE:.2f}s mono, {target.stat().st_size} bytes')


if __name__ == '__main__':
    render()
