# Round 6, lane U: first-time guidance and a photo mode
1. Onboarding for someone who has never played a game: 3-4 gentle hints shown once, in place, with the crafted UI
   (drag the joystick to walk, tap jump, the heart opens "Cùng nhau", golden footprints lead to the next star). Each
   hint dismisses itself when the action is done; never blocks; remembered in storage; "Xem lại hướng dẫn" in menu.
2. Photo mode from the menu: HUD hides, free camera orbit around the couple within bounds, 4 frames (polaroid, gold
   Christmas, snow globe vignette, plain), sticker of the date, save to device (download of a generated PNG via
   canvas.toBlob, no server), pose picker using existing clips. Phone-first at 667x375.
Proof: shots of each hint and each frame at 667x375 and 844x390, node --test green.
