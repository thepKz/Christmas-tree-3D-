# Round 3, lane O: rebase your round-2 work on main (not merged: conflict)
Your round 2 (V04 letter priority, V05 offline GLB) conflicts with lane R round 2 in public/sw.js (R also rewrote it:
saveData, event.waitUntil(store), assets cache policy). Merge main into lane/o-net, keep BOTH behaviours (R's mobile
caching + your config priority/HEAD handling), rerun tests/e2e network.mjs slow + offline + social, node --test green.
Also: every UI label that addresses her must use config herName: "Thư gửi Em" (story dock) and "Tủ đồ của Em"
(lane X wardrobe title, src/wardrobe/**) -> "Thư gửi Công Túa", "Tủ đồ của Công Túa" (grep all " Em" UI strings;
keep "Em yêu" in the finale text from config).
