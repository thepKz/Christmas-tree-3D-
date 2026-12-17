# Lane Q: the two characters interact and talk together
Starts after lanes K (characters) and O (room/net) are merged: read their result.md and code first, reuse their APIs
(ctx.player, the room protocol, emote hooks), extend them minimally. Owns `src/social/**`, `public/textures/social/`,
`server/` message types (extend lane O's server, keep its tests green). Read lanes/ART-DIRECTION.md, lanes/TYPE.md.
User (2026-12-17): "the characters can interact and talk together; design it; make it the best product".
1. **Talk**:
   - Text chat with speech bubbles above the speaker's head (anime-style bubble, tail, typewriter reveal, fades after
     6 s, stacks), a compact chat log toggle, Vietnamese IME friendly (composition events!), emoji, max 200 chars,
     sanitised (textContent only), rate-limited server side.
   - Voice chat (push-to-talk + toggle) via WebRTC peer-to-peer, signalling over the room WebSocket, STUN only by default
     (TURN configurable in deploy env), spatial audio: partner's voice panned/attenuated by distance in the village;
     mic level ring under the speaking character; falls back to text silently if mic denied/unsupported.
   - Quick phrases wheel (holding Q / long-press): "Nhớ em", "Lại đây nè", "Đẹp quá", "Ôm cái nào", "Giáng sinh vui vẻ" …
2. **Interactions** (context prompt appears when close, 1.5 m; both must accept for two-person actions):
   hold hands and walk together (hand IK, synced pace), hug (with heart particles + soft music swell), sit together on a
   bench / by the tree (seat anchors from lane M), dance a slow waltz under the tree (procedural, synced), throw snowballs
   (arc + splat + laugh sfx), build a little snowman together (persists in the room), release a sky lantern together (with
   a wish typed by both; lane N's lanterns), take a photo together (photo mode: hides UI, framing, filter, saves PNG locally,
   both get it), write a message in the snow that the other can read (persists in the room).
3. **Single player** (partner not connected): the other character is an AI-light companion that follows, reacts to
   emotes, sits when you sit, and says preset lines (bubbles), so the gift works alone too.
4. Never stuck: every two-person action can be cancelled by either side, times out after 10 s without accept, restores
   control and collision state, resyncs after reconnect.
Proof: two browser tabs side by side doing each interaction (screenshots), node --test for server message validation,
GPU/CPU cost, mobile layout at 375x812.
