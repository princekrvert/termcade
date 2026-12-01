import test from 'node:test';
import assert from 'node:assert/strict';
import { CREATURE_SPRITES, renderHalfBlockSprite } from './creatureSprites';

test('renderHalfBlockSprite packs 8 pixel rows into 4 half-block terminal rows with colors', () => {
  for (const id of Object.keys(CREATURE_SPRITES)) {
    const grid = renderHalfBlockSprite(id);
    assert.equal(grid.length, 4, `${id} should pack 8 pixel rows into 4 terminal rows`);
    assert.equal(grid[0].length, 12, `${id} should be 12 columns wide`);
    const hasColoredBlocks = grid.some((row) =>
      row.some((cell) => cell.char !== ' ' && cell.fg !== null),
    );
    assert.equal(hasColoredBlocks, true, `${id} must contain colored half-block pixels`);
  }
});
