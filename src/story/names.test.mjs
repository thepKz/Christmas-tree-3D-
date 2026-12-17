import assert from 'node:assert/strict';
import { test } from 'node:test';
import { characterNames } from './names.ts';

test('names are independently configurable, NFC and readable with older gifts', () => {
  assert.deepEqual(characterNames({herName: '  '}), {her: 'Công Túa', him: 'Anh'});
  assert.deepEqual(characterNames({herName: '  Quỳnh  Chi '.normalize('NFD'), hisName: 'Tuấn\u2014An'}),
    {her: 'Quỳnh Chi', him: 'Tuấn An'});
});
