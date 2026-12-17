type Resource = Pick<PerformanceResourceTiming, 'name' | 'encodedBodySize' | 'decodedBodySize' | 'responseStatus'>;

export function payload(entries: Resource[], scope: 'media' | 'download' = 'media') {
  let bytes = 0;
  for (const entry of entries) {
    if (entry.responseStatus >= 400) continue;
    if (scope === 'download') {
      if (/^https?:/.test(entry.name)) bytes += entry.encodedBodySize || 0;
      continue;
    }
    if (/\.(?:glb|gltf|vrm|bin|webp|png|jpe?g|avif|ktx2|hdr|exr)(?:[?#]|$)/i.test(entry.name)) {
      bytes += entry.encodedBodySize || entry.decodedBodySize || 0;
    }
  }
  return bytes;
}


export function watchLoad(meter: HTMLElement) {
  const postcard = document.querySelector('#gs-postcard');
  const initial = postcard ? .25 : 0;
  if (postcard) {
    postcard.dispatchEvent(new Event('handoff'));
    const sheet = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"][media="print"]');
    if (!sheet || sheet.sheet) postcard.remove();
    else {
      sheet.addEventListener('load', () => postcard.remove(), { once: true });
      sheet.addEventListener('error', () => postcard.remove(), { once: true });
    }
  }
  let bytes = 0;
  const value = meter.querySelector('span')!;
  const arc = meter.querySelector<SVGCircleElement>('.gs-fill')!;
  arc.style.strokeDashoffset = String(1 - initial);
  function count(entries: PerformanceEntry[]) {
    bytes += payload(entries as PerformanceResourceTiming[], 'download');
    if (!bytes) return;
    meter.dataset.bytes = String(bytes);
    meter.setAttribute('aria-valuetext', bytes.toLocaleString('vi-VN') + ' byte đã tải');
    value.textContent = bytes < 1e6 ? Math.ceil(bytes / 1000) + ' kB' : (bytes / 1e6).toFixed(1).replace('.', ',') + ' MB';
  }
  function advance(event: Event) {
    const { done, total } = (event as CustomEvent<{ done: number; total: number }>).detail;
    if (!(total > 0)) return;
    arc.style.strokeDashoffset = String((1 - initial) * (1 - done / (total + 1)));
    meter.setAttribute('aria-valuemax', String(total + 1));
    meter.setAttribute('aria-valuenow', String(done));
  }
  let observer: PerformanceObserver | undefined;
  try {
    observer = new PerformanceObserver(list => count(list.getEntries()));
    observer.observe({ type: 'resource', buffered: true });
  } catch {}
  window.addEventListener('boot-progress', advance);
  return () => {
    window.removeEventListener('boot-progress', advance);
    if (observer) count(observer.takeRecords());
    observer?.disconnect();
    arc.style.strokeDashoffset = '0';
    meter.setAttribute('aria-valuenow', meter.getAttribute('aria-valuemax') || '100');
  };
}
