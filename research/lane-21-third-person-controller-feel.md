# Lane 21: third person controller feel

> model gpt-6.3-astra xhigh · 60 web searches · 793s · attempt 1

# Giáng sinh của hai ta — Third-person controller feel

**Research lane 21/10 · December 17, 2026**  
**Target:** Three.js r187 · WebGL2 · TypeScript · Vite · Two-player HTTPS/WSS web game · Landscape phones

## Executive recommendation

Build a **responsive, forgiving, camera-relative controller with gentle visual weight**. It should feel like exploring an anime action RPG, but without the demands of combat, stamina management or difficult platforming.

The most important experience is not sprinting across the map. It is being able to **walk alongside your partner, stop precisely beneath the Christmas tree, turn around naturally, and comfortably look at each other**.

I would ship the following defaults:

- Floating left joystick, approximately **50 CSS px travel radius**, with a **12% radial dead zone**.
- Smooth analog walk-to-run transition, with a stable walking band and optional automatic sprint.
- Walk **1.5 m/s**, run **4.2 m/s**, sprint **5.5 m/s**.
- Reach full running speed in **150 ms**; stop in **100 ms**.
- Character rotation up to **900°/s**, with an accelerated reversal and a short pivot animation.
- Jump height **1.05 m**, **300 ms** to apex, **100 ms** coyote time and **120 ms** jump buffering.
- Camera approximately **3.8 m** behind the character, **50° vertical FOV**, with fingertip-controlled rotation and gentle positional smoothing.
- Immediate camera collision pull-in; smooth recovery when the obstruction clears.
- Automatic camera recentring **off by default**; optional assistance after 1.5 seconds.
- Immediate local movement, independent of WebSocket latency.
- A dedicated **Đi dạo — Stroll together** toggle that limits both characters to the same comfortable walking speed.

These are **recommended project tuning values**, not a claim that any commercial reference game uses these exact parameters. The research below distinguishes published measurements, source-code constants and proposed settings.

---

# 1. Research findings

## 1.1 What can actually be established about the reference games?

| Reference | Published or measured evidence | What to adopt |
|---|---|---|
| **Genshin Impact** | A community experiment recorded at 30 FPS measured 25 m in 678 frames walking, approximately **1.11 m/s**, and 24 m in 160 frames running, **4.50 m/s**. It did not measure sprinting or every body type. | Distinct slow exploration and fast traversal speeds. |
| **Genshin Impact — mobile joystick** | A November–December 2025 academic study matched its virtual joystick's outer diameter on an iPhone 12 to **20.2 mm**. | A generously sized visible ring rather than a tiny analog control. |
| **Honkai: Star Rail** | A May 26, 2023 community test found equal running speeds across differently sized models on the same route. Players also reported a mobile sprint button that maintained sprint until stopping. | Identical travel speeds for the couple, with different animation cadence where necessary. |
| **Tower of Fantasy** | Mobile gameplay documentation from August 2022 demonstrates automatic versus manual sprint settings. Players reported problems with button sizing and joystick positioning. | Configurable sprint behavior and adjustable touch layout. |
| **Zelda: Breath of the Wild** | Community instrumentation of the game in 2026 reported approximately **5.49–5.57 m/s** normal full-stick traversal, **8.0–8.2 m/s** sprinting and **0.68 m** normal jump height. These are measurements of a community runtime, not official Nintendo specifications. | Predictable momentum, readable jumping, gentle exploration pacing rather than combat-speed movement. |

