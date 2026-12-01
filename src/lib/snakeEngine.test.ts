import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialSnakeState,
  getTickIntervalMs,
  queueSnakeDirection,
  stepSnake,
} from './snakeEngine';

test('snake moves right on initial step and rejects 180-degree reversal', () => {
  const initial = createInitialSnakeState(20, 12, false, () => 0.1);
  const startHead = initial.snake[0];

  const reversed = queueSnakeDirection(initial, 'LEFT');
  assert.equal(reversed.queuedDirection, null);

  const turned = queueSnakeDirection(initial, 'DOWN');
  assert.equal(turned.queuedDirection, 'DOWN');

  const stepped = stepSnake(initial, () => 0.5);
  assert.equal(stepped.snake[0].x, startHead.x + 1);
  assert.equal(stepped.snake[0].y, startHead.y);
  assert.equal(stepped.status, 'PLAYING');
});

test('snake grows, increments score, and ramps speed when eating food', () => {
  const state = createInitialSnakeState(20, 12, false, () => 0.2);
  const head = state.snake[0];
  const rigged = {
    ...state,
    food: { x: head.x + 1, y: head.y },
  };

  const next = stepSnake(rigged, () => 0.7);
  assert.equal(next.snake.length, state.snake.length + 1);
  assert.equal(next.applesEaten, 1);
  assert.equal(next.score, 10);
  assert.equal(next.lastEvent, 'EAT');
  assert.ok(getTickIntervalMs(4) < getTickIntervalMs(1));
});

test('snake triggers GAME_OVER on solid wall collision and wraps when wallWrap is enabled', () => {
  const solid = createInitialSnakeState(10, 10, false, () => 0.5);
  const atEdge = {
    ...solid,
    snake: [
      { x: 9, y: 5 },
      { x: 8, y: 5 },
      { x: 7, y: 5 },
    ],
    food: { x: 0, y: 0 },
  };
  const crashed = stepSnake(atEdge);
  assert.equal(crashed.status, 'GAME_OVER');
  assert.equal(crashed.lastEvent, 'COLLISION');

  const wrapped = stepSnake({ ...atEdge, wallWrap: true });
  assert.equal(wrapped.status, 'PLAYING');
  assert.equal(wrapped.snake[0].x, 0);
  assert.equal(wrapped.snake[0].y, 5);
});
