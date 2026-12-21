# SE-envelope result, round 2

## Done
- Root cause of village view: it was film shot 1, not a separate plate. `src/story/camera.ts:99` started the film from a far wide pose (-19,10.5,25) over roofs; the near-lens "snowflake glyph" plates (`ice` mesh, `src/particles/snow.ts` crystalPlates, 16-38 px) and a roof corner filled the frame. Intro layer only faded at film launch.
- `camera.ts:99`: shot 1 now a close, tree-centred push-in (-6.2,6.4,12.5 to -4.6,5.0,10.1, look at tree). No roofs in frame, matches the pose the glow fades into.
- `src/particles/index.ts` (ice.visible): crystal plates hidden while `html[data-cinema]` (film only; explore/walk unchanged). No glyph snowflakes.
- `src/story/story.css`: `.gs-glow` is now a round radial bloom centred on the envelope mouth (scales out from a point, soft lens falloff), plus `::after` light motes drifting up (gs-motes-up). Intro layer fade 760 to 1300 ms so the glow dissolves into the film's first shot. No paper corner seen after glow.
- Unchanged: reduced-motion cross-fade, "Thư gửi Công Túa", returning visitors skip film (direct path), letterbox.

## Evidence
- tsc --noEmit exit 0. vite build "built in 822ms". node --test src/story/*.test.mjs: pass 24, fail 0. No U+00B7/U+2014 in story.css.
- Looked at lanes/SE-envelope/a2/sheet-844.jpg and sheet-1920.jpg (100 ms frames, 5 s): sealed, flap opens, round glow blooms from envelope mouth, glow thins, tree film shot 1 (tree centred, moon) fades up, no village top-down, no glyph flakes, no paper corner. Old: b2 sheet (deleted after review) showed village + big flakes.
- after2.webm 844x390, 1.8 MB.
- Long tasks 844 (ms from tap): 41/57 at +41; none else in 4 s window after tap. 1920: 50/58 at +50.

## Not verified
- Reduced-motion and 390x844 portrait not screenshotted.
- Motes are subtle; barely visible at 844 sheet.
- Shot 1 still shows some roofs at edges (tree + village backdrop), by design as film establishing.
- fps not measured numerically.

## Requests to coordinator
- Merge src/story/camera.ts, src/story/story.css, src/particles/index.ts (one line outside the brief's paths, needed to hide near-lens plates during the film).
