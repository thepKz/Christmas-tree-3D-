# Coordination rules (every lane reads this first)

Project: **"Giáng sinh của hai ta"** — a romantic Christmas gift web page. A hyper-detailed 3D Christmas tree in a moonlit
snowy clearing (aurora, distant glowing cabin), with the couple's photos/videos hanging in the tree, a love letter and a finale.
Opened from a link on phones and desktops. Must look premium/cinematic AND hold 60 fps on mid-range phones.

Stack (decided, do not change): Three.js r187 `WebGLRenderer` (WebGL2) + TypeScript + Vite 8, `postprocessing` (pmndrs),
`camera-controls`, `gsap`. No WebGPU-only features, no new dependencies unless your brief allows it.
Research for your topic is in `research/lane-*.md` — read the files your brief lists. They are long; skim headings first.

## Rules (lauren-agent / pstack)
1. **Do not ask questions. Do the work, then report** in `lanes/<your-lane>/result.md`.
2. **Prove it runs.** Before you finish run, and paste the real output tail of:
   - `npm run typecheck` (must exit 0)
   - `npx vite build` (must print "built in")
   Never write "tests pass" without having run them.
3. **Stay in your files.** You own ONLY the paths in your brief. Never edit `src/main.ts`, `src/types.ts`,
   `src/tree/profile.ts`, `src/core/*`, `index.html`, `package.json`, or another lane's folder. If you need a contract change,
   write it under "Requests to coordinator" in result.md and work around it.
4. **Keep the module signature**: `export async function createX(ctx: Ctx): Promise<SceneModule>` (see `src/types.ts`).
   Read `ctx.quality.tier` (0 low phone, 1 mid, 2 desktop) and scale detail with it.
5. **Budgets are hard limits** (draw calls and triangles per tier, in your brief). Use InstancedMesh / merged geometry.
   Measure: count your draw calls and triangles in code (`renderer.info` after a render, or by summing geometry) and report them.
6. **Shared uniforms** come from `ctx.uniforms` (`uTime`, `uReveal` 0..1 light-up progress, `uWind`). Inject them into
   materials with `onBeforeCompile` or `ShaderMaterial`; never create your own clock.
7. **Colour**: palette midnight `#0B1930`, evergreen `#123D32`, champagne `#EBC783`, burgundy `#872438`, ivory `#FFF2D7`.
   HDR: anything meant to glow uses emissive/colour > 1.0 (bloom threshold is 1.0 luminance). Do not make non-light surfaces glow.
8. **Text shown to the user is Vietnamese** and must not contain the characters `·` (U+00B7) or `—` (U+2014).
9. **No browser / dev server** in your lane (the coordinator verifies visually, one browser at a time). Do not run `npm ci`
   on a shared/junction node_modules. Keep shell output short (`| tail`).
10. **Commit** your work on your lane branch with clear messages (`git add` only your paths + result.md). Never merge, never push.
11. Lazy-correct: smallest change that achieves a premium result. Delete stub code you replace; no dead code.

## result.md format
```
# Lane <X> result
## Done (what, where: file:line)
## Evidence (exact commands + output tail; draw calls / triangles per tier; bundle size delta)
## Not verified / risks
## Requests to coordinator
```

## Images from astra-local (use it, it is fast: ~25 s per image)
Detail is the #1 goal: the user rejected the stub as "plain cones and spheres". Every object needs real modelled
detail AND rich textures. Generate textures/elements with the local image model:
```
node tools/gen-image.mjs <out.png> "<prompt>" <background: opaque|transparent> <size: 1024x1024|1536x1024|1024x1536>
```
- Reads credentials from `.env` (already in your worktree; never print or commit it).
- Put raw outputs in `assets-src/<lane>/` (gitignored) and the web-ready result in `public/textures/<lane>/`
  (resize with Python PIL or ffmpeg: albedo ≤ 1024 px on tier 0-1, ≤ 2048 px tier 2; JPG q80 / WebP; PNG only when alpha is needed).
- Ask for **seamless tileable** textures when tiling ("seamless tileable texture, top-down, flat even lighting, no shadows, no text").
  For decals/elements ask for "isolated on a fully transparent background". For normal/roughness maps derive them yourself from
  the albedo (e.g. Sobel height->normal in Python) rather than asking the image model.
- Max 3 image requests at once per lane. Look at every image you generate (open the file) before using it; regenerate bad ones.
- Total web-ready texture weight per lane ≤ 2.5 MB.
