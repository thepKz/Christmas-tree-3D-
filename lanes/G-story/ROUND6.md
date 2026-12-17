# Round 6, lane G: entry flow, returning visits, names (user: "tối ưu hơn nữa ... cách vào, đảm bảo lưu cache và tên nhân vật")
1. Entry: first visit = envelope -> letter -> village as now. Returning visit (localStorage per link/room): skip to a
   short "Chào mừng trở lại, <herName>" card with two big choices "Vào làng" (default, 1 tap) and "Đọc lại thư";
   remember last character picked, last outfit (lane X stores it), sound on/off, and spawn where they left (or the
   tree if > 1 h). Never block on network: everything from the service worker cache when offline (lane O owns sw.js;
   if you need a path cached, write it in lanes/G-story/O-request.md, do not edit sw.js).
2. Names: config gift/config.json gets herName ("Công Túa") and hisName (default "Anh"); show them as small elegant
   name tags (lane U skin) above each character in walk mode (fade with distance, never over the face), on the
   character crests (top-left), in chat bubbles and in the wardrobe title. grep every UI string addressing her/him.
   Lane O is also renaming two labels in round 3: if both of you touch the same string, keep config-driven.
3. Loading: a progress ring with real bytes (models, textures) on the envelope screen so the first tap never waits.
Proof: headless Chromium 667x375 first visit, reload (returning), offline reload; screenshots + timings.
