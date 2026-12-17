# Lane Y: Santa Claus (ông già Noel), reindeer and sleigh as living characters of the village
Own: tools/blender/santa/**, public/models/santa/**, src/santa/**, lanes/Y-santa/**. Read lanes/ART-DIRECTION.md,
lanes/CHARACTER-SPEC.md (style/topology/rig quality bar), research/lane-11-christmas-details.md.
Option A (preferred): model in Blender headless with care: a warm, stylised (anime-friendly, matches our couple) Santa:
plump, rosy cheeks, round glasses, big white beard as clumped strands, red velvet suit with white fur trim, black belt
with gold buckle, boots, gift sack; 4 reindeer (one with a glowing red nose), antlers, harness with golden bells; a
wooden-and-gold sleigh full of gifts. Rigged + clips: Santa Idle, Wave, Laugh ("Hô hô hô"), Give_Gift, Walk;
reindeer Idle, Graze, Head_Shake, Trot, Fly. Renders front/3-4/close, iterate until charming.
Option B allowed only for parts where Blender quality falls short: use CC0 models (Poly Haven / Kenney / Quaternius
style, CC0 only), but list exact files, URLs, licences and sizes in lanes/Y-santa/DOWNLOADS.md and DO NOT download them:
the coordinator asks the user first.
In-game (src/santa): Santa stands by his sleigh near the market with the reindeer; when a player comes close he waves
and laughs, gives a gift (a small present appears in the player's hands + sparkle + bell sfx 'sound:sfx' 'santa');
at the finale the sleigh flies around the tree and across the moon (lane N's sky event can call `santaFly()`).
Budget: Santa ≤ 20k tris, each reindeer ≤ 8k (instanced), sleigh ≤ 10k. Proof: renders + in-game screenshots.
