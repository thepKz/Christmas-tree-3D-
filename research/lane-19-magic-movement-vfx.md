# Lane 19: Game-feel: movement animation and VFX for a magical third-person walk

> model gpt-6.3-astra xhigh · 74 web searches · 1385s · attempt 1

# Giáng sinh của hai ta — Magical movement, animation & VFX

**Research lane 19/10 · December 17, 2026**  
**Target:** Three.js r187 · WebGL2 · TypeScript · Vite · Two-player multiplayer · Landscape phones

## Executive recommendation

Make walking through the village enjoyable even when the players have no destination. The movement should feel **responsive, graceful, slightly weightless and romantic**, rather than like a combat game transplanted into a Christmas setting.

The most valuable investments, in order:

1. **Responsive controls and convincing foot placement.** Eliminate sliding, abrupt transitions and delayed movement.
2. **A comfortable third-person camera.** Smooth following, predictable touch rotation and reliable wall collision.
3. **Snow that remembers where both players walked.** Footprints, powder puffs and synchronized crunches.
4. **Beautiful secondary motion.** Hair, scarves, clothing, leaning and deceleration poses.
5. **Magical traversal.** Sparkles while running, unfolding wings, delicate glider trails and a short magical dash.
6. **A couple-specific effect.** When the two characters travel together, their individual trails occasionally produce a shared golden constellation.

Do not make every movement equally spectacular. Walking should be intimate; sprinting should be playful; gliding should be the spectacle.

> **Evidence convention:** The research findings below identify documented techniques. Unless explicitly attributed to a source, the numerical timings, speeds, particle counts and performance budgets are my recommended starting values for this particular game. They are not published industry standards or measured benchmarks on the couple's phones.

---

# Part I — Research findings

## 1. Platform and browser baseline

