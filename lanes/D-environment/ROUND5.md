# Round 5, lane D: a horizon worth looking at
From the plaza and during the sleigh ride, the world beyond the village must look real and magical: layered snowy
mountain ranges with atmospheric perspective, a dark pine forest ring with snow-laden trees (impostors/billboards far,
cards near), a frozen river with lights of a distant town, gentle fog banks in the valleys catching the moonlight,
the aurora reflecting on snow. Cheap: one or two draw calls per layer, no per-frame allocations, tier 0 keeps a
painted skybox layer only. Proof: 667x375 + 1366x768 from the plaza and from 60 m altitude (sleigh height).
