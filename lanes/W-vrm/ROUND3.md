# Round 3, lane W: keep the VRoid path ready for the user's own models
The user said he will make the couple in VRoid himself. Main changed a lot (S7 adult bodies 1.80/1.70, K7 shading,
X wardrobe, Q social, K8 camera close-ups in progress). Re-verify the drop-in path end to end with your CC0 fixtures
(tools/vrm/fixtures, never shipped): put a VRM at public/characters/vrm/her.vrm / him.vrm (in a temp copy only), check
scale normalisation to 1.70/1.80 m, K7 look on MToon (black hair sheen, porcelain skin), all clips retargeted
(walk/run/jump/wave/hug/dance/sit), wardrobe behaviour (VRM: outfits hidden or a clear "VRM giữ trang phục gốc" note),
nameplates and close-up camera framing, spring bones (hair) stable at 30 fps. Then write docs/VROID.md in
Vietnamese: VRoid export settings (VRM 0.x/1.0, texture size, polygon budget), file names, where to put them,
how to test with ?vrm, known limits. Proof: 667x375 shots with a fixture, node --test green. Do not commit fixtures.
