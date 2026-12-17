import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const installed = join(process.env.ProgramFiles || 'C:/Program Files','Blender Foundation','Blender 5.1','blender.exe');
const blender = process.env.BLENDER_PATH || process.env.BLENDER_EXE || process.env.BLENDER_BIN || process.env.BLENDER ||
  (existsSync(installed) ? installed : 'blender');
const audit = spawnSync(blender,['-b','--factory-startup','--python-exit-code','1','-P','tools/blender/audit.py'],
  {stdio:'inherit',windowsHide:true});
if (audit.error) throw Error(`${audit.error.message}. Set BLENDER_PATH to the Blender executable.`);
if (audit.status!==0) process.exit(audit.status ?? 1);
await import('./pack.mjs');
await import('./textile.mjs');
