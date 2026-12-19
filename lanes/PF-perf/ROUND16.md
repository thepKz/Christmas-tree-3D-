# Round 16, lane PF: why is it still not optimised + cheaper prettier effects (user 19/12)
User: "tại sao nó không tối ưu chút nào thế? tại sao các game trên website không lag?" Answer with measurements, then fix.
Facts now: dist is 43 MB, main JS chunk 996 kB (gzip ~376 kB) + three 750 kB + vrm 151 kB, plaza json 208 kB, CSS 160 kB, first load ~14 MB.
Do:
1. Load: code-split main chunk (story, wardrobe, memories, santa, finale, social loaded on demand); target main < 350 kB raw. KTX2/Basis or at least WebP/AVIF for all textures, meshopt/Draco for GLB, VRM textures resized to 1024 for phone tier. Precache only the first scene. Report first-load bytes before/after and time-to-walk on Slow 4G profile.
2. Runtime: one shared material per texture atlas, InstancedMesh/BatchedMesh for every repeated prop (lamps, fences, trees, houses windows, snow piles), frustum + distance culling, LOD for houses, freeze matrixAutoUpdate on static objects, no per-frame allocations (profile GC). Shadows: one cascaded or baked shadow; houses get baked AO/lightmaps.
3. Effects that look better AND cost less: GPU particle snow (single Points draw, vertex-shader motion), fake volumetric god-rays via sprite cards, emissive window glow via bloom-threshold (no real lights), light bulbs as instanced emissive + one bloom pass at half res, aurora as one shader plane, sparkle trail for jump/run. Every new effect must cost < 0.5 ms GPU on tier 1 and show a before/after image.
4. Keep PF14/PF15 floors: no resolution drop, 6x CPU walk >= 28 fps, tier-1 walk <= 80 draws / 450k tris.
Proof: table before/after (bytes, draws, tris, ms CPU/GPU, fps 4x/6x), screenshots of new effects, all gates pass (typecheck, node --test, vite build).
