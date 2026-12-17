# Round 4, lane AN: V23 remainder — her face must stay readable in the hug (lanes/V-qa/ISSUES.md V23, shots/r9/detail.webp)
Arms now bend 81-100° (good), but in the hug his arm/sleeve and her hair still cover the lower half of her face on
both devices. Re-stage the hug like a film key pose: her cheek rests on his chest/shoulder turned TOWARD the camera
side chosen by framing (src/character/framing.ts), his forearm crosses her upper back below the shoulder blades, not
over her jaw; his chin above her beret; her eyes closed with a soft smile visible. Measure: in both devices' hug
samples, her eyes, nose and mouth landmarks are unoccluded (raycast or screen-space test) in ≥ 90% of hold frames.
Also re-check the cheek kiss and turn-and-smile with the T8 faces. Proof: sheets before/after, occlusion table,
node --test green. Use the faces in main round 43.
