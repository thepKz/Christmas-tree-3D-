# Lane 15: Living details & motion polish for a cosy Christmas scene

> model gpt-6.3-astra xhigh · 29 web searches · 351s · attempt 1

# Giáng sinh của hai ta — Living details & motion polish

## 1. Verdict

**Make the world feel inhabited, not animated.** The most valuable effect is a chain reaction: touch a photograph → its branch dips → powder tumbles → nearby ornaments swing → a golden ripple travels through the fairy lights → a tiny bell answers.

Give the clearing three rhythms:

- **Continuous:** snowfall, breathing lights, chimney smoke, almost imperceptible wind.
- **Responsive:** branches, photographs, gifts, baubles and snow reacting to touch.
- **Rare:** shooting star, Santa crossing the moon, the cabin couple appearing together.

The closest precedents are the Three.js forum’s *Festive 3D Christmas Scene* (January 2025) and *Merry Wish* (December 2026), both combining trains, snowfall and interactive trees. The latter reports mobile improvements from limiting pixel ratio and deferring snow bursts. ([discourse.threejs.org](https://discourse.threejs.org/t/festive-3d-christmas-scene/77065))

**Mobile budget:** reserve approximately 1.8 ms GPU and 0.45 ms CPU of the 16.67 ms frame for motion polish. Start at DPR ≤1.5, targeting roughly one million drawing-buffer pixels. These are engineering targets, not measured guarantees.

## 2. Ranked implementation list

**P0** = essential; **P1** = ship if budget permits; **P2** = optional delight.

Costs below are provisional incremental GPU/CPU milliseconds per active frame at approximately 1 MP, assuming batching, warmed shaders and no dynamic shadow passes. D = additional draw calls. Validate on actual phones.

| Rank | Detail and implementation | GPU / CPU ms; D |
|---|---|---|
| 1 · P0 | **Musical fairy lights.** 180–260 instanced warm-white bulbs, champagne highlights, occasional ruby accents. Independent 5–9 s breathing cycles, ±7% brightness. Every eight bars, a four-beat golden chase climbs the garland. Tiny radial additive halos, not individual lights. ([tympanus.net](https://tympanus.net/codrops/2026/07/23/building-cerebrium-making-serverless-infrastructure-tangible/?utm_source=openai)) | .20–.40 / .02–.05; 2D |
| 2 · P0 | **Touch-responsive branches.** Raycast 12–20 invisible branch proxies on tap. Store branch ID and root-to-tip weight per vertex. Apply `3° × w² × exp(-4t) × sin(18t)` downward, with ornaments following 70 ms later. ([tympanus.net](https://tympanus.net/codrops/2025/01/27/fractals-to-forests-creating-realistic-3d-trees-with-three-js/)) | .04–.12 / .01–.04; 0D |
| 3 · P0 | **Snow shedding.** Slide one little snow cap along its branch for 140 ms, then release 24–40 pooled powder particles with gravity and 0.5–1.1 s lifetimes. Leave a small exposed green patch; replenish gradually over 25 s. | .03–.09 / .01–.03; 1D |
| 4 · P0 | **Snowfall parallax.** One `Points` buffer: 720 distant pinpricks, 240 middle flakes, 24 soft foreground flakes. Seed speed, sway and size; wrap positions in vertex GLSL. Fade near-camera flakes before they obscure faces. ([tympanus.net](https://tympanus.net/codrops/2026/07/22/building-ridgeline-engineering-a-real-time-3d-experience-in-webflow/)) | .12–.28 / <.02; 1D |
| 5 · P0 | **Living Polaroids.** Pivot at the clothespin, not center. Idle ±0.45° sway, distinct 4–7 s periods; tapped frame swings 3° then settles. Give visited memories a persistent pair of tiny gold LEDs. | .01–.05 / .03–.08; 0D |
| 6 · P0 | **Reflective ornaments.** Generate one PMREM environment with moon, snow and amber light strips. Gold roughness .18, lacquer .26. Add a narrow moving specular highlight synchronized with the nearest garland pulse. No live cubemap capture. ([threejs.org](https://threejs.org/docs/pages/MeshStandardMaterial.html)) | .08–.20 / <.02; 0D |
| 7 · P0 | **Camera breathing.** Two slow sine offsets, 0.11/0.17 Hz, ≤0.12° angular drift. Damp pointer response with `MathUtils.damp(x,target,5,dt)`. Completely still when reading or watching video. ([tympanus.net](https://tympanus.net/codrops/2026/03/23/building-a-dual-scene-fluid-x-ray-reveal-effect-in-three-js/?utm_source=openai)) | ~0 / <.02; 0D |
| 8 · P0 | **Particle-heart finale.** Reuse snow particles; interpolate frozen starting positions into precomputed heart coordinates, staggered by 0–350 ms. Two converging gold streams, one gentle heartbeat, then the dedication. ([tympanus.net](https://tympanus.net/codrops/2025/06/30/invisible-forces-the-making-of-phantom-lands-interactive-grid-and-3d-face-particle-system/?utm_source=openai)) | .15–.35 / .02–.05; replaces snow |
| 9 · P1 | **Chimney smoke.** A tapered subdivided billboard, upward scrolling 128² seamless noise, bending progressively downwind. Four-second rise, opacity ≤.18. Share the noise texture with all vapor effects. ([threejs-journey.com](https://www.threejs-journey.com/lessons/coffee-smoke-shader?utm_source=openai)) | .03–.08 / <.01; 1D |
| 10 · P1 | **Cabin silhouettes.** Behind amber window mullions, animate two soft silhouettes approaching over 3 s, leaning together, staying still. Trigger once after the first memory. UV-mask existing emissive window shader. ([tympanus.net](https://tympanus.net/codrops/2026/12/02/what-the-rain-saw/?utm_source=openai)) | .01–.03 / <.01; 0D |
| 11 · P1 | **Aurora.** One curved strip, two oppositely scrolling noise samples. Use their absolute difference for irregular vertical wisps, sharp mint lower edge, long violet fade. 35–65 s drift. No raymarching. ([blog.roytheunissen.com](https://blog.roytheunissen.com/2022/09/17/aurora-borealis-a-breakdown/)) | .12–.30 / <.01; 1D |
| 12 · P1 | **Candle flame.** Small teardrop billboard; distort tip horizontally with two noise frequencies weighted by `uv.y²`. Ivory center, honey edge, faint blue root. Modulate baked surrounding glow ±5%. ([discourse.threejs.org](https://discourse.threejs.org/t/the-lonely-candle/4097?utm_source=openai)) | .02–.05 / <.01; 1D |
| 13 · P1 | **Toy train.** Red enamel engine, brass trim, two carriages carrying miniature presents. Circular parent rotation, 24 s/lap; rotate wheels by distance/radius. Add a warm headlamp decal and intermittent steam. ([discourse.threejs.org](https://discourse.threejs.org/t/festive-3d-christmas-scene/77065)) | .12–.28 / .03–.07; 2–3D |
| 14 · P1 | **Santa across the moon.** One transparent silhouette, 6 s shallow arc, slight bob, approximately 65% of moon diameter. Once per session after 20 s of undisturbed exploration. Two distant sleigh-bell sounds. | .01–.03 / <.01; 1D |
| 15 · P1 | **Shooting star.** Tapered additive quad; 650 ms travel, 250 ms fading tail. Trigger on tapping the tree-top star, with a 40 s cooldown. ([wishfishstudio.pl](https://wishfishstudio.pl/en/portfolio/wishfish-lab/?utm_source=openai)) | .01–.03 / <.01; 1D |
| 16 · P2 | **Cocoa steam.** Two mugs bearing the couple’s initials; two narrow curling noise ribbons, 2.8–4 s rise. Occasionally converge into a fleeting heart. ([threejs-journey.com](https://www.threejs-journey.com/lessons/coffee-smoke-shader?utm_source=openai)) | .03–.07 / <.01; shared D |
| 17 · P2 | **Snow globe.** Tap a miniature gift globe to stir 100 local particles; angular impulse decays exponentially over 4 s. Fake glass with Fresnel rim, no transmission. ([github.com](https://github.com/willeastcott/snowglobe?utm_source=openai)) | .05–.12 / .01–.03; 2D |
| 18 · P2 | **Breath fog.** Only from visible outdoor character figures, never inexplicably from photographs. Two irregular vapor puffs, expanding and dissolving over 1.2 s. | .02–.05 / <.01; shared D |

### Music and motion synchronization

Unlock `AudioContext` directly on the envelope-opening tap. Compose an original 72 BPM, 4/4 music-box arrangement. Schedule notes 100 ms ahead every 25 ms; derive visual beat phase from the audio timeline, preferably `getOutputTimestamp().contextTime`. Do not drive notes from rendering frames. ([web.dev](https://web.dev/articles/audio-scheduling?utm_source=openai))

For bells, combine sine partials at `f`, `2.71f`, `4.08f`, with 5 ms attack and progressively shorter 1.4/.6/.25 s decays. Add a quiet 120 ms filtered-noise snow rustle. Duck music 10 dB during videos.

### Transition choreography

| Transition | Timing and easing |
|---|---|
| Seal press → release | 90/180 ms, cubic-out |
| Envelope flap → letter rises | 520/680 ms, cubic-in-out; 180 ms overlap |
| Letter → clearing reveal | 1,650 ms, quintic smootherstep |
| Photograph focus → return | 650/480 ms, cubic-in-out |
| Gift ribbon → lid | 260/450 ms, cubic-out; 4% overshoot on lid only |
| Love letter appears | 550 ms paper unfold, 350 ms paragraph opacity fades |
| Heart formation → dedication | 2,400 ms smootherstep, 850 ms fade; hold until dismissed |

Use `THREE.Timer.connect(document)` to avoid giant deltas after backgrounding. Precompile materials with `renderer.compileAsync()`. ([threejs.org](https://threejs.org/docs/pages/Timer.html))

**Reduced motion:** honor `prefers-reduced-motion` in JavaScript and offer *Giảm chuyển động* and independent sound controls. Freeze ambient movement, replace camera travel with 150 ms opacity fades, show a static golden heart. ([w3.org](https://www.w3.org/WAI/WCAG22/Techniques/client-side-script/SCR40?utm_source=openai))

### Local image-model prompt

> Seamless amber-lit Christmas cabin window interior, front elevation, soft linen curtains, two mugs, tiny evergreen garland, warm tungsten gradients, frosted glass edges, handcrafted storybook realism, empty center for animated silhouettes, no people, no text, no perspective distortion.

## 3. Sources and licenses

- **[Santa in the Sky Isolated — GDJ](https://openclipart.org/detail/309883/santa-in-the-sky-isolated)** — verified silhouette with sleigh and three reindeer. **[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)**, commercial modification permitted, attribution optional. Rasterize locally to a transparent 512px-wide texture. ([openclipart.org](https://openclipart.org/detail/309883/santa-in-the-sky-isolated))
- **[Three.js r187](https://github.com/mrdoob/three.js/releases/tag/r187)** — [MIT License](https://github.com/mrdoob/three.js/blob/r187/LICENSE); retain copyright and permission notice. ([github.com](https://github.com/mrdoob/three.js/releases/tag/r187))
- Codrops, Three.js forum, Three.js Journey and Roy Theunissen references above are **technique references only**. Write original shaders; do not redistribute their demo assets. All remaining effects can be procedural or locally generated.

## 4. What makes it look cheap

- Everything synchronized: blinking tree, bobbing photographs and pulsing aurora. Synchronize only meaningful accents.
- Giant white snow circles, uniformly opaque smoke, flashing RGB bulbs, excessive bloom and random camera shake.
- Snow exploding outward rather than slipping under gravity. A falling-tree-snow VFX study specifically identifies this failure. ([realtimevfx.com](https://realtimevfx.com/t/wyatt-sketch-31/11642))
- Constant jingling, repeated identical samples, or sound effects louder than the couple’s voices.
- Transparent layers covering the entire screen. Mobile overdraw is expensive; trim billboard bounds aggressively. ([developer.android.com](https://developer.android.com/games/optimize/materials?hl=en&utm_source=openai))

**Performance fallback order:** disable P2 → freeze aurora → reduce halo diameter → halve foreground snow → lower DPR. Profile using `renderer.info.render.calls` and `EXT_disjoint_timer_query_webgl2` where supported. Preserve touch feedback, photo clarity and the finale above everything else. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer?utm_source=openai))

## Cited URLs

