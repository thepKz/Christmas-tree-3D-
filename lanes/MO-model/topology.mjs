export function brokenFans(indices, vertex) {
  const fans = new Map(), broken = new Set();
  for (let offset=0; offset<indices.length; offset+=3) {
    for (let corner=0; corner<3; corner++) {
      const center = vertex[indices[offset+corner]];
      const from = vertex[indices[offset+(corner+1)%3]];
      const to = vertex[indices[offset+(corner+2)%3]];
      if (!fans.has(center)) fans.set(center,new Map());
      const ring = fans.get(center);
      if (ring.has(from) || center===from) broken.add(center);
      ring.set(from,to);
    }
  }
  for (const [center,ring] of fans) {
    if (ring.size<3) broken.add(center);
    const start = ring.keys().next().value;
    let point = start;
    while (ring.has(point)) {
      const next = ring.get(point);
      ring.delete(point);
      point = next;
    }
    if (point!==start || ring.size) broken.add(center);
  }
  return broken;
}
