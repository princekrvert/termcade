import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCobraCommand } from './cliParser';

test('parseCobraCommand parses play, scores, verify, doctor, and errors accurately', () => {
  assert.deepEqual(parseCobraCommand('termcade play snake --wrap'), {
    type: 'LAUNCH_GAME',
    game: 'snake',
    wallWrap: true,
  });

  assert.deepEqual(parseCobraCommand('termcade play pokemon'), {
    type: 'LAUNCH_GAME',
    game: 'pokemon',
  });

  assert.deepEqual(parseCobraCommand('termcade scores --game snake --verify'), {
    type: 'SHOW_SCORES',
    game: 'snake',
    verify: true,
  });

  assert.deepEqual(parseCobraCommand('termcade doctor'), {
    type: 'SHOW_DOCTOR',
  });

  const unknown = parseCobraCommand('termcade play doom');
  assert.equal(unknown.type, 'ERROR');
});
