export type ElementType = 'Fire' | 'Water' | 'Grass' | 'Electric' | 'Normal';

export interface Move {
  id: string;
  name: string;
  type: ElementType;
  power: number;
  kind: 'ATTACK' | 'HEAL' | 'CAPTURE';
  description: string;
}

export interface Creature {
  id: string;
  name: string;
  type: ElementType;
  level: number;
  hp: number;
  maxHp: number;
  attack: number;
  asciiArt: string[];
  moves: Move[];
}

export interface PokemonBattleState {
  phase: 'SELECT_STARTER' | 'BATTLE' | 'VICTORY' | 'DEFEAT';
  player: Creature | null;
  enemy: Creature | null;
  streak: number;
  capturedCount: number;
  score: number;
  xp: number;
  xpToNext: number;
  orbsRemaining: number;
  lastDamageDealt: number | null;
  lastDamageTaken: number | null;
  logs: string[];
  lastEffect: 'NONE' | 'HIT' | 'SUPER' | 'HEAL' | 'CAPTURE' | 'KO';
}

export const STARTERS: Creature[] = [
  {
    id: 'pyrokit',
    name: 'Pyrokit',
    type: 'Fire',
    level: 5,
    hp: 64,
    maxHp: 64,
    attack: 16,
    asciiArt: [
      '   /\\_/\\   ',
      '  ( o.o )  ',
      '  />🔥<\\   ',
      '   /   \\   ',
    ],
    moves: [
      { id: 'ember', name: 'Ember Burst', type: 'Fire', power: 18, kind: 'ATTACK', description: 'Fire strike (2x vs Grass)' },
      { id: 'claw', name: 'Quick Claw', type: 'Normal', power: 13, kind: 'ATTACK', description: 'Reliable physical slash' },
      { id: 'rest', name: 'Warm Rest', type: 'Fire', power: 20, kind: 'HEAL', description: 'Restore 20 HP' },
      { id: 'orb', name: 'Throw Orb', type: 'Normal', power: 0, kind: 'CAPTURE', description: 'Capture weakened wild foe' },
    ],
  },
  {
    id: 'aquafin',
    name: 'Aquafin',
    type: 'Water',
    level: 5,
    hp: 68,
    maxHp: 68,
    attack: 15,
    asciiArt: [
      '   .---.   ',
      '  ( o_o )~ ',
      '  <|===|>  ',
      '   d   b   ',
    ],
    moves: [
      { id: 'jet', name: 'Hydro Jet', type: 'Water', power: 18, kind: 'ATTACK', description: 'Water blast (2x vs Fire)' },
      { id: 'bash', name: 'Shell Bash', type: 'Normal', power: 13, kind: 'ATTACK', description: 'Steady physical tackle' },
      { id: 'mist', name: 'Tide Mend', type: 'Water', power: 22, kind: 'HEAL', description: 'Restore 22 HP' },
      { id: 'orb', name: 'Throw Orb', type: 'Normal', power: 0, kind: 'CAPTURE', description: 'Capture weakened wild foe' },
    ],
  },
  {
    id: 'sproutle',
    name: 'Sproutle',
    type: 'Grass',
    level: 5,
    hp: 70,
    maxHp: 70,
    attack: 14,
    asciiArt: [
      '    \\|/    ',
      '  ( ^.^ )  ',
      '  /[===]\\  ',
      '   "   "   ',
    ],
    moves: [
      { id: 'vine', name: 'Vine Lash', type: 'Grass', power: 18, kind: 'ATTACK', description: 'Grass whip (2x vs Water)' },
      { id: 'tackle', name: 'Seed Tackle', type: 'Normal', power: 13, kind: 'ATTACK', description: 'Reliable normal strike' },
      { id: 'synth', name: 'Photosynth', type: 'Grass', power: 24, kind: 'HEAL', description: 'Restore 24 HP' },
      { id: 'orb', name: 'Throw Orb', type: 'Normal', power: 0, kind: 'CAPTURE', description: 'Capture weakened wild foe' },
    ],
  },
];

