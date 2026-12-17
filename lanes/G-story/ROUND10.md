# Round 10, lane G: make the postcard part of the normal build
Your round 9 postcard plugin lives in lanes/G-story/vite.gift.mts with assets under lanes/. The VPS release
(deploy/release.sh) runs the default build, so the postcard would be lost. Move the plugin into vite.config.ts
(apply: 'build' only), move its assets under src/story/ (or public/ if fetched), keep the dev server unchanged, and
make deploy/release.sh + docs use the one default build. Add a test that the built dist/index.html contains the card
and no fonts.googleapis link. Proof: build output, the test, a 3G-throttled first paint shot at 667x375.
