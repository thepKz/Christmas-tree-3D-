# Round 9, lane G: the private link experience (VPS)
The gift is opened from a private link the owner sends. Make every entry case graceful and beautiful:
- first open on a phone in portrait (rotate card), in an in-app browser (Messenger/Zalo/Instagram webviews: detect
  and show "Mở bằng trình duyệt" with a copy-link button; the game still tries to run), iOS Safari without
  fullscreen API (use the standalone/PWA path or a "Thêm vào màn hình chính" hint once), low-power mode;
- slow 3G first load: the envelope appears within 2 s with a real progress ring, assets stream in priority order;
- wrong/expired room key: a kind message and "Chơi một mình" instead of an error;
- second visit: instant from cache, welcome back.
No new downloads (list wanted ones in DOWNLOADS.md; do NOT run download scripts — fonts in round 8 were an exception
the coordinator reviewed). Proof: 667x375 shots of each case (emulated UA where needed), node --test green.
