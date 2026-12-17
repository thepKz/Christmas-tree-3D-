# Round 7, lane L: download weight of interiors
public/models/village is 9.9 MB after round 6. On a phone link that matters. Without visible loss at 667x375:
texture atlases to KTX2/webp at the sizes actually seen, meshopt + quantization on every GLB, share common props
(books, mugs, stockings, garlands) across rooms as one instanced asset, and make sure each interior loads only on
approach to its door (prefetch at 15 m, idle priority). Target ≤ 5 MB total, no room > 900 KB. Proof: size table
before/after, same-angle renders before/after, first-entry load time on 3G throttle, node --test green.
