# Round 2, lane PF: rebase on main (held: test conflict)
Your V02/V10 work is wanted but merging lane/pf-perf with main makes src/village/doors.test.mjs:151 fail
(requests.length 0, expected 3) because you replaced HEAD+GET in src/core/gltf.ts while lane M's door test counts
requests. Merge main into your branch, keep your single-GET change, update the doors test double accordingly
(coordinate by reading M's test, do not weaken what it checks: interior loaded once per door), node --test fully green,
re-measure V02 on current main (village grew: interiors, Santa, wardrobe) at the 12 samples.
