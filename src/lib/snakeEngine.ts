export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface Point {
  x: number;
  y: number;
}

export interface SnakeGameState {
  width: number;
  height: number;
  snake: Point[];
  direction: Direction;
  queuedDirection: Direction | null;
  food: Point;
  bonusFood: (Point & { ttl: number }) | null;
  score: number;
  applesEaten: number;
  level: number;
  status: 'READY' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
  wallWrap: boolean;
  lastEvent: 'NONE' | 'EAT' | 'BONUS' | 'COLLISION';
}

export function isOppositeDirection(a: Direction, b: Direction): boolean {
  return (
    (a === 'UP' && b === 'DOWN') ||
    (a === 'DOWN' && b === 'UP') ||
    (a === 'LEFT' && b === 'RIGHT') ||
    (a === 'RIGHT' && b === 'LEFT')
  );
}

export function spawnFreePoint(
  width: number,
  height: number,
  occupied: Point[],
  rng: () => number = Math.random,
): Point {
  const occupiedSet = new Set(occupied.map((p) => `${p.x},${p.y}`));
  const free: Point[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!occupiedSet.has(`${x},${y}`)) {
        free.push({ x, y });
      }
    }
  }
  if (free.length === 0) {
    return { x: 0, y: 0 };
  }
  const idx = Math.floor(rng() * free.length) % free.length;
  return free[idx];
}

export function createInitialSnakeState(
  width = 24,
  height = 14,
  wallWrap = false,
  rng: () => number = Math.random,
): SnakeGameState {
  const startX = Math.floor(width / 3);
  const startY = Math.floor(height / 2);
  const snake: Point[] = [
    { x: startX, y: startY },
    { x: startX - 1, y: startY },
    { x: startX - 2, y: startY },
  ];
  const food = spawnFreePoint(width, height, snake, rng);
  return {
    width,
    height,
    snake,
    direction: 'RIGHT',
    queuedDirection: null,
    food,
    bonusFood: null,
    score: 0,
    applesEaten: 0,
    level: 1,
    status: 'PLAYING',
    wallWrap,
    lastEvent: 'NONE',
  };
}

export function resizeSnakeBoard(
  state: SnakeGameState,
  nextWidth: number,
  nextHeight: number,
  rng: () => number = Math.random,
): SnakeGameState {
  const width = Math.max(10, Math.round(nextWidth));
  const height = Math.max(8, Math.round(nextHeight));
  if (width === state.width && height === state.height) {
    return state;
  }

  // Clamp snake coordinates safely inside the new board bounds without self-overlap
  const seen = new Set<string>();
  const clampedSnake: Point[] = [];
  for (const seg of state.snake) {
    const clamped = {
      x: Math.max(0, Math.min(width - 1, seg.x)),
      y: Math.max(0, Math.min(height - 1, seg.y)),
    };
    const key = `${clamped.x},${clamped.y}`;
    if (!seen.has(key)) {
      seen.add(key);
      clampedSnake.push(clamped);
    }
  }

  const snake =
    clampedSnake.length >= 2
      ? clampedSnake
      : [
          { x: Math.floor(width / 3), y: Math.floor(height / 2) },
          { x: Math.max(0, Math.floor(width / 3) - 1), y: Math.floor(height / 2) },
        ];

  const foodOutOfBounds =
    state.food.x >= width ||
    state.food.y >= height ||
    snake.some((s) => s.x === state.food.x && s.y === state.food.y);
  const food = foodOutOfBounds ? spawnFreePoint(width, height, snake, rng) : state.food;

  const bonusFood =
    state.bonusFood &&
    state.bonusFood.x < width &&
    state.bonusFood.y < height &&
    !snake.some((s) => s.x === state.bonusFood!.x && s.y === state.bonusFood!.y)
      ? state.bonusFood
      : null;

  return {
    ...state,
    width,
    height,
    snake,
    food,
    bonusFood,
  };
}

export function queueSnakeDirection(state: SnakeGameState, next: Direction): SnakeGameState {
  if (state.status !== 'PLAYING') return state;
  if (isOppositeDirection(state.direction, next) || state.direction === next) {
    return state;
  }
  return {
    ...state,
    queuedDirection: next,
  };
}

export function getTickIntervalMs(level: number): number {
  return Math.max(70, 155 - (level - 1) * 12);
}

export function stepSnake(
  state: SnakeGameState,
  rng: () => number = Math.random,
): SnakeGameState {
  if (state.status !== 'PLAYING') {
    return state;
  }

  const direction = state.queuedDirection ?? state.direction;
  const head = state.snake[0];
  let nextX = head.x;
  let nextY = head.y;

  if (direction === 'UP') nextY -= 1;
  if (direction === 'DOWN') nextY += 1;
  if (direction === 'LEFT') nextX -= 1;
  if (direction === 'RIGHT') nextX += 1;

  if (state.wallWrap) {
    nextX = (nextX + state.width) % state.width;
    nextY = (nextY + state.height) % state.height;
  } else if (nextX < 0 || nextX >= state.width || nextY < 0 || nextY >= state.height) {
    return {
      ...state,
      direction,
      queuedDirection: null,
      status: 'GAME_OVER',
      lastEvent: 'COLLISION',
    };
  }

  const nextHead: Point = { x: nextX, y: nextY };
  const ateFood = nextHead.x === state.food.x && nextHead.y === state.food.y;
  const ateBonus =
    state.bonusFood !== null &&
    nextHead.x === state.bonusFood.x &&
    nextHead.y === state.bonusFood.y;

  // Tail moves away unless the snake grows this tick
  const bodyToCheck = ateFood || ateBonus ? state.snake : state.snake.slice(0, -1);
  if (bodyToCheck.some((seg) => seg.x === nextHead.x && seg.y === nextHead.y)) {
    return {
      ...state,
      direction,
      queuedDirection: null,
      status: 'GAME_OVER',
      lastEvent: 'COLLISION',
    };
  }

  const nextSnake =
    ateFood || ateBonus
      ? [nextHead, ...state.snake]
      : [nextHead, ...state.snake.slice(0, -1)];

  let score = state.score;
  let applesEaten = state.applesEaten;
  let food = state.food;
  let bonusFood = state.bonusFood
    ? state.bonusFood.ttl > 1
      ? { ...state.bonusFood, ttl: state.bonusFood.ttl - 1 }
      : null
    : null;
  let lastEvent: SnakeGameState['lastEvent'] = 'NONE';

  if (ateFood) {
    applesEaten += 1;
    score += 10 * state.level;
    lastEvent = 'EAT';
    const occupied = bonusFood ? [...nextSnake, bonusFood] : nextSnake;
    food = spawnFreePoint(state.width, state.height, occupied, rng);
    if (applesEaten % 5 === 0 && !bonusFood) {
      const bPos = spawnFreePoint(state.width, state.height, [...nextSnake, food], rng);
      bonusFood = { ...bPos, ttl: 28 };
    }
  }

  if (ateBonus) {
    score += 35 * state.level;
    bonusFood = null;
    lastEvent = 'BONUS';
  }

  const level = Math.min(8, 1 + Math.floor(applesEaten / 4));

  return {
    ...state,
    snake: nextSnake,
    direction,
    queuedDirection: null,
    food,
    bonusFood,
    score,
    applesEaten,
    level,
    lastEvent,
  };
}
