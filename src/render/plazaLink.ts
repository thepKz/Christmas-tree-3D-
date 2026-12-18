let firstPair: Promise<void> | undefined;

export function prioritizePair(loading: Promise<void>) {
  firstPair = loading;
  void loading.then(() => { if (firstPair === loading) firstPair = undefined; });
}

export function beforeExtras() { return firstPair; }

export function plazaLink() {
  const link = globalThis.document?.querySelector?.<HTMLLinkElement>('#plaza-pack');
  return link?.href ? link : undefined;
}

export function preloadFetch(href: string, priority: HTMLLinkElement['fetchPriority'] = 'auto') {
  const doc = globalThis.document;
  if (typeof doc?.head?.append !== 'function' || typeof doc.createElement !== 'function') return;
  const link = doc.createElement('link');
  link.rel = 'preload';
  link.as = 'fetch';
  link.crossOrigin = 'anonymous';
  link.fetchPriority = priority;
  link.href = href;
  doc.head.append(link);
}