Three.js **r187**, published October 30, 2026, corresponds to npm package `three@0.187.0`. Its `WebGLRenderer` targets WebGL2; WebGL1 has not been supported since r163. The release also includes a fix for additive animation reference sampling involving cubic splines, relevant to layered character animation. ([github.com](https://github.com/mrdoob/three.js/releases/tag/r187))

### Recommended browser test matrix

| Platform | Versions to test | Significance |
|---|---|---|
| Android Chrome | **159.0.8154.107** | Stable release announced December 15, 2026 |
| Android Chrome | **160.0.8195.60** | Early Stable rollout announced December 16, 2026 |
| iPhone Safari | **27.3** | Released December 14, 2026 |
| iPhone Safari | **26.6** | July 27, 2026; useful previous-major-version target |
| Older iPhone Safari | **18.6** | July 29, 2025; useful constrained-device compatibility target |

These are documented release versions and proposed QA targets, not claims that the game has been tested on them. ([chromereleases.googleblog.com](https://chromereleases.googleblog.com/2026/12/))

**Important fullscreen limitation:** Do not make entry into the game dependent on `requestFullscreen()`. The WebKit issue for arbitrary-element fullscreen on iPhone remains open in the available implementation records, and MDN's compatibility data distinguishes iPad support from iPhone support. Provide an edge-to-edge browser layout and an Add to Home Screen alternative. Safari 26 introduced opening Home Screen additions as web apps by default. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=206854))

Safari 27.3 also introduced the `interactive-widget` viewport setting, useful when opening text chat in landscape, and includes WebGL fixes. Test keyboard appearance, dismissal and restoration of camera framing. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/))

---

## 2. Game feel: synchronize several small responses

Martin Jonasson and Petri Purho's **Juice It or Lose It** (2012) demonstrates how layered animation, sound and visual reactions transform relatively simple mechanics. Squirrel Eiserloh's **Juicing Your Cameras with Math**, GDC 2016, develops the idea further with camera smoothing, nonlinear shake intensity and coherent noise. ([youtube.com](https://www.youtube.com/watch?v=Fy0aCDmgnxg&utm_source=openai))

More recently, Salaar Kohari's **Grappling with Success: Smooth Movement on an Indie Budget**, GDC 2026, emphasizes movement metrics, input buffering and coordinating physics with animation, including dashes and aerial traversal. ([gdcvault.com](https://www.gdcvault.com/play/1035867/Grappling-with-Success-Smooth-Movement))

### Apply this to the village

One input should generate several coordinated responses, without delaying gameplay.

For example, a jump:

| Time after input | Response |
|---:|---|
| 0 ms | Jump accepted; vertical movement begins; button highlights |
| 0–50 ms | Legs push off, arms begin following |
| 20–90 ms | Snow displaced beneath the boots |
| 40–140 ms | Scarf and hair trail behind the rising body |
| 300–420 ms | Character reaches an elegant airborne silhouette |
| Around 400 ms | Apex; wings may deploy if jump is held |
| Ground contact | Landing pose, snow burst, sound and optional camera impulse |
| 80–220 ms after contact | Body returns to the appropriate locomotion pose |

The important distinction: **visual anticipation must not create control latency**. Compress the body visually while motion begins rather than forcing the player to wait through a crouching animation.

---

## 3. Locomotion: separate physical movement from visual animation

### What the research supports

Daniel Holden's **New Movement Model**, January 7, 2026, developed with the Unreal Engine team, describes independent parameters for acceleration, deceleration, turning strength, velocity smoothing and character orientation. His February 15, 2026 follow-up examines fitting code-driven movement to measured starting and stopping distances. ([theorangeduck.com](https://theorangeduck.com/page/new-movement-model))

Epic's Game Animation Sample demonstrates capsule-driven traversal combined with animation selection, procedural adjustments and leg IK. Its Lyra sample documents distance matching for starts, stops and landings, together with orientation correction and animation layering. ([dev.epicgames.com](https://dev.epicgames.com/documentation/unreal-engine/game-animation-sample-project-in-unreal-engine?lang=en-US&utm_source=openai))

### Root motion versus in-place animation

| Approach | Advantages | Disadvantages | Recommendation |
|---|---|---|---|
| Root motion | Natural authored displacement and contact timing | Harder to reconcile with collisions, variable speed and network corrections | Scripted romantic interactions |
| In-place | Responsive input, simple physics, predictable replication | Foot sliding if animation speed is wrong | **Primary locomotion** |
| Motion matching | Excellent coverage of transitions with suitable data | Requires substantial animation data and runtime selection logic | Unnecessary for this project |
| Hybrid | Code-driven gameplay with authored expressive motion | Requires careful asset preparation | **Best overall architecture** |

Motion matching is valuable in larger productions, but its original GDC presentation describes searching a substantial database of captured movement. Two stylized characters exploring a small village do not justify recreating that infrastructure. ([gdcvault.com](https://www.gdcvault.com/play/1022985/Motion-Matching%02and-The-Road?utm_source=openai))

Use a hierarchy like this:

```text
CharacterRoot         ← authoritative position / collision capsule
└── FacingRoot        ← smoothed character yaw
    └── VisualRoot    ← visual offsets, tilt, landing compression
        └── CharacterGLB
            ├── Skeleton
            │   ├── Spine / head
            │   ├── LeftFoot / RightFoot
            │   ├── WingSocketL / WingSocketR
            │   └── Scarf / hair bones
            └── SkinnedMesh
```

The camera follows `CharacterRoot`, never the animated head or pelvis. Otherwise, every walking cycle becomes unintended camera bob.

### Recommended movement specification

Assume one Three.js world unit equals one meter.

| Parameter | Starting value |
|---|---:|
| Walk speed | 1.5 m/s |
| Run speed | 3.8 m/s |
| Sprint speed | 5.5 m/s |
| Ground acceleration | 24 m/s² |
| Ground braking | 32 m/s² |
| Air acceleration | 9–12 m/s² |
| Maximum moving turn speed | 600–750°/s |
| Idle-to-walk blend | 120–160 ms |
| Walk-to-run blend | 140–180 ms |
| Run-to-sprint blend | 120–160 ms |
| Stop pose recovery | 160–240 ms |
| Pivot animation | 180–280 ms |

With these values, a running character stops in approximately **119 ms and 23 cm** at full braking. A sprint stops in approximately **172 ms and 47 cm**. That gives a little physical weight without making it difficult to stop next to the partner.

For the virtual joystick, reserve enough travel for a comfortable slow walk:

```text
0.00 ── 0.12 ───────── 0.48 ───────── 0.87 ── 1.00
  Dead zone       Walk            Run         Sprint
```

Enter sprint at approximately 0.90 magnitude after 150 ms, and exit below 0.78. This hysteresis prevents the sprint animation and camera FOV from flickering around the threshold.

Apple's WWDC26 session **Make your game great with touch**, particularly 10:17–22:44, recommends a dynamic left thumbstick, right-side direct camera manipulation, contextual icons and sprint feedback on the thumbstick itself. Ubisoft's March 2026 GDC mobile-porting case study likewise demonstrates redesigning sprint input to avoid occupying the player's other thumb. ([developer.apple.com](https://developer.apple.com/videos/play/wwdc2026/358/?utm_source=openai))

---

## 4. Animation blending, starts, stops and turning

### 4.1 Animation asset list

Export named clips from Blender or another animation tool into GLB. Both characters should use matching movement semantics, even when their personalities and poses differ.

| Clip | Suggested duration | Loop |
|---|---:|:---:|
| `Idle` | 3.5–5 s | Yes |
| `IdleLookAround` | 2–3 s | No |
| `IdleWarmHands` | 2–3.5 s | No |
| `Walk` | 1.00 s | Yes |
| `Run` | 0.60 s | Yes |
| `Sprint` | 0.50 s | Yes |
| `Start` | 180–250 ms | No |
| `StopL`, `StopR` | 220–320 ms | No |
| `TurnLeft90`, `TurnRight90` | 250–350 ms | No |
| `Pivot180` | 240–350 ms | No |
| `JumpStart` | 120–160 ms | No |
| `JumpRise`, `Fall` | 400–700 ms | Yes |
| `LandSoft`, `LandHard` | 180–350 ms | No |
| `Glide` | 1.2–1.8 s | Yes |
| `WingOpen`, `WingClose` | 180–320 ms | No |
| `Dash` | 200–300 ms | No |

Prepare locomotion clips so forward translation is removed but normal pelvis height, hip sway and body articulation are retained.

### 4.2 Synchronize the feet, not just animation weights

A common failure is blending a walking clip with its left foot planted into a running clip with its right foot planted. Both animations individually look good, but the transition looks like skating.

Epic's sync-group documentation specifically addresses matching foot markers between animation sequences with different durations and stride lengths. Naughty Dog's GDC 2021 animation presentation also describes time scaling, steering correction and foot planting; its typical time-scale adjustment was approximately ±10–15%. ([dev.epicgames.com](https://dev.epicgames.com/documentation/unreal-engine/animation-sync-groups-in-unreal-engine?lang=en-US&utm_source=openai))

For this project, standardize all three locomotion cycles:

- Phase `0.00`: left boot contacts snow.
- Phase `0.50`: right boot contacts snow.
- Phase `1.00`: next left boot contact.

Measure or author the full-cycle stride distance for each clip:

| Gait | Cycle duration | Distance per complete two-step cycle |
|---|---:|---:|
| Walk | 1.00 s | 1.50 m |
| Run | 0.60 s | 2.28 m |
| Sprint | 0.50 s | 2.75 m |

Advance a common gait phase using **actual horizontal distance travelled after collisions**, not joystick magnitude.

### Three.js implementation

Three.js r187 provides weighted actions, manual clip time, crossfading and additive blending. Its official examples demonstrate skeletal blending and additive animation. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/webgl_animation_skinning_blending.html))

```ts
import * as THREE from 'three';

const mixer = new THREE.AnimationMixer(model);
const action = (name: string) => {
  const clip = THREE.AnimationClip.findByName(clips, name);
  if (!clip) throw new Error(`Missing animation: ${name}`);
  return mixer.clipAction(clip).play();
};

const idle = action('Idle');
const walk = action('Walk');
const run = action('Run');
const sprint = action('Sprint');
const gaitActions = [walk, run, sprint];

// The common distance clock controls these three clips.
for (const a of gaitActions) {
  a.paused = true;
  a.setEffectiveWeight(0);
}

let phase = 0; // unwrapped, measured in full cycles

function updateGait(
  speed: number,       // collision-resolved horizontal speed
  distance: number,    // actual ground distance this update
  groundWeight: number // 0 airborne, 1 normal locomotion
) {
  const clamp = THREE.MathUtils.clamp;
  const moving = speed < 0.08 ? 0 : clamp(speed / 1.5, 0, 1);
  const toRun = clamp((speed - 1.5) / 2.3, 0, 1);
  const toSprint = clamp((speed - 3.8) / 1.7, 0, 1);

  const wWalk = moving - toRun;
  const wRun = toRun - toSprint;
  const wSprint = toSprint;

  idle.setEffectiveWeight((1 - moving) * groundWeight);
  walk.setEffectiveWeight(wWalk * groundWeight);
  run.setEffectiveWeight(wRun * groundWeight);
  sprint.setEffectiveWeight(wSprint * groundWeight);

  const stride = wWalk * 1.5 + wRun * 2.28 + wSprint * 2.75;
  const previous = phase;

  if (stride > 0.01 && groundWeight > 0.5) {
    phase += distance / stride;
  }

  const normalized = phase % 1;
  for (const a of gaitActions) {
    a.time = normalized * a.getClip().duration;
  }

  // Detect crossings even when a rendered frame is skipped.
  for (let n = Math.floor(previous * 2) + 1;
       n <= Math.floor(phase * 2); n++) {
    if (moving > 0.15 && groundWeight > 0.8) {
      queueFootstep(n % 2 === 0 ? 'left' : 'right');
    }
  }
}
```

Use this as the normal-ground locomotion layer, not as the complete state machine. Airborne, dash and transition actions must own the remaining base-pose weight. Exclude teleports, network corrections and dash displacement from the gait clock.

Call `mixer.update(dt)` once after setting weights and times. Then apply procedural pose modifications, update world matrices and process queued foot contacts.

**Three.js pitfall:** `setEffectiveWeight()` cancels the scheduled fade on that action. Do not continuously set manual weights and simultaneously expect `crossFadeTo()` to control those same weights. Choose one owner per layer. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/animation/AnimationAction.js))

### 4.3 Secondary movement

These small details provide a disproportionate improvement in perceived animation quality:

| Effect | Recommended behavior |
|---|---|
| Forward lean | 2° walking, 6° running, 10° sprinting |
| Turning lean | Up to ±9°, proportional to lateral acceleration |
| Braking | Brief 4–6° backward compensation |
| Scarf lag | 80–140 ms behind body turns |
| Hair follow-through | 50–100 ms lag, subtle overshoot |
| Landing compression | 4–8 cm visual pelvis lowering |
| Idle breathing | 0.8–1.5 cm movement over 3–5 seconds |
| Partner glance | Short head turn when nearby, maximum 25–35° |

Apply these to the skeleton or visual child object, not the collision capsule. Use additive clips for upper-body expression and procedural offsets for continuous changes. Three.js provides `AnimationUtils.makeClipAdditive()` for preparing such clips. ([threejs.org](https://threejs.org/docs/pages/AnimationUtils.html))

### Turn-in-place

- Camera rotation alone should not automatically spin the idle character.
- For an explicit facing request or partner interaction, allow the head and shoulders to turn first.
- At approximately 60° of sustained facing error, initiate a foot repositioning animation.
- At more than 135° of direction change during movement, use a pivot pose instead of blending through a backward slide.
- Cancel the turn animation immediately when movement input requires it.

---

## 5. Foot IK, snow contact and footprints

### Research

Daniel Holden's **Inverse Kinematics and Foot Locking**, July 30, 2026, is especially relevant. It describes a two-joint leg solution, contact detection, toe locking, smooth contact transitions and soft extension limits. An important observation is that preserving the original animation and constraining the toe often looks more natural than rigidly locking the entire foot. ([theorangeduck.com](https://www.theorangeduck.com/page/inverse-kinematics-foot-locking))

Epic's **Niagara Examples Pack: Footprints**, January 28, 2026, demonstrates triggering footprint effects using notifications placed in character animations. A GDC 2012 Naughty Dog presentation also documents projected static snow footprints, an alternative to deforming terrain. ([dev.epicgames.com](https://dev.epicgames.com/community/learning/tutorials/BWrk/unreal-engine-niagara-examples-pack-footprints?utm_source=openai))

### Recommended implementation

Use a lightweight ground sampling system:

1. Obtain each ankle or toe's animated world position.
2. Cast downward against simplified walkable surfaces.
3. Find the contact point and surface normal.
4. Lock the planted toe to a world-space target during its stance phase.
5. Adjust ankle orientation toward the ground normal.
6. Solve hip–knee–ankle IK with a preferred knee direction.
7. Blend out the constraint as the foot leaves the ground.

| IK parameter | Recommended starting value |
|---|---:|
| Ray origin above foot | 0.25 m |
| Maximum ray distance | 0.65 m |
| Maximum foot height correction | ±0.12 m |
| Maximum pelvis correction | 0.07 m |
| Maximum ankle tilt | 18° |
| Plant blend-in | 35–60 ms |
| Release blend-out | 60–100 ms |
| Local IK sampling | 30–60 Hz |
| Remote IK sampling | 15–30 Hz when nearby |
| Remote IK cutoff | 10–15 m |

Three.js has a `CCDIKSolver` addon, including per-chain blend factors and iteration limits. For a humanoid leg, an analytic two-bone solver is also a good choice if the implementer is comfortable with quaternion mathematics. ([threejs.org](https://threejs.org/docs/pages/CCDIKSolver.html))

**Scope recommendation:** implement phase-synchronized footsteps first. Full IK is a second-pass enhancement, especially if most of the Christmas village is flat and gently sloped.

### Snow footprints

Use one instanced plane batch with a boot-shaped texture atlas, rather than generating new projected geometry for every step.

- Dimensions: approximately **10 × 24 cm**, adjusted to character scale.
- Color: slightly blue-grey compressed snow with a thin brighter rim.
- Initial opacity: 0.25–0.40.
- Surface offset: 2–4 mm along the contact normal.
- Lifetime: 8–14 seconds, with the final 3–5 seconds fading away.
- Orientation: project the boot's forward vector onto the surface tangent plane.
- Capacity: 64–96 shared instances, recycled oldest-first.
- Snow only: do not leave snow impressions on wooden bridges or interior floors.

Avoid negative-scale mirroring for left and right boots; mirror their texture coordinates or use separate atlas regions.

The persistent footprint renderer and the transient powder renderer should receive the **same contact event**. This also drives the correct footstep sound.

---

## 6. Jump, glide and magical wings

Kyle Pittman's GDC 2016 **Building a Better Jump** recommends designing a jump around desired height and timing rather than arbitrary gravity constants. The publicly released Celeste controller provides a concrete reference for forgiving inputs: 100 ms jump grace and a 150 ms dash, although its 2D movement values should not be transferred wholesale into this game. ([gdcvault.com](https://www.gdcvault.com/play/1023148/Math-for-Game-Programmers-Building))

### Recommended jump physics

Choose a comfortable, readable jump:

| Parameter | Value |
|---|---:|
| Jump height | 1.20 m |
| Time to apex | 400 ms |
| Launch velocity | 6.0 m/s |
| Upward gravity | 15.0 m/s² |
| Downward gravity | 19.2 m/s² |
| Total unassisted airtime | Approximately 754 ms |
| Coyote time | 100 ms |
| Jump input buffer | 120 ms |
| Hold-to-glide threshold | 160–200 ms |

The basic equations are:

```ts
const height = 1.2;
const timeToApex = 0.4;

const gravityUp = 2 * height / (timeToApex ** 2);
const jumpVelocity = gravityUp * timeToApex;
const gravityDown = gravityUp * 1.28;
```

Use a fixed physics timestep, collision checks and actual ground contact for landing. Do not trigger landings from the animation's duration.

### Gliding controls

Take inspiration from the accessible tap-versus-hold distinction used in published flight control schemes such as Sky: Children of the Light. The proposed mechanics below are an original implementation for the village. ([thatgamecompany.helpshift.com](https://thatgamecompany.helpshift.com/hc/en/17-sky-children-of-the-light/faq/494-can-i-use-a-controller-to-play-sky/?mobile-app=true&s=patch-notes&theme=falseCampfire&utm_source=openai))

**Default controls:**

- Tap jump: ordinary jump.
- Hold jump: open wings near the apex or while falling.
- Release: fold wings and resume ordinary gravity.
- Left stick: steer in camera-relative horizontal space.
- Offer an optional tap-to-toggle glide mode so the right thumb remains free for camera rotation.

### Glide parameters

| Parameter | Value |
|---|---:|
| Forward glide speed | 4.2–5.0 m/s |
| Target downward speed | 1.35–1.65 m/s |
| Glide steering | 130–180°/s |
| Maximum banking | ±16° |
| Deployment clearance | At least 0.55 m above ground |
| Wing opening | 240–300 ms |
| Wing closing | 160–220 ms |
| Tip follow-through | 40–70 ms |
| Glide idle movement | ±3°, 1.2–1.8 s cycle |

At 4.2 m/s forward speed and 1.35 m/s descent, the player travels roughly **3.1 horizontal meters per vertical meter lost** once stabilized. A three-meter-high balcony therefore supports approximately nine meters of horizontal gliding.

Design the village around this metric: snow-covered roofs, a small hill, a raised bridge and a gentle elevated route toward the Christmas tree.

```ts
function updateVertical(
  vy: number,
  gliding: boolean,
  dt: number
): number {
  if (gliding && vy <= 0) {
    // Approach glide descent in roughly 150 ms (95%).
    return THREE.MathUtils.damp(vy, -1.35, 20, dt);
  }

  const gravity = vy > 0 ? 15 : 19.2;
  return Math.max(-18, vy - gravity * dt);
}
```

Do not make the glider generate upward velocity. Gameplay can remain simple and predictable while animation exaggerates the feeling of magical lift.

### Wing animation direction

Create original wings inspired by frosted leaves, snow crystals and translucent Christmas ornaments.

Use approximately three articulated sections per side:

```text
WingRoot
 └── WingMid
      └── WingTip
```

| Deployment | Visual action |
|---:|---|
| 0–60 ms | Small gold light appears behind shoulders |
| 40–180 ms | Wing roots sweep outward |
| 90–240 ms | Midsections unfold; tips follow |
| 180–280 ms | Wing tips overshoot by 4–6° and settle |
| 200–350 ms | Sparkles spread along the outer edge |
| Sustained glide | Gentle breathing movement, wind response, banking |
| Closing | Tips fold first; remaining light drifts away |

Use **ease-out cubic** for the main unfolding and a small damped overshoot for the tips. A `smoothstep` fade works well for opacity.

Prefer a mostly opaque or alpha-tested stylized wing surface with a small separate luminous edge. Avoid stacking many transparent feather layers, particularly when both characters glide in front of one another.

---

## 7. Dash: short, readable and non-aggressive

A magical dash should feel like a momentary gust of enchanted winter wind, not a teleport or combat dodge.

| Parameter | Value |
|---|---:|
| Distance | 2.2 m |
| Physical duration | 200 ms |
| Pose recovery | 100–140 ms |
| Cooldown | 1,200 ms |
| Trail lifetime | 180–260 ms |
| Initial spark burst | 8–12 particles |
| End burst | 4–6 particles |
| Additional camera FOV | 2–3° maximum |

Use a front-loaded displacement curve with some retained exit velocity:

```ts
function dashDistance(elapsed: number): number {
  const u = THREE.MathUtils.clamp(elapsed / 0.2, 0, 1);
  return 2.2 * (1.5 * u - 0.5 * u * u);
}

// During each fixed physics update:
const travel = dashDistance(dashTime + dt)
             - dashDistance(dashTime);

// Sweep or substep the collision capsule for this displacement.
moveWithCollision(dashDirection, travel);
dashTime += dt;
```

This gives a theoretical initial speed of 16.5 m/s and an exit speed of 5.5 m/s without obstacles.

Important safeguards:

- Stop the dash against houses, fences and tree trunks.
- Use swept collision or sufficiently small substeps; a single overlap test at the destination can tunnel through walls.
- Do not replay footstep emissions during the dash.
- Do not multiply the dash's visual displacement by root motion.
- Prefer a ground-only dash for the first release. Allowing an air dash significantly changes reachable rooftops and level boundaries.
- Avoid full-screen flashes, combat hit-stop and chromatic aberration.

The r187 `games_fps` example provides a practical reference for capsule-versus-static-world collision using Three.js's `Octree` and `Capsule` addons, although dash-specific continuous collision still needs to be implemented. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/games_fps.html))

---

## 8. Anime-style VFX: shapes and timing before particle volume

### Relevant breakdowns

- **Kurie's Wuthering Waves trail study — June 28, 2025.** The artist demonstrates layering UV-scrolling textures, stationary masks, colored edges and gradient-controlled dissolution to make a stylized trail. ([zenn.dev](https://zenn.dev/kurie/articles/f7b1795a1b3f82))
- **Gio Chequi's constellation-trail study — April 2, 2024.** Demonstrates achieving an interconnected magical appearance using sprites and a ribbon rather than a complicated particle simulation. ([realtimevfx.com](https://realtimevfx.com/t/gio-chequi-sketchbook/26071))
- **Riot Games, Visual Effects Art Education.** Emphasizes restraint, readability, thematic cohesion and the ability to identify the character or action responsible for an effect. ([riotgames.com](https://www.riotgames.com/en/artedu/visual-effects?utm_source=openai))

The first two are independent artist studies, not disclosures of the original games' internal implementations. Their techniques are useful as visual-development references.

### Art direction for this project

Give both characters complementary visual identities:

| Element | Character A | Character B |
|---|---|---|
| Primary sparkle | Warm champagne `#FFD693` | Moonlit ice `#A9E7FF` |
| Secondary color | Rose `#FFB5C9` | Lavender `#CEC5FF` |
| Shape language | Four-point stars, small diamonds | Tiny snow crystals, crescents |
| Wing edges | Golden frost | Silver-blue frost |
| Shared effect | Warm white `#FFF2CF` | Warm white `#FFF2CF` |

Use shape as well as color so the effects remain distinguishable at small sizes and for players with color-vision differences.

### Recommended VFX specification

Quantities are **per event, per character** unless otherwise stated.

| Effect | Particles | Lifetime | Size / behavior |
|---|---:|---:|---|
| Walking snow puff | 2–3 | 220–350 ms | 5–11 cm, soft sideways spray |
| Running snow puff | 3–5 | 250–380 ms | 7–15 cm, backward spray |
| Sprint powder | 4–6 | 250–450 ms | 8–18 cm, directional |
| Running sparkle | 1 every 0.6 m | 350–600 ms | 2–5 cm, gentle upward drift |
| Sprint sparkle | 1 every 0.30–0.40 m | 400–700 ms | 2–7 cm, slight rotation |
| Jump takeoff | 5–8 | 220–400 ms | Wider near-ground fan |
| Soft landing | 5–8 | 250–400 ms | Low radial burst |
| Hard landing | 12–18 | 350–600 ms | Larger radial burst plus 3 stars |
| Wing deployment | 10–16 | 400–700 ms | Outward sweep toward tips |
| Glide sparkles | 6–10/s | 400–700 ms | Behind wing tips |
| Dash | 12–18 total | 150–350 ms | Stretched directional sparks |
| Shared constellation | 6–10 | 700–1,100 ms | Two arcs meeting in one star |

#### Emission rules

- Emit footsteps by contact phase.
- Emit running sparkles by distance, not frames per second.
- Emit takeoffs and landings from physics state transitions.
- Emit wing effects from wing animation progress.
- Emit dash effects once per dash event ID.
- Emit all detached particles in world coordinates so they remain behind the moving character.

For a character sprinting at 5.5 m/s, one sparkle every 0.35 m creates about 16 particles per second. At a 0.55-second lifetime, only around nine sparkles are simultaneously alive. Elegant trails do not require hundreds of particles.

### Landing intensity

Use pre-impact vertical speed, captured before collision resolution resets the velocity.

```ts
const impact = Math.max(0, -velocityBeforeLanding.y);
const intensity = THREE.MathUtils.smoothstep(impact, 2.5, 10);

const puffCount = Math.round(5 + intensity * 13);
const compression = 0.025 + intensity * 0.055;
const hardLanding = impact > 8;
```

A glider landing should produce a quiet displacement of snow. A drop from a roof should feel visibly heavier. Suppress trivial landing events caused by stair stepping or ground-contact jitter.

---

## 9. Three.js implementation: GPU particles, instancing and trails

### 9.1 Choose the simplest suitable renderer

| Effect | Three.js technique |
|---|---|
| Small stars and airborne snow | `THREE.Points` + `ShaderMaterial` |
| Rotating sparkles and snow puffs | `InstancedBufferGeometry` + camera-facing quads |
| Footprints | `InstancedMesh` + per-instance birth time |
| Wing-tip trails | Dynamic indexed `BufferGeometry` ribbons |
| Dash streak | Short tapered ribbon or animated custom mesh |
| Wing glow | Emissive material or dedicated edge geometry |

The official r187 examples cover both instanced camera-facing particles and custom particle attributes. `InstancedMesh` reduces draw calls when many objects share geometry and material. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/webgl_buffergeometry_instancing_billboards.html))

For the proposed counts, **do not introduce GPU compute simulation**. Let TypeScript determine when particles are born, then evaluate their trajectories in a vertex shader. No physics texture ping-pong, transform feedback or WebGPU dependency is needed.

### 9.2 GPU particle implementation

Allocate a fixed set of slots for each material category. Recycle them using a ring buffer.

Each particle instance stores:

```text
aSpawn:    vec4(position.xyz, birthTime)
aMotion:   vec4(velocity.xyz, lifetime)
aStyle:    vec4(color.rgb, size)
```

Example initialization:

```ts
const CAPACITY = 96;
const quad = new THREE.PlaneGeometry(1, 1);
const geo = new THREE.InstancedBufferGeometry();

geo.setIndex(quad.index);
geo.setAttribute('position', quad.getAttribute('position'));
geo.setAttribute('uv', quad.getAttribute('uv'));
geo.instanceCount = CAPACITY;

function dynamicAttribute() {
  return new THREE.InstancedBufferAttribute(
    new Float32Array(CAPACITY * 4), 4
  ).setUsage(THREE.DynamicDrawUsage);
}

const spawn = dynamicAttribute();
const motion = dynamicAttribute();
const style = dynamicAttribute();

geo.setAttribute('aSpawn', spawn);
geo.setAttribute('aMotion', motion);
geo.setAttribute('aStyle', style);

let cursor = 0;

function emit(
  p: THREE.Vector3, v: THREE.Vector3,
  color: THREE.Color, size: number,
  life: number, now: number
) {
  const i = cursor++ % CAPACITY;
  spawn.setXYZW(i, p.x, p.y, p.z, now);
  motion.setXYZW(i, v.x, v.y, v.z, life);
  style.setXYZW(i, color.r, color.g, color.b, size);

  for (const a of [spawn, motion, style]) {
    a.addUpdateRange(i * 4, 4);
    a.needsUpdate = true;
  }
}
```

Vertex shader for a world-space particle batch:

```glsl
uniform float uTime;
uniform vec3 uAcceleration;

attribute vec4 aSpawn;
attribute vec4 aMotion;
attribute vec4 aStyle;

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;

void main() {
    float age = uTime - aSpawn.w;
    float life = aMotion.w;

    if (life <= 0.0 || age < 0.0 || age >= life) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
    }

    float t = age / life;
    vec3 p = aSpawn.xyz
           + aMotion.xyz * age
           + 0.5 * uAcceleration * age * age;

    float size = aStyle.w * mix(0.75, 1.25, t);
    vec4 mv = viewMatrix * vec4(p, 1.0);
    mv.xy += position.xy * size;

    vUv = uv;
    vColor = aStyle.rgb;
    vAlpha = smoothstep(0.0, 0.08, t)
           * (1.0 - smoothstep(0.25, 1.0, t));

    gl_Position = projectionMatrix * mv;
}
```

Fragment shader for a white-on-transparent sparkle texture:

```glsl
uniform sampler2D uMap;
uniform float uIntensity;

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;

void main() {
    float mask = texture2D(uMap, vUv).a;
    gl_FragColor = vec4(vColor * uIntensity, mask * vAlpha);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
```

Material configuration:

```ts
const material = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uAcceleration: { value: new THREE.Vector3(0, 0.3, 0) },
    uMap: { value: sparkleTexture },
    uIntensity: { value: 2.0 }
  },
  vertexShader,
  fragmentShader,
  transparent: true,
  depthTest: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});

const particles = new THREE.Mesh(geo, material);
particles.frustumCulled = false;
scene.add(particles);
```

Use the same time origin for `emit()` and `uTime`, measured in seconds. Keep the batch at the scene root because the shader uses world coordinates. For a small fixed pool, disabling automatic frustum culling avoids particles disappearing because their original geometry bounds do not include their shader-generated positions.

Use normal alpha blending for powder and additive blending for magical lights. Three.js supports dynamic buffer updates and custom GLSL materials in its WebGL renderer. ([threejs.org](https://threejs.org/docs/pages/BufferAttribute.html))

### 9.3 Wing-tip trail ribbons

A ribbon is preferable to a chain of independent glowing circles because it preserves the curvature of the character's flight.

Maintain a short history of each wing tip's world position:

```text
Current tip ●────●────●────●────●────● Previous positions
            wide                       narrow / transparent
```

Recommended values:

| Property | Standard | Low-end |
|---|---:|---:|
| History points per tip | 12–16 | 6–8 |
| New sample distance | 0.08–0.14 m | 0.16–0.22 m |
| Maximum sample interval | 33 ms | 50 ms |
| Trail lifetime | 300–420 ms | 200–300 ms |
| Width at head | 3–6 cm | 3–4 cm |
| Width at tail | 0 | 0 |

Each history sample generates two vertices. The ribbon side vector can be calculated from the cross product of the path tangent and camera-to-point direction.

```ts
// Reuse vectors allocated outside the update loop.
tangent.subVectors(nextPoint, previousPoint).normalize();
view.subVectors(camera.position, point).normalize();
side.crossVectors(tangent, view);

if (side.lengthSq() < 1e-6) side.copy(lastSide);
else side.normalize();

// Prevent abrupt ribbon flips.
if (side.dot(lastSide) < 0) side.negate();
lastSide.copy(side);

const age01 = THREE.MathUtils.clamp(age / lifetime, 0, 1);
const halfWidth = 0.025 * (1 - age01) ** 1.5;

left.copy(point).addScaledVector(side, -halfWidth);
right.copy(point).addScaledVector(side, halfWidth);
```

Use a procedural centerline gradient or small hand-painted texture. A thin bright core fading toward the edges is sufficient. Avoid multiple overlapping full-width glow ribbons.

Preallocate vertex, UV and index buffers. Update their contents, mark modified attributes with `needsUpdate`, and use `setDrawRange()` to render the active section. Three.js explicitly recommends preallocating dynamic geometry rather than continually resizing buffers; Unity's trail renderer reference independently documents the same useful controls of sample distance, point lifetime and width curves. ([threejs.org](https://threejs.org/manual/pages/how-to-update-things.html?utm_source=openai))

Clear trail history on teleports, large network corrections and respawns. Otherwise a long luminous stripe may cross the entire village.

---

## 10. Third-person camera: comfortable before cinematic

Insomniac's GDC 2019 **Concrete Jungle Gym** identifies dynamic field of view as a major contributor to perceived traversal speed. Eiserloh's GDC camera talk recommends nonlinear shake and favors rotational over positional shake for 3D. Microsoft's Xbox Accessibility Guideline 117 recommends providing ways to control camera motion, field of view and potentially uncomfortable effects. ([media.gdcvault.com](https://media.gdcvault.com/gdc2019/presentations/Sheahan_Doug_ConcreteJungleGym.pdf?utm_source=openai#page=186))

### Recommended landscape camera

| Parameter | Starting value |
|---|---:|
| Distance behind character | 3.5–4.2 m |
| Pivot height | 1.20–1.40 m |
| Default downward viewing angle | 10–16° |
| Vertical FOV | 54–58° |
| Sprint FOV | Base + 3–4° |
| Glide FOV | Base + 4–5° |
| Dash FOV | Base + 2–3° |
| Horizontal follow time, 95% | 110–160 ms |
| Vertical follow time, 95% | 180–260 ms |
| FOV kick-in | 140–200 ms |
| FOV recovery | 250–350 ms |
| Camera collision radius | 0.18–0.25 m |
| Collision return, 95% | 250–350 ms |
| Hard landing shake | 0.12–0.28° |
| Landing shake duration | 120–180 ms |

These FOV values are **vertical**, matching `THREE.PerspectiveCamera`.

### 10.1 Frame-rate-independent tracking

Avoid writing `camera.position.lerp(target, 0.1)` as the entire camera solution. A fixed per-frame coefficient feels different at 30, 60 and 120 FPS.

Three.js provides `MathUtils.damp()` specifically for delta-time-aware interpolation. ([threejs.org](https://threejs.org/docs/pages/MathUtils.html))

```ts
function damp95(
  current: number

,
  target: number,
  time95Ms: number,
  dt: number
): number {
  if (time95Ms <= 0) return target;

  const lambda = Math.log(20) / (time95Ms * 0.001);
  return THREE.MathUtils.damp(current, target, lambda, dt);
}
```

This parameterization lets the designer specify how many milliseconds the camera should take to cover 95% of a stationary target displacement, rather than guessing an abstract smoothing coefficient. It follows directly from the exponential interpolation implemented in r187. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/src/math/MathUtils.js))

```ts
// Follow the controller's interpolated position, not the animated hips.
const targetPivot = new THREE.Vector3();
const pivot = new THREE.Vector3();
const offset = new THREE.Vector3();
const orbit = new THREE.Euler(0, 0, 0, 'YXZ');

function updateCameraFollow(
  playerPosition: THREE.Vector3,
  yaw: number,
  pitch: number,
  dt: number
) {
  targetPivot.copy(playerPosition);
  targetPivot.y += 1.3;

  pivot.x = damp95(pivot.x, targetPivot.x, 135, dt);
  pivot.z = damp95(pivot.z, targetPivot.z, 135, dt);
  pivot.y = damp95(pivot.y, targetPivot.y, 215, dt);

  orbit.set(-pitch, yaw, 0, 'YXZ');
  offset.set(0, 0, 1).applyEuler(orbit).normalize();

  // Resolve collision before assigning camera.position.
}
```

Initialize `pivot` directly at `targetPivot` on spawn, teleport and reconnect. Otherwise the camera will fly through the village from its previous location.

**Important:** separate camera follow smoothing from camera rotation input. Following the character can be soft; directly dragging the camera with the right thumb should feel almost immediate.

### 10.2 Camera collision — essential in a Christmas village

Small houses, fences, Christmas market stalls, tree trunks, roofs and decorative props will expose camera problems very quickly.

Recommended behavior:

1. Calculate the desired orbit position.
2. Sweep a small sphere from the pivot toward that position.
3. If obstructed, shorten the camera arm immediately.
4. When unobstructed, smoothly restore the arm over approximately **300 ms**.
5. Never smooth through a wall.
6. Exclude particles, character meshes, decorative foliage and the partner from the collision query.

A single center ray is inexpensive, but the camera's near-plane corners can still intersect geometry. Three.js provides `Raycaster` for ray queries and the `Octree` addon for spatially accelerated collider tests. Neither a center ray nor an endpoint sphere intersection is equivalent to a continuous sphere sweep. ([threejs.org](https://threejs.org/docs/pages/Raycaster.html))

For this particular village, an effective lightweight solution is to author simplified camera-blocking boxes and expand them by the camera radius. A ray against these expanded boxes gives a conservative approximation to the sweep.

```ts
const cameraRay = new THREE.Ray();
const cameraHit = new THREE.Vector3();
const cameraBox = new THREE.Box3();

let cameraArm = 3.8;

function resolveCameraArm(
  pivot: THREE.Vector3,
  direction: THREE.Vector3, // normalized, pointing toward camera
  blockers: readonly THREE.Box3[],
  dt: number
) {
  const desiredArm = 3.8;
  const radius = 0.22;
  const padding = 0.035;

  let allowedArm = desiredArm;
  cameraRay.set(pivot, direction);

  for (const blocker of blockers) {
    cameraBox.copy(blocker).expandByScalar(radius);

    if (cameraBox.containsPoint(pivot)) {
      // Recover separately if the pivot begins inside a blocker.
      allowedArm = 0;
      break;
    }

    if (cameraRay.intersectBox(cameraBox, cameraHit)) {
      allowedArm = Math.min(
        allowedArm,
        Math.max(0, pivot.distanceTo(cameraHit) - padding)
      );
    }
  }

  cameraArm = allowedArm < cameraArm
    ? allowedArm
    : damp95(cameraArm, allowedArm, 300, dt);

  return cameraArm;
}
```

Three.js exposes both `Box3.expandByScalar()` and `Ray.intersectBox()` for this implementation. ([threejs.org](https://threejs.org/docs/pages/Ray.html))

Use a small spatial grid to select nearby boxes if the village contains hundreds of blockers. For rotated buildings, irregular cliffs and complicated roofs, prefer an actual shape cast against simplified collision geometry.

Additional polish:

- At arm lengths below **0.8 m**, begin fading the local character to avoid filling the screen with hair or clothing.
- At extremely short distances, switch to a close shoulder or first-person-like camera using the orbit quaternion; avoid `lookAt()` with coincident position and target.
- If the pivot starts inside collision geometry, recover to the last valid pivot or resolve the overlap rather than remaining at zero distance.
- Treat dense fir branches as fadeable occluders, not solid walls.
- Keep the Christmas tree trunk solid, but allow the camera through its outer branches.
- Use a slightly elevated pivot during gliding so the wings remain visible.

### 10.3 Sprint, glide and dash FOV

```ts
function updateFov(
  camera: THREE.PerspectiveCamera,
  sprint01: number,
  glide01: number,
  dash01: number,
  dt: number,
  reducedMotion: boolean
) {
  const base = 56;

  // Do not stack every effect into an extreme FOV.
  const kick = Math.max(
    sprint01 * 3.5,
    glide01 * 4.5,
    dash01 * 2.5
  );

  const target = base + (reducedMotion ? 0 : kick);
  const time95 = target > camera.fov ? 165 : 300;
  const next = damp95(camera.fov, target, time95, dt);

  if (Math.abs(next - camera.fov) > 0.001) {
    camera.fov = next;
    camera.updateProjectionMatrix();
  }
}
```

`PerspectiveCamera.fov` is measured vertically in degrees, and projection changes require updating the projection matrix. ([threejs.org](https://threejs.org/docs/pages/PerspectiveCamera.html))

For this romantic experience, the FOV change should be noticeable primarily when comparing recordings with and without it. If it looks like a racing game, it is too strong.

### 10.4 Landing shake

Use a small, decaying angular impulse rather than moving the camera randomly in XYZ.

Squirrel Eiserloh's **GDC 2016 — Juicing Your Cameras With Math** specifically recommends nonlinear trauma response and rotational shake for 3D cameras. ([gdcvault.com](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing?utm_source=openai))

```ts
let landingTrauma = 0;
let shakeTime = 0;

function onLanding(impactSpeed: number) {
  // Supply positive downward impact speed in m/s.
  const strength = THREE.MathUtils.smoothstep(
    impactSpeed, 4.5, 9.0
  );

  landingTrauma = Math.max(landingTrauma, strength);
}

function applyLandingShake(
  camera: THREE.PerspectiveCamera,
  dt: number,
  reducedMotion: boolean
) {
  shakeTime += dt;

  if (reducedMotion) {
    landingTrauma = 0;
    return;
  }

  const amplitude = THREE.MathUtils.degToRad(0.24)
    * landingTrauma * landingTrauma;

  camera.rotateX(
    Math.sin(shakeTime * Math.PI * 2 * 9) * amplitude
  );

  camera.rotateY(
    Math.sin(shakeTime * Math.PI * 2 * 7) * amplitude * 0.3
  );

  landingTrauma = Math.max(0, landingTrauma - dt / 0.16);
}
```

Apply this **after rebuilding the unshaken camera orientation every frame**. Otherwise rotations accumulate.

Use smooth noise instead of sine waves if more organic variation is desired. A deterministic sine impulse is adequate for the first version and costs almost nothing.

| Event | Camera response |
|---|---|
| Walking | None |
| Running | No head bob; normal follow lag |
| Sprinting | Small FOV expansion |
| Jump takeoff | Slightly delayed vertical following |
| Ordinary landing | No shake, or barely perceptible |
| Hard landing | One damped angular impulse |
| Glide deployment | Slow FOV expansion, no shake |
| Dash | Brief FOV change, no sustained shake |
| Partner landing | **Never shake the local camera** |
| Romantic tree interaction | Optional gentle framing adjustment, interruptible |

Microsoft's Xbox Accessibility Guideline 117 recommends avoiding or providing controls for shake, bobbing and motion blur, and supporting adjustable FOV. ([learn.microsoft.com](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/117))

### 10.5 Camera behavior specifically for two people

The partner should feel like someone accompanying the player, not an object constantly pulling the camera around.

Recommended rules:

- Default to independent third-person cameras.
- Never automatically rotate toward the partner during normal navigation.
- After **1,200–1,800 ms** without camera input, optionally begin gentle heading alignment while moving forward.
- Immediately cancel automatic alignment when the right thumb touches the camera area.
- Limit automatic heading adjustment to approximately **25–40°/s**.
- Provide a small partner-location button that smoothly rotates toward them over **350–500 ms**.
- If both players are near the tree and stationary, offer an explicit **“Ngắm cây cùng nhau”** camera mode.

For the shared view, interpolate toward a framing target between the two characters, weighted slightly toward the local character. Fit both characters and the tree without taking away movement control. Exit immediately on movement, camera drag or a cancel gesture.

This is a better use of cinematic camera movement than constantly adding shake or bobbing.

---

## 11. Touch controls and UI feedback

### 11.1 Recommended landscape control layout

```text
┌───────────────────────────────────────────────────────────┐
│  ♡ Partner / distance                  Chat  Mic  Settings │
│                                                           │
│                                                           │
│               CHARACTER + CHRISTMAS VILLAGE               │
│                                                           │
│                                   Free camera drag area   │
│                                                           │
│    ┌─────────┐                               [ Jump / 🪽 ]│
│    │    ●    │                           [ Dash ]          │
│    └─────────┘                      [ Interact ]           │
└───────────────────────────────────────────────────────────┘
```

Keep the center of the display clear. This game is visually driven; the village, snow, tree and partner should receive most of the player's attention.

| Element | Recommended CSS size |
|---|---:|
| Virtual joystick diameter | 116–144 px |
| Joystick thumb | 46–58 px |
| Joystick effective radius | 44–54 px |
| Jump/glide button | 64–76 px |
| Dash button | 52–62 px |
| Interaction button | 52–64 px |
| Mic and chat hit targets | 46–52 px |
| Minimum separation between action hitboxes | 10–14 px |
| Additional inset beyond safe area | 16–24 px |
| Default inactive control opacity | 45–65% |
| Active control opacity | 85–100% |

These are project-specific starting values. WCAG 2.2's enhanced target-size criterion specifies **44 × 44 CSS pixels** for applicable targets; game actions used while moving deserve larger hitboxes. ([w3.org](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html))

### 11.2 Joystick feel

Do not use raw linear displacement directly without a dead zone and transition hysteresis.

Recommended starting configuration:

| Joystick magnitude | Behavior |
|---|---|
| 0–0.12 | Idle |
| 0.12–0.46 | Walk |
| 0.46–0.82 | Run |
| 0.82–1.0 | Sprint eligible |
| >0.90 sustained for 180 ms | Enter automatic sprint |
| <0.74 | Exit sprint |

An auto-sprint threshold avoids requiring a third simultaneous finger for the sprint button. Provide a setting to disable it or use a sprint toggle instead.

```ts
function mapStick(raw: number): number {
  const deadZone = 0.12;
  const normalized = THREE.MathUtils.clamp(
    (raw - deadZone) / (1 - deadZone), 0, 1
  );

  // More precision close to idle without sacrificing top speed.
  return Math.pow(normalized, 1.25);
}
```

Apply thresholds to the original clamped magnitude, and use the shaped value to control speed. The character controller, not the thumb position, should perform acceleration and braking.

For a cozy exploration game, the most important improvement is reliable **slow walking**. The couple should be able to walk side-by-side without repeatedly overshooting each other.

### 11.3 Button feedback timings

| Event | UI treatment | Duration |
|---|---|---:|
| Pointer down | Scale 1 → 0.90, brighten | 55–75 ms |
| Pointer up | Scale 0.90 → 1.04 → 1 | 120–160 ms |
| Jump accepted | Thin expanding circular ring | 180–240 ms |
| Jump unavailable | Brief dimming, not a red error | 90–140 ms |
| Glide available | Small wing icon unfolds | 140–200 ms |
| Glide active | Persistent subtle outline | While active |
| Dash cooldown | Radial depletion/recovery | Exact gameplay cooldown |
| Dash becomes ready | One brightness pulse | 160–220 ms |
| Sprint engaged | Outer joystick ring fills | 100–150 ms |
| Interaction available | Context button fades in | 120–180 ms |
| Partner arrives nearby | Small heart or star transition | 350–500 ms |

Use `transform` and `opacity` animations on small DOM controls. Avoid large animated blur filters covering the game.

```css
.action-button {
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  transform: scale(1);
  opacity: 0.7;
  transition:
    transform 140ms cubic-bezier(.2,.85,.25,1.3),
    opacity 100ms ease-out;
}

.action-button.pressed {
  transform: scale(.9);
  opacity: 1;
  transition-duration: 60ms;
}

@media (prefers-reduced-motion: reduce) {
  .action-button,
  .action-button.pressed {
    transform: none;
    transition: opacity 80ms linear;
  }
}
```

The button must acknowledge input immediately, even if gameplay decides that an action is unavailable. Use separate visual states for **input received** and **action accepted**.

### 11.4 Multi-touch implementation

Use Pointer Events and pointer capture, rather than relying on a single touch index. Pointer Events Level 3 became a W3C Recommendation on **June 30, 2026**. ([w3.org](https://www.w3.org/TR/pointerevents3/))

Maintain ownership for each pointer:

```ts
let joystickPointer: number | null = null;
let cameraPointer: number | null = null;

joystick.addEventListener('pointerdown', e => {
  if (joystickPointer !== null) return;

  joystickPointer = e.pointerId;
  joystick.setPointerCapture(e.pointerId);
  updateJoystick(e.clientX, e.clientY);
});

joystick.addEventListener('pointermove', e => {
  if (e.pointerId !== joystickPointer) return;
  updateJoystick(e.clientX, e.clientY);
});

function releaseJoystick(e: PointerEvent) {
  if (e.pointerId !== joystickPointer) return;
  joystickPointer = null;
  movementInput.set(0, 0);
}

joystick.addEventListener('pointerup', releaseJoystick);
joystick.addEventListener('pointercancel', releaseJoystick);
joystick.addEventListener('lostpointercapture', releaseJoystick);
```

Apply the same ownership concept independently to the camera and action buttons.

Critical mobile UX requirements:

- Holding movement while tapping jump must not reset the joystick.
- Releasing jump must not cancel camera movement owned by another pointer.
- Initiating a dash must not rotate the camera because the pointer lands on the right side of the screen.
- Disable movement and clear active pointers when the chat composer receives focus.
- Clear all held inputs on `visibilitychange`, window blur and interruption by OS gestures.
- Allow the camera to be rotated while running.
- Provide a tap-to-toggle glide option so the right thumb remains available for the camera.

### 11.5 Landscape fullscreen: browser-specific findings, December 17, 2026

This matters directly to movement feel because navigation bars, the home indicator, browser controls and display cutouts affect thumb placement.

| Browser | Verified release information | Implementation implication |
|---|---|---|
| Chrome Android 159.0.8154.107 | Stable update December 15, 2026 | Primary Android test target |
| Chrome Android 160.0.8195.60 | Early Stable rollout December 16, 2026 | Additional forward-compatibility test; not yet universal rollout |
| Safari 27.3 / iOS 27.3 | Released December 14, 2026 | Primary current iPhone target |
| Safari 26.6 | Released July 27, 2026 | Useful previous-major-version regression target |

Release versions are from Google's Chrome release announcements and Apple's Safari release notes, rather than estimated browser schedules. They are recommended test targets, not claims of completed physical-device testing. ([chromereleases.googleblog.com](https://chromereleases.googleblog.com/))

**Important iPhone limitation:** do not promise programmatic fullscreen for a WebGL canvas in ordinary iPhone Safari. WebKit's element fullscreen issue remains open, and the browser compatibility data continues to distinguish iPad support from iPhone support. The December 2026 Safari release notes contain fullscreen fixes, but these do not establish general iPhone element fullscreen support. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=206854))

Use this strategy:

- **Android:** request fullscreen on the entire game wrapper, including DOM controls, from the initial play gesture.
- **Android:** attempt landscape orientation lock after entering fullscreen.
- **iPhone:** provide an excellent normal Safari experience plus instructions to add the website to the Home Screen and enable **Open as Web App**.
- **All devices:** reposition controls inside safe areas and allow manual rotation when orientation locking is unavailable.
- Never block the game permanently behind a failed fullscreen request.

WebKit changed Home Screen web-app behavior in Safari 26 during 2025, allowing websites added to the Home Screen to open as web apps by default. This does not guarantee perfectly edge-to-edge rendering on every iOS configuration. ([webkit.org](https://webkit.org/blog/17333/?utm_source=openai))

```html
<meta name="viewport"
      content="width=device-width, initial-scale=1, viewport-fit=cover">
```

```css
#game {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100dvh;
  overflow: hidden;
}

#game canvas,
#joystick,
#camera-zone,
.action-button {
  touch-action: none;
}

#joystick {
  position: absolute;
  left: calc(env(safe-area-inset-left, 0px) + 22px);
  bottom: calc(env(safe-area-inset-bottom, 0px) + 22px);
}

#actions {
  position: absolute;
  right: calc(env(safe-area-inset-right, 0px) + 22px);
  bottom: calc(env(safe-area-inset-bottom, 0px) + 22px);
}
```

Chrome's **February 28, 2025** edge-to-edge migration guide explains the changes introduced with Chrome 135 for Android. It specifically discusses safe-area insets and avoiding costly dynamic padding changes as browser controls move. ([developer.chrome.com](https://developer.chrome.com/docs/css-ui/edge-to-edge?authuser=115&utm_source=openai))

```ts
async function enterGameDisplay(game: HTMLElement) {
  if (document.fullscreenEnabled && !document.fullscreenElement) {
    try {
      await game.requestFullscreen();
    } catch {
      // Continue in browser mode.
    }
  }

  if (document.fullscreenElement) {
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: 'landscape') => Promise<void>;
      };
      await orientation.lock?.('landscape');
    } catch {
      // Show a non-blocking manual rotation hint if necessary.
    }
  }
}
```

Fullscreen requires user activation. Orientation locking remains subject to browser and platform restrictions; the W3C Screen Orientation working draft dated **November 30, 2026** also describes the fullscreen relationship. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen))

---

## 12. Audio feedback: the missing half of magical movement

The classic **Juice It or Lose It** presentation by Martin Jonasson and Petri Purho at GDC Europe 2012 demonstrates how layering small responses makes simple interactions more satisfying. Folmer Kelly's counterpoint at GDC Europe 2014 is equally relevant here: excessive feedback can damage immersion. ([gdcvault.com](https://www.gdcvault.com/play/1016487/contactUs?utm_source=openai))

For this game, the sound of boots moving through snow may contribute more to the perceived softness of movement than adding another hundred particles.

### Recommended sound layers

| Event | Sound design | Duration / variation |
|---|---|---|
| Walk on snow | Soft compressed snow, fabric | 120–220 ms; 5–8 variants |
| Run on snow | Sharper snow crunch | 100–180 ms; 5–8 variants |
| Walk on wood | Warm, hollow wooden tap | 100–180 ms; 4–6 variants |
| Walk on stone | Soft boot impact | 80–150 ms; 4–6 variants |
| Jump | Fabric movement and tiny airy lift | 160–240 ms |
| Wing opening | Feather sweep and one crystalline accent | 250–420 ms |
| Glide | Quiet filtered wind loop | Fade in 250 ms; out 180 ms |
| Dash | Short directional wind sweep | 140–250 ms |
| Landing | Low impact plus material-specific detail | 160–300 ms |
| Magical sparkle | Rare high-frequency chime | 200–500 ms |
| Together effect | Warm two-note musical motif | 500–900 ms |

Implementation recommendations:

- Drive footstep sounds from exactly the same contact events as footprints and puffs.
- Randomize playback rate approximately ±3–5%.
- Avoid playing the same sample twice consecutively.
- Reduce volume for low-speed movement.
- Do not play a bell for every sparkle or every footstep.
- Give remote footsteps distance attenuation and modest stereo positioning.
- Keep voice chat separate from environmental sound and music controls.
- When the partner is speaking, optionally duck music by 3–6 dB, with a soft 100 ms attack and 350–600 ms recovery.

Start or resume the Web Audio context during the initial user interaction. Chrome's developer documentation specifically addresses autoplay restrictions and Web Audio game scenarios. ([developer.chrome.com](https://developer.chrome.com/blog/web-audio-autoplay))

**Priority:** speech intelligibility must win over enchanting sound effects. The couple is likely to remember the conversation they had while walking together.

---

## 13. Anime-style visual language and effect art direction

### 13.1 What recent production breakdowns suggest

Several production sources are particularly applicable:

| Source | Date | Transferable lesson |
|---|---|---|
| Kuro Games — *Wuthering Waves* technical interview | May 21, 2024 | Use a recognizable recurring motif, coordinated color and consistent effect behavior across related mechanics. |
| Hotta Studio — *Neverness to Everness* technical interview | April 27, 2026 | Mobile visual quality requires platform-specific optimization, GPU particles, batching and culling decisions. |
| Shapefarm — *Orbitals* rendering breakdown | September 3, 2026 | Stylized animation and VFX can use deliberately stepped timing while camera rendering remains smooth. |
| HoYoverse — *Miliastra Wonderland* VFX tools documentation | Available December 2026 | Treat effects as timed or continuous assets, with explicit attachment points, lifetimes, audio tracks and destruction behavior. |

These are production references, not evidence that their native-engine particle budgets are appropriate for a mobile browser. ([unrealengine.com](https://www.unrealengine.com/developer-interviews/exploring-the-post-apocalyptic-charm-of-asg-open-worlds-in-wuthering-waves))

The strongest transferable idea from these sources is **consistency of effect language**.

The game should not look as though its snow, dash, wings, tree, footsteps and relationship effects were purchased from six unrelated particle packs.

### 13.2 A coherent palette for “Giáng sinh của hai ta”

| Function | Suggested sRGB color | Visual role |
|---|---|---|
| Snow highlight | `#F5FCFF` | Clean physical snow |
| Snow shadow | `#BFD8EC` | Cool winter grounding |
| Magical core | `#FFF4CE` | Bright warm center |
| Christmas gold | `#FFD68A` | Main shared magical color |
| Rose accent | `#FFB8C9` | Character A identity |
| Ice-blue accent | `#A9E5FF` | Character B identity |
| Wing edge | `#FFE9BB` | Feather highlight |
| Together effect | `#FFE1BA` | Combined warm light |

Use the colors as design references and convert them through Three.js's color-management workflow before using them as linear shader inputs.

Recommended recurring graphic shapes:

1. A four-point star with an elongated vertical axis.
2. A six-point snow crystal.
3. A small curved feather.
4. A soft circular light mote.
5. A restrained heart motif reserved for relationship-specific events.

The star should appear in the tree ornaments, wing tips, sprint sparkles, dash climax and interaction UI. Repeating a motif is much more memorable than continuously increasing particle density.

### 13.3 Separate physical effects from magical effects

| Physical layer | Magical layer |
|---|---|
| Snow displaced by boots | Occasional warm star released by movement |
| Footprint darkening | Brief light glint around the print |
| Landing snow dust | A few crystalline accents |
| Fabric motion | Ribbon trail along wing tips |
| Cold wind | Soft luminous feather |
| Character shadow | Restrained warm edge glow |

Physical snow should remain predominantly non-emissive. This gives the magical layer contrast and prevents bloom from washing out every footstep.

Riot's VFX education materials emphasize balancing visual satisfaction, gameplay clarity and recognizable effect ownership. Their production discussion of rendering quality also demonstrates the value of maintaining important visual information at low settings while removing decorative layers first. ([riotgames.com](https://www.riotgames.com/it/artedu/visual-effects?utm_source=openai))

### 13.4 Optional anime timing treatment

The September 2026 *Orbitals* breakdown is an interesting reference: selected effects and cel components update at 12 FPS, sometimes even 6 FPS, independently of the camera. ([unrealengine.com](https://www.unrealengine.com/tech-blog/stepping-inside-a-retro-anime-inspired-game-a-look-into-the-rendering-of-orbitals))

For this project, selectively quantize **texture-frame animation**, not the controller, camera or main skeletal locomotion.

```glsl
// A stylized eight-frame sparkle flipbook.
float frame = min(floor(ageSeconds * 16.0), 7.0);
```

Good candidates:

- A hand-drawn wing deployment flare.
- A snowflake breaking into small fragments.
- A star becoming visible at the end of a dash.
- A brief hand-painted magical ring.

Keep position, scaling, transparency and camera movement continuously interpolated. This produces an anime-like accent without making the whole game feel as though it is dropping frames.

---

## 14. GPU implementation and mobile rendering budget

### 14.1 Use a small number of specialized effect renderers

Three.js r187 was released on **October 30, 2026**. Pin this release and its corresponding addons rather than developing against an evolving development branch. `WebGLRenderer` targets WebGL2. ([github.com](https://github.com/mrdoob/three.js/releases/tag/r187))

Recommended architecture:

```text
MovementFxSystem
├── SnowPuffBatch       Instanced camera-facing quads
├── SparkleBatch        Instanced additive quads
├── FootprintBatch      Instanced ground-aligned planes
├── FeatherBatch        Instanced textured quads
├── TrailBatch          Dynamic indexed triangle ribbons
├── ImpactRingBatch     Instanced ground-aligned planes
└── ContactShadowBatch  Ground-aligned soft shadow quads
```

The official r187 instanced billboard example demonstrates camera-facing particle geometry with per-instance attributes and vertex-shader animation. `InstancedMesh` and `InstancedBufferGeometry` allow many instances to share geometry and material, reducing draw calls. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/webgl_buffergeometry_instancing_billboards.html))

Avoid creating a separate `THREE.Sprite`, material, tween object or `Object3D` for every emitted particle.

### 14.2 GPU-animated particles without a full GPU simulation

For this game's scale, the best initial approach is **CPU spawning plus analytical vertex-shader motion**.

Upload the following attributes when a particle is born:

```text
instanceOrigin       vec3   world-space spawn position
instanceVelocity     vec3   initial velocity
instanceBirth        float  spawn time
instanceLife         float  lifetime
instanceSize         float  initial diameter
instanceSeed         float  random variation
instanceColor        vec3   linear RGB
```

The GPU computes displacement, growth, fade and rotation from elapsed time. The CPU only manages spawn requests and recycling pool slots.

No ping-pong simulation textures are necessary for basic ballistic snow, normal sparkles, feathers or floating dust.

Example vertex shader for an instanced particle batch:

```glsl
uniform float uTime;
uniform vec3 uAcceleration;

attribute vec3 instanceOrigin;
attribute vec3 instanceVelocity;
attribute float instanceBirth;
attribute float instanceLife;
attribute float instanceSize;
attribute float instanceSeed;
attribute vec3 instanceColor;

varying vec2 vUv;
varying float vAlpha;
varying vec3 vColor;

void main() {
  float age = uTime - instanceBirth;
  float life = max(instanceLife, 0.001);
  float t = clamp(age / life, 0.0, 1.0);

  if (age < 0.0 || age >= life) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vAlpha = 0.0;
    vUv = uv;
    vColor = vec3(0.0);
    return;
  }

  vec3 center = instanceOrigin
    + instanceVelocity * age
    + 0.5 * uAcceleration * age * age;

  // A little sideways drift instead of a rigid ballistic path.
  center.x += sin(instanceSeed + age * 5.0) * 0.025 * t;

  float growth = mix(0.65, 1.45, 1.0 - (1.0-t)*(1.0-t));
  float size = instanceSize * growth;

  float angle = instanceSeed + age * 1.2;
  float c = cos(angle);
  float s = sin(angle);
  mat2 rotation = mat2(c, s, -s, c);

  vec4 mv = viewMatrix * vec4(center, 1.0);
  mv.xy += rotation * position.xy * size;

  gl_Position = projectionMatrix * mv;

  vUv = uv;
  vColor = instanceColor;
  vAlpha = smoothstep(0.0, 0.08, t)
         * (1.0 - smoothstep(0.20, 1.0, t));
}
```

Example fragment shader:

```glsl
uniform sampler2D uTexture;
uniform float uOpacity;

varying vec2 vUv;
varying float vAlpha;
varying vec3 vColor;

void main() {
  float mask = texture2D(uTexture, vUv).a;
  float alpha = mask * vAlpha * uOpacity;

  gl_FragColor = vec4(vColor, alpha);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
```

Use a separate additive material for sparkles and a normal-alpha material for snow.

```ts
const material = new THREE.ShaderMaterial({
  vertexShader,
  fragmentShader,
  uniforms: {
    uTime: { value: 0 },
    uTexture: { value: snowTexture },
    uAcceleration: { value: new THREE.Vector3(0, -3.8, 0) },
    uOpacity: { value: 0.48 }
  },
  transparent: true,
  depthTest: true,
  depthWrite: false,
  blending: THREE.NormalBlending
});
```

Use a unit quad with coordinates from −0.5 to +0.5. Keep instance origins in world space for this shader. If the renderer mesh has a non-identity transform, adjust the coordinate calculation accordingly.

**Implementation pitfalls:**

- Initialize unused particle lifetimes to zero.
- Mark changed attributes with `needsUpdate = true` once after batch spawning.
- Set `DynamicDrawUsage` before the first render.
- Use `addUpdateRange()` for small modified regions when profiling demonstrates a benefit.
- Avoid invalid frustum culling: shader-displaced positions are not automatically represented in the base quad's bounding sphere. Assign conservative bounds or disable frustum culling for small, always-near batches.
- Do not cast particle shadows.
- Store actual particle ages in seconds, not frame counts.

These patterns are supported by Three.js's `ShaderMaterial`, `BufferAttribute` and `Object3D` interfaces. ([threejs.org](https://threejs.org/docs/pages/ShaderMaterial.html))

### 14.3 Trail geometry implementation

Use an indexed ribbon made from a history of sampled points rather than repeatedly creating and disposing `TubeGeometry` objects.

For a wing-tip trail:

```text
sample 0                      newest
   L0 ───── R0
    │  ╲    │
   L1 ───── R1
    │  ╲    │
   L2 ───── R2
    │  ╲    │
   ...
   Ln ───── Rn               oldest
```

Each pair of samples forms two triangles.

Recommended configuration:

| Trail | History samples | History duration | Maximum width |
|---|---:|---:|---:|
| Left wing tip | 10–16 | 240–360 ms | 0.035–0.065 m |
| Right wing tip | 10–16 | 240–360 ms | 0.035–0.065 m |
| Dash streak | 8–14 | 120–220 ms | 0.06–0.14 m |
| Optional sprint ribbon | 6–10 | 120–180 ms | 0.015–0.030 m |

Calculate width and transparency using normalized age `t`:

```ts
const width = maxWidth * Math.pow(1 - t, 1.4);
const alpha = maxAlpha * Math.pow(1 - t, 2.0);
```

For a camera-facing ribbon:

```ts
// Scratch vectors reused across samples.
tangent.subVectors(nextPoint, previousPoint).normalize();
viewDirection.subVectors(camera.position, point).normalize();
side.crossVectors(tangent, viewDirection);

if (side.lengthSq() < 1e-6) {
  side.copy(previousSide);
} else {
  side.normalize();
}

// Prevent ribbon orientation flipping.
if (side.dot(previousSide) < 0) side.negate();

left.copy(point).addScaledVector(side, -width * 0.5);
right.copy(point).addScaledVector(side, width * 0.5);
previousSide.copy(side);
```

Preallocate vertex and index buffers, overwrite the position and alpha attributes, and update the geometry draw range. `BufferGeometry` supports indexed geometry and custom buffer attributes for exactly this type of dynamic mesh. ([threejs.org](https://threejs.org/docs/pages/BufferGeometry.html))

Additional rules:

- Sample by time and minimum travel distance, not one point for every rendered frame.
- Insert intermediate points after a large but legitimate displacement.
- Clear the ribbon on teleport, respawn or large network correction.
- Stop adding new samples during wing closure, but let existing samples expire naturally.
- If the camera approaches the ribbon, fade it rather than drawing a giant translucent polygon across the display.
- Use two wing-tip attachment sockets evaluated **after** the animation and procedural pose have been applied.

### 14.4 Mobile particle budgets

The following are **proposed live-instance ceilings for this project**, not measured universal limits for WebGL2. They cover both visible player characters together.

| Effect pool | Low | Balanced | High |
|---|---:|---:|---:|
| Ambient falling snow | 120 | 260 | 480 |
| Footstep and landing puffs | 32 | 64 | 112 |
| Running sparkles | 24 | 56 | 96 |
| Dash particles | 16 | 36 | 64 |
| Wing motes / feathers | 20 | 48 | 80 |
| Persistent footprints | 32 | 64 | 100 |
| Together / heart particles | 8 | 20 | 36 |
| Tree-adjacent floating motes | 48 | 96 | 160 |
| **Total instance capacity** | **300** | **644** | **1,128** |
| Active wing/dash ribbons | 2–4 | 4–6 | 4–8 |

These are capacity ceilings, not a requirement to fill every pool. During ordinary walking, most movement-specific pools should be nearly empty.

Start production tuning on the **Balanced** tier, then verify sustained performance on the actual two phones.

The main mobile bottleneck may not be vertex count. Android's official materials and shaders guidance, updated **February 26, 2026**, specifically warns that overlapping transparency is comparatively expensive on mobile graphics hardware. ([developer.android.com](https://developer.android.com/games/optimize/materials?hl=en&utm_source=openai))

Therefore:

- Trim transparent borders from textures.
- Avoid many large, overlapping snow clouds.
- Avoid particles filling the screen when very close to the camera.
- Use tight visual bounds on wing textures.
- Keep the largest opaque section of each wing genuinely opaque or alpha-tested where appropriate.
- Use emissive materials instead of a point light for every sparkle.
- Avoid repeated full-screen additive overlays.
- Reduce ambient decoration before removing footstep feedback.

### 14.5 Emission rate versus live count

A common mistake is forgetting that particle lifetime determines how many instances remain active.

Approximate steady-state count:

```text
live particles ≈ emissions per second × average lifetime
```

Example for one sprinting character:

```text
4 foot contacts/s × 5 snow puffs × 0.36 s = 7.2 live puffs
16 sparkles/s × 0.65 s                    = 10.4 live sparkles

Total typical steady-state movement particles ≈ 18
```

For two characters, that is approximately **36 live particles**, before occasional bursts. A balanced global pool of hundreds leaves ample room for environmental snow, tree effects and intermittent glide/dash events.

Use a fractional emission accumulator:

```ts
let sparkleCarry = 0;

function emitRunningSparkles(dt: number, speed01: number) {
  const rate = 18 * speed01 * speed01;
  sparkleCarry += rate * dt;

  const count = Math.min(4, Math.floor(sparkleCarry));
  sparkleCarry -= count;

  for (let i = 0; i < count; i++) {
    sparklePool.spawn();
  }

  // Do not retain a large backlog after long frames.
  sparkleCarry = Math.min(sparkleCarry, 1);
}
```

This avoids the common bug where a 120 Hz phone emits twice as many particles as a 60 Hz phone.

### 14.6 Bloom: preserve the tree as the visual hero

For r187 WebGL2:

```text
RenderPass
   ↓
UnrealBloomPass
   ↓
OutputPass
   ↓
DOM controls and chat
```

Three.js documents `UnrealBloomPass` as a multiresolution bloom implementation. The r187 source uses five mip levels, and `OutputPass` performs tone mapping and output color conversion. ([threejs.org](https://threejs.org/docs/pages/UnrealBloomPass.html))

Suggested starting configuration:

```ts
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const bloom = new UnrealBloomPass(
  new THREE.Vector2(width, height),
  0.48, // strength
  0.32, // radius
  1.10  // luminance threshold in the HDR pipeline
);

composer.addPass(new RenderPass(scene, camera));
composer.addPass(bloom);
composer.addPass(new OutputPass());
```

Use bright linear emissive values selectively:

| Element | Suggested starting intensity behavior |
|---|---|
| Tree star | Strongest persistent emitter |
| Christmas bulbs | Moderate, distributed warm emission |
| Wing edges | Thin controlled highlights |
| Dash core | Strong for only 60

–90 ms, then rapidly decay |
| Running sparkles | Occasional pinpoints above threshold |
| Floating ambient snow | Below threshold |
| Footprints | No bloom |
| Snow puffs | No bloom; softly lit |
| Character skin and clothing | Normally below threshold |
| UI and chat | Outside the post-processing pipeline |

**Important:** `threshold` operates on pixel luminance, not directly on a material's `emissiveIntensity`. A saturated blue and a warm yellow with identical intensity values will not necessarily bloom equally. Tune the final appearance against the snow, tree, sky and characters together. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/shaders/LuminosityHighPassShader.js))

#### A mobile performance trap

The r187 `UnrealBloomPass` implementation performs bright-area extraction, five horizontal and five vertical blur passes, a composite pass and an additive blend. That is **13 additional rendering passes** in the normal intermediate-target configuration, before the final `OutputPass`. Most operate at reduced resolutions, but they are not free. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/UnrealBloomPass.js))

Also, constructing the pass with a smaller resolution is not sufficient to guarantee a smaller bloom buffer: `EffectComposer.addPass()` and `EffectComposer.setSize()` subsequently call the pass's `setSize()` using the composer's effective dimensions. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/EffectComposer.js))

A practical r187-specific solution is to override the bloom resolution **after** resizing the composer:

```ts
function resizePipeline(
  cssWidth: number,
  cssHeight: number,
  maxDpr: number,
  bloomScale: number
) {
  const dpr = Math.min(window.devicePixelRatio, maxDpr);

  renderer.setPixelRatio(dpr);
  renderer.setSize(cssWidth, cssHeight, false);

  camera.aspect = cssWidth / cssHeight;
  camera.updateProjectionMatrix();

  composer.setPixelRatio(dpr);
  composer.setSize(cssWidth, cssHeight);

  // Must happen AFTER composer.setSize().
  bloom.setSize(
    Math.max(32, Math.round(cssWidth * dpr * bloomScale)),
    Math.max(32, Math.round(cssHeight * dpr * bloomScale))
  );
}
```

The bloom pass internally starts at half its supplied resolution. Consequently, `bloomScale = 0.5` starts the bright extraction and first blur at approximately one quarter of the main framebuffer's width and height. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/UnrealBloomPass.js))

Call this on initial setup, genuine viewport changes and quality-tier changes, not every frame.

### 14.7 Suggested combined mobile VFX budgets

These are **engineering starting budgets**, not published universal hardware limits. They cover both moving characters together, excluding ambient village snow and static decorations.

| Resource | Low | Balanced | High |
|---|---:|---:|---:|
| Maximum renderer DPR | 1.0 | 1.25 | 1.5 |
| Bloom input scale | Off | 0.50 | 0.75 |
| Active movement particles | 48 | 112 | 224 |
| Persistent footprint instances | 24 | 48 | 80 |
| Ribbon samples per wing | 6 | 10 | 16 |
| Simultaneous dash ribbons | 2 | 2 | 4 |
| Ambient falling snow particles | 180 | 450 | 900 |
| Additional movement VFX draw calls | ≤5 | ≤8 | ≤12 |
| Foot IK | Local, simplified | Both nearby | Both |
| Target frame rate | Stable 30 | 60 | 60 |

Use the **Balanced** tier as the initial reference. Benchmark it on the actual phones before deciding which tier should be the default.

At a typical landscape CSS viewport of 844 × 390:

| DPR | Approximate rendered pixels |
|---:|---:|
| 1.0 | 329,160 |
| 1.25 | 514,313 |
| 1.5 | 740,610 |
| 2.0 | 1,316,640 |
| 3.0 | 2,962,440 |

Rendering at DPR 3 instead of 1.5 requires processing approximately four times as many main framebuffer pixels, even before considering bloom and transparent overdraw.

MDN's WebGL performance guidance specifically recommends considering a smaller backbuffer, batching draw calls and checking float render-target support rather than assuming it. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices?utm_source=openai))

#### Graceful fallback order

When the phone struggles, reduce visual cost in this order:

1. Reduce ambient snow density.
2. Reduce distant character sparkles and secondary wing particles.
3. Reduce bloom resolution.
4. Reduce renderer DPR.
5. Disable post-processing bloom and retain inexpensive additive glow sprites around the tree lights.
6. Simplify remote foot IK and distant procedural animation.
7. Adopt a consistently paced 30 FPS presentation if necessary.

**Never reduce movement responsiveness, collision reliability, jump buffering or joystick sampling to save particles.**

The low-quality version should still feel like the same game.

---

## 15. Mobile UI feedback: make movement readable beneath two thumbs

### 15.1 Especially relevant research: Ubisoft's GDC 2026 mobile porting presentation

Alexis Denancé of Ubisoft Da Nang presented *UX Mobile Porting Challenges — Prince of Persia: The Lost Crown Case Study* at GDC, March 9–13, 2026.

This is particularly applicable to this project because it discusses the practical transition from controller-based character movement to a touchscreen. The presentation identifies camera framing, HUD obstruction, control density, thumb visibility and simultaneous actions as significant design problems. It also describes changing sprint logic so the player does not have to occupy the right thumb continuously. ([media.gdcvault.com](https://media.gdcvault.com/gdc2026/Slides/GDC_POPTLC_UX%2BMOBILE%2BPORTING%2BCHALLENGES_PDFVERSION.pdf#page=14))

For *Giáng sinh của hai ta*, the most important takeaway is:

> The player should be able to run, turn the camera, jump and begin gliding without needing a third finger.

### 15.2 Recommended landscape layout

```text
┌───────────────────────────────────────────────────────────┐
│  [Partner ♥]                             [Chat] [Mic] [⚙] │
│                                                           │
│                                                           │
│               UNOBSTRUCTED VIEW OF THE VILLAGE            │
│                                                           │
│                     Partner character                     │
│                                                           │
│                    Local character                        │
│                                                           │
│     ╭────────╮                         Camera drag area    │
│     │   ●    │                                    [Jump]  │
│     ╰────────╯                            [Dash]           │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

Use the following initial dimensions in **CSS pixels**, not physical framebuffer pixels.

| Control | Suggested size | Behavior |
|---|---:|---|
| Virtual joystick base | 116–140 px | Floating or semi-floating origin |
| Joystick thumb | 46–56 px | Immediate finger tracking |
| Joystick maximum travel | 42–52 px | Clamp displacement |
| Jump/glide button | 64–76 px | Main right-thumb target |
| Dash button | 52–64 px | Slightly left and below jump |
| Chat and microphone | 44–48 px | Outside movement gesture region |
| Minimum separation | 10–16 px | Reduce accidental presses |
| Edge margin | 16–24 px | In addition to safe-area insets |

### 15.3 Joystick behavior

I recommend analog speed selection rather than an additional permanent sprint button.

| Normalized stick displacement | Behavior |
|---:|---|
| 0–0.10 | Idle / dead zone |
| 0.10–0.45 | Precision walk |
| 0.45–0.85 | Jog/run |
| 0.85–1.00 | Fast run |
| Above 0.92 for 300 ms | Enter sprint |
| Below 0.78 | Leave sprint |

The separate sprint entry and exit boundaries provide hysteresis, preventing repeated transitions when the thumb moves around a threshold.

```ts
interface SprintState {
  heldSeconds: number;
  sprinting: boolean;
}

function updateSprint(
  state: SprintState,
  magnitude: number,
  dt: number
): boolean {
  if (state.sprinting) {
    if (magnitude < 0.78) {
      state.sprinting = false;
      state.heldSeconds = 0;
    }
  } else {
    state.heldSeconds = magnitude >= 0.92
      ? state.heldSeconds + dt
      : 0;

    if (state.heldSeconds >= 0.30) {
      state.sprinting = true;
    }
  }

  return state.sprinting;
}
```

Additional recommendations:

- Do not make sprint activation depend on the player's network connection.
- Preserve ordinary running speed during the 300 ms qualification period.
- Make sprint cancellation immediate when the joystick is released.
- Allow an optional setting to disable automatic sprinting.
- Do not require stamina management for an exploration-focused romantic gift.

### 15.4 Button animation and feedback timings

The Ubisoft GDC 2026 presentation also discusses increasing the visible size of touch feedback so it remains observable around the player's thumb. This is more appropriate here than a desktop-style button that only shrinks when pressed. ([media.gdcvault.com](https://media.gdcvault.com/gdc2026/Slides/GDC_POPTLC_UX%2BMOBILE%2BPORTING%2BCHALLENGES_PDFVERSION.pdf#page=14))

| Event | Visual response | Duration |
|---|---|---:|
| Button pointer down | Outer glow and ring expand | 50–70 ms |
| Press confirmation | Icon scale 1 → 1.08 | 65 ms |
| Release | Scale 1.08 → 1 | 100–130 ms |
| Jump accepted | Short warm-white ring | 140 ms |
| Glide available | Wings icon appears | 120 ms |
| Glide active | Stable cyan-gold rim | Entire glide |
| Dash accepted | Outward expanding ring | 160 ms |
| Dash cooldown | Radial refill | Actual cooldown duration |
| Dash ready | One small star pulse | 180–220 ms |
| Action unavailable | Brief muted outline | 90–120 ms |
| Microphone enabled | Persistent distinct mic state | Until changed |

Suggested CSS:

```css
.action-button {
  position: relative;
  width: 68px;
  height: 68px;
  border-radius: 50%;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.action-button::after {
  content: '';
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  border: 2px solid rgb(255 230 165 / 85%);
  pointer-events: none;
  opacity: 0;
  transform: scale(0.95);
}

.action-button.is-pressed::after {
  opacity: 1;
  transform: scale(1.12);
  transition:
    transform 65ms cubic-bezier(.2, .8, .2, 1),
    opacity 45ms linear;
}

.action-button.is-pressed .icon {
  transform: scale(1.08);
}

.action-button .icon {
  transition: transform 110ms cubic-bezier(.2, .8, .2, 1);
}
```

Use a separate accepted-action animation for the actual game event. A finger pressing a disabled dash should not produce a successful dash animation.

### 15.5 One button for jumping and gliding

Recommended interaction:

1. Touch jump while grounded → jump immediately.
2. Keep holding the button → request glide when eligible.
3. Reach the permitted descending phase → open the wings.
4. Release → close the wings and return to falling.
5. Touch again while airborne → reopen if eligible.
6. Land → reset airborne input state.

For players who find sustained holding uncomfortable, provide an alternative **tap to toggle wings** setting.

The button icon should communicate its current function:

```text
Grounded           ↑  Nhảy
Airborne           🪽 Lượn
Gliding            ↓  Thu cánh  (toggle mode)
Dash               ✦  Lướt
```

Use original illustrated icons in production rather than relying on platform-dependent emoji rendering.

### 15.6 Pointer capture and interruption handling

Use Pointer Events and maintain separate pointer IDs for the joystick, camera and action buttons.

Pointer capture keeps events associated with the original control when the finger moves outside its visible boundaries. `pointercancel` can occur on orientation changes, system gestures or app switching, making cleanup essential. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events?utm_source=openai))

```ts
function bindHoldButton(
  element: HTMLElement,
  onPress: () => void,
  onRelease: () => void
) {
  let activePointer: number | null = null;

  function release(e?: PointerEvent) {
    if (activePointer === null) return;
    if (e && e.pointerId !== activePointer) return;

    const id = activePointer;
    activePointer = null;

    if (element.hasPointerCapture(id)) {
      element.releasePointerCapture(id);
    }

    element.classList.remove('is-pressed');
    onRelease();
  }

  element.addEventListener('pointerdown', e => {
    if (activePointer !== null) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.preventDefault();
    e.stopPropagation();

    activePointer = e.pointerId;
    element.setPointerCapture(e.pointerId);
    element.classList.add('is-pressed');
    onPress();
  });

  element.addEventListener('pointerup', release);
  element.addEventListener('pointercancel', release);
  element.addEventListener('lostpointercapture', release);

  return () => release();
}
```

Collect the returned cancellation functions in the input manager.

```ts
window.addEventListener('blur', cancelAllInputs);

window.addEventListener('pagehide', cancelAllInputs);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAllInputs();
  }
});
```

`cancelAllInputs()` should clear:

- Active joystick pointer and axis values.
- Camera drag pointer and accumulated deltas.
- Jump and glide hold state.
- Sprint qualification timer.
- Unconsumed dash and jump requests where appropriate.
- Pressed UI classes.

Also cancel movement controls when the player begins typing into chat. The character should not continue running into a wall while the keyboard is open.

---

## 16. Landscape and fullscreen implications for movement feel

### 16.1 Browser targets as of December 17, 2026

These are verified browser release references, not a claim that the game has been tested on those builds.

| Browser | Version to include in testing | Release evidence |
|---|---|---|
| Safari on iPhone | 27.3 | December 14, 2026. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/?utm_source=openai)) |
| Chrome on Android | 159.0.8154.107 | December 15, 2026. ([chromereleases.googleblog.com](https://chromereleases.googleblog.com/2026/12/chrome-for-android-update_01932218289.html?amp=1&utm_source=openai)) |
| Safari on older iPhones | 26.4 and available 26.x devices | Useful compatibility baseline. ([webkit.org](https://webkit.org/blog/17862/webkit-features-for-safari-26-4/?utm_source=openai)) |
| Chrome on Android, earlier baseline | 153 | September 17, 2026. ([chromereleases.googleblog.com](https://chromereleases.googleblog.com/2026/09/chrome-for-android-update_01970946217.html?amp=1&utm_source=openai)) |

Test at least one lower-performance Android phone in addition to the couple's actual devices. Desktop device emulation is useful for layout, but it is not sufficient for validating thermal throttling, finger occlusion or mobile GPU performance.

### 16.2 Do not make true fullscreen a prerequisite for playing

The Fullscreen API requires transient user activation, and entering fullscreen can fail. The game must continue functioning when it is rejected. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen?utm_source=openai))

Particularly important for iPhone: WebKit's enhancement request for general-purpose iPhone element fullscreen remained open in the records reviewed, including an October 24, 2026 report concerning iOS 27.0. The December 14 Safari 27.3 release notes contain fullscreen-related fixes but do not establish general iPhone element fullscreen support. Do not assume that a `<canvas>` can always enter true fullscreen on iPhone. ([bugs.webkit.org](https://bugs.webkit.org/show_bug.cgi?id=fullscreen-ios))

Feature-detect instead:

```ts
async function enterGameFullscreen(root: HTMLElement) {
  if (
    !document.fullscreenEnabled ||
    typeof root.requestFullscreen !== 'function'
  ) {
    return false;
  }

  try {
    await root.requestFullscreen();
    return true;
  } catch {
    return false;
  }
}
```

Request fullscreen on the **game wrapper**, not the canvas in isolation. The wrapper must contain the canvas, joystick, buttons, chat, microphone and settings.

Call it directly from a deliberate user action, such as the start button.

Suggested fallback experience:

- Android: offer `Toàn màn hình` when supported.
- iPhone: occupy the available viewport without requiring fullscreen.
- Offer an optional Home Screen installation explanation for a more immersive standalone experience.
- Never block game entry because fullscreen or orientation lock is unavailable.

Apple documents the Safari flow using **Add to Home Screen** and **Open as Web App**. ([support.apple.com](https://support.apple.com/en-az/guide/iphone/iphea86e5236/26/ios/26?utm_source=openai))

### 16.3 Safe areas and landscape camera framing

```html
<meta
  name="viewport"
  content="width=device-width, initial-scale=1, viewport-fit=cover"
/>
```

```css
html,
body {
  margin: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #10182d;
}

#game {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100dvh;
  overflow: hidden;
}

#game canvas {
  display: block;
  width: 100%;
  height: 100%;
}

#joystick {
  position: absolute;
  left: calc(20px + env(safe-area-inset-left, 0px));
  bottom: calc(18px + env(safe-area-inset-bottom, 0px));
  touch-action: none;
}

#actions {
  position: absolute;
  right: calc(20px + env(safe-area-inset-right, 0px));
  bottom: calc(18px + env(safe-area-inset-bottom, 0px));
}
```

WebKit's safe-area documentation explains why edge-to-edge content needs explicit insets. The October 2026 Safari 27.1 discussion of unusual display configurations further illustrates why all four edges must be considered rather than hardcoding one iPhone's notch position. ([webkit.org](https://webkit.org/blog/7929/designing-websites-for-iphone-x/?utm_source=openai))

In particular:

- Keep the playable character's head near the central region of the screen.
- Keep both feet above the joystick and action-button band.
- Avoid placing the horizon behind the chat overlay.
- Check both landscape orientations.
- Test 16:9, 19.5:9, 20:9 and wider displays.
- Make sure the gliding wings remain visible when the camera is pushed inward by collision.

Three.js `PerspectiveCamera.fov` is the **vertical** field of view, in degrees. Changing display aspect ratio changes horizontal framing, so narrow and ultrawide viewport tests are both necessary. ([threejs.org](https://threejs.org/docs/pages/PerspectiveCamera.html))

### 16.4 Chat keyboard must not produce a camera jump

Safari 27.3 added support for the `interactive-widget` viewport option controlling how the layout responds to an on-screen keyboard. The default visual viewport behavior can differ from resizing the entire layout. ([webkit.org](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/?utm_source=openai))

For this game:

1. Freeze camera-drag input when the text field gains focus.
2. Stop the local character cleanly.
3. Move the chat composer into the visible portion of the viewport.
4. Avoid modifying sprint FOV, boom length or camera rotation in response to keyboard animation.
5. Restore the gameplay layout when the keyboard closes.
6. Recalculate joystick bounds after the final layout settles.

A player's character should never leap, dash or spin merely because the keyboard appeared.

---

## 17. Multiplayer movement feel: make the partner look equally magical

### 17.1 Simulate local movement immediately; interpolate the partner

Glenn Fiedler's *Snapshot Interpolation*, published November 30, 2014, explains reconstructing a visual approximation of a remote simulation from received snapshots, including using a buffer to accommodate network timing variations. It remains relevant to a small two-player room. ([gafferongames.com](https://gafferongames.com/post/snapshot_interpolation/))

For the WebSocket room:

| Component | Local player | Remote player |
|---|---|---|
| Movement | Immediate simulation/prediction | Buffered interpolation |
| Camera | Local simulation only | Never controlled by remote packets |
| Animation | Actual local movement | Interpolated remote speed and state |
| Foot contacts | Local gait phase | Reconstructed remote gait phase |
| Wing deployment | Immediate | Timestamped remote transition |
| Dash | Immediate | Timestamped event |
| Landing effects | Local collision | Remote landing event |
| Sparkles | Locally generated | Locally generated |
| Camera shake | Own landing only | None |

Suggested initial networking values:

- Movement snapshots: **20 Hz**, one every 50 ms.
- Remote render interpolation delay: **100 ms** initially.
- Test an adaptive range of 75–150 ms.
- Extrapolation limit: approximately 80–100 ms.
- After that, soften toward an idle pose until fresh data arrives.
- Never replay every missing particle burst after reconnecting.

These values should be tuned against actual VPS-to-phone network conditions. WebSocket's reliable ordered transport means a stall can deliver several old updates together; handle stale snapshots rather than reproducing every delayed movement.

### 17.2 Transmit movement intent and state, not bone matrices

Example compact logical snapshot structure:

```ts
type MoveMode =
  | 'ground'
  | 'jump'
  | 'fall'
  | 'glide'
  | 'dash';

interface MoveSnapshot {
  seq: number;
  serverTimeMs: number;

  x: number;
  y: number;
  z: number;
  yaw: number;

  vx: number;
  vy: number;
  vz: number;

  mode: MoveMode;
  sprint: boolean;
  grounded: boolean;

  gaitPhase: number; // [0, 1)
  wingOpen: number;  // [0, 1]

  actionSeq: number;
}
```

No need to send:

- Individual skeleton joint positions.
- Animation mixer weights.
- Per-particle locations.
- Foot IK solutions.
- Camera position.
- Ribbon geometry.
- Every frame of the wing rig.

Reconstruct those on each client.

For interpolating normalized gait phases, handle the wrap from `0.99` to `0.01` along the short path:

```ts
function interpolatePhase(
  a: number,
  b: number,
  t: number
): number {
  const delta = ((b - a + 1.5) % 1) - 0.5;
  return (a + delta * t + 1) % 1;
}
```

This avoids the remote character visibly reversing the walk cycle at each loop boundary.

### 17.3 Use discrete events for important movement moments

```ts
type MovementEvent = {
  playerId: string;
  eventId: number;
  serverTimeMs: number;
  kind: 'jump' | 'glideOpen' | 'glideClose' | 'dash' | 'land';
  position: [number, number, number];
  strength: number;
  seed: number;
};
```

Recommended behavior:

- Assign a monotonically increasing event ID per player/session.
- Deduplicate received events.
- Schedule remote events against the same delayed remote presentation clock used for snapshots.
- Predict the local action immediately; suppress duplicate effects when its confirmation returns.
- Use the seed to generate similar particle directions on both phones.
- Discard stale purely cosmetic events after approximately 300 ms, or initialize them partway through their lifespan.

The important distinction is that the players agree that a landing occurred. They do not need to agree on the position of every snowflake.

### 17.4 Reset trails after discontinuities

Without an explicit reset, the remote player can create a ribbon stretching across the whole village when reconnecting or receiving a large correction.

```ts
function updateRemoteTrail(
  previous: THREE.Vector3,
  current: THREE.Vector3,
  elapsed: number,
  teleported: boolean
) {
  const discontinuity =
    teleported ||
    elapsed > 0.25 ||
    previous.distanceToSquared(current) > 16;

  if (discontinuity) {
    trail.clear();
    trail.push(current);
    return;
  }

  trail.push(current);
}
```

Ensure the configured distance threshold exceeds the largest legitimate movement between samples, including a dash. Explicit teleport and reconnect flags are more reliable than distance alone.

### 17.5 A small romantic effect unique to this project

I strongly recommend one movement effect that exists only when the two characters are together.

#### The shared starlight trail — *Dải sao đôi*

When both characters are running or gliding near each other, occasional small golden stars appear between their trails, briefly drawing the suggestion of a constellation.

A useful independent artist breakdown is Gio Chequi's April 2, 2024 constellation-trail study, which demonstrates a lightweight combination of sprites and ribbon connections, with simple animated textures and a dissolve mask. It is an artist's reconstruction study, not documentation of the original game's internal technology. ([realtimevfx.com](https://realtimevfx.com/t/gio-chequi-sketchbook/26071/3?utm_source=openai))

Use that general technique to create an original Christmas-themed effect.

| Parameter | Suggested initial value |
|---|---:|
| Activation distance | 1.2–4.0 m |
| Deactivation distance | 4.8 m |
| Both players moving | Above walk speed |
| Qualification time | 900 ms |
| Emission | 2–3 small stars/second |
| Star lifetime | 600–850 ms |
| Connection lifetime | 250–400 ms |
| Maximum simultaneous stars | 6–8 |
| Ribbon opacity | 0.10–0.22 |
| Color | Warm gold fading toward ivory |
| Cooldown after separation | 1.5 seconds |

Design constraints:

- Do not draw a permanent laser-like line between the characters.
- Keep the connection behind or below their shoulders.
- Fade it out when one character goes behind a building.
- Do not require either player to follow the other.
- Give it no gameplay advantage.
- Avoid adding sound to every star; one gentle chime at activation is enough.

The ideal reaction is that the couple notices the effect themselves while exploring, rather than being instructed to activate it.

---

## 18. Accessibility, comfort and visual restraint

The foundational game-feel demonstrations, including Martin Jonasson and Petri Purho's *Juice It or Lose It* (2012), show the cumulative impact of animation, particle feedback, sound and related visual responses. John Nesky's GDC talk *50 Camera Mistakes* also emphasizes how camera choices can impair spatial judgment and comfort. ([gdcvault.com](https://www.gdcvault.com/play/1016487/Jui?utm_source=openai))

For this project, the lesson is not to maximize every effect simultaneously. The emotional tone should remain peaceful enough for the couple to talk while playing.

### 18.1 Recommended comfort settings

| Feature | Default | Reduced motion |
|---|---|---|
| Sprint FOV kick | Subtle | Off |
| Landing camera shake | Very light | Off |
| Camera roll | Off | Off |
| Camera walking bob | Off | Off |
| Automatic camera rotation | Gentle, optional | Off |
| Dash streaks | Short | Reduced |
| Wing trails | Normal | Shorter |
| Screen-space flashes | Off | Off |
| UI scale bounce | Small | Opacity only |
| Movement sparkles | Normal | 40–50% |
| Footprints | Enabled | Enabled |
| Character animation | Normal | Normal |

W3C's WCAG guidance on animation from interactions recommends allowing nonessential motion to be disabled and specifically documents using `prefers-reduced-motion` from JavaScript. ([w3.org](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions?utm_source=openai))

```ts
const motionPreference = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
);

type MotionSetting = 'system' | 'full' | 'reduced';

function shouldReduceMotion(setting: MotionSetting): boolean {
  if (setting === 'reduced') return true;
  if (setting === 'full') return false;
  return motionPreference.matches;
}
```

Apply this to procedural Three.js camera and VFX systems, not just CSS animations.

Suggested settings text:

```text
Giảm chuyển động
Rung camera khi tiếp đất
Hiệu ứng ánh sáng
Độ nhạy camera
Tự động chạy nhanh
Chạm để bật/tắt cánh
```

### 18.2 Avoid these effects even if the phone can render them

- Full-screen white flashes during ordinary movement.
- Constant camera vibration while running.
- Forced camera rotation whenever the player turns the joystick.
- Large chromatic aberration on dash.
- Persistent radial blur.
- Strong camera roll while gliding.
- Dense particles obscuring the partner's face.
- Excessive bright bloom on the snow-covered ground.
- Strong squash-and-stretch that makes the anime characters appear rubbery.
- Repeated loud sprint or glide sounds that compete with voice chat.

A quiet walk should genuinely be quiet. Running should feel a little more magical. Gliding together should be the most expressive movement state.

---

## 19. Performance and game-feel validation

### 19.1 Measure the entire rendering pipeline

Three.js documents that automatic renderer statistics resets can be unsuitable for a scene with multiple render passes. Disable the automatic reset and reset once per complete frame so that bloom and other post-processing calls are included. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer?utm_source=openai))

```ts
renderer.info.autoReset = false;

function renderFrame(dt: number) {
  renderer.info.reset();

  if (postProcessingEnabled) {
    composer.render(dt);
  } else {
    renderer.render(scene, camera);
  }

  const stats = renderer.info.render;

  performanceHud.update({
    calls: stats.calls,
    triangles: stats.triangles,
    points: stats.points,
    activeParticles: particlePool.activeCount,
    activeFootprints: footprints.activeCount,
    dtMs: dt * 1000
  });
}
```

Frame interval measurements belong in the application loop. `renderer.info` reports rendering statistics, not actual GPU execution time.

### 19.2 Frame-time targets

| Metric | 60 FPS target | 30 FPS fallback |
|---|---:|---:|
| Nominal frame interval | 16.67 ms | 33.33 ms |
| Suggested main-thread gameplay work | ≤4 ms | ≤8 ms |
| Suggested animation and IK work | ≤2 ms | ≤4 ms |
| Suggested particle CPU work | ≤0.5 ms | ≤1 ms |
| Suggested GPU rendering budget | ≤13 ms | ≤28 ms |
| Avoidable large frame spikes | None during ordinary traversal | None during ordinary traversal |

These subsystem budgets are proposed targets; CPU and GPU work can overlap. They should not be interpreted as a simple additive frame-time equation.

Use both sustained frame-rate measurements and percentile frame times. A game averaging 60 FPS with frequent 50–100 ms stalls will feel noticeably worse than its average suggests.

### 19.3 Refresh-rate independence

`requestAnimationFrame()` generally follows the display refresh frequency and may pause when the page is hidden. MDN explicitly warns against frame-count-based animation progression on high-refresh displays. ([developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame))

Validate that the following produce approximately equivalent behavior at 30, 60, 90 and 120 Hz presentation rates:

- Time to reach running speed.
- Time to stop.
- Distance covered by dash.
- Jump height and airtime.
- Glide descent speed.
- Wing-opening duration.
- Camera smoothing.
- Footstep frequency.
- Number of emitted particles per meter.
- Cooldown durations.

After returning from a hidden page, discard the large elapsed presentation interval and synchronize with the current room state. Never simulate several seconds of missed cosmetic animation in a single frame.

### 19.4 Real-phone test route

Create a permanent debug route in the village that takes approximately 90 seconds.

| Time | Test action | What to inspect |
|---|---|---|
| 0–10 s | Slowly walk around the tree | Foot planting, walking cadence, camera stability |
| 10–20 s | Repeatedly start and stop | Responsiveness, foot sliding, blend quality |
| 20–30 s | Sprint and reverse direction | Lean, turn animation, FOV transitions |
| 30–40 s | Jump from flat ground several times | Timing, landing compression, snow puffs |
| 40–50 s | Jump from a roof and glide | Wing deployment, camera, landing visibility |
| 50–60 s | Dash through a narrow alley | Collision, camera obstruction, ribbon reset |
| 60–70 s | Partner joins and runs alongside | Remote interpolation, shared VFX |
| 70–80 s | Open chat and use voice | Input cancellation, keyboard and sound mixing |
| 80–90 s | Both players circle the glowing tree | Worst-case transparency and bloom cost |

Repeat continuously for **at least 15 minutes** with voice chat active.

A short cold-device benchmark is insufficient. The gift needs to remain pleasant during a longer conversation, not just during the first minute.

### 19.5 Measurable acceptance criteria

| Test | Initial acceptance threshold |
|---|---|
| Local input acknowledgement | Visible by the next rendered frame under normal load |
| Animation initiation | No waiting for the current locomotion loop to end |
| Planted-foot drift on flat ground | Ideally below 3–5 cm during the locked contact interval |
| Dash distance variation | Below 2% without collisions across tested frame rates |
| Jump apex variation | Below 3% across tested frame rates |
| Duplicate footprint events | Zero per contact |
| Footsteps while airborne | Zero |
| Post-reconnect giant trails | Zero |
| Movement after pointer cancellation | Zero |
| Remote landing camera shake | Zero |
| Movement particles exceeding pool | Zero unbounded allocations |
| Graphics-resource growth | Stable after warm-up and repeated traversals |
| Camera clipping through major walls | Zero on the test route |
| Accessibility | Reduced-motion mode removes nonessential camera impulses |

These should be treated as project acceptance criteria, not as claims about established industry-wide psychophysical thresholds.

---

# 20. Concrete implementation checklist

## Phase A — Build the movement foundation first

**Priority: P0 — required before visual polish**

- [ ] Establish one consistent world scale: 1 Three.js unit = 1 meter.
- [ ] Use a controller-owned collision capsule and independent visual rig.
- [ ] Import and validate in-place idle, walk, run and sprint clips.
- [ ] Remove unintended horizontal root displacement from locomotion clips.
- [ ] Preserve useful pelvis and vertical body animation.
- [ ] Implement acceleration and deceleration independently of animation playback.
- [ ] Implement camera-relative movement on the ground plane.
- [ ] Use a fixed simulation timestep with bounded catch-up.
- [ ] Implement analog joystick movement and dead zone.
- [ ] Add sprint hysteresis.
- [ ] Add jump buffering and coyote time.
- [ ] Implement reliable ground detection and slope handling.
- [ ] Prevent dash and jump from passing through village geometry.
- [ ] Separate local simulation from remote interpolation.

**Exit condition:** The character should already be enjoyable to control with an untextured capsule and no particles.

## Phase B — Make the character believable

**Priority: P0**

- [ ] Create one `AnimationMixer` per character.
- [ ] Cache actions rather than recreating them per transition.
- [ ] Blend adjacent locomotion clips using actual horizontal speed.
- [ ] Align walk, run and sprint contact phases.
- [ ] Author left/right foot contact markers.
- [ ] Match playback rate to movement speed within sensible limits.
- [ ] Add responsive start and stop transitions.
- [ ] Add turn-in-place for large stationary heading changes.
- [ ] Add small procedural acceleration and cornering lean.
- [ ] Return lean smoothly to neutral.
- [ ] Apply foot IK after base animation evaluation.
- [ ] Add a maximum IK correction distance.
- [ ] Fade IK out during jump, fall, glide and dash as appropriate.
- [ ] Verify skirt, cape, hair and accessory motion on both rigs.

Use the official r187 blending example as an API reference, but do not copy its optional wait-for-loop transition behavior into responsive joystick movement. Three.js provides action weights, time scaling and crossfades directly. ([threejs.org](https://threejs.org/docs/pages/AnimationAction.html))

**Exit condition:** At ordinary walking speed, the character's feet appear to push against the ground rather than slide across it.

## Phase C — Jump, glide and dash

**Priority: P0/P1**

- [ ] Add separate jump takeoff, rising, falling and landing states.
- [ ] Make jump velocity respond immediately to accepted input.
- [ ] Use controlled downward acceleration and terminal falling speed.
- [ ] Detect landing strength from pre-impact vertical velocity.
- [ ] Add landing compression independent of the collision body.
- [ ] Implement hold-to-glide and optional toggle mode.
- [ ] Rig wings to the upper back, not the camera or world origin.
- [ ] Animate opening with a fast initial response and soft settling.
- [ ] Animate closing from the current deployment value, including interrupted transitions.
- [ ] Add subtle wing-tip flex and glide banking.
- [ ] Make glide physics independent of wing animation completion.
- [ ] Implement dash with a fixed displacement envelope and collision checks.
- [ ] Add a clear cooldown and prevent accidental repeated activation.
- [ ] Ensure the dash cannot cause the camera to pass through walls.

**Exit condition:** Jumping from a village rooftop and opening the wings should feel effortless with two thumbs.

## Phase D — Camera polish

**Priority: P0/P1**

- [ ] Separate camera pivot, desired boom and collision-adjusted boom.
- [ ] Follow the controller position rather than the animated head bone.
- [ ] Add frame-rate-independent position smoothing.
- [ ] Give direct camera drag priority over automatic rotation.
- [ ] Clamp pitch to comfortable angles.
- [ ] Prevent the camera from entering buildings and terrain.
- [ ] Move inward immediately when obstructed.
- [ ] Restore boom length gradually when unobstructed.
- [ ] Verify collision near window frames, tree branches and alley corners.
- [ ] Add a small sprint FOV change.
- [ ] Add a single subtle landing impulse for meaningful impacts.
- [ ] Disable shake and FOV kicks with reduced motion enabled.
- [ ] Make sure the partner remains visible during side-by-side exploration.

**Exit condition:** The player can move through narrow streets, rotate beside walls and land from a glide without losing spatial orientation.

## Phase E — VFX and sound synchronization

**Priority: P1 — the magical layer**

- [ ] Create one reusable movement-event dispatcher.
- [ ] Build a pooled snow-puff billboard

 system shared by both characters.
- [ ] Trigger snow puffs from actual foot-contact markers, not an arbitrary looping timer.
- [ ] Sample the ground beneath each foot and identify its surface type.
- [ ] Create a bounded pool of instanced footprint meshes.
- [ ] Align footprints to the ground normal and character's heading.
- [ ] Prevent footprints from appearing on wooden bridges, stone stairs and interior floors.
- [ ] Add distance-based sparkle emission for running and sprinting.
- [ ] Implement short, tapered wingtip ribbons using reusable `BufferGeometry`.
- [ ] Fade wing ribbons naturally when gliding ends.
- [ ] Scale landing effects according to the vertical velocity immediately before ground contact.
- [ ] Suppress ordinary footstep effects during the landing impact event.
- [ ] Give dash effects a clear beginning, directional body and rapidly fading tail.
- [ ] Use separate visual identities for the two characters while maintaining a harmonious Christmas palette.
- [ ] Synchronize the opening of the wings with a soft fabric sound and crystalline chime.
- [ ] Synchronize landing compression, snow displacement and sound.
- [ ] Keep footsteps and ability sounds quiet enough for uninterrupted voice conversation.
- [ ] Test every effect against bright snow, dark buildings, the glowing Christmas tree and the night sky.

**Exit condition:** Even with the HUD hidden, an observer can distinguish walking, running, sprinting, jumping, gliding, dashing and landing. The effects feel like part of the village rather than a layer of unrelated particles.

### Implementation budget to enforce during Phase E

Use these as initial project-specific limits, not published device benchmarks. All pool capacities below cover **both characters combined**, excluding ambient village snowfall.

| Resource | Low tier | Standard tier | High tier |
|---|---:|---:|---:|
| Active snow-puff particles | 24 | 48 | 80 |
| Active magical sparkles | 32 | 64 | 112 |
| Active landing/dash particles | 24 | 48 | 80 |
| Persistent footprints | 24 | 48 | 80 |
| Segments per wingtip ribbon | 6 | 10 | 16 |
| Maximum simultaneous wingtip ribbons | 4 | 4 | 4 |
| Additional movement VFX draw calls, target | ≤5 | ≤7 | ≤9 |
| Movement VFX GPU time, target | ≤1.5 ms | ≤2 ms | ≤2.5 ms |

These are intentionally small budgets. A few carefully shaped particles with good timing are preferable to hundreds of overlapping transparent quads.

Three.js provides an official r187 instanced-billboard example demonstrating the relevant GPU technique. Use its rendering architecture, **not** its demonstration particle count, as the reference. `InstancedMesh` also supports batching repeated geometry with different instance transforms. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/webgl_buffergeometry_instancing_billboards.html))

For dynamically updated particle attributes, allocate typed arrays once, configure their usage before first rendering, and mark changed attributes for upload rather than rebuilding geometries. Three.js also supports partial attribute update ranges. ([threejs.org](https://threejs.org/docs/pages/BufferAttribute.html))

### Prevent duplicate contact effects

This is a small but important finishing detail. Blending two locomotion clips can otherwise result in two footsteps, two sounds and two snow bursts for a single apparent contact.

```ts
type Foot = 'left' | 'right';

class ContactGate {
  private last: Record<Foot, number> = {
    left: -Infinity,
    right: -Infinity,
  };

  private suppressUntil = -Infinity;

  land(nowMs: number): void {
    this.suppressUntil = nowMs + 110;
  }

  accept(
    foot: Foot,
    nowMs: number,
    grounded: boolean,
    horizontalSpeed: number,
  ): boolean {
    if (!grounded || horizontalSpeed < 0.15) return false;
    if (nowMs < this.suppressUntil) return false;
    if (nowMs - this.last[foot] < 150) return false;

    this.last[foot] = nowMs;
    return true;
  }
}
```

Create one instance per character. Feed it animation-contact events using a consistent time source. The speed check applies to ordinary locomotion; intentional turn-in-place foot contacts can use a separate event.

The 110 ms landing suppression and 150 ms same-foot debounce are suggested starting values. They are safeguards, not substitutes for properly synchronized locomotion phases.

### Final artistic review

Two useful references reinforce why this review matters:

- **GDC Europe 2014 — Folmer Kelly, *Don't Juice It or Lose It*.** Context matters: visual polish can undermine immersion when an effect has no appropriate physical or artistic reason to exist. ([gdcvault.com](https://gdcvault.com/play/1020861/Don-t-Juice-It-or?utm_source=openai))
- **October 28, 2026 — Cygames, *Granblue Fantasy: Relink* art retrospective.** The development team describes adapting reusable effects so they work across different locations while controlling processing cost. That is directly relevant to reusing the character effects across this village. ([magazine.cygames.co.jp](https://magazine.cygames.co.jp/ja/archives/41937337/?utm_source=openai))

For this project, the practical consequence is simple: **snow belongs to the ground, stardust belongs to the characters, and the strongest glow belongs to the Christmas tree.**

---

## Phase F — Touch controls and responsive UI feedback

**Priority: P0 — especially important because phones are the primary platform**

- [ ] Reserve independent pointer IDs for the movement joystick, camera and action buttons.
- [ ] Use pointer capture while dragging the joystick.
- [ ] Clear the associated input when receiving `pointerup`, `pointercancel` or `lostpointercapture`.
- [ ] Clear all held gameplay input when the page becomes hidden or loses focus.
- [ ] Prevent camera rotation from beginning underneath an action button.
- [ ] Allow moving and jumping simultaneously.
- [ ] Allow moving and opening the glider simultaneously.
- [ ] Provide automatic sprint activation near maximum joystick displacement, with hysteresis.
- [ ] Give the sprint state a visible joystick-ring change rather than requiring another permanently visible button.
- [ ] Keep jump and glide on the same context-sensitive button.
- [ ] Give dash its own reachable button and readable cooldown indicator.
- [ ] Keep text chat and microphone controls out of the main camera-drag region.
- [ ] Respect landscape safe-area insets on both sides.
- [ ] Test both landscape orientations, including the orientation with the camera cutout on the opposite side.
- [ ] Provide a usable viewport-filling fallback when browser fullscreen is unavailable or rejected.
- [ ] Provide a reduced-motion setting that disables camera shake, FOV pulses and unnecessary UI motion.

Pointer Events Level 3 became a W3C Recommendation on June 30, 2026. Its pointer identity, capture and cancellation model is the appropriate basis for simultaneous mobile game controls. ([w3.org](https://www.w3.org/TR/pointerevents3/))

### Final touch-feedback tuning

| Interaction | Immediate response | Recovery |
|---|---|---|
| Jump button press | Scale to 0.91 over 45 ms | Return over 100 ms, cubic ease-out |
| Dash button press | Scale to 0.88 over 40 ms | Return over 120 ms |
| Dash successfully triggered | Thin gold ring expanding for 130 ms | Fade over 100 ms |
| Dash unavailable | Brief outline emphasis for 90 ms | No camera shake |
| Sprint engaged | Joystick rim warms toward gold over 100 ms | Fade over 160 ms |
| Glide available | Replace jump icon with wing icon over 90 ms | No looping pulse |
| Glide active | Soft continuous wing outline | Fade over 120 ms |
| Microphone toggled | Immediate icon and state-label change | Optional 100 ms highlight |
| Partner connected | Small peripheral notification | Fade after 2–3 seconds |

**Important:** The button's visual feedback must begin on input, not when the character's animation reaches its action pose and not when a WebSocket acknowledgement arrives.

### Landscape-safe control placement

```html
<meta
  name="viewport"
  content="width=device-width, initial-scale=1, viewport-fit=cover"
/>
```

```css
#game {
  position: fixed;
  inset: 0;
  overflow: hidden;
}

#game canvas,
#joystick,
#action-buttons {
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

#joystick {
  position: absolute;
  left: calc(24px + env(safe-area-inset-left, 0px));
  bottom: calc(20px + env(safe-area-inset-bottom, 0px));
}

#action-buttons {
  position: absolute;
  right: calc(24px + env(safe-area-inset-right, 0px));
  bottom: calc(20px + env(safe-area-inset-bottom, 0px));
}

.action-button {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  transition: transform 100ms cubic-bezier(.2,.8,.2,1);
}

.action-button.is-pressed {
  transform: scale(.91);
  transition-duration: 45ms;
}

@media (prefers-reduced-motion: reduce) {
  .action-button {
    transition: none;
  }

  .action-button.is-pressed {
    transform: none;
    outline: 2px solid #ffe5a1;
  }
}
```

Do not apply `touch-action: none` indiscriminately to the chat transcript and text-input area. Those elements should retain their appropriate native scrolling and editing behavior.

WebKit documents the combination of `viewport-fit=cover` and safe-area environment variables for edge-to-edge layouts. W3C's reduced-motion JavaScript technique, updated January 12, 2026, also explicitly covers suppressing nonessential motion triggered by user interactions. ([webkit.org](https://webkit.org/blog/7929/designing-websites-for-iphone-x/))

### Fullscreen implementation detail

Request fullscreen on the container containing **both the canvas and the HUD**, rather than the canvas alone.

```ts
async function tryEnterFullscreen(
  game: HTMLElement,
): Promise<boolean> {
  if (!document.fullscreenEnabled || !game.requestFullscreen) {
    return false;
  }

  try {
    await game.requestFullscreen({ navigationUI: 'hide' });
    return document.fullscreenElement === game;
  } catch {
    return false;
  }
}
```

Call this directly from a deliberate user action such as the **“Vào làng”** button. Do not block entry into the experience if it fails.

The WHATWG Fullscreen standard, updated November 13, 2026, specifies the activation and support conditions for fullscreen requests. Treat hiding browser navigation as a request rather than a guarantee. ([fullscreen.spec.whatwg.org](https://fullscreen.spec.whatwg.org/))

**Exit condition:** The player can comfortably explore, jump, open wings, rotate the camera and dash with two thumbs, without accidentally scrolling the page, activating chat, or losing a held movement input.

---

## Phase G — Two-player animation and effect consistency

**Priority: P0/P1**

- [ ] Simulate local movement immediately.
- [ ] Render the partner from an interpolated movement history.
- [ ] Transmit meaningful movement state rather than particle positions or individual bone transforms.
- [ ] Include grounded, airborne, gliding, sprint and dash states in the replicated representation.
- [ ] Include a movement phase or equivalent animation synchronization value where needed.
- [ ] Provide monotonically increasing identifiers for one-shot actions.
- [ ] Deduplicate remotely received jump, dash, wing-open and landing events.
- [ ] Derive ordinary remote footsteps from the displayed animation phase.
- [ ] Spawn remote particles at the partner's interpolated visual position.
- [ ] Avoid placing effects at the newest network position while displaying the partner at an older interpolated position.
- [ ] Never apply the partner's landing shake or sprint FOV kick to the local camera.
- [ ] Break and reset trail histories on teleportation, reconnection and large position corrections.
- [ ] Remove or recycle a disconnected partner's active visual resources.
- [ ] Verify that network corrections do not create enormous wing ribbons or lines of footprints across the map.

### Suggested replication responsibilities

| Element | Networked | Generated locally on each device |
|---|---|---|
| Character transform | Yes | Interpolation |
| Horizontal velocity | Yes | Animation blending |
| Grounded state | Yes | Foot IK and contact checks |
| Jump event | Yes | Takeoff effects and sound |
| Glide state | Yes | Wing animation and ribbons |
| Dash event and direction | Yes | Dash particles and trail |
| Landing impact strength | Yes, or derive reliably | Snow displacement and sound |
| Individual footstep particles | No | Yes |
| Footprints | Normally no | Yes |
| Sparkle particles | No | Yes |
| Camera shake | No | Local character only |
| Camera FOV | No | Local character only |
| Quality setting | No | Device-specific |

This is particularly useful when one partner uses a powerful phone and the other uses an older device. They should see the same actions and share the same experience without needing to render the same number of particles.

### Suggested one-shot effect message

```ts
interface MovementEvent {
  playerId: string;
  sequence: number;
  serverTimeMs: number;
  kind: 'jump' | 'land' | 'dash' | 'glideOpen' | 'glideClose';
  intensity?: number;
  direction?: [number, number];
  seed?: number;
}
```

A shared optional seed makes it possible to generate similar randomized effects on both devices. It does not require synchronizing every sparkle or dust particle.

For remote effects, schedule the event against the same presentation timeline used to interpolate the character. If an event arrives significantly late, skip or shorten the cosmetic effect rather than playing an obviously outdated burst.

**Exit condition:** Both players can sprint and glide alongside one another without seeing repeated action effects, floating footprints, detached trails or camera disturbances caused by the other player.

---

## Phase H — Performance, thermal stability and browser validation

**Priority: P0 before shipping**

### H1. Rendering instrumentation

- [ ] Measure the entire frame, including post-processing.
- [ ] Track total draw calls, triangles, textures and geometries.
- [ ] Record active particle and trail counts separately.
- [ ] Record median, 95th-percentile and 99th-percentile frame intervals.
- [ ] Measure first-use shader compilation stalls.
- [ ] Warm up the character, wing, particle and principal rendering materials before handing control to the player.
- [ ] Exercise the actual post-processing pipeline during the loading transition.
- [ ] Test bloom on and off to quantify its real cost.
- [ ] Verify that repeated dashes and glides do not progressively allocate new GPU resources.
- [ ] Test after at least 15–20 minutes of continuous play, not just immediately after loading.

Three.js explicitly documents that `renderer.info` normally resets after each render call. For multipass rendering, turn off automatic resetting and collect statistics across the whole frame. It also provides `compileAsync()` to help precompile scene materials. ([threejs.org](https://threejs.org/docs/pages/WebGLRenderer.html))

```ts
renderer.info.autoReset = false;

function renderFrame(dt: number): void {
  renderer.info.reset();

  updateControllers(dt);
  updateCharacterAnimations(dt);
  updateMovementVfx(dt);
  updateCamera(dt);

  composer.render(dt);

  const { render, memory } = renderer.info;

  performanceHud.update({
    calls: render.calls,
    triangles: render.triangles,
    geometries: memory.geometries,
    textures: memory.textures,
    particles: movementVfx.activeParticleCount,
  });
}
```

The object and application functions in this snippet are illustrative integration points. In production, avoid allocating telemetry objects every frame if profiling exposes garbage-collection pressure.

`renderer.info` is not a direct GPU timer. Use frame timings and device profiling to establish whether a change actually improved performance.

### H2. Performance acceptance targets

| Metric | Preferred | Acceptable fallback |
|---|---:|---:|
| Sustained frame rate | 60 FPS | Stable 30 FPS |
| Nominal frame interval | 16.67 ms | 33.33 ms |
| Rendered-frame interval, p95 | ≤20 ms | ≤38 ms |
| Input to first visible feedback, target | ≤50 ms | ≤85 ms |
| First-use action hitch | No conspicuous hitch | No repeated hitch |
| Movement VFX resource growth | Bounded | Bounded |
| Thermal test | 20 minutes | 15 minutes minimum |
| Concurrent players | 2 | 2 |
| Voice chat active during test | Yes | Yes |

These are engineering acceptance targets for this experience. They have not been measured on the couple's actual hardware.

### H3. Degradation order

When the phone struggles, reduce quality in this order:

1. Reduce ambient snowfall density.
2. Reduce distant decorative particle effects.
3. Reduce the partner's cosmetic particle emission.
4. Reduce the number and lifetime of running sparkles.
5. Shorten wingtip ribbons and lower their sample count.
6. Reduce bloom rendering resolution or disable bloom on the lowest tier.
7. Reduce the primary render resolution.
8. Reduce expensive shadow workload.
9. Simplify optional distant-character IK and secondary motion.
10. Adopt a consistent 30 FPS rendering target if sustained 60 FPS is unrealistic.

Do **not** sacrifice movement responsiveness, collision reliability, jump buffering, fundamental animation blending or the ability to see the partner simply to preserve decorative effects.

The r187 `UnrealBloomPass` implementation constructs a half-resolution bright-pass target followed by a five-level blur chain. Its cost is not captured by counting scene triangles alone. For a custom lower-resolution bloom path, ensure that subsequent composer resize operations do not silently restore the original pass resolution. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/postprocessing/UnrealBloomPass.js))

### H4. Browser validation matrix

As of **December 17, 2026**, use the following verified browser releases as reference test targets. These are test targets, not assurances of identical behavior across every device.

| Platform | Browser/version | Release reference | Essential checks |
|---|---|---|---|
| Current iPhone | Safari 27.3 / iOS 27.3 | December 14, 2026 | WebGL2, multitouch, fullscreen fallback, microphone, sustained rendering |
| Earlier iOS 27 device | Safari 27.2 | October 26, 2026 | Input cancellation, audio recovery, viewport resizing |
| Previous iOS generation | Safari 26.6 | July 27, 2026 | Memory pressure, display scaling, bloom fallback |
| Current Android | Chrome 159.0.8154.107 | December 15, 2026 | Fullscreen, joystick and camera concurrency, GPU performance |
| Older Android installation | Chrome 154 | September 22, 2026 stable release | Lower graphics tier, WebGL2 detection, fallback rendering |
| Desktop development | Current stable Chromium/WebKit where available | Record exact installed version | Debugging and deterministic test cases, not mobile sign-off |

Apple's release index lists Safari 27.3 as the December 14 stable release and Safari 27.4 as a December 15 beta. Google's December 15 Android announcement identifies Chrome 159.0.8154.107, with distribution rolling out over subsequent days. ([developer.apple.com](https://developer.apple.com/documentation/safari-release-notes?utm_source=openai))

Safari 27.2 is also a useful regression-test reference because its release notes include a WebRTC microphone-recovery fix and a Web Audio AAC decoding fix. ([developer.apple.com](https://developer.apple.com/documentation/safari-release-notes/safari-27_2-release-notes?utm_source=openai))

Three.js r187 is the project's pinned rendering reference. Its official release is dated October 30, 2026. `WebGLRenderer` requires WebGL2; WebGL1 support was removed in r163. ([github.com](https://github.com/mrdoob/three.js/releases/tag/r187))

**Actual-device rule:** Test the two phones the couple will use, even if those phones are not represented by the newest rows in this table. Browser version alone does not establish the available graphics or thermal budget.

### H5. Physical-device test route

Build a repeatable village route that takes approximately two minutes and exercise it several times.

| Time | Action | Inspect |
|---|---|---|
| 0–10 s | Stand beside the glowing tree | Idle breathing, secondary motion, bloom exposure |
| 10–25 s | Walk slowly in a tight circle | Foot sliding, turn-in-place, joystick control |
| 25–40 s | Gradually progress from walking to sprinting | Speed blending, camera damping, stride synchronization |
| 40–50 s | Stop abruptly and reverse direction | Braking, pivot, body lean |
| 50–65 s | Jump repeatedly over a low fence | Jump responsiveness, takeoff and landing events |
| 65–80 s | Run through a narrow alley | Camera collision, obstruction recovery |
| 80–95 s | Jump from an elevated platform and glide | Wing silhouette, opening timing and ribbons |
| 95–105 s | Dash toward a wall, then parallel to it | Collision, trail discontinuities, camera safety |
| 105–115 s | Land and run alongside the partner | Remote animation, shared particle load |
| 115–120 s | Return to the tree together | Exposure, visual hierarchy, lingering effects |

Repeat the route with:

- [ ] Both characters active.
- [ ] Voice chat enabled.
- [ ] The text-chat keyboard opened and closed.
- [ ] A deliberately poor network connection.
- [ ] A landscape rotation and browser fullscreen transition.
- [ ] Backgrounding and restoring the browser.
- [ ] Reduced-motion mode enabled.
- [ ] Low-quality graphics mode enabled.
- [ ] A cold page load.
- [ ] A warmed-up device after continuous play.

**Exit condition:** The entire route remains enjoyable after sustained use, without stuck inputs, progressive memory growth, repeated shader hitches, lost camera control or significant deterioration in the ability to communicate.

---

## Phase I — Couple-specific finishing touches

**Priority: P2 — implement only after the core movement is excellent**

This is where *Giáng sinh của hai ta* can become more memorable than a conventional third-person web demo.

### I1. Paired walking sparkles

- [ ] Detect when both characters are walking or running in approximately the same direction.
- [ ] Require sustained proximity before activating the effect.
- [ ] Introduce a very faint shared trail of warm, golden stardust.
- [ ] Discontinue emission gracefully when the characters separate.
- [ ] Keep the effect within the existing particle pool.

Suggested tuning:

| Parameter | Starting value |
|---|---:|
| Activation distance | 1.8 m |
| Deactivation distance | 2.5 m |
| Required proximity | 800 ms |
| Minimum movement speed | 0.8 m/s |
| Minimum direction dot product | 0.6 |
| Emission | 3–5 particles/s total |
| Fade-in | 350 ms |
| Fade-out | 500 ms |
| Particle lifetime | 650–950 ms |

The different activation and deactivation distances provide hysteresis, preventing the shared effect from flickering when players hover around its boundary.

### I2. A special synchronized landing

When both characters land near one another after a glide:

- [ ] Check that their landing times are within approximately 300 ms.
- [ ] Check that their separation is below 2.5 m.
- [ ] Emit a single additional pair of small, matching star shapes.
- [ ] Allow the stars to drift upward over 700–900 ms.
- [ ] Play one quiet, harmonious two-note chime.
- [ ] Apply a cooldown of at least eight seconds.
- [ ] Do not interrupt walking or take control of either camera.

This is an optional original design suggestion, not a mechanic requiring additional physics or a cinematic sequence.

### I3. Shared idle beside the Christmas tree

When both players remain near the tree and stationary for a few seconds:

- [ ] Let the characters subtly turn their heads toward one another.
- [ ] Transition into a relaxed idle after approximately 3–5 seconds.
- [ ] Add a small visible breath effect appropriate to the winter setting.
- [ ] Allow one or two nearby golden snowflakes to drift past them.
- [ ] Restore ordinary movement immediately when either player moves.
- [ ] Avoid automatically rotating or dramatically zooming the camera.

A particularly attractive detail would be for each character's individual sparkle color to mix into a shared warm-gold color while standing together.

### I4. A screenshot-friendly moment

- [ ] Provide a simple option to hide the HUD.
- [ ] Hide joystick and action controls after a short period of inactivity in photo mode.
- [ ] Preserve camera rotation and zoom controls.
- [ ] Keep particle density low around faces.
- [ ] Ensure both characters remain legible against the glowing tree.
- [ ] Avoid displaying debug labels, connection diagnostics or cooldown indicators in the composition.

**Exit condition:** The couple can naturally create a beautiful moment together without the application forcing a cutscene or interrupting their conversation.

---

# Final implementation priorities

If development time becomes constrained, use the following order.

| Rank | Feature | Priority | Perceived contribution |
|---:|---|---|---|
| 1 | Responsive movement and reliable two-thumb input | P0 | Very high |
| 2 | Speed-matched locomotion blending | P0 | Very high |
| 3 | Comfortable collision-aware third-person camera | P0 | Very high |
| 4 | Responsive jump and satisfying landing | P0 | Very high |
| 5 | Smooth remote-character movement | P0 | Very high |
| 6 | Reliable wing deployment and controllable glide | P0 | Very high |
| 7 | Sustained mobile performance | P0 | Very high |
| 8 | Correctly timed snow footsteps and footprints | P1 | High |
| 9 | Soft wing animation and tapered trails | P1 | High |
| 10 | Start/stop poses, turning and lean | P1 | High |
| 11 | Movement-synchronized sound effects | P1 | High |
| 12 | Restrained magical sparkle trails | P1 | High |
| 13 | Dash effects and responsive cooldown UI | P1 | Medium–high |
| 14 | Foot IK on uneven terrain | P1 | Medium–high |
| 15 | Subtle camera impulses and FOV changes | P1 | Medium |
| 16 | Shared sparkle effects | P2 | High emotional value |
| 17 | Special paired landing | P2 | High emotional value |
| 18 | Partner-aware idle and photo mode | P2 | High emotional value |
| 19 | Additional secondary particle layers | P2 | Low–medium |
| 20 | Elaborate procedural animation systems | P3 | Low relative to implementation cost |

## Minimum polished release

If only a limited set of finishing features can be delivered, I would ship this combination:

1. Smooth, responsive joystick locomotion with synchronized idle/walk/run/sprint animation.
2. A stable third-person camera with collision handling and gentle positional damping.
3. A satisfying jump, reliable glide and beautiful wing-opening animation.
4. Snow compression at each planted foot and a short trail of fading footprints.
5. A few warm sparkles during running, with slightly stronger trails while airborne.
6. A small, synchronized snow burst when landing.
7. Consistent remote-character interpolation and movement effects.
8. A stable frame rate with voice chat enabled.
9. One subtle effect that appears only when the two characters are together.

That combination will contribute more to the experience than substantially increasing the particle count, adding stronger bloom or introducing complex camera cinematics.

---

# Closing recommendation

The defining feeling of **Giáng sinh của hai ta** should be that the village gently responds to the couple's presence.

Walking leaves little impressions in fresh snow. Running releases a few points of golden light. Jumping feels immediate and weighty. Opening the wings produces a moment of lightness, followed by a quiet glide across illuminated roofs. Landing returns the characters softly to the snow. When they come together, their individual trails briefly become one.

The movement should be enjoyable even with all particles disabled. The magic should make that already enjoyable movement feel personal.

**The best final test is whether the couple wants to keep walking around the village together after they have already seen everything.**

## Cited URLs

