# Round 3, lane Z: rebase on main (held)
lane/z-vfx 15a022f fails src/vfx/movement.test.mjs:145 on current main (door halo X off the door point) because main
now registers 8 doors (lane L5 interiors 02,03,05,06,08 + M) and changed thresholds. Merge main, take door positions
from the door registry / bus payload instead of assumptions, node --test fully green, re-shoot the 667x375 sequences.
