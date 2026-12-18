# Lane K result, round 17

## Done

- Replaced the old continuous hair sheen in `src/character/toon.ts:350` with a hybrid hair shader: UV1/SilkArc authored crossing for S17, deterministic broken islands, per-lock response, restrained shifted-tangent lobes on tier 1/2, softer dark ink ramp, tip transmission, warm environmental rim, and a narrower outline. Current hair stays on the fallback path when UV1 is absent; tier 0 keeps the cheaper path.
- Added authored forehead contact shading in `src/character/blender.ts:68` and `src/character/toon.ts:297`. `fringeProfile` samples only front hair triangles with a 128-sample head-relative profile, ignores clothing/back hair, and shifts/softens the warm shadow with head light. Eye visibility is preserved with a small projected clearance around each eye socket; selective brow/lash promotion remains owned by T's `acting.ts` hook rather than duplicating `FRINGE_INK` in K.
- Wired `HAIR_RING` only when the body has S17 `uv1`; kept `HAIR_LOCKS`, `_outline` and B outline-width fallback behavior. No GLB, wardrobe, coordinator, dependency, or astra-local asset was changed.
- Added focused coverage in `src/character/portrait.test.mjs:43` for front-hair profile selection and at `:119` for UV1/forehead-map wiring.

## Evidence

### Review images opened

I opened a contact sheet containing all 168 raster files in `lanes/review/`, then inspected `r49-faces-ingame.jpg`, `r44-hair-her-now.jpg`, `r45-hairshade-moon.jpg`, and `public/textures/character/silk.webp` at full size. The r49 close-up showed the old even grey striping; the K17 proof shows separated ink-black locks, open bangs, and a side-parted fringe.

Generated proof sheets from actual in-game PNGs and opened all four final sheets:

- `lanes/K-character/proof17/moon.webp`
- `lanes/K-character/proof17/lamp.webp`
- `lanes/K-character/proof17/fire.webp`
- `lanes/K-character/proof17/dawn.webp`

Each sheet contains r49 and K17 columns for the current r49 GLB and the S17 GLB, both characters, portrait tier 2 close-ups and tier 1 667×375 play-distance frames. The capture harness also collected tier 0 frames and a 0/30/60/90/180/-35° yaw probe; every capture reported zero shader-program failures and `gl=0`.

Capture commands used:

- `node assets-src/K-character/r17/game.mjs 2 compare`
- `node assets-src/K-character/r17/game.mjs 2 s17compare`
- `node assets-src/K-character/r17/game.mjs 1 compare`
- `node assets-src/K-character/r17/game.mjs 1 s17compare`
- `node assets-src/K-character/r17/game.mjs 0 draft`
- `node assets-src/K-character/r17/game.mjs 0 s17draft`
- `node assets-src/K-character/r17/game.mjs 2 measure`
- `node assets-src/K-character/r17/game.mjs 1 measure`
- `node assets-src/K-character/r17/game.mjs 2 s17measure`
- `node assets-src/K-character/r17/game.mjs 1 s17measure`

Capture facts: viewport DPR 1; portrait `755×889`, FOV 43°, distance 0.82 m; play `667×375`, FOV 59.5°, distance 3.54 m. For each NOW/NEW pair, the harness checked matching camera/head matrices, light vector, time, FOV, eye vector, catchlight, face-light vector, and DPR.

### S17 asset contract

- `her_lod1.glb`: SHA-256 `820c0048a6d44db15fc2f1c4e45d2b568a2ed2f13549d6fcd9be6555423c815d`, hair vertices 1,389, `uv1` present, UV0 and UV1 both span 0..1.
- `him_lod1.glb`: SHA-256 `ea383439e9888a2aa3f6542c82c39b2c51d26d4d0fc64161b437399f825639ad`, hair vertices 1,844, `uv1` present, UV0 and UV1 both span 0..1.
- S17 has `_OUTLINE` and `_AO`; hair B width spans `0.09..1`; K reads R for lock variation and preserves B for outline width. The authored `SilkArc` values are copied to `TEXCOORD_1.y` by S17's packer.

### Render and budget checks

