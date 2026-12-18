import type { Character } from './rig';

function pause(signal: AbortSignal, ms: number) {
  return new Promise<void>(resolve => {
    const timer = setTimeout(finish,ms);
    function finish() {
      clearTimeout(timer);
      signal.removeEventListener('abort',finish);
      globalThis.removeEventListener?.('online',finish);
      resolve();
    }
    signal.addEventListener('abort',finish,{once:true});
    globalThis.addEventListener?.('online',finish,{once:true});
  });
}

async function download(url: string, lifetime: AbortSignal, retry: boolean) {
  const request = new AbortController();
  const cancel = () => request.abort();
  lifetime.addEventListener('abort',cancel,{once:true});
  let idle = setTimeout(cancel,30000);
  try {
    const response = await fetch(url, { signal:request.signal, priority:'high', cache:retry ? 'reload' : 'default' });
    if (response.status !== 200 || !response.body || /^(text\/|application\/(xhtml\+xml|json|xml)\b)/i.test(response.headers.get('content-type') ?? '')) {
      cancel();
      return;
    }
    const reader = response.body.getReader();
    const parts: Uint8Array<ArrayBuffer>[] = [];
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      clearTimeout(idle);
      idle = setTimeout(cancel,30000);
      parts.push(value);
    }
    const bytes = await new Blob(parts).arrayBuffer();
    return { bytes, cacheable: !response.redirected && !/no-store/i.test(response.headers.get('cache-control') ?? '') };
  } finally {
    clearTimeout(idle);
    lifetime.removeEventListener('abort',cancel);
  }
}

function firstVisit() {
  try {
    const worker = globalThis.navigator?.serviceWorker;
    if (worker && !worker.controller) return worker;
  } catch {}
}

async function remember(worker: ServiceWorkerContainer, who: Character, bytes: ArrayBuffer) {
  const registration = await worker.ready;
  registration.active?.postMessage({type:'vrm',who,bytes},[bytes]);
}

export async function deliver<Model extends {dispose(): void}>(base: string, who: Character, signal: AbortSignal,
  decode: (bytes: ArrayBuffer) => Promise<Model | null>, first: () => void) {
  const url = `${base}characters/vrm/${who}.vrm`;
  for (let attempt = 0; !signal.aborted; attempt++) {
    try {
      const worker = firstVisit();
      const file = await download(url,signal,attempt > 0);
      if (file && !signal.aborted) {
        const rig = await decode(file.bytes);
        if (rig && signal.aborted) { rig.dispose(); return; }
        if (rig) {
          if (worker && file.cacheable) void remember(worker,who,file.bytes).catch(() => {});
          return rig;
        }
      }
    } catch {
      if (signal.aborted) return;
    } finally {
      if (!attempt) first();
    }
    if (!signal.aborted) await pause(signal,Math.min(30000,1000 * 2 ** attempt));
  }
}
