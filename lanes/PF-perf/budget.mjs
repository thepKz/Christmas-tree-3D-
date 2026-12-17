import assert from 'node:assert/strict';

export const phases = ['explore', 'walk', 'santa', 'attic'];

export function drawShares(tier, memories) {
  return {
    environment: 25, village: 40, villagers: 8, sky: 10, tree: 10, props: 18, ornaments: 14, lights: 5,
    memories: 3 * memories, particles: 6, character: 12, wardrobe: 2, santa: 6, vfx: 6,
    room: 16, post: tier === 2 ? 12 : 2, mobile: 0, story: 0, net: 0, social: 0, sound: 0, hud: 0,
  };
}

export function checkBudget(sample) {
  for (const phase of sample.name === 't1-667' ? [...phases, 'plaza', 'ring'] : phases) {
    assert(sample[phase], `${sample.name}: missing ${phase}`);
    const { tier, calls, triangles, peak, shares } = sample[phase];
    const id = `${sample.name}/${phase}`;
    assert([0,1,2].includes(tier) && sample.name.startsWith(`t${tier}-`), `${id}: unexpected tier`);
    const limits = drawShares(tier, sample.load.memories);
    for (const [module, [draws]] of Object.entries(shares)) {
      assert(Object.hasOwn(limits, module), `${id}: no draw share for ${module}`);
      assert(draws <= limits[module], `${id}/${module}: ${draws} calls > ${limits[module]}`);
    }
    const required = phase === 'attic' ? ['room', 'memories', 'post'] : ['village', 'tree', 'ornaments', 'post'];
    const village = shares.village?.[0] ?? 0;
    const villagers = shares.villagers?.[0] ?? 0;
    assert(village + villagers <= limits.village, `${id}: village including villagers exceeds ${limits.village}`);
    if (phase !== 'explore' && phase !== 'attic') required.push('character', 'santa');
    if (['walk', 'plaza', 'ring'].includes(phase)) required.push('villagers', 'wardrobe');
    for (const module of required) assert(shares[module]?.[0] > 0, `${id}: missing ${module}`);
    const maxCalls = Math.max(calls, peak.calls), maxTriangles = Math.max(triangles, peak.triangles);
    assert(maxCalls <= (tier === 2 ? 95 : 80), `${id}: ${maxCalls} calls`);
    assert(maxTriangles <= (tier === 2 ? 900000 : 450000), `${id}: ${maxTriangles} triangles`);
  }
}
