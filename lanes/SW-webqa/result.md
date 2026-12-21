# SW-webqa result

## Done
- `src/ui/walk-hud.css` (appended, plus line 156): HUD text floor 13px for `.gs-nameplate`, `.walk-switch .gs-ribbon`, `.gs-goal-step`, `.gs-objective b/small` (were 12px / 11.2px / 12.8px, caused by story.css:790-800, guide.css:52,125); `.winter-name` 12px -> 13px (walk-hud.css:156); `.sb-start` 40 -> 44px min-height (cause combat.css:9); desktop `.sb-start` moved 52px -> 172px from right so it no longer covers chat/mail/sound buttons (combat.css:7).
- `src/mobile/mobile.css:21`: `.gs-expand` hidden while `.memories-view[open]` or `.memories-enter:focus-visible` (overlapped memories-enter 46x42 and gs-sound 44x46).
- `lanes/SW-webqa/audit.cjs`: machine audit (page scroll, offscreen, targets <44, text <13, overlaps) across 4 viewports and 12 steps.

## Evidence
Before/after screenshots: `lanes/SW-webqa/before|after/{welcome,after-start,hud,together,memories,letter,...}-{844x390,390x844,1366x768,1920x1080}.png`. Looked at: before/after hud 844x390, hud 1366x768, welcome first/return 844x390, together 844x390.
Audit findings: before 65 -> after 3 (all remaining listed below). Examples before: `small-target button.sb-start 139x40`; `overlap button.memories-enter x button.winter-menu 42x42`; desktop `overlap button.walk-icon x button.sb-start 46x40`; `small-text small 11.2px "1/6 · Đọc thư"`.
- Welcome "Chào mừng trở lại" at 844x390: NO page scrollbar reproduced (scrollWidth == 844), both first and return visits, all 4 viewports.
- Portrait 390x844 welcome: 0 findings.
- tsc: exit 0. `vite build`: "built in 966ms". `node --test`: tests 533, pass 533, fail 0.

## Not verified
- Audit steps menu-open, wardrobe, settings, photo, and together (portrait/desktop) failed to tap in the headless script (selector timeouts), so those panels were NOT machine-audited. Portrait/desktop HUD steps (`.gs-walk` tap at 390x844 timed out) were not reached.
- Snowball game, finale, album grid not audited. Touch targets inside open dialogs unchecked.
- 3 remaining audit hits: `span 0px "✧"` (decorative, aria-hidden, font-size 0 on guide toggle: false positive) x2; `span 11.6px "A ♥ E"` wax-seal monogram (story, decorative).

## Requests to coordinator (src/story/**, SE-envelope)
- `src/story/story.css` wax seal monogram "A ♥ E" renders 11.6px at 844x390 (decorative, optional bump).
- `.gs-nameplate`/`.gs-ribbon` 12px in story.css:790-800 and `.gs-goal-step` guide.css:52, `.gs-objective small` guide.css:125 (.7rem): I override from walk-hud.css; better to change at source.
