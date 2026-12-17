import type { Character } from './rig';

const models = import.meta.env?.SSR === false
  ? Object.keys(import.meta.glob('/public/characters/vrm/*.vrm', { query: '?url' }))
  : [];

export function hasVrm(name: Character) {
  return models.includes(`/public/characters/vrm/${name}.vrm`);
}
