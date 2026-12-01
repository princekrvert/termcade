import type { GameId } from './scoreStore';

export type CliCommandResult =
  | { type: 'LAUNCH_GAME'; game: GameId; wallWrap?: boolean }
  | { type: 'SHOW_SCORES'; game?: GameId; verify: boolean }
  | { type: 'SHOW_HELP' }
  | { type: 'SHOW_DOCTOR' }
  | { type: 'CLEAR' }
  | { type: 'ERROR'; message: string };

export function parseCobraCommand(rawInput: string): CliCommandResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { type: 'SHOW_HELP' };
  }

  const tokens = trimmed.split(/\s+/);
  // Allow both `termcade play snake` and shorthand `play snake`
  const args = tokens[0].toLowerCase() === 'termcade' ? tokens.slice(1) : tokens;

  if (args.length === 0 || args[0] === '--help' || args[0] === '-h' || args[0] === 'help') {
    return { type: 'SHOW_HELP' };
  }

  const sub = args[0].toLowerCase();

  if (sub === 'clear' || sub === 'cls') {
    return { type: 'CLEAR' };
  }

  if (sub === 'doctor') {
    return { type: 'SHOW_DOCTOR' };
  }

  if (sub === 'play') {
    const target = (args[1] ?? '').toLowerCase();
    const wallWrap = args.includes('--wrap') || args.includes('--walls=wrap');
    if (target === 'snake') {
      return { type: 'LAUNCH_GAME', game: 'snake', wallWrap };
    }
    if (target === 'pokemon' || target === 'pocketmon') {
      return { type: 'LAUNCH_GAME', game: 'pokemon' };
    }
    return {
      type: 'ERROR',
      message: target
        ? `unknown game "${target}". Available games: snake, pokemon`
        : 'missing game name. Usage: termcade play <snake|pokemon>',
    };
  }

  if (sub === 'scores' || sub === 'verify') {
    const verify = sub === 'verify' || args.includes('--verify') || args.includes('-v');
    let game: GameId | undefined;
    const gameFlagIdx = args.findIndex((a) => a === '--game' || a === '-g');
    if (gameFlagIdx !== -1 && args[gameFlagIdx + 1]) {
      const val = args[gameFlagIdx + 1].toLowerCase();
      if (val === 'snake' || val === 'pokemon') {
        game = val;
      } else {
        return {
          type: 'ERROR',
          message: `invalid --game "${val}". Expected: snake or pokemon`,
        };
      }
    }
    return { type: 'SHOW_SCORES', game, verify };
  }

  return {
    type: 'ERROR',
    message: `unknown command "${sub}" for "termcade". Run "termcade --help" for usage.`,
  };
}
