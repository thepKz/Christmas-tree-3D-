# Round 4, lane G: the walk mode entry and the full flow
Evidence: in `lanes/review/r3-village.jpg` there is no way to start walking; lane K's walk mode only starts on the
`mode:change` event. Lanes K (character), O (room), R (mobile, still running), Q (social, starting now) exist.
Own: src/story/**. Design the flow end to end: envelope → reveal → explore → a beautiful "Dạo làng" button (and in the room
case, show the partner's presence) → walk mode (emit 'mode:change' {mode:'walk'}; disable your camera-controls; K takes the
camera) → a "Về ngắm cây" button returns to story mode (emit 'mode:change' {mode:'story'}). The letter and memories must
still open from walk mode (walking up to a hanging photo and pressing interact opens it: coordinate through the existing
'memory:open' event). Finale must work from both modes. Keyboard: E/Enter interact, Esc back. Touch: buttons in the safe area.
Use lanes/TYPE.md tokens. Proof: screenshots of each step at 1366x768 and 844x390, no console errors.
