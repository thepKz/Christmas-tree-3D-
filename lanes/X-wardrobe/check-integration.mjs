import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import ts from 'typescript';

const patch = readFileSync(new URL('integration.patch',import.meta.url),'utf8').replaceAll('\r','');
const files = new Map();
for (const block of patch.split('diff --git ').slice(1)) {
  const path = resolve(block.split(' ')[0].slice(2));
  const input = readFileSync(path,'utf8').replaceAll('\r','').split('\n');
  const hunks = block.split(/^@@ /m).slice(1);
  for (const hunk of hunks.reverse()) {
    const [header,...lines] = hunk.trimEnd().split('\n');
    const start = Number(header.match(/^-(\d+)/)[1])-1;
    const before = lines.filter(line=>!line.startsWith('+')).map(line=>line.slice(1));
    const after = lines.filter(line=>!line.startsWith('-')).map(line=>line.slice(1));
    assert.deepEqual(input.slice(start,start+before.length),before);
    input.splice(start,before.length,...after);
  }
  files.set(path,input.join('\n'));
}
assert.equal(files.size,4);
const config = ts.readConfigFile('tsconfig.json',ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(config.config,ts.sys,resolve('.'));
const host = ts.createCompilerHost(parsed.options);
const read = host.readFile;
host.readFile = path => files.get(resolve(path)) ?? read(path);
const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram(parsed.fileNames,parsed.options,host));
assert.equal(diagnostics.length,0,ts.formatDiagnostics(diagnostics,host));
console.log('TypeScript + in-memory patch: 0 diagnostics');

const code = ts.transpileModule(files.get(resolve('src/net/sync.ts')),{
  compilerOptions:{ module:ts.ModuleKind.ESNext, target:ts.ScriptTarget.ES2022 },
}).outputText;
const {connect} = await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const {winter} = await import('../../src/wardrobe/style.ts');
const packets = [], received = [];
function endpoint() {
  const socket = { readyState:1, bufferedAmount:0, send:line=>packets.push(JSON.parse(line)), close() {} };
  const session = connect({room:'r'.repeat(22),key:'k'.repeat(43),endpoint:'mock'},'fixture',{
    dial:()=>socket, state:()=>{}, event:()=>assert.fail('unrelated event'),
    wardrobe:(character,look)=>received.push({character,look}),
  });
  const deliver = packet=>socket.onmessage({data:JSON.stringify(packet)});
  deliver({type:'joined'});
  return { session,deliver };
}
const sender = endpoint(), peer = endpoint();
const look = {...winter,wings:'ice',outfit:'snow'};
sender.session.wardrobe('her',look);
assert.deepEqual(packets,[{type:'event',action:'wardrobe',character:'her',look}]);
peer.deliver({...packets[0],self:true});
peer.deliver({...packets[0],self:false});
assert.deepEqual(received,[{character:'her',look}]);
sender.session.close();
peer.session.close();
console.log('Two mocked transport endpoints: 1 wardrobe packet, 1 peer delivery, no self echo');

async function measure(integrated) {
  const output = await build({logLevel:'silent',build:{write:false},plugins:integrated ? [{
    name:'wardrobe-review',enforce:'pre',load(id) {return files.get(resolve(id));},
  }] : []});
  const entries = (Array.isArray(output) ? output : [output]).flatMap(bundle=>bundle.output);
  const bundles = entries.filter(entry=>/\.(js|css)$/.test(entry.fileName));
  const includes = bundles.some(entry=>entry.type==='chunk' && Object.keys(entry.modules).some(path=>path.endsWith('/wardrobe/index.ts')));
  assert.equal(includes,integrated);
  let total = 0, gzip = 0;
  for (const entry of bundles) {
    const bytes = Buffer.from(entry.type==='chunk' ? entry.code : entry.source);
    total += bytes.length;
    gzip += gzipSync(bytes).byteLength;
  }
  return { total, gzip };
}
const base = await measure(false), integrated = await measure(true);
console.log('JS+CSS', {base, integrated, delta:integrated.total-base.total, gzipDelta:integrated.gzip-base.gzip});
