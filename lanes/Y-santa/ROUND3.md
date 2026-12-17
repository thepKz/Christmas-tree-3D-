# Round 3, lane Y: Santa as a memorable moment
Santa is in game (lanes/review/r7-santa-667.jpg). Make the encounter special: approaching shows the floating prompt chip
(lane U round 3 is building it: use its API if merged, else a bus event 'prompt:show'); talking opens a short dialogue
(3 lines, Vietnamese, warm, mentions herName from config) with portrait; he gives a gift box that flies into the
inventory with a sparkle; reindeer idle animations (head turn, ear flick, nuzzle, the red nose pulses); sleigh bells
sound cue ('sleigh-bells', lane I plays it). Once per visit he waves goodbye and the sleigh lifts off over the plaza
toward the moon (reuses the finale path). Keep draw calls ≤ +6, no new downloads.
Proof: 667x375 sequence + 1366x768, node --test green.
