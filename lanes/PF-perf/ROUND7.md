# Round 7, lane PF: keep the first-load win, keep the tests green on main
Your round 6 (11.7 s to walk, -91% bytes) is great, but merged with main it breaks 5 tests in
lanes/CT-control/control.test.mjs: src/character/index.ts:45 uses import.meta.glob (Vite-only) and :44/:47 call
document.getElementById directly inside createCharacter, so Node tests that import the module crash
("(intermediate value).glob is not a function", "document.getElementById is not a function").
Root fix: move the build-time VRM discovery into a tiny module (e.g. src/character/vrm-manifest.ts) that is resolved
by Vite and trivially stubbable/absent in Node (or a virtual module from your plaza plugin), and read #plaza-pack
through a guarded helper. Sweep every other import.meta.glob / DOM access you added in src for the same pattern.
Merge main first (CT landed). Proof: node --test green on main + your branch, cold-load numbers unchanged.
