# Lane DEP: ready to host on the user's VPS (no real deploy: the coordinator deploys after approval)
Goal: a reproducible production build + server setup the user can run on a Linux VPS with one script.
- `npm run build` output in dist/ with hashed assets; check sizes (report per-folder MB) and gzip/brotli precompression
  (vite plugin or a post-build script, no new heavy deps without noting them).
- deploy/nginx.conf (lane O wrote cache headers: review and complete): HTTPS-ready server block, brotli/gzip,
  immutable for hashed assets, no-cache for index.html/sw.js/gift/config.json, correct MIME for .glb/.vrm/.ktx2/.webp,
  404 (not SPA fallback) for missing model/texture files, SPA fallback only for HTML routes, the WebSocket path used by
  lane O/Q social (read src/net/** for the URL) proxied to the node room server if there is one (document how to run
  it with systemd), basic rate limit on the socket path.
- deploy/README.md in Vietnamese: steps from a fresh Ubuntu VPS (nginx, certbot, node), how to update the gift
  (config.json, photos), how the private link/password works (lane O), how to roll back.
- deploy/smoke.mjs: given a base URL, checks index, sw.js, config, one GLB (magic bytes), 404 for a missing GLB,
  cache headers; run it against a local nginx-equivalent (e.g. `npx vite preview` won't do headers: write a tiny node
  static server in deploy/ that mimics the nginx rules for local testing) and paste the output.
