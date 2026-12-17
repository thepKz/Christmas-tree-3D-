# Lane A round 2
Issues (see r1-closeup, r1-wide):
1. [p1] Needles read soft/blurry and the canopy is a bit grey-green and see-through in places. Make the fir lusher and crisper:
   denser outer shell, sharper needle cards (mipmap bias / alpha-to-coverage, sharper texture regenerated if needed), stronger
   value contrast (dark interior, bright silvery-blue tips), richer evergreen hue (#123D30 family). Acceptance: in r1-closeup
   framing no sky visible through the upper canopy except at intentional memory openings.
2. [p1] Chain reaction: on `tree:touch` the branches within ~0.45 m of `point` dip (spring, ~0.6 s, damped) via a uniform
   array of up to 4 active touches in the vertex shader. Snow dusting on those branches can visibly thin (lane E drops powder).
3. [p2] Warm bounce: needles near the garland get a warm rim from the fairy lights (use uReveal), cool moon rim on the other side.
4. [p2] Tree base: a skirt (burgundy velvet tree skirt with gold trim, generated texture) or a woven basket with snow around it.
Budget: keep tier2 ≤ 220k tris, tier1 ≤ 90k, ≤ 10 calls.

## Art direction addendum (read lanes/ART-DIRECTION.md, it overrides realism)
5. [p1] The tree glows from within: a warm inner light core (emissive gradient toward the trunk, breathing slowly with uTime),
   frosted needle tips with iridescent glitter and a fresnel rim glow (gold on the lit side, violet/teal on the shadow side).
6. [p1] Keep it lush and dark-green in the body so the glow and lights pop (contrast), not grey.
