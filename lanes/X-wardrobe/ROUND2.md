# Round 2, lane X: rebase on main and make the wardrobe really work in game (not merged yet)
Coordinator integrated lane/x-wardrobe on current main: 4 tests fail ("Mẫu nhân vật chưa hỗ trợ thay áo." at
src/wardrobe/wardrobe.test.mjs:82) because lane S re-exported her.glb/him.glb in round 5 (smoother hair, new pose, new
mesh names) after your base a77bd21. Your Blender outfits/wings are excellent (lanes/review/r5-x-y.jpg).
1. Merge main into your branch, adapt to the new S GLBs (mesh/material names, bind pose), re-export outfits if needed.
2. Apply your integration.patch yourself (main.ts factories after createCharacter, net/sync/room for partner sync).
3. Wardrobe UI with lane U's skin classes (src/ui/README.md if present; lane U is skinning panels now): opens from a
   top-right medallion, preview turntable, tabs Trang phục / Cánh / Phụ kiện / Màu, item cards with your thumbnails.
4. You MAY run ONE headless Chromium (playwright) at 844x390 and 1366x768: screenshots of the panel, each outfit
   equipped in the village, each wing type gliding (jump), partner sees the change (two pages, server/room.mjs).
Gates: tsc, check-dau, vite build, node --test all green.
