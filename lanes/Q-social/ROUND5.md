# Round 5, lane Q: make the social layer visible, placed and proven
Your round-1 work is merged on main together with G (Dao lang entry), K (walk HUD redesign by the coordinator, see
lanes/MOBILE.md "HUD zones") and R (mobile). Nothing of the social UI has been seen in a browser yet.
1. Place every social control in the HUD zones from lanes/MOBILE.md: chat/voice icons in the top-right row (right to left,
   left of the letter icon), contextual two-person actions (hug, hold hands, sit, dance, snowball, photo) as icon medallions
   on the bottom-right action arc (appear only when the partner is within range), quick-phrase wheel from a long-press on
   the chat icon; chat input sits above the on-screen keyboard (lane R's visualViewport handling). Icon-only in game,
   aria-labels in Vietnamese. Lane U is restyling all UI art in parallel: use plain classes + CSS variables so U can skin
   them; do not hardcode heavy styles.
2. Single-player companion must be visible and alive near the tree when no partner is connected.
3. Key binding conflict: Q key now opens phrases and steals K's turn-left: move phrases to T (or Tab) and keep Q/E turning.
4. Prove it: you MAY now run ONE headless Chromium (playwright) at a time at 844x390 and 1366x768: two pages in the same
   room (start server/room.mjs locally), screenshots of chat bubbles, each two-person action, companion, keyboard open;
   node --test green. Put shots in lanes/Q-social/shots/.
