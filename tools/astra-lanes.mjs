// Run deep-research lanes on Astra (Responses API + web_search), max 5 concurrent (lauren-agent rule: <=5 Astra lanes).
// Usage: node tools/astra-lanes.mjs research/lanes.json research/  [--only 3,7]
import fs from 'node:fs';
import path from 'node:path';

const env = Object.fromEntries(fs.readFileSync(new URL('../.env', import.meta.url), 'utf8')
  .split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));

const [lanesFile, outDir] = process.argv.slice(2);
const onlyArg = process.argv.indexOf('--only');
const only = onlyArg > 0 ? process.argv[onlyArg + 1].split(',').map(Number) : null;
const { preamble, lanes } = JSON.parse(fs.readFileSync(lanesFile, 'utf8'));
const MAX = Number(process.env.LANES_MAX || 5), TIMEOUT_MS = Number(process.env.LANE_TIMEOUT_MIN || 20) * 60 * 1000, RETRIES = 2;
fs.mkdirSync(outDir, { recursive: true });

function extract(json) {
  const texts = [], sources = new Set();
  for (const item of json.output ?? []) {
    if (item.type === 'message') for (const c of item.content ?? []) {
      if (c.text) texts.push(c.text);
      for (const a of c.annotations ?? []) if (a.url) sources.add(a.url);
    }
  }
  const searches = (json.output ?? []).filter((o) => o.type === 'web_search_call').length;
  return { text: texts.join('\n\n'), sources: [...sources], searches };
}

async function runLane(lane) {
  const file = path.join(outDir, `lane-${String(lane.id).padStart(2, '0')}-${lane.slug}.md`);
  for (let attempt = 1; attempt <= RETRIES + 1; attempt++) {
    const t0 = Date.now();
    try {
      const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
      const res = await fetch(`${env.ASTRA_BASE}/responses`, {
        method: 'POST', signal: ctl.signal,
        headers: { Authorization: `Bearer ${env.ASTRA_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: env.ASTRA_MODEL, reasoning: { effort: 'xhigh' }, tools: [{ type: 'web_search' }], stream: true,
          input: `${preamble}\n\n## Your lane (${lane.id}/10): ${lane.title}\n${lane.task}`,
        }),
      });
      if (!res.ok) { clearTimeout(timer); throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`); }
      // Stream SSE so the Cloudflare tunnel never sees a silent connection (it cuts at ~100 s → HTTP 524).
      let final = null, deltas = '', buf = '';
      const dec = new TextDecoder();
      for await (const chunk of res.body) {
        buf += dec.decode(chunk, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim(); if (data === '[DONE]') continue;
          let ev; try { ev = JSON.parse(data); } catch { continue; }
          if (ev.type === 'response.output_text.delta') deltas += ev.delta;
          if (ev.type === 'response.completed' || ev.type === 'response.incomplete') final = ev.response;
          if (ev.type === 'response.failed' || ev.type === 'error') throw new Error(JSON.stringify(ev).slice(0, 300));
        }
      }
      clearTimeout(timer);
      let { text, sources, searches } = final ? extract(final) : { text: '', sources: [], searches: 0 };
      if (text.length < deltas.length) text = deltas;
      if (text.length < 400) throw new Error(`short answer (${text.length} chars)`);
      const secs = Math.round((Date.now() - t0) / 1000);
      fs.writeFileSync(file, `# Lane ${lane.id}: ${lane.title}\n\n> model ${env.ASTRA_MODEL} xhigh · ${searches} web searches · ${secs}s · attempt ${attempt}\n\n${text}\n\n## Cited URLs\n${sources.map((u) => `- ${u}`).join('\n')}\n`);
      console.log(`lane ${lane.id} OK  ${secs}s  searches=${searches}  chars=${text.length}`);
      return true;
    } catch (e) {
      console.log(`lane ${lane.id} attempt ${attempt} FAIL: ${String(e.message).slice(0, 200)}`);
    }
  }
  return false;
}

const queue = lanes.filter((l) => !only || only.includes(l.id));
let ok = 0;
const workers = Array.from({ length: Math.min(MAX, queue.length) }, async () => {
  while (queue.length) if (await runLane(queue.shift())) ok++;
});
await Promise.all(workers);
console.log(`done: ${ok}/${lanes.filter((l) => !only || only.includes(l.id)).length} lanes OK`);
