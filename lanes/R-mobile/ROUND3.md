# Round 3, lane R: real phones
Notches and home indicators (safe-area insets in landscape on both sides), 90/120 Hz screens (frame pacing, cap at
60 on tier 0/1 to save battery), thermal (drop tier after sustained frame time > 22 ms for 10 s, recover later,
no flicker), page hidden/shown (pause audio and simulation), haptics on jump/land/hug where supported,
orientation lock attempt after fullscreen, Android back button closes the top panel instead of leaving. Proof: emulated
devices (iPhone 15, Pixel 8, Galaxy A-series small) at their landscape sizes, node --test green.
