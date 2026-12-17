# Lane N: everything in the sky
Owns: `src/sky/**`, `public/textures/sky/`. Module `createSky(ctx)` in src/sky/index.ts (coordinator wires it).
Read lanes/ART-DIRECTION.md, research/lane-11-christmas-details.md, lane-15-micro-motion.md. The base sky dome, moon and
aurora belong to lane D (environment): you add the events and inhabitants of the sky above the village:
- Sky lanterns (đèn trời) drifting up from the village in slow streams, flickering, some released when the user taps the sky.
- Fireworks over the church at intervals and on the finale (`story:phase` 'finale'): peony, willow, heart-shaped and
  star-shaped shells, glitter tails, smoke, light flash on the scene (brief ambient boost), `sound:sfx` 'firework' with a delay
  by distance.
- Santa's sleigh with reindeer crossing in front of the moon with a golden trail (coordinate: lane J may have a simple version;
  yours is the hero version: if J's exists on main, reuse its model and replace the behaviour).
- Shooting stars, drifting glowing clouds lit by the town, a few birds/owls at dusk silhouettes, constellations that form a
  heart briefly after the letter.
GPU ≤ 1.5 ms tier 1; GPU particles only; ≤ 10 draw calls.
