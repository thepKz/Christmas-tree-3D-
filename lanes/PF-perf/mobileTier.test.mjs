import assert from 'node:assert/strict';
import test from 'node:test';
import { hairDetail, refineMobileTier } from '../../src/render/mobileTier.ts';

test('PF10: the cheap hair path fades back to full detail for a portrait', () => {
  assert.equal(hairDetail(0,59.5),0);
  assert.equal(hairDetail(0,51),.5);
  assert.equal(hairDetail(0,43),1);
  for (const tier of [1,2]) assert.equal(hairDetail(tier,59.5),1);
});

test('PF5: ignore warmup and single stalls; choose the cheaper tier before allocating the scene', () => {
  for (const [samples, tier] of [[[12, .5, 1.9, .4], 1], [[.3, 1.5, .7, 1.8], 0], [[8, 0, 0], 1], [[1, 2, 3], 0]]) {
    const quality = { tier: 1, isMobile: true, scale: 1 };
    refineMobileTier(quality, new URLSearchParams(), () => {
      assert(samples.length > 0);
      return samples.shift();
    });
    assert.deepEqual(quality, { tier, isMobile: true, scale: 1 });
    assert.equal(samples.length, 0);
  }
});

test('PF5: no probe for overrides, desktop or devices already on tier 0', () => {
  for (const [isMobile, tier, query] of [[true, 1, 'tier=1'], [false, 1, ''], [false, 2, ''], [true, 0, ''], [true, 2, 'tier=2']]) {
    const quality = { isMobile, tier, scale: .9 };
    refineMobileTier(quality, new URLSearchParams(query), () => assert.fail('unexpected probe'));
    assert.deepEqual(quality, { isMobile, tier, scale: .9 });
  }
});
