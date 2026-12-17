# Round 2, lane W: robust VRM loading + match K's new face shading
1. Root bug (coordinator, 667x375): with no user VRM present, GET characters/vrm/her.vrm returns index.html (dev server
   SPA fallback; nginx may do the same), GLTFLoader.parse throws an UNCAUGHT "Unexpected token '<'" in the console.
   Check status + content-type + the 'glTF' magic bytes before parsing; never throw uncaught; log one info line.
   Also check deploy/nginx.conf: .vrm/.glb missing files must 404, not fall back to index.html.
2. When lane K's round-6 face/hair shading lands (K writes a patch for you if needed: lanes/K-character/*.patch), tune
   MToon params to match: shade colour, rim, outline width by distance, face shadow (VRM has no SDF: use MToon shading
   shift/toony tuned per research/lane-18-anime-face-design.md VRoid section).
3. Test with tools/vrm/fixtures (never shipped). Screenshots in the fitting room and in walk mode at 667x375.
