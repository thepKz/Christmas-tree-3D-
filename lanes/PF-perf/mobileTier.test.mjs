import assert from 'node:assert/strict';
import test from 'node:test';
import { hairDetail, refineMobileTier, streetView, walkOverview } from '../../src/render/mobileTier.ts';
import { mobilePacing, renderLimits } from '../../src/mobile/pacing.ts';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const source = readFileSync(new URL('../../src/core/quality.ts', import.meta.url),'utf8');
const compiled = stripTypeScriptTypes(source,{mode:'transform'});
const { AdaptiveScale, detectQuality } = await import('data:text/javascript,'+encodeURIComponent(compiled));

test('PF15: a tight turn keeps street LOD, not a portrait or inactive camera', () => {
  for (const tier of [0,1,2]) {
    const player = {active:true,anim:'idle'};
    const ctx = {quality:{tier},player,camera:{fov:43}};
    assert.equal(streetView(ctx),false);
    player.anim = 'walk';
    assert.equal(streetView(ctx),tier<2);
    player.anim = 'run';
    assert.equal(walkOverview(ctx),tier===0);
    player.active = false;
    assert.equal(streetView(ctx),false);
    ctx.player = null;
    assert.equal(streetView(ctx),false);
  }
});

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

function environment(context, device, search = '') {
  const values = { navigator:device, document:{hidden:false,querySelector:() => ({href:'pack'})},
    window:new EventTarget(), location:{search}, innerWidth:844, innerHeight:390 };
  for (const [key,value] of Object.entries(values)) {
    const original = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
    context.after(() => {
      if (original) Object.defineProperty(globalThis,key,original);
      else delete globalThis[key];
    });
  }
  const quality = detectQuality({capabilities:{maxTextureSize:8192}});
  refineMobileTier(quality, new URLSearchParams(search), () => assert.fail('unexpected probe'));
  return quality;
}

for (const [userAgent,hardwareConcurrency,deviceMemory] of [['iPhone',4,undefined],['Android',8,8],['Android',8,undefined]]) {
  test(`PF14: ${userAgent}/${deviceMemory} keeps detail, including thermal pressure and battery saver`, context => {
    const quality = environment(context,{userAgent,hardwareConcurrency,deviceMemory});
    assert.equal(quality.tier,1);
    const controller = new AbortController();
    const pacing = mobilePacing(quality,3,controller.signal);
    const adaptive = new AdaptiveScale(quality);
    assert(quality.scale > .75 && quality.scale <= 1);
    for (let now = 0; now <= 30000; now += 40) {
      pacing.render(now,true);
      adaptive.tick(40);
    }
    assert.equal(quality.tier,1);
    assert.equal(quality.scale,.75);
    quality.scale = 1;
    pacing.togglePower();
    assert.equal(quality.scale,.75);
    pacing.togglePower();
    assert(quality.scale > .75);
    controller.abort();
  });
}

test('PF14: explicit low quality wins on iPhone', context => {
  assert.equal(environment(context,{userAgent:'iPhone',hardwareConcurrency:6},'?tier=0').tier,0);
});

test('PF14: low memory stays low even on an eight-core phone', context => {
  assert.equal(environment(context,{userAgent:'Android',hardwareConcurrency:8,deviceMemory:2}).tier,0);
});

test('PF14: both phone tiers preserve at least 75% of native pixels per axis, in either orientation', () => {
  for (const tier of [0,1]) for (const dpr of [1,1.25,1.6,2,2.625,3,3.5,4]) {
    for (const [width,height] of [[667,375],[844,390],[915,412]]) {
      const bounds = renderLimits(tier,width,height,dpr);
      assert.deepEqual(bounds,renderLimits(tier,height,width,dpr));
      assert(bounds.floor >= .75 && bounds.ceiling >= bounds.floor && bounds.ceiling <= 1);
    }
  }
});
