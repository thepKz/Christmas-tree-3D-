# Round 12, lane K: a character shader with an anime-film finish, mobile cost
Target the look of high-end anime action-RPG characters (original implementation): per-material ramp textures
(skin, hair, cloth, metal, fur trim) with a warm shadow tint, face shading from the SDF map (no hard noise on the
face), hair angel-ring specular following the head, metallic matcap for gold buttons, rim light from the scene key,
inverted-hull outline with smoothed normals baked into a vertex attribute, width by distance and per-material
colour (dark warm, never pure black), soft self-shadow only on the body (not the face). Keep ≤ 6 draw calls per
character at tier 1 and ≤ 4 at tier 0. Proof: before/after close-up and play distance, under lamp, moon, firelight;
draw call and shader instruction counts; node --test green.
