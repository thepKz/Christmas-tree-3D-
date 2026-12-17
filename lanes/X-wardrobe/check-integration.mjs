import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { connect } from '../../src/net/sync.ts';

const files = new Map(['src/main.ts','src/net/index.ts','src/net/sync.ts'].map(path=>[
  resolve(path),execFileSync('git',['show','5fe3f0c:'+path],{encoding:'utf8'}),
]));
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
  const output = await build({logLevel:'silent',build:{write:false},plugins:!integrated ? [{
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
