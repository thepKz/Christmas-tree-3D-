# Round 4, lane F: release blockers from lane V round 5 (p1)
Read lanes/V-qa/ISSUES.md "Vòng 5": V17 (one touch opens AND closes the projector: pointer + synthetic click both
handled / bubbling to the close layer) and V15 (the joystick/control zone takes touches over the three left polaroids;
coordinate with lane U's HUD: hit regions must exclude open UI and the tappable 3D prints in the attic — use the
shared input arbitration if one exists, else add a small one in src/memories and request the HUD side from U in
lanes/F-memories/U-request.md). Root cause, fix every place with the same pattern, touch e2e at 667x375 and 844x390
that taps each polaroid and the projector play/close 5 times. node --test green.
