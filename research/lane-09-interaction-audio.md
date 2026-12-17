# Lane 9: Interaction, camera choreography & audio

> model gpt-6.3-astra xhigh · 31 web searches · 308s · attempt 1

# Lane 9 — Interaction, camera choreography & audio

*Research date: December 17, 2026. API behavior and benchmarks are sourced; creative parameters below are recommended starting points, not measured results.*

## 1. Verdict

- **Use Three.js + [camera-controls](https://github.com/yomotsu/camera-controls) + GSAP + native Web Audio.** This interaction layer doesn't justify Rust/WASM or a custom renderer. Spend engineering effort on choreography and responsiveness.
- **Make it a miniature interactive Christmas film.** Open a gift → reveal the illuminated tree → explore memories → unwrap the love letter. Give her control over the pace.
- **Touch first, magic second.** Drag to orbit, pinch to approach, tap ornaments to reveal memories. Optional subtle tilt parallax; skip webcam hand tracking by default.
- **Choreograph music and lighting together.** Use a stereo soundtrack, localized ornament chimes and restrained musical accents, not an aggressive spectrum visualizer.
- Target sustained 60 fps, but accommodate OS-enforced throttling. WebKit explicitly supports half-speed rendering under Low Power Mode. ([raw.githubusercontent.com](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/platform/graphics/AnimationFrameRate.cpp))

## 2. Techniques, ranked by visual impact versus cost

### 1. Cinematic camera choreography — very high impact / low cost

Suggested storyboard:

| Time | Shot |
|---|---|
| 0–1.5s | Close-up of a satin ribbon and embossed gift tag bearing her name. |
| 1.5–5s | Rise past detailed branches and lights; pull back to reveal the entire tree. |
| 5–7s | Star illuminates on a musical accent; first photo ornament gently swings. |
| Interactive | Explore the tree; select memories in any order. |
| Finale | Camera descends to a special gift; lid opens, revealing the love letter. |

Author two independent `CatmullRomCurve3` splines: camera position and gaze target. Use centripetal interpolation and `getPointAt()` for arc-length-based travel. Avoid pointing directly along the path tangent: it can turn the viewer away from the tree. ([threejs.org](https://threejs.org/docs/pages/Curve.html))

```js
const path = new THREE.CatmullRomCurve3(positions, false, 'centripetal');
const gaze = new THREE.CatmullRomCurve3(targets, false, 'centripetal');
const state = { u: 0 };
const p = new THREE.Vector3(), t = new THREE.Vector3();

const tl = gsap.timeline({ paused: true })
  .to(state, { u: 1, duration: 5, ease: 'sine.inOut' })
  .addLabel('explore');

// During cinematic mode, in the render loop:
path.getPointAt(state.u, p);
gaze.getPointAt(state.u, t);
camera.position.copy(p);
camera.lookAt(t);
```

Start with **35–42° vertical FOV**. Animate the dolly rather than continuously changing FOV. Prefer tap-driven `tl.tweenTo('explore')`; optional desktop ScrollTrigger mode with `scrub:0.55, snap:'labelsDirectional'`. ([gsap.com](https://gsap.com/docs/v3/GSAP/Timeline/tweenTo%28%29/?utm_source=openai))

### 2. Tap-to-focus physical ornaments — very high / low

- Raycast on `pointerup` only when maximum movement stayed below ~8 CSS pixels. Reject multitouch and cancelled gestures.
- Maintain a separate picking layer containing oversized invisible low-poly ornament proxies, plus a coarse tree occluder. Never raycast thousands of needles.
- `raycaster.setFromCamera(ndc,camera)` → `intersectObjects(pickables,false)` → nearest hit's `instanceId` indexes the memory record. Three.js tests individual instances after the aggregate bounding-sphere check; instancing does **not** make picking constant-time. ([threejs.org](https://threejs.org/docs/pages/Raycaster.html))
- Calculate the selected instance's world matrix using `mesh.matrixWorld × instanceMatrix`. Derive its center and outward normal. Set camera destination to `center + normal × distance`, using `controls.getDistanceToFitBox(w,h,depth)*1.25` for front-facing framing. ([raw.githubusercontent.com](https://raw.githubusercontent.com/yomotsu/camera-controls/dev/src/CameraControls.ts))
- Save the previous camera pose. Move smoothly with `controls.normalizeRotations().setLookAt(...position,...target,true)`. Restore on close. ([github.com](https://github.com/yomotsu/camera-controls))

**Premium detail:** rotate the actual ornament around its hanging hook using a damped pendulum in the vertex shader: `angle = 0.07 * exp(-3.5*t) * sin(12.0*t)`. Store one strike timestamp per instance. ([tympanus.net](https://tympanus.net/codrops/2026/08/04/building-an-endless-interactive-glass-xylophone-with-three-js/))

### 3. Weighted, constrained orbit — high / low

Recommended CameraControls tuning:

```js
Object.assign(controls, {
  smoothTime: .32, draggingSmoothTime: .09,
  azimuthRotateSpeed: .55, polarRotateSpeed: .3,
  dollySpeed: .5, minPolarAngle: .95, maxPolarAngle: 1.85
});
controls.touches.two = CameraControls.ACTION.TOUCH_DOLLY;
```

Disable trucking/panning; constrain distance to avoid entering branches. Update with elapsed seconds. During cinematic shots, disable input and skip controls updates; synchronize the final pose with `setLookAt(...,false)` before handing control back. ([github.com](https://github.com/yomotsu/camera-controls))

Simpler alternative: OrbitControls with `enableDamping=true`, `dampingFactor=.06`, `enablePan=false`, `autoRotateSpeed=.35`, calling `update(dt)`. Stop automatic motion immediately on interaction. ([threejs.org](https://threejs.org/docs/pages/OrbitControls.html?utm_source=openai))

### 4. Musical storytelling — very high / low

Offer **“Open with music ♫”** and **“Open quietly”**. Inside the actual click handler, before awaiting asset loading:

```js
Promise.all([ctx.resume(), music.play()]).catch(showSoundRetry);
startReveal();
```

Use one shared context. Stream the soundtrack through `<audio>` → `createMediaElementSource()` → `AnalyserNode` → `GainNode` → destination. Decode short chimes into reusable `AudioBuffer`s. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices?utm_source=openai))

Attach `THREE.AudioListener` to the camera, and `THREE.PositionalAudio` to selected ornaments. Use `panner.panningModel='equalpower'` for efficient spatialization; keep music non-positional. Duck music to roughly 25% during spoken videos using `gain.setTargetAtTime(.25,ctx.currentTime,.08)`. ([threejs.org](https://threejs.org/docs/pages/PositionalAudio.html))

### 5. Audio-reactive Christmas lights — high / very low

For a known soundtrack, **precompute musical accents and frequency envelopes offline**, then sample against `music.currentTime`. This avoids live beat-detection errors and runtime FFT work. A 2026 Codrops production uses this approach. ([tympanus.net](https://tympanus.net/codrops/2026/08/22/sixty-frames-for-the-record-a-three-js-game-seven-fly-throughs-and-a-wall-of-crts/))

For arbitrary tracks, use `fftSize=1024`, `smoothingTimeConstant=.8`, a reused `Uint8Array(512)` and `getByteFrequencyData()` at 20–30 Hz. Map 80–250 Hz to warm garlands and 2–6 kHz to sparkling highlights. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/getByteFrequencyData))

```glsl
emission *= 1.0 + 0.15 * uBass
          + 0.18 * uTreble * sparkleMask;
```

Animate emissive geometry via shared uniforms, not individual point lights. Retain independent twinkling when muted.

### 6. Tilt, haptics and hand gestures — optional

- **Tilt:** HTTPS, separate opt-in button, feature-detect `DeviceOrientationEvent.requestPermission()` and request within its click. Calibrate initial beta/gamma, compensate screen rotation, clamp camera offset to ±1.5°, smooth with `MathUtils.damp(x,target,6,dt)`. Chrome also introduced this permission API in 2026. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static?utm_source=openai))
- **Haptics:** `navigator.vibrate?.(12)` on selection; unsupported on iOS Safari. Always provide visible feedback. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Navigator.json))
- **MediaPipe:** not worth the default cost or camera permission. If desired as a desktop Easter egg, lazy-load Tasks Vision, use `numHands:1`, `runningMode:'VIDEO'`, a Web Worker and 10–15 Hz inference. Synchronous detection blocks its calling thread. ([developers.google.com](https://developers.google.com/edge/mediapipe/solutions/tasks?utm_source=openai))

## 3. Numbers

| Metric | Evidence / budget |
|---|---|
| 60 fps | 16.67 ms/frame; web.dev recommends ~10 ms application work. Proposed camera/input/audio JS budget: ≤1 ms/frame. ([web.dev](https://web.dev/articles/rendering-performance?utm_source=openai)) |
| Browser reach | November 2026 global usage: Web Audio **97.37%**, Vibration **79.39%**. ([caniuse.com](https://caniuse.com/audio-api)) |
| MediaPipe | Google Pixel 6 full pipeline: 17.12 ms CPU / 12.27 ms GPU; not a browser benchmark. Model alone: 7.82 MB. ([developers.google.com](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Python)) |
| Actual browser test | Independent [gesture-cube benchmark](https://github.com/numanbekir/gesture-cube): iPhone 12 Pro Safari, two hands, GPU p50 33 ms / p95 42 ms; CPU p50 96 ms. ([github.com](https://github.com/numanbekir/gesture-cube)) |
| Music | Two minutes at 128 kbps ≈1.92 MB compressed versus 46.1 MB decoded stereo Float32 at 48 kHz. Calculated from PCM representation. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/AudioBuffer?utm_source=openai)) |
| Touch targets | Aim for 44×44 CSS pixels, matching WCAG enhanced guidance. ([w3.org](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html?utm_source=openai)) |

## 4. Pitfalls

- **Safari:** use `playsinline muted` for video previews; require explicit playback/unmute interactions. Keep posters on other ornaments and activate one video texture at a time. ([developer.apple.com](https://developer.apple.com/documentation/webkit/delivering-video-content-for-safari?changes=_2_8&language=objc&utm_source=openai))
- Handle `visibilitychange`, interrupted audio contexts and playback rejection. Provide a persistent sound toggle. Serve music same-origin or configure CORS; otherwise Web Audio can output silence. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state))
- Never let GSAP and orbit controls simultaneously overwrite the camera. Avoid scroll hijacking, constant spinning, excessive zoom, synchronized flashing and repeated identical chimes. Honor `prefers-reduced-motion` with static compositions and dissolves. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion?utm_source=openai))

## 5. Best references

- [Curve Gallery](https://github.com/gaspoorf/curve-gallery) — Blender-authored camera paths, GSAP smoothing and proximity focus. ([tympanus.net](https://tympanus.net/codrops/2026/07/07/building-a-scroll-driven-3d-gallery-using-a-blender-camera-path-with-three-js-and-gsap/))
- [Endless Glass Xylophone](https://github.com/Sujenphea/xylophone) — exceptional reference for instanced swinging objects, picking and pentatonic feedback. ([tympanus.net](https://tympanus.net/codrops/2026/08/04/building-an-endless-interactive-glass-xylophone-with-three-js/))
- [Three.js Web Audio Sandbox](https://threejs.org/examples/webaudio_sandbox.html) — positional sound and analyser-controlled emissive materials. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webaudio_sandbox.html))
- [Merry Wish](https://merrywish.net) — December 2026 Christmas-tree interaction reference; developer reports improved iOS sound reliability from card-opening gestures. ([discourse.threejs.org](https://discourse.threejs.org/t/merry-wish-interactive-3d-christmas-wish-tree-3d-musical-holiday-cards-in-the-browser/98404))

**Royalty-free soundtrack shortlist:**

- [Wintery Loop — Emma_MA](https://opengameart.org/content/wintery-loop): piano, toy piano, woodwinds and bells. **CC0**, no attribution required. My first choice for a cozy looping environment. ([opengameart.org](https://opengameart.org/content/wintery-loop?utm_source=openai))
- [Silent Night — Kevin MacLeod](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1100075): calming piano, 72 BPM, 2:11. **[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)**; include creator, source, license and modifications in accessible credits. ([incompetech.com](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1100075&utm_source=openai))

## Cited URLs

