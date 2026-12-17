# Round 11, lane M: V24 p3 — scenery hides the characters at the west bauble (lanes/V-qa/ISSUES.md V24, shots/r9/obstruction.webp)
Move the 4th bauble spot (src/village/baubles.ts:7) or clear the occluding prop/market light (src/village/marketLights.ts:131)
so the character stays visible while approaching and picking it from both directions. Add a check that every bauble
spot has a clear camera line from the default follow distance. Also wire the two-player hooks once lane O lands
(O is implementing lanes/O-net/M10-request.md now; do not edit src/net). Proof: before/after shots at 667x375, node --test.
