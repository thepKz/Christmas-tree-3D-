# Lane X: wardrobe (kho trang phục) + wings + magical accessories
User (2026-12-17): "many fancy things like wings, a wardrobe of outfits with its own interface, everything magical".
Read lanes/CHARACTER-SPEC.md, lanes/ART-DIRECTION.md, lanes/MOBILE.md, research/lane-18-anime-face-design.md and
lane-19-magic-movement-vfx.md (when present). Characters: Blender GLBs (lanes S/T) now, the user's VRoid VRMs later
(lane W): outfits must work on both (attach to humanoid bones; for VRM, accessories only + texture recolours).
Own: src/wardrobe/**, public/wardrobe/**, tools/blender/wardrobe/**, lanes/X-wardrobe/**.
1. Blender (headless, careful topology, same skeleton): for each character 4 outfits = 1 winter default + 3 magical
   (e.g. "Tuyết Tinh" snow-crystal gown / prince coat, "Đêm Sao" starry cloak, "Đèn Lồng" lantern-festival outfit) as
   swappable mesh sets, plus accessories: 3 wing types (crystal ice wings, golden feather wings, light-ribbon wings,
   animated flap/fold + emissive glow), halo/star crown, scarf variants, earmuffs. Renders you look at and iterate.
2. Wardrobe UI: an elegant panel (opens from a top-right icon, lane U skins it): character preview turntable on the
   left, categories (Trang phục, Cánh, Phụ kiện, Màu), item cards with thumbnails rendered from Blender, equip/try-on
   live, saved per player (localStorage + synced to the partner via lane O's room events).
3. Wings in walk mode: open when jumping and glide (slow fall, sparkle trail) — coordinate with lane Z (VFX) via events
   'wings:open'/'wings:close'.
Budget: each outfit ≤ 12k tris, wings ≤ 4k, textures 1024 webp. Proof: renders + in-game screenshots 844x390 & 1366x768.
