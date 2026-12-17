Coordinator note 18:50: lane K round 7 (new hair/skin shader, approved visually: lanes/review/r10-k7-compare.jpg) is
held because it contains your S6 and therefore fails src/wardrobe/wardrobe.test.mjs:86 (rebake) and
tools/vrm/vrm.test.mjs:170 (face shadeColorFactor expectation changed by K's shader). In your round 7 also merge
lane/k-character and make BOTH tests green (update the vrm expectation to K's new face shade only if K's change is
the intended one, see K's result7.md). Then S7 + K7 land together.