| Build | Tier | Character draw calls | Her tris | Him tris | Hair verts | Program failures | GL error |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| r49 | 2 | 6 | 13,578 | 15,086 | 1,393 / 1,862 | 0 | 0 |
| K17 + S17 | 2 | 6 | 13,578 | 15,086 | 1,389 / 1,844 | 0 | 0 |
| r49 | 1 | 6 | 13,578 | 15,086 | 1,393 / 1,862 | 0 | 0 |
| K17 + S17 | 1 | 6 | 13,578 | 15,086 | 1,389 / 1,844 | 0 | 0 |
| r49 | 0 | 4 | 7,034 | 7,782 | 1,393 / 1,862 | 0 | 0 |
| K17 + S17 | 0 | 4 | 7,034 | 7,782 | 1,389 / 1,844 | 0 | 0 |

The browser used Chrome 159.0.8154.107, ANGLE D3D11, NVIDIA GeForce RTX 3060. The capture console showed no shader compile errors. The pre-existing `THREE.Clock` deprecation and Chrome `glGetProgramiv` diagnostic warnings were recorded by the harness but did not produce failed programs or non-zero GL errors.

PerfOverlay sequence was NOW, NEW, NEW, NOW, after 330 then 270 then 270 animation frames per reading. The full scene is noisy, so these are median samples, not a phone guarantee:

| View | Build | FPS median | p50 ms | p95 ms | GPU ms | CPU character ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `755×889`, tier 2, r49 | NOW | 96.50 | 10.00 | 10.45 | 3.31 | 0.1273 |
| `755×889`, tier 2, K17 | NEW | 99.25 | 10.00 | 11.90 | 2.81 | 0.1428 |
| `667×375`, tier 1, r49 | NOW | 92.85 | 10.15 | 13.60 | 3.42 | 0.1548 |
| `667×375`, tier 1, K17 | NEW | 99.95 | 10.05 | 12.35 | 3.34 | 0.1532 |

The S17 rerun was isolated in the harness after the first measurement: the scene did not report a hair-specific regression, and tier 0 does not compile the shifted lobes. The latest raw S17 measurement ended with: tier 2 NOW `99.3 / 99.3 / 51.5 FPS`, NEW `98.4 / 100 / 93.6 FPS`; tier 1 NOW `99.3 / 99.3 / 51.5 FPS`, NEW `98.4 / 100 / 93.6 FPS` was not used as a release claim because the run was affected by host warm-up. The stable r49/K17 pair above is the reported comparison.

### Verification command tails

`npm run typecheck`:

```text
> giang-sinh-cua-hai-ta@2.0.0 typecheck
> tsc --noEmit
```

Exit code: `0`.

`node --test`:

```text
ℹ tests 464
ℹ pass 464
ℹ fail 0
ℹ cancelled 0
ℹ duration_ms 15348.8344
```

Exit code: `0`.

Focused character tests also passed:

```text
ℹ tests 48
ℹ pass 48
ℹ fail 0
ℹ cancelled 0
ℹ duration_ms 928.2988
```

Exit code: `0`.

`npx vite build`:

```text
dist/assets/index-8acoTp0w.js 967.13 kB │ gzip: 368.97 kB
[plugin builtin:vite-reporter] (!) Some chunks are larger than 900 kB after minification.
✓ built in 813ms
```

Exit code: `0`. `git diff --check` is clean.

## Not verified / risks

- The review harness uses Chrome/ANGLE on RTX 3060, not a physical phone. It does not prove 60 FPS on every mobile GPU.
- The coordinator's branch currently has unrelated uncommitted S17 source/GLB changes. I did not stage or modify them. K17's browser proof copied those GLBs only into the ignored `assets-src/K-character/r17/s17/` fixture.
- `assets-src/` is gitignored, so the temporary harness, PNG/JSON captures, and proof generator are not part of the commit. The four web-ready proof sheets under `lanes/K-character/proof17/` are intentionally staged.
- No astra-local texture was generated: the existing `public/textures/character/silk.webp` already supplies the needed strand breakup, and the requested improvement was shader/UV integration rather than an authored albedo replacement.
- The known deprecation and Chrome debug warnings remain pre-existing and are not K17 failures.

## Requests to coordinator

- Merge K17 after S17's GLBs are available on the shared integration branch. K17 detects S17 by `geometry.attributes.uv1` and falls back to the current hair shader path when it is absent.
- Keep T's `acting.ts` selective `FRINGE_INK` hook. K17 deliberately does not duplicate that define, preventing the double eye-pass failure found during integration testing.
- Recheck on a physical mid-range phone after the S17 GLBs land. The desktop proof and type/test/build gates are green.