const WILD_POOL: Array<Omit<Creature, 'level' | 'hp' | 'maxHp' | 'attack'>> = [
  {
    id: 'bramblex',
    name: 'Bramblex',
    type: 'Grass',
    asciiArt: [
      '   _\\|/_   ',
      '  ( >_< )  ',
      '  /|###|\\  ',
      '   /   \\   ',
    ],
    moves: [
      { id: 'thorn', name: 'Thorn Dart', type: 'Grass', power: 14, kind: 'ATTACK', description: 'Sharp leaf barrage' },
      { id: 'ram', name: 'Root Ram', type: 'Normal', power: 11, kind: 'ATTACK', description: 'Heavy tackle' },
    ],
  },
  {
    id: 'cindermite',
    name: 'Cindermite',
    type: 'Fire',
    asciiArt: [
      '   _^^^_   ',
      '  ( ò_ó )  ',
      '  <|***|>  ',
      '   /   \\   ',
    ],
    moves: [
      { id: 'spark', name: 'Cinder Fang', type: 'Fire', power: 15, kind: 'ATTACK', description: 'Scorching bite' },
      { id: 'dash', name: 'Ash Dash', type: 'Normal', power: 11, kind: 'ATTACK', description: 'Fast charge' },
    ],
  },
  {
    id: 'glacipup',
    name: 'Glacipup',
    type: 'Water',
    asciiArt: [
      '   /\\_/\\   ',
      '  ( •_• )  ',
      '  /|~~~|\\  ',
      '   d   b   ',
    ],
    moves: [
      { id: 'wave', name: 'Frost Wave', type: 'Water', power: 15, kind: 'ATTACK', description: 'Chilling splash' },
      { id: 'nip', name: 'Quick Nip', type: 'Normal', power: 11, kind: 'ATTACK', description: 'Nimble bite' },
    ],
  },
  {
    id: 'voltbyte',
    name: 'Voltbyte',
    type: 'Electric',
    asciiArt: [
      '   _/\\_    ',
      '  ( ⚡_⚡ )  ',
      '  <|===|>  ',
      '   /   \\   ',
    ],
    moves: [
      { id: 'zapper', name: 'Arc Pulse', type: 'Electric', power: 16, kind: 'ATTACK', description: 'High-voltage jolt' },
      { id: 'byte', name: 'Bit Tackle', type: 'Normal', power: 11, kind: 'ATTACK', description: 'Quick strike' },
    ],
  },
];

export function getTypeEffectiveness(moveType: ElementType, defenderType: ElementType): number {
  if (moveType === 'Fire' && defenderType === 'Grass') return 2;
  if (moveType === 'Water' && defenderType === 'Fire') return 2;
  if (moveType === 'Grass' && defenderType === 'Water') return 2;
  if (moveType === 'Electric' && defenderType === 'Water') return 2;

  if (moveType === 'Fire' && defenderType === 'Water') return 0.5;
  if (moveType === 'Water' && defenderType === 'Grass') return 0.5;
  if (moveType === 'Grass' && defenderType === 'Fire') return 0.5;
  if (moveType === 'Electric' && defenderType === 'Grass') return 0.5;

  return 1;
}

export function calculateDamage(
  attacker: Creature,
  defender: Creature,
  move: Move,
  rng: () => number = Math.random,
): { damage: number; multiplier: number } {
  const multiplier = getTypeEffectiveness(move.type, defender.type);
  const variance = 0.9 + rng() * 0.2;
  const raw = (move.power + attacker.attack * 0.45) * multiplier * variance;
  return {
    damage: Math.max(4, Math.round(raw)),
    multiplier,
  };
}

export function spawnWildCreature(streak: number, rng: () => number = Math.random): Creature {
  const idx = Math.floor(rng() * WILD_POOL.length) % WILD_POOL.length;
  const base = WILD_POOL[idx];
  const level = 4 + streak;
  const maxHp = 64 + streak * 10;
  const attack = 12 + streak * 2;
  return {
    ...base,
    level,
    hp: maxHp,
    maxHp,
    attack,
  };
}

export function createInitialPokemonState(): PokemonBattleState {
  return {
    phase: 'SELECT_STARTER',
    player: null,
    enemy: null,
    streak: 0,
    capturedCount: 0,
    score: 0,
    xp: 0,
    xpToNext: 100,
    orbsRemaining: 4,
    lastDamageDealt: null,
    lastDamageTaken: null,
    logs: ['Choose your starter companion to enter the Tall Grass terminal arena.'],
    lastEffect: 'NONE',
  };
}

export function selectStarter(
  starterId: string,
  rng: () => number = Math.random,
): PokemonBattleState {
  const found = STARTERS.find((s) => s.id === starterId) ?? STARTERS[0];
  const player: Creature = { ...found, moves: [...found.moves] };
  const enemy = spawnWildCreature(0, rng);
  return {
    phase: 'BATTLE',
    player,
    enemy,
    streak: 0,
    capturedCount: 0,
    score: 0,
    xp: 0,
    xpToNext: 100,
    orbsRemaining: 4,
    lastDamageDealt: null,
    lastDamageTaken: null,
    logs: [
      `Go, ${player.name} (Lv.${player.level} ${player.type})!`,
      `Wild ${enemy.name} (Lv.${enemy.level} ${enemy.type}) appeared!`,
    ],
    lastEffect: 'NONE',
  };
}

