# Round 3, lane F: their memories inside the village (the heart of the gift)
public/gift/config.json holds the couple's photos (m1..m6.jpg, captions, dates) and v1.mp4. Lane L built the moonlit
attic (interior 06) with photo strings and the tree plaza already shows memories. Make memories a place to visit:
- Attic room 06: the photos hang on the fairy-light strings as polaroids (clothespins, slight sway, warm light); tap a
  polaroid -> it flies to the camera, shows caption + date, swipe for next; the video v1.mp4 plays on a small vintage
  projector screen in the attic (tap to play with sound, ducks the music via the sound bus).
- Optional: a lantern path in the village that leads to the attic door (subtle, no extra UI).
- Everything reads from config (any number of photos 1..24, missing files skipped gracefully, lazy-loaded textures,
  KTX2/webp sizes for phones), no hard-coded names.
Proof: 667x375 + 1366x768 inside room 06, the viewer, the video playing; node --test green.
