# Round 12, lane G: story and script rewrite (user 19/12: "cốt truyện có vấn đề", "nâng cấp kịch bản")
First audit the current flow end to end (envelope -> village -> quests -> Santa -> finale) and write in result12.md what is confusing, too long, repeated, or has no reason to exist. Then rewrite as a clear 5-act evening (~12-15 min total, every act skippable):
1. Arrival at dusk: letter "Gửi Công Túa", train arrives, snow starts; Anh waits at the station with a lantern. Goal shown: "Thắp sáng cây thông trước nửa đêm".
2. Village errands (choose any order, 3 of 4): get ornaments at the market, help kids build a snowman, find the lost reindeer, deliver cocoa to Santa's workshop. Each gives one light/ornament for the tree and one short memory line.
3. Snowball fight in the square (hook into the snowball system from lane SB if present; else a placeholder trigger) with laughter and a rematch option.
4. Tree lighting: the couple hangs the star together, village gathers, fireworks, music swells.
5. Night sky: sleigh ride with Santa over the village, aurora, final letter and photo; ending choice "Ở lại dạo làng" or "Xem lại kỷ niệm".
Dialogue: natural Vietnamese, warm and playful, short lines (<= 60 chars), Anh calls her "Công Túa"; no repeated lines; NPC barks vary. Quest tracker one line, objective marker in world.
Proof: flow diagram, playthrough screenshots per act at 844x390, timing per act, all gates (typecheck, node --test, vite build).
