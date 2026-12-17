import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { mkdtemp, rmdir, unlink } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { WebSocket } from 'ws';
import { connect, invitation } from '../../src/net/sync.ts';
import { winter, readLook } from '../../src/wardrobe/style.ts';

const room = new URL('../../server/room.mjs',import.meta.url);
const lines = readFileSync(new URL('room3.patch',import.meta.url),'utf8').split(/\r?\n/);
const block = sign=>lines.filter(line=>line.startsWith(sign+' ')).map(line=>line.slice(1)).join('\n');
const loader = registerHooks({load(url,context,load) {
  const module = load(url,context);
  if (url!==room.href) return module;
  const source = readFileSync(room,'utf8').replaceAll('\r\n','\n');
  if (source.includes(block('+'))) return module;
  assert(source.includes(block('-')),'Room changed, check room3.patch');
  return {...module,source:source.replace(block('-'),block('+'))};
}});
const {createRoomServer,invite} = await import(room.href);
loader.deregister();

test('X3 isolated room with proposed allowlist relays both looks', {timeout:6000}, async context=>{
  const origin = 'https://christmas.example';
  const directory = await mkdtemp(join(tmpdir(),'x3-room-'));
  const server = createRoomServer({directory,origin});
  const link = new URL(await invite(directory,origin));
  const players = [];
  context.after(async()=>{
    for (const session of players) session.close();
    await new Promise(resolve=>server.close(resolve));
    await unlink(join(directory,link.searchParams.get('r')));
    await rmdir(directory);
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  function joinRoom() {
    const ready = Promise.withResolvers(), packet = Promise.withResolvers();
    const session = connect(invitation(link),randomUUID(),{
      dial:()=>new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws',{origin}),
      state(status) { if (status==='connected') ready.resolve(); },
      wardrobe(character,look) { packet.resolve([character,readLook(look)]); },
      event() {},
    });
    players.push(session);
    return {session,ready:ready.promise,packet:packet.promise};
  }
  const first = joinRoom(), second = joinRoom();
  await Promise.all([first.ready,second.ready]);
  const pink = {...winter,outfit:'wool',head:'rose',wings:'ice'};
  const grey = {...winter,outfit:'wool',head:'glasses',wings:'gold'};
  first.session.wardrobe('her',pink);
  second.session.wardrobe('him',grey);
  assert.deepEqual(await first.packet,['him',grey]);
  assert.deepEqual(await second.packet,['her',pink]);
});
