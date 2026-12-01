import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESET_DIMENSIONS,
  calculateAdaptiveLayout,
  measureTerminalColsRows,
} from './terminalLayout';
import { createInitialSnakeState, resizeSnakeBoard } from './snakeEngine';

test('calculateAdaptiveLayout differentiates Termux compact, Desktop diagonal, and too-small screens', () => {
  const termux = calculateAdaptiveLayout(PRESET_DIMENSIONS.termux.cols, PRESET_DIMENSIONS.termux.rows);
  assert.equal(termux.isCompact, true);
  assert.equal(termux.isTooSmall, false);
  assert.equal(termux.pokemonLayout, 'compact');
  assert.ok(termux.snakeBoardWidth >= 12 && termux.snakeBoardWidth <= 22);

  const wide = calculateAdaptiveLayout(PRESET_DIMENSIONS.wide.cols, PRESET_DIMENSIONS.wide.rows);
  assert.equal(wide.isCompact, false);
  assert.equal(wide.isTooSmall, false);
  assert.equal(wide.pokemonLayout, 'diagonal');
  assert.ok(wide.snakeBoardWidth > termux.snakeBoardWidth);

  const tiny = calculateAdaptiveLayout(36, 14);
  assert.equal(tiny.isTooSmall, true);
});

test('measureTerminalColsRows maps pixel container bounds into valid terminal columns and rows', () => {
  const narrow = measureTerminalColsRows(360, 460);
  const desktop = measureTerminalColsRows(940, 620);
  assert.ok(desktop.cols > narrow.cols);
  assert.ok(desktop.rows > narrow.rows);
});

test('resizeSnakeBoard safely clamps snake segments and relocates out-of-bounds food', () => {
  const initial = createInitialSnakeState(30, 18, false, () => 0.9);
  const rigged = {
    ...initial,
    snake: [
      { x: 28, y: 16 },
      { x: 27, y: 16 },
      { x: 26, y: 16 },
    ],
    food: { x: 29, y: 17 },
  };
  const shrunk = resizeSnakeBoard(rigged, 16, 10, () => 0.2);
  assert.equal(shrunk.width, 16);
  assert.equal(shrunk.height, 10);
  assert.ok(shrunk.snake.every((s) => s.x < 16 && s.y < 10));
  assert.ok(shrunk.food.x < 16 && shrunk.food.y < 10);
});
