# Round 4, lane U: one prompt system (p2) + polish
On main 4049e78 two prompt chips exist near Santa: your `.winter-prompt` (hidden, still focusable/clickable via
script and a11y tree) and lane Y's `.noel-meet` (visible, works with tap and G). Doors (lane M) have their own
prompt too. Make ONE system: expose a small API (bus 'prompt:show' {id, label, icon, key, priority} / 'prompt:hide'),
render one chip (highest priority wins), migrate Santa (src/santa/encounter.ts), doors (src/village/doors*.ts),
benches (social) to it with minimal edits in their files, delete the duplicates. Hidden elements must be inert
(not in the a11y tree). Then: the crest nameplates under the menu (r14-menu-667.jpg) sit on top of the scene name
tags: keep a tidy row. Proof: 667x375 Santa/door/bench, e2e: exactly one visible chip, all three act on tap + key.
