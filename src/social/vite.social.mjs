import assert from 'node:assert/strict';
import { mergeConfig } from 'vite';
import root from '../../vite.config.ts';

export const integration = {
  name: 'q-social-in-memory', enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('/src/main.ts') && !code.includes('createSocial')) {
      assert.ok(code.includes('createCharacter, createNet,'));
      return `import { createSocial } from './social';\n${code.replace('createCharacter, createNet,', 'createCharacter, createNet, createSocial,')}`;
    }
    if (id.endsWith('/src/net/index.ts') && !code.includes('socialDial')) {
      assert.ok(code.includes('state: ui.state,'));
      return `import { socialDial } from '../social/channel';\n${code.replace('state: ui.state,', 'state: ui.state, dial: socialDial(ctx),')}`;
    }
  },
};

export default mergeConfig(root, { plugins: [integration] });