export function nextWildEncounter(
  state: PokemonBattleState,
  rng: () => number = Math.random,
): PokemonBattleState {
  if (!state.player) return createInitialPokemonState();
  const enemy = spawnWildCreature(state.streak, rng);
  const nextLevel = state.player.level + 1;
  const nextMaxHp = state.player.maxHp + 6;
  const healedHp = Math.min(nextMaxHp, state.player.hp + Math.round(nextMaxHp * 0.35));
  const player: Creature = {
    ...state.player,
    level: nextLevel,
    maxHp: nextMaxHp,
    hp: healedHp,
    attack: state.player.attack + 2,
  };

  return {
    ...state,
    phase: 'BATTLE',
    player,
    enemy,
    xp: Math.max(0, state.xp - state.xpToNext),
    xpToNext: state.xpToNext + 25,
    lastDamageDealt: null,
    lastDamageTaken: null,
    logs: [
      `${player.name} leveled up to Lv.${player.level} and recovered to ${player.hp}/${player.maxHp} HP.`,
      `Wild ${enemy.name} (Lv.${enemy.level} ${enemy.type}) stepped into the path!`,
    ],
    lastEffect: 'NONE',
  };
}

export function executePlayerTurn(
  state: PokemonBattleState,
  moveId: string,
  rng: () => number = Math.random,
): PokemonBattleState {
  if (state.phase !== 'BATTLE' || !state.player || !state.enemy) {
    return state;
  }

  const move = state.player.moves.find((m) => m.id === moveId);
  if (!move) return state;

  let player = { ...state.player };
  let enemy = { ...state.enemy };
  let orbsRemaining = state.orbsRemaining;
  let lastDamageDealt: number | null = null;
  const logs: string[] = [];
  let lastEffect: PokemonBattleState['lastEffect'] = 'HIT';

  if (move.kind === 'HEAL') {
    const healed = Math.min(player.maxHp - player.hp, move.power);
    player.hp += healed;
    logs.push(`${player.name} used ${move.name} and restored ${healed} HP.`);
    lastEffect = 'HEAL';
  } else if (move.kind === 'CAPTURE') {
    if (orbsRemaining <= 0) {
      logs.push('No Capture Orbs left! Choose an attack or heal.');
      return {
        ...state,
        lastDamageDealt: null,
        lastDamageTaken: null,
        logs: [...state.logs.slice(-3), ...logs],
        lastEffect: 'NONE',
      };
    }
    orbsRemaining -= 1;
    const hpRatio = enemy.hp / enemy.maxHp;
    const catchChance = Math.min(0.92, Math.max(0.22, 1 - hpRatio * 0.85));
    if (rng() <= catchChance) {
      const bonus = 150 + enemy.level * 25;
      logs.push(`Gotcha! Wild ${enemy.name} was captured (+${bonus} pts)!`);
      return {
        ...state,
        phase: 'VICTORY',
        player,
        enemy: { ...enemy, hp: 0 },
        streak: state.streak + 1,
        capturedCount: state.capturedCount + 1,
        score: state.score + bonus,
        xp: state.xpToNext,
        orbsRemaining,
        lastDamageDealt: null,
        lastDamageTaken: null,
        logs,
        lastEffect: 'CAPTURE',
      };
    }
    logs.push(`Oh no! ${enemy.name} broke free from the Orb!`);
  } else {
    const { damage, multiplier } = calculateDamage(player, enemy, move, rng);
    lastDamageDealt = damage;
    enemy.hp = Math.max(0, enemy.hp - damage);
    const effText =
      multiplier > 1
        ? ' Super effective!'
        : multiplier < 1
          ? ' Not very effective.'
          : '';
    logs.push(`${player.name} used ${move.name} for ${damage} dmg.${effText}`);
    lastEffect = multiplier > 1 ? 'SUPER' : 'HIT';

    if (enemy.hp <= 0) {
      const reward = 100 + enemy.level * 20;
      logs.push(`Wild ${enemy.name} fainted! Earned +${reward} pts.`);
      return {
        ...state,
        phase: 'VICTORY',
        player,
        enemy,
        streak: state.streak + 1,
        score: state.score + reward,
        xp: state.xpToNext,
        orbsRemaining,
        lastDamageDealt,
        lastDamageTaken: null,
        logs,
        lastEffect: 'KO',
      };
    }
  }

  // Enemy counterattack
  const enemyMoveIdx = Math.floor(rng() * enemy.moves.length) % enemy.moves.length;
  const enemyMove = enemy.moves[enemyMoveIdx];
  const counter = calculateDamage(enemy, player, enemyMove, rng);
  player.hp = Math.max(0, player.hp - counter.damage);
  const counterEff =
    counter.multiplier > 1
      ? ' Super effective!'
      : counter.multiplier < 1
        ? ' Resisted.'
        : '';
  logs.push(`Wild ${enemy.name} used ${enemyMove.name} for ${counter.damage} dmg.${counterEff}`);

  if (player.hp <= 0) {
    logs.push(`${player.name} fainted! Run ended at ${state.score} pts.`);
    return {
      ...state,
      phase: 'DEFEAT',
      player,
      enemy,
      orbsRemaining,
      lastDamageDealt,
      lastDamageTaken: counter.damage,
      logs,
      lastEffect: 'KO',
    };
  }

  return {
    ...state,
    player,
    enemy,
    xp: Math.min(state.xpToNext - 10, state.xp + 25),
    orbsRemaining,
    lastDamageDealt,
    lastDamageTaken: counter.damage,
    logs,
    lastEffect,
  };
}
