# Character look target (user, 2026-12-17 18:10) — overrides earlier hair/face colour choices

The user sent two reference images: lanes/review/ref-her.jpg and lanes/review/ref-him.jpg, and asked:
"I like this fancy style; make it as real as possible." Use them as a LOOK reference for our two ORIGINAL characters
(proportions, hair shape, colour mood, rendering feel). Do not trace or reproduce the artworks themselves.

## Her (Công Túa)
- Hair: jet black (#0d0b0e base, cool blue-violet sheen), LONG and STRAIGHT, falling past the chest; heavy blunt-ish
  bangs that partly cover one eye; many fine separated strands, wispy flyaways lifted by wind; thin strand lines,
  not chunky clumps. Keep the winter beret on top (hair flows out under it) or let the outfit system remove it.
- A small hair clip on one side above the bangs (pastel pink with a soft spotted pattern) — her signature accessory.
- Face: calm, gentle, slightly melancholic beauty; narrow-ish soft face, small chin; eyes dark grey-black with a
  subtle wet highlight, heavy upper lash line, slightly droopy outer corners; a small beauty mark under one eye;
  small nose with a soft shadow; natural pale-pink lips; very light warm blush under the eyes (not cartoon cheeks).
- Skin: pale porcelain, soft warm shadow (#e8c9c0 -> #c9a2a0), minimal outlines.
- Mood/rendering: refined, semi-realistic anime illustration; muted palette, thin lines, soft shading.

## Him (Anh)
- Hair: black with violet-grey highlights, MESSY layered short cut with many pointed tapered strands, volume on top,
  strands falling across the forehead between the eyes, a few stray locks sticking out; nape strands reaching the neck.
- Face: calm, cool, slightly sleepy look; sharp V jaw, slender neck; eyes grey with dark rims, narrow almond shape,
  heavy upper lid line, thin straight brows partly under the bangs; tiny nose line, small neutral mouth.
- Skin: pale, soft cool shadow; clean thin outline.
- Rendering: clean modern TV-anime cel shading: 2 tones + thin line, hair with soft violet specular streaks.

## Shared
- Both: black hair is the key identity now (replaces the previous brown/blue-black looks).
- Keep the winter outfits (lanes S/X) and the skeleton contract.
- Acceptance: side-by-side renders (ours vs reference, same framing 0° and 30°) in lanes/<lane>/renders/look/.

## Proportions (user, 2026-12-17 18:40) — HARD acceptance, "khác = không đạt"
- Heights: him 1.80 m, her 1.70 m (top of head, no hat, in world metres, shoes on). Adult bodies (~7.5 heads tall),
  long legs, narrow waist for her, broader shoulders for him. No chibi / child proportions anywhere.
- Face proportions must read like the two reference images: adult oval/V face, small chin, eyes at mid-head,
  eye height ~1/2 of current, nose and mouth small but present, no round baby cheeks, no big cartoon blush.
- Eye colours from the references: her dark grey-black, him grey. Not red/cyan.
- Acceptance: same-framing side-by-side vs reference + a height chart (both next to a 1 m ruler).

## Direction update (user, 18/12 00:30) — HARD, supersedes the "flat anime face" reading of the references
The user's two images are only a reference for mood/hair colour. The faces must be BEAUTIFUL and PLAUSIBLE, in the
polished stylised-realistic 3D look of modern Chinese/Korean beauty and idol visuals ("Douyin" style), never flat:
- Công Túa: Douyin-style makeup look. High straight nose bridge with a visible nose tip and highlight (no flat
  button nose), soft contour under cheekbones and jaw, gradient lips (fuller lower lip, defined cupid's bow, glossy
  highlight), aegyo-sal under the eyes, long lashes, slightly upturned eye tail, light blush across cheeks and nose,
  porcelain skin with warm subsurface, V-shaped but soft jaw, small chin. Gorgeous, idol-visual level.
- Anh: K-idol male visual. Defined straight nose bridge, sharp but clean jaw, slightly hooded almond eyes, natural
  brows, thin lips with natural colour, clear skin, long neck. Handsome, not baby-faced, not flat.
- Do NOT copy any real person's likeness: use the general beauty/idol aesthetics (makeup style, proportions,
  lighting) to design two ORIGINAL faces.
- Hair: real volume and silky strands, NOT flat helmets. Layered strand cards with alpha, root volume, flyaways,
  anisotropic shine, and physics (spring bones / verlet chains) that sway with walking, wind (D7 wind uniform), turns,
  jumps; collision with head, shoulders and coat collar. Clothes: scarf, coat hems, capes, skirt hems with physics.
Acceptance: side-by-side front/30°/60°/profile beauty shots under soft studio light AND in game at 667x375; a
profile shot must show a real nose bridge and lips; hair must visibly move in a walk/turn sequence.

Every lane exporting character or wardrobe GLBs must run `npm run models:refit` after export (set `BLENDER_PATH` to the Blender executable if needed).
Commit the regenerated MO audit CSVs, both `lanes/MO-model/geometry/*.bin` fits and any updated MO atlases together with the GLBs.
