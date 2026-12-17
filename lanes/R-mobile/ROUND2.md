# Round 2, lane R: apply research 16 + 17 to the real phone experience
Read research/lane-16-mobile-fullscreen-landscape.md and research/lane-17-mobile-webgl-perf-controls.md fully. Then
implement the items that apply to us and are not done yet (list them first in result.md with "already done / doing /
not applicable" per item): iOS Safari (no Fullscreen API on iPhone: Add-to-Home-Screen/standalone manifest path,
minimal-ui tricks, safe areas, 100dvh, toolbar collapse), Android Chrome fullscreen + screen.orientation.lock,
rotate guide timing, input (touch-action, passive listeners, pointer capture, multi-touch: joystick + camera drag +
jump at once), thermal/battery (frame cap 30/60 toggle, dynamic resolution floor per tier, pause when hidden), memory
(texture budget per tier, KTX2/basis if worth it: estimate), first-load size and caching (works with deploy/nginx.conf
and the service worker), WebGL context loss on iOS background.
You may run ONE headless Chromium with touch emulation at 844x390, 667x375, 915x412. Proof: screenshots + numbers.
Own: src/mobile/**, public/manifest*, index.html head, sw (coordinate: no other lane edits these this round).