**Sources:** [Genshin walking/running experiment — HoYoLAB](https://www.hoyolab.com/article/8700739), [OZCHI 2025 research paper](https://www.iplab.cs.tsukuba.ac.jp/paper/international/shirane_OZCHI25.pdf), [HSR run-speed experiment](https://www.reddit.com/r/HonkaiStarRail/comments/13srje6/), [HSR mobile controls](https://www.reddit.com/r/HonkaiStarRail/comments/13man3s/), [Tower of Fantasy sprint setting](https://www.youtube.com/watch?v=0obRfCA0kl8), [BOTW community measurements](https://github.com/Ctrl-Arnav/BreathWindRecomp/blob/main/docs/SAVAGE-WIND.md). ([hoyolab.com](https://www.hoyolab.com/article/8700739?utm_source=openai))

An additional useful finding: KeqingMains' Genshin testing found that dash displacement depends on where the character is in the dash animation when leaving a cliff. Its 120 FPS testing also identified an approximately **0.8-second** consecutive-dash cooldown trigger. This illustrates that polished action games may couple movement and animation more intricately than a constant-speed controller. It does **not** imply this project needs a dash cooldown. ([library.keqingmains.com](https://library.keqingmains.com/evidence/general-mechanics/movement-and-physics))

### Evidence limitations

I could not substantiate exact production values for the four reference games' touchscreen dead zones, normalized walk thresholds, angular acceleration, camera damping constants, collision recovery times, coyote times or sprint FOV changes.

For those parameters, the strongest available references are published developer implementations, open-source game controllers and academic touch-interface research. I would not present guessed numbers as reverse-engineered Genshin settings.

---

## 1.2 Floating joystick: size, placement and responsiveness

### The strongest recent guidance

Apple's [Game Controls Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/game-controls), updated June 9, 2025, recommend:

- Movement on the left and camera control on the right.
- A joystick appearing where the thumb touches.
- Direct touch panning rather than a second virtual joystick for the camera.
- Large input regions and frequently used controls at least **44 × 44 pt**.
- Visible feedback that extends beyond the user's obscuring finger.

Android recommends interactive areas of at least **48 × 48 dp**. These are platform-native units, not universal CSS-pixel conversions, but they provide useful sizing references. ([developer.apple.com](https://developer.apple.com/design/human-interface-guidelines/game-controls?utm_source=openai))

Even more directly, Apple's **WWDC 2026** presentation [Make your game great with touch](https://developer.apple.com/videos/play/wwdc2026/358/) provides an example using:

- The entire left half for movement detection.
- The entire right half for relative camera gestures.
- A sprint magnitude threshold of **0.8**.
- A speed modifier of **1.3×**.
- A glowing joystick halo during sprint.

See particularly **15:34, 16:39, 17:36 and 21:52**. This is an unusually relevant first-party implementation example for this project. ([developer.apple.com](https://developer.apple.com/videos/play/wwdc2026/358/))

### Measured joystick dimensions

The 2025 OZCHI paper by Shirane et al., *Preliminary Study on the Effects of On-Screen Tactile Feedback on Virtual Joystick Interaction*, used an iPhone 12 and reproduced Genshin's **20.2 mm outer joystick diameter**. The study involved 12 participants and physical tactile overlays, so its improvements should not be misrepresented as evidence for ordinary phone vibration. ([iplab.cs.tsukuba.ac.jp](https://www.iplab.cs.tsukuba.ac.jp/paper/international/shirane_OZCHI25.pdf#page=7))

At the iPhone 12's published 460 PPI, assuming a normal 3× CSS-to-display-pixel ratio:

```text
20.2 mm × 460 / 25.4 / 3 ≈ 122 CSS px diameter
```

That gives an excellent starting point: **120–124 CSS px visual diameter**, with a slightly smaller effective thumb travel radius. Do not treat that conversion as universal across devices. ([support.apple.com](https://support.apple.com/en-us/111876?utm_source=openai))

A separate Chinese CHI 2021 study measured joystick interaction regions with 95% coverage diameters of **15.61 mm for initial touches** and **30.02 mm for movement**. Its measured center was approximately 15–16 mm from the left and 14–15 mm from the bottom. These are interaction distributions, not required visual joystick dimensions. ([zenghp.org](https://www.zenghp.org/research/mobilegameui/paper.pdf#page=11))

### Dead-zone precedents

| Implementation | Published values | Interpretation |
|---|---:|---|
| [NippleJS](https://github.com/yoannmoinet/nipplejs) | 100 px outer diameter; 0.1 directional-event threshold | Useful browser joystick reference; the threshold is not automatically an analog dead-zone remap. |
| [Unity Input System 1.17](https://docs.unity3d.com/Packages/com.unity.inputsystem@1.17/api/UnityEngine.InputSystem.InputSettings.html) | 0.125 inner; 0.925 outer | Remaps the remaining analog range to 0–1; primarily a physical-stick precedent. |
| [Roblox archived DynamicThumbstick](https://github.com/Roblox/Core-Scripts/blob/master/PlayerScripts/StarterPlayerScripts_NewStructure/RobloxPlayerScript/ControlScript/DynamicThumbstick.lua) | 2-unit dead radius; 20-unit full-speed radius, doubled on large screens | Effective 10% dead-zone ratio in this historical mobile implementation. |

([github.com](https://github.com/yoannmoinet/nipplejs/blob/master/README.md?utm_source=openai))

**Recommendation:** use **0.12 inner / 0.96 outer** radial dead zones, then normalize the remaining range. Never apply separate independent dead zones to X and Y; this makes diagonal movement unnecessarily inconsistent.

### Floating versus following

There are two different behaviors:

1. **Floating origin:** the joystick spawns under the thumb on touch-down.
2. **Following origin:** its base moves when the thumb pushes farther than the maximum radius.

Implement both. Moving the base by just the excess travel keeps directional changes responsive even after a long drag.

Alexis Denancé's [GDC 2026 mobile-porting case study](https://www.gdcvault.com/play/1035691/UX-Mobile-Porting-Challenges-in), March 9–13, distinguishes dynamic and pulling behavior and documents the importance of reducing simultaneous thumb requirements, increasing feedback visibility and offering layout customization. ([media.gdcvault.com](https://media.gdcvault.com/gdc2026/Slides/GDC_POPTLC_UX%2BMOBILE%2BPORTING%2BCHALLENGES_PDFVERSION.pdf#page=2))

---

## 1.3 Walking, running, acceleration and turning

### Published implementation reference points

Epic's Unreal multiplayer character example specifies:

- Rotation rate: **500°/s**.
- Maximum ground movement speed: **500 cm/s**.
- Braking deceleration: **2,000 cm/s²**.
- Jump vertical velocity: **700 cm/s**.
- Air control: **0.35**.
- Camera spring arm: **400 cm**.

These are sample configuration values, not universal Unreal Engine defaults. Ground friction also contributes to actual braking behavior. ([dev.epicgames.com](https://dev.epicgames.com/documentation/unreal-engine/multiplayer-programming-quick-start-for-unreal-engine?lang=ja))

A particularly useful source is the actual controller from [Celeste 64](https://github.com/ExOK/Celeste64/blob/main/Source/Actors/Player.cs), an open-source, third-person 3D platformer from the original Celeste developers.

| Celeste 64 source constant | Value | Derived interpretation |
|---|---:|---|
| Maximum speed | 64 game units/s | Game-specific units |
| Ground acceleration | 500 units/s² | Approximately 128 ms from zero to maximum under the basic acceleration rule |
| Ground friction | 800 units/s² | Approximately 80 ms to stop from maximum |
| Normal directional rotation | 1.5 turns/s | 540°/s |
| Above-maximum rotation | 0.6 turns/s | 216°/s |
| Visual character rotation | 2 turns/s | 720°/s |
| Skid threshold | Dot product ≤ −0.7 | Direction change approximately 134.4° or greater |
| Analog speed range | 0.40–0.92 input | Maps to 30–100% speed when moving |

The crucial detail is that **target direction, actual velocity and visual facing are not the same quantity**. This allows movement to react quickly while the character still appears to have weight. ([raw.githubusercontent.com](https://raw.githubusercontent.com/ExOK/Celeste64/main/Source/Actors/Player.cs))

### Recommended movement architecture

```text
Touch position
    ↓
Radial dead-zone remapping
    ↓
Desired direction + desired speed
    ↓
Camera-relative world velocity
    ↓
Acceleration / braking / pivot logic
    ↓
Collision-resolved character position
    ↓
Visual facing + animation selection + footsteps
```

Do not drive gameplay position solely from animation root motion. For a small browser game, it is substantially easier to tune movement responsiveness with a code-driven capsule and in-place animations.

Daniel Holden's January 7, 2026 [New Movement Model](https://theorangeduck.com/page/new-movement-model) describes the design work behind Unreal Engine 5.7's Smooth Walking Mode. It starts from separate acceleration and deceleration parameters and builds toward more expressive movement profiles. His February 15, 2026 [Fitting Code Driven Displacement Revisited](https://theorangeduck.com/page/fitting-code-driven-displacement-revisited) explores matching movement by measurable start/stop times and distances. ([theorangeduck.com](https://theorangeduck.com/page/new-movement-model))

### Why this matters for the Christmas village

The proposed run speed and braking rate yield:

```text
Time to reach full run = 4.2 / 28 = 0.150 seconds

Time to stop           = 4.2 / 42 = 0.100 seconds

Ideal stopping distance = 4.2² / (2 × 42) = 0.21 metres
```

A 21 cm stopping distance is enough to show weight without making the player slide past a gift, bench or partner.

Use **faster braking than acceleration**. Snow should look soft, but movement should not feel like ice unless the player deliberately enters an ice-skating area.

---

## 1.4 Animation: starts, stops, pivots and turning in place

### Recommended developer references

**David Rosen — GDC 2014, [An Indie Approach to Procedural Animation](https://media.gdcvault.com/GDC2014/Presentations/Rosen_David_Animation_Bootcamp_An.pdf).**

Using *Overgrowth*, Rosen demonstrates responsive physics-driven movement augmented by acceleration tilt, synchronized gait blending, impact compression, procedural adjustments and interruptible transitions. These techniques transfer well to stylized anime characters. ([media.gdcvault.com](https://media.gdcvault.com/GDC2014/Presentations/Rosen_David_Animation_Bootcamp_An.pdf#page=2))

**Epic — [Animation in Lyra](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-in-lyra-sample-game-in-unreal-engine).**

Lyra combines distance matching, stride warping, directional starts and root-yaw offsets to preserve foot contact while maintaining gameplay responsiveness. ([dev.epicgames.com](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-in-lyra-sample-game-in-unreal-engine?utm_source=openai))

**Epic — [Game Animation Sample](https://dev.epicgames.com/documentation/en-us/unreal-engine/game-animation-sample-project-in-unreal-engine).**

Its example uses a greater-than-**50°** root-to-character discrepancy for turn-in-place while aiming. It also deliberately prevents the second half of a pivot being misclassified as an ordinary start. ([dev.epicgames.com](https://dev.epicgames.com/documentation/en-us/unreal-engine/game-animation-sample-project-in-unreal-engine))

**Celeste 64** provides useful concrete blend durations: **200 ms idle-to-run**, **125 ms run-to-skid**, and **50 ms idle-to-dash**. These are blend durations, not input lockouts. ([raw.githubusercontent.com](https://raw.githubusercontent.com/ExOK/Celeste64/main/Source/Actors/Player.cs))

### Recommended animation state machine

```text
              Idle / IdleVariation
                 ↙           ↘
         TurnInPlace        Start
                ↓             ↓
               Idle ← Stop ← Walk ↔ Run ↔ Sprint
                              ↓      ↕
                              │    Pivot
                              ↓
                      Jump → Fall → Land
                              ↓
                     Idle / Walk / Run
```

| Transition | Proposed blend | Behavior |
|---|---:|---|
| Idle → walk | 100–140 ms | Begin displacement immediately. |
| Idle → run | 80–120 ms | Lean forward; no anticipation lock. |
| Walk ↔ run | 140–200 ms | Preserve left/right foot phase. |
| Run → stop | 100–160 ms | Choose the planted-foot variant| 80–120 ms | Reaccelerate in the new direction. |
| Ground → jump | 40–70 ms | Vertical impulse on accepted input. |
| Jump → falling | 80–120 ms | Switch around the apex. |
| Landing → locomotion | 80–130 ms | No forced recovery delay. |
| Idle → turn-in-place | 80–120 ms | Only when character-facing changes are requested. |

### Essential animation set

**Minimum viable:**

- Idle
- Walk
- Run
- Jump start
- Falling/airborne
- Landing

**High-value polish:**

- Walk start and run start
- Stop left foot and stop right foot
- 90° left/right turns
- 180° pivot left/right
- Sprint
- Relaxed idle variation
- Look-at-partner idle

If resources are limited, prioritize **start, stop and pivot animations before additional idle variations**.

### Turning rules

- While moving, rotate the character toward the desired travel direction.
- For turns below 45°, use normal rotation and lean.
- For 45–135°, increase turning responsiveness.
- For reversals above 135° while running, play the pivot.
- When stationary, orbiting the camera should **not** rotate the character automatically.
- If the player explicitly requests facing the partner or an interactive object, use turn-in-place when the yaw difference exceeds 55–65°.

The last point is especially important here: the player must be able to rotate the camera around their own character and see their face.

### Small procedural touches

Recommended additions requiring little animation content:

- Forward torso lean: up to **5°** during acceleration.
- Side lean: up to **7°** on sharp turns.
- Landing compression: approximately **3–5 cm** for 100–160 ms.
- Head and upper-body partner tracking limited to approximately **25°**.
- Snow puffs and footsteps synchronized to foot contacts.

Apply these to the visual model or bones, never to the gameplay collision capsule or camera.

---

## 1.5 Jump feel: coyote time, buffering and trajectory

Kyle Pittman's [Math for Game Programmers: Building a Better Jump — GDC 2016](https://www.gdcvault.com/play/1023148/Math-for-Game-Programmers-Building) is the most useful foundational reference. It recommends designing around desired jump height and travel characteristics rather than blindly copying real-world gravity. ([gdcvault.com](https://www.gdcvault.com/play/1023148/Math-for-Game-Programmers-Building))

### Verified examples

| Game or controller | Coyote time | Jump buffer |
|---|---:|---:|
| Original Celeste public player source | 100 ms | Not established from this source |
| Celeste 64 public source | 120 ms | 100 ms |
| Tarodev Ultimate 2D Controller | 150 ms | 200 ms |
| **Recommended Christmas village** | **100 ms** | **120 ms** |

For Celeste 64, the input buffer was verified separately in its controls configuration and underlying Foster input framework, rather than inferred from its jump-hold timer. ([github.com](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs))

### Recommended trajectory

Use metres and seconds, with positive Y upward:

```text
Desired height H = 1.05 m
Time to apex T   = 0.30 s

Gravity magnitude = 2H / T² = 23.333 m/s²
Initial velocity  = 2H / T  = 7.0 m/s

Total flight time, equal ground height = 0.60 s
```

Approximate horizontal travel without steering or collision:

| Movement | Horizontal jump distance |
|---|---:|
| Walking at 1.5 m/s | 0.90 m |
| Running at 4.2 m/s | 2.52 m |
| Sprinting at 5.5 m/s | 3.30 m |

For casual exploration, use a **consistent tap jump**. Variable-height jumping can be added later, but requiring a long press to obtain full height is unnecessary friction for this experience.

Coyote time and jump buffering solve opposite problems:

- **Coyote time:** the player presses slightly *after* leaving a ledge.
- **Jump buffering:** the player presses slightly *before* landing.

Both should use time, not rendered-frame counts.

---

## 1.6 Third-person camera: the most important part of the experience

John Nesky's [50 Camera Mistakes — GDC 2014](https://www.gdcvault.com/play/1020460/) discusses failures involving player orientation, distance perception, line of sight and simulation sickness. His experience designing Journey's camera is particularly relevant to a peaceful, visually driven multiplayer experience. ([gdcvault.com](https://www.gdcvault.com/play/1020460/))

### Published camera implementation values

Unity Cinemachine 3.1.8's documentation was generated November 23, 2026. Its current public implementation provides the following reference settings:

| Cinemachine setting | Source value |
|---|---:|
| Third-person X/Y/Z damping | 0.1 / 0.5 / 0.3 |
| Camera distance | 2.0 units |
| Camera collision radius | 0.2 units |
| Damping into collision | 0 |
| Damping from collision | 0.5 |
| Recentering wait | 1 second |
| Recentering duration | 2 seconds |

Obstacle avoidance and recentring must be enabled separately. Cinemachine damping parameters are **not numerically interchangeable with exponential half-lives**.

Sources: [Third Person Follow documentation](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineThirdPersonFollow.html), [ThirdPersonFollow source](https://github.com/Unity-Technologies/com.unity.cinemachine/blob/main/com.unity.cinemachine/Runtime/Components/CinemachineThirdPersonFollow.cs), [InputAxis source](https://github.com/Unity-Technologies/com.unity.cinemachine/blob/main/com.unity.cinemachine/Runtime/Core/InputAxis.cs). ([docs.unity3d.com](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineThirdPersonFollow.html))

Celeste 64 provides an additional working example: its camera position interpolation uses `1 - 0.01^dt`, equivalent to approximately **150.5 ms exponential half-life**. Its vertical camera-origin damping uses `1 - 0.001^dt`, approximately **100.3 ms half-life**, with a vertical movement allowance when jumping. ([raw.githubusercontent.com](https://raw.githubusercontent.com/ExOK/Celeste64/main/Source/Actors/Player.cs))

### A. Camera follow

Use independent smoothing for:

- Character position in X/Z.
- Vertical movement in Y.
- Collision recovery distance.
- Optional automatic yaw alignment.
- FOV changes.

**Do not smooth manual finger rotation through the same slow follow filter.** Manual panning must feel attached to the finger. Apple's WWDC 2026 example explicitly uses relative touch input to avoid joystick-like overrotation. ([developer.apple.com](https://developer.apple.com/videos/play/wwdc2026/358/))

Recommended project starting values:

- Horizontal follow half-life: **50 ms**.
- Vertical follow half-life: **95 ms**.
- Jump vertical allowance: **0.40–0.50 m**.
- Maximum horizontal follow displacement: **0.35 m**.
- Camera target height: **1.18 m** above the feet for a roughly 1.65–1.80 m avatar.

Do not attach the camera target directly to the animated head. That would introduce walking bob, landing oscillation and idle movement into the camera.

### B. Camera rotation and sensitivity

For a typical 390 CSS px landscape viewport height:

```text
Horizontal movement:  approximately 0.42° per CSS px
Vertical movement:    approximately 0.26° per CSS px
```

This results in a 90° horizontal turn after approximately 214 px of thumb travel.

Scale using the viewport's short dimension, not render resolution. Provide separate horizontal and vertical sensitivity sliders.

A finger displacement is already an integrated movement measurement. **Never multiply swipe displacement by `deltaTime`.** Doing so produces inconsistent camera rotation across refresh rates.

### C. Automatic recentring

For this game, automatic recentring should be optional.

The player may deliberately be looking sideways at their partner, upward at the tree or backward at the village. A constantly self-correcting camera fights all three activities.

If enabled:

1. Wait at least **1.5 seconds** after the last camera touch ends.
2. Require sustained movement above **2.2 m/s**.
3. Require a reasonably stable forward travel direction.
4. Do not activate while stationary, jumping, walking backward, chatting or in photo mode.
5. Ignore yaw errors under **12°**.
6. Rotate at no more than **70°/s**.
7. Stop immediately when the player touches the camera region.
8. Do not reset pitch automatically.

Avoid continuously steering the camera toward a direction recalculated from the newly rotated camera itself. That feedback loop can cause unwanted circular running. Capture the intended world heading when assistance engages.

[Catlike Coding's Orbit Camera tutorial](https://catlikecoding.com/unity/tutorials/movement/orbit-camera/) similarly implements a manual-input grace period, a five-second example delay and a 45° alignment smoothing range. [Xbox Accessibility Guideline 117](https://learn.microsoft.com/en-my/gaming/accessibility/xbox-accessibility-guidelines/117) recommends adjustable camera sensitivity and the ability to disable automatic movement. ([catlikecoding.com](https://catlikecoding.com/unity/tutorials/movement/orbit-camera/))

### D. Camera collision

A single center ray is not sufficient. It can miss a roof edge, pillar corner or wall that intersects the camera near plane.

Godot's [SpringArm3D documentation](https://docs.godotengine.org/en/4.6/tutorials/3d/spring_arm.html) explicitly describes near-plane shape sweeping and identifies a sphere as a useful alternative. Unity's third-person follower similarly supports a camera collision radius. ([docs.godotengine.org](https://docs.godotengine.org/en/stable/tutorials/3d/spring_arm.html))

Use:

- **Sphere sweep radius:** 0.20 m.
- **Additional clearance:** 0.04 m.
- **Pull-in:** immediate when necessary to prevent penetration.
- **Recovery:** 100–140 ms exponential half-life.
- **Recovery delay:** 50–80 ms to suppress repeated corner flicker.

Collision priorities for this village:

| Object | Camera behavior |
|---|---|
| House, walls, roofs | Solid camera blocker |
| Main Christmas tree trunk | Solid camera blocker |
| Dense tree foliage | Prefer localized fade/dither if obstructing |
| Fairy lights, snowflakes, particles | Ignore |
| Thin decorations, garlands | Ignore or fade |
| Other player | Never push the camera inward merely because the partner walks behind it |
| Local avatar | Fade progressively when extremely close |

Keep a separate simplified camera-collision layer. Do not sphere-test thousands of tiny Christmas decorations every frame.

### E. FOV and sprint effects

Three.js specifies `PerspectiveCamera.fov` as the **vertical** field of view in degrees. Its default is 50°. ([threejs.org](https://threejs.org/docs/pages/PerspectiveCamera.html))

Celeste 64's source uses a base FOV of **45°**, with a speed-dependent multiplier up to **1.2**, equivalent to a maximum of **54°**. Its maximum effect is associated with movement above ordinary running speed. ([raw.githubusercontent.com](https://raw.githubusercontent.com/ExOK/Celeste64/main/Source/Graphics/Camera.cs))

For this project, use a smaller change:

| State | Vertical FOV |
|---|---:|
| Idle | 50° |
| Walk | 50° |
| Run | 50° |
| Sprint | 54° |
| Reduced-motion mode | Fixed 50° |

Use approximately 80 ms half-life entering sprint FOV and 130 ms leaving it.

Do not add camera shake, head bob, chromatic aberration, speed lines or motion blur by default. The glowing tree and falling snow already provide strong movement cues.

---

## 1.7 Input latency, frame pacing and browser constraints

### What the research says

The CHI 2015 paper [How Much Faster is Fast Enough?](https://www.tactuallabs.com/papers/howMuchFasterIsFastEnoughCHI15.pdf) measured mean latency discrimination thresholds of approximately **11 ms for direct dragging** and **69 ms for direct tapping**, under its experimental conditions. These are perceptual study results, not universal game latency limits. ([tactuallabs.com](https://www.tactuallabs.com/papers/howMuchFasterIsFastEnoughCHI15.pdf#page=5))

A 2024 game-oriented touchscreen study reported average click latencies of **94–162 ms** and slide latencies of **116–187 ms** across its tested mobile devices and scenarios. This illustrates why device measurements matter more than advertised touchscreen sampling rates. ([ieeexplore.ieee.org](https://ieeexplore.ieee.org/document/10596790/))

Google's Android game performance guidance, updated October 23, 2026, identifies GPU queue saturation and inconsistent frame delivery as important causes of touch-to-display delay. ([developer.android.com](https://developer.android.com/games/optimize))

### Proposed latency budgets

These are project acceptance targets, not promises about all phone hardware.

| Metric | Preferred 60 FPS mode | 30 FPS fallback |
|---|---:|---:|
| Frame interval | 16.67 ms | 33.33 ms |
| Input handler execution, p95 | <1 ms | <1 ms |
| Handler to simulation consumption, p95 | ≤20 ms | ≤36 ms |
| Touch to visible response, median | ≤70 ms | ≤100 ms |
| Touch to visible response, p95 | ≤100 ms | ≤150 ms |
| Intentional network wait for local movement | 0 ms | 0 ms |

If the GPU cannot sustain the budget, reduce bloom resolution, shadow quality, decorative particles and render resolution **before reducing input responsiveness**.

### Browser targets as of December 17, 2026

| Browser | Verified release | Relevant behavior |
|---|---|---|
| Chrome Android | **159.0.8154.107**, December 15, 2026 | Primary Android target. Fullscreen and vibration available subject to browser/device restrictions. |
| Chrome Android early stable | **160.0.8195.60**, December 16, 2026 | Limited rollout; include in regression testing when available. |
| Safari iPhone | **27.3**, December 14, 2026 | Primary iPhone target. Do not depend on arbitrary-element fullscreen or the Vibration API. |
| Safari iPhone compatibility target | **26.6**, July 27, 2026 | Test older iPhones and Home Screen web-app behavior. |
| Firefox Android | **162.0**, December 8, 2026 | Secondary target; vibration can return success without producing physical vibration. |

Sources: [Chrome December release announcements](https://chromereleases.googleblog.com/2026/12/), [Safari release notes](https://developer.apple.com/documentation/safari-release-notes), [Firefox Android 162](https://www.firefox.com/en-US/firefox/android/162.0/releasenotes/), [MDN browser compatibility data](https://github.com/mdn/browser-compat-data/blob/main/api/Navigator.json). ([chromereleases.googleblog.com](https://chromereleases.googleblog.com/2026/12/))

Three.js [r187](https://github.com/mrdoob/three.js/releases/tag/r187) was released October 30, 2026. The WebGL renderer requires WebGL2. ([github.com](https://github.com/mrdoob/three.js/releases/tag/r187))

### Important: iPhone fullscreen limitation

An ordinary iPhone Safari tab cannot be assumed to support `requestFullscreen()` on a game canvas or wrapper. MDN's compatibility data continues to distinguish iPad support from iPhone, and the relevant WebKit issue remained active in 2026. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Element.json))

Implement two paths:

- **Android:** request fullscreen on the game wrapper following a deliberate tap, then attempt landscape orientation lock.
- **iPhone:** offer **Share → Add to Home Screen → Open as Web App** for the most immersive available experience. Support regular Safari play as well.

Starting with Safari 26, websites added to the Home Screen open as web apps by default unless the user opts out. Orientation locking remains a limited-availability enhancement. ([webkit.org](https://webkit.org/blog/17333/))

---

## 1.8 Haptics

Android's actuator guidance describes **10–20 ms** as a typical duration for a crisp click sensation, but also cautions that simple one-shot vibrations can ring longer or feel unpleasant on different hardware. Browser vibration cannot reproduce the full native haptics API. ([developer.android.com](https://developer.android.com/develop/ui/views/haptics/actuators?authuser=31))

Recommended optional feedback:

| Event | Requested vibration | Additional feedback |
|---|---:|---|
| Accepted jump | 12 ms | Button halo and takeoff sound |
| Hard landing | 18 ms | Snow puff and compression |
| Ordinary landing | None | Soft snow sound |
| Picking up a gift | 15 ms | Sparkle and gentle chime |
| Walk/run transition | None | Joystick ring changes |
| Every footstep | None | Audio only |

Use vibration sparingly and allow it to be disabled. Avoid vibrating continuously while the microphone is active.

`navigator.vibrate()` requires sticky user activation. Safari does not implement it, and Firefox Android disables actual vibration despite potentially returning `true`. Every event must therefore have a non-haptic feedback path. ([raw.githubusercontent.com](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Navigator.json))

---

# 2. Tunable parameter table

The following is the recommended **version 1.0 tuning profile** for the village. All distances assume **1 Three.js world unit = 1 metre**.

## 2.1 Touch input

| Parameter | Default | Tuning range |
|---|---:|---:|
| Joystick activation region | Left 50% | 40–55% |
| Joystick travel radius | 50 CSS px | 44–60 px |
| Visible joystick diameter | 120 CSS px | 104–144 px |
| Thumb knob diameter | 46 CSS px | 40–56 px |
| Inner radial dead zone | 0.12 | 0.08–0.16 |
| Outer saturation | 0.96 | 0.90–1.00 |
| Walk plateau begins | 0.28 | 0.22–0.35 |
| Walk-to-run blend begins | 0.42 | 0.35–0.50 |
| Walk-to-run blend ends | 0.68 | 0.60–0.76 |
| Run state enter | 0.55 | 0.48–0.62 |
| Run state exit | 0.43 | 0.35–0.50 |
| Sprint enter | 0.88 | 0.80–0.95 |
| Sprint exit | 0.74 | 0.65–0.82 |
| Sprint confirmation | 180 ms | 100–300 ms |
| Jump button hit area | 68 CSS px | 56–80 px |
| Secondary button hit area | 52 CSS px | 48–64 px |
| Button separation | 12 CSS px | 8–20 px |
| Joystick visual fade-out | 140 ms | 80–220 ms |

All movement thresholds after the dead-zone rows refer to **remapped magnitude**, not raw thumb displacement.

## 2.2 Character movement

| Parameter | Default | Tuning range |
|---|---:|---:|
| Walk speed | 1.50 m/s | 1.15–1.80 |
| Run speed | 4.20 m/s | 3.8–4.8 |
| Sprint speed | 5.50 m/s | 5.0–6.3 |
| Ground acceleration | 28 m/s² | 22–36 |
| Ground braking | 42 m/s² | 32–55 |
| Reversal acceleration | 56 m/s² | 42–70 |
| Air steering acceleration | 12 m/s² | 8–18 |
| Air braking | 3 m/s² | 1–6 |
| Walk turn rate | 720°/s | 540–900 |
| Run turn rate | 900°/s | 720–1080 |
| Pivot turn rate | 1080°/s | 900–1440 |
| Pivot threshold | 135° | 120–150° |
| Minimum pivot speed | 2.8 m/s | 2.2–3.5 |
| Turn-in-place threshold | 60° | 45–80° |
| Capsule radius | 0.30 m | 0.26–0.35 |
| Capsule total height | 1.70 m | Match character |
| Step-up height | 0.25 m | 0.18–0.32 |
| Ground snap distance | 0.12 m | 0.06–0.18 |
| Maximum walkable slope | 45° | 38–50° |
| Simulation timestep | 1/60 s | Fixed |

## 2.3 Jump

| Parameter | Default | Tuning range |
|---|---:|---:|
| Jump height | 1.05 m | 0.85–1.25 |
| Time to apex | 0.30 s | 0.26–0.36 |
| Jump velocity | 7.0 m/s | Derived |
| Gravity magnitude | 23.33 m/s² | Derived |
| Falling gravity multiplier | 1.0 | 1.0–1.25 |
| Coyote time | 100 ms | 80–140 ms |
| Jump buffer | 120 ms | 80–160 ms |
| Maximum fall speed | 22 m/s | 18–30 |
| Ground snap suppression after jump | 100 ms | 70–150 ms |
| Landing animation lock | 0 ms | Keep at zero |

## 2.4 Camera

| Parameter | Default | Tuning range |
|---|---:|---:|
| Camera distance | 3.80 m | 3.0–5.2 |
| Target height | 1.18 m | 1.05–1.40 |
| Shoulder offset | 0 m | 0–0.25 |
| Starting elevation | 12° | 8–18° |
| Minimum elevation | −22° | −15 to −35° |
| Maximum elevation | 55° | 45–65° |
| Yaw sensitivity at 390 px height | 0.42°/px | 0.25–0.65 |
| Pitch sensitivity at 390 px height | 0.26°/px | 0.15–0.40 |
| Manual rotation smoothing | 0 ms | 0–20 ms |
| Horizontal follow half-life | 50 ms | 30–85 ms |
| Vertical follow half-life | 95 ms | 65–150 ms |
| Maximum horizontal lag | 0.35 m | 0.20–0.50 |
| Jump vertical allowance | 0.45 m | 0.30–0.65 |
| Auto-recentring | Off | Optional |
| Recentring delay | 1.5 s | 1.0–3.0 |
| Recentring maximum speed | 70°/s | 45–110 |
| Recentring angular dead zone | 12° | 8–20° |
| Camera collision radius | 0.20 m | 0.15–0.25 |
| Camera clearance | 0.04 m | 0.02–0.08 |
| Pull-in time | Immediate | Safety constraint |
| Recovery half-life | 120 ms | 80–180 ms |
| Normal vertical FOV | 50° | 45–58° |
| Sprint FOV increase | +4° | 0–6° |
| Camera near plane | 0.08 m | 0.05–0.12 |

Positive elevation here means that the camera is above the target, looking downward.

---

# 3. Concrete implementation checklist

## Step 1 — Implement touch ownership correctly

Use Pointer Events rather than a mix of mouse and touch handlers. The [W3C Pointer Events Level 3 Recommendation](https://www.w3.org/TR/pointerevents3/) was published June 30, 2026. ([w3.org](https://www.w3.org/TR/pointerevents/latest/))

- [ ] Record a separate `pointerId` for movement, camera and action buttons.
- [ ] Assign each pointer its role at `pointerdown` and preserve it until release.
- [ ] Call `setPointerCapture()` on the owning element.
- [ ] Never filter multitouch input using only `event.isPrimary`.
- [ ] Handle `pointerup`, `pointercancel`, `lostpointercapture`, window blur and document visibility changes.
- [ ] Reset movement immediately on cancellation.
- [ ] Make buttons consume their own pointers before the camera region does.
- [ ] Prevent a camera drag crossing the jump button from triggering a jump.
- [ ] Consider allowing a jump-button press to transition into camera dragging after 8–12 px of movement. This enables running, jumping and steering with two thumbs.
- [ ] Disable character input while the

## Cited URLs

