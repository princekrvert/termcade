import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  createInitialSnakeState,
  getTickIntervalMs,
  queueSnakeDirection,
  stepSnake,
  type Direction,
  type SnakeGameState,
} from '../lib/snakeEngine';
import { soundEngine } from '../lib/sound';

interface SnakeTerminalGameProps {
  initialWallWrap?: boolean;
  onSaveScore: (score: number, detail: string) => void;
  onExitToShell: () => void;
}

export function SnakeTerminalGame({
  initialWallWrap = false,
  onSaveScore,
  onExitToShell,
}: SnakeTerminalGameProps) {
  const [state, setState] = useState<SnakeGameState>(() =>
    createInitialSnakeState(22, 13, initialWallWrap),
  );
  const savedForRunRef = useRef(false);
  const onSaveScoreRef = useRef(onSaveScore);
  onSaveScoreRef.current = onSaveScore;

  // Sync body state attribute for testability
  useEffect(() => {
    const map: Record<SnakeGameState['status'], string> = {
      READY: 'title',
      PLAYING: 'playing',
      PAUSED: 'paused',
      GAME_OVER: 'gameover',
    };
    document.body.dataset.state = map[state.status];
    return () => {
      delete document.body.dataset.state;
    };
  }, [state.status]);

  // Game tick loop
  useEffect(() => {
    if (state.status !== 'PLAYING') return;
    const interval = getTickIntervalMs(state.level);
    const id = window.setInterval(() => {
      setState((prev) => stepSnake(prev));
    }, interval);
    return () => window.clearInterval(id);
  }, [state.status, state.level]);

  // Sound FX + automatic score persistence on game over
  useEffect(() => {
    if (state.lastEvent === 'EAT') {
      soundEngine.eat();
    } else if (state.lastEvent === 'BONUS') {
      soundEngine.bonus();
    } else if (state.status === 'GAME_OVER' && !savedForRunRef.current) {
      soundEngine.gameOver();
      if (state.score > 0) {
        savedForRunRef.current = true;
        onSaveScoreRef.current(
          state.score,
          `Lv.${state.level} · ${state.applesEaten} apples`,
        );
      }
    }
  }, [state.lastEvent, state.status, state.score, state.level, state.applesEaten]);

  const handleDirection = (dir: Direction) => {
    setState((prev) => queueSnakeDirection(prev, dir));
  };

  const handleRestart = (nextWrap = state.wallWrap) => {
    savedForRunRef.current = false;
    soundEngine.click();
    setState(createInitialSnakeState(22, 13, nextWrap));
  };

  const handleTogglePause = () => {
    soundEngine.click();
    setState((prev) => {
      if (prev.status === 'PLAYING') return { ...prev, status: 'PAUSED' };
      if (prev.status === 'PAUSED') return { ...prev, status: 'PLAYING' };
      return prev;
    });
  };

  // Keyboard listener (WASD, Arrow keys, HJKL, P, R, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }

      if (key === 'arrowup' || key === 'w' || key === 'k') {
        setState((prev) => queueSnakeDirection(prev, 'UP'));
      } else if (key === 'arrowdown' || key === 's' || key === 'j') {
        setState((prev) => queueSnakeDirection(prev, 'DOWN'));
      } else if (key === 'arrowleft' || key === 'a' || key === 'h') {
        setState((prev) => queueSnakeDirection(prev, 'LEFT'));
      } else if (key === 'arrowright' || key === 'd' || key === 'l') {
        setState((prev) => queueSnakeDirection(prev, 'RIGHT'));
      } else if (key === 'p') {
        setState((prev) => {
          if (prev.status === 'PLAYING') return { ...prev, status: 'PAUSED' };
          if (prev.status === 'PAUSED') return { ...prev, status: 'PLAYING' };
          return prev;
        });
      } else if (key === 'r') {
        savedForRunRef.current = false;
        setState((prev) => createInitialSnakeState(22, 13, prev.wallWrap));
      } else if (key === 'escape') {
        onExitToShell();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onExitToShell]);

  const snakeLookup = new Map<string, number>();
  state.snake.forEach((seg, idx) => snakeLookup.set(`${seg.x},${seg.y}`, idx));

  return (
    <div className="space-y-4 font-mono text-xs sm:text-sm text-[#E2E8F0]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#262C38]">
        <div className="flex items-center gap-4 tabular-nums">
          <span className="font-bold text-[#34D399]">SNAKE</span>
          <span>
            Score: <strong className="text-white" data-testid="snake-score">{state.score}</strong>
          </span>
          <span>
            Level: <strong className="text-[#FBBF24]">{state.level}</strong>
          </span>
          <span>
            Apples: <strong className="text-white">{state.applesEaten}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleRestart(!state.wallWrap)}
            className="px-2.5 py-1 text-xs rounded bg-[#1E2430] hover:bg-[#2A3242] text-[#CBD5E1] transition-colors cursor-pointer"
          >
            Walls: {state.wallWrap ? 'Wrap' : 'Solid'}
          </button>
          <button
            type="button"
            onClick={handleTogglePause}
            disabled={state.status === 'GAME_OVER'}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded bg-[#1E2430] hover:bg-[#2A3242] text-[#CBD5E1] disabled:opacity-40 transition-colors cursor-pointer"
          >
            {state.status === 'PAUSED' ? (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleRestart()}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded bg-[#1E2430] hover:bg-[#2A3242] text-[#CBD5E1] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* Lipgloss Double-Border Terminal Board */}
      <div className="relative flex justify-center">
        <div
          data-testid="snake-board"
          className="p-2 sm:p-2.5 rounded-lg border-2 border-[#10B981]/80 bg-[#0B0E14] select-none max-w-full"
        >
          <div
            className="grid gap-0 leading-none"
            style={{
              gridTemplateColumns: `repeat(${state.width}, minmax(12px, 20px))`,
            }}
          >
            {Array.from({ length: state.height }).map((_, y) =>
              Array.from({ length: state.width }).map((__, x) => {
                const key = `${x},${y}`;
                const snakeIndex = snakeLookup.get(key);
                const isFood = state.food.x === x && state.food.y === y;
                const isBonus =
                  state.bonusFood !== null &&
                  state.bonusFood.x === x &&
                  state.bonusFood.y === y;

                let glyph = '·';
                let colorClass = 'text-[#283142]';

                if (snakeIndex === 0) {
                  glyph = '██';
                  colorClass = 'text-[#4ADE80] font-bold';
                } else if (snakeIndex !== undefined) {
                  glyph = '▓▓';
                  colorClass = 'text-[#10B981]';
                } else if (isBonus) {
                  glyph = '★';
                  colorClass = 'text-[#FBBF24] font-bold';
                } else if (isFood) {
                  glyph = '◉';
                  colorClass = 'text-[#F87171] font-bold';
                }

                return (
                  <span
                    key={key}
                    className={`h-4 sm:h-5 flex items-center justify-center text-[10px] sm:text-[13px] ${colorClass}`}
                  >
                    {glyph}
                  </span>
                );
              }),
            )}
          </div>
        </div>

        {(state.status === 'PAUSED' || state.status === 'GAME_OVER') && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0B0E14]/85 rounded-lg p-4">
            <div className="bg-[#161B24] border border-[#334155] rounded-lg px-6 py-5 text-center space-y-3 max-w-xs w-full">
              <div className="text-base font-bold text-white">
                {state.status === 'GAME_OVER' ? 'GAME OVER' : 'PAUSED'}
              </div>
              <p className="text-xs text-[#CBD5E1] tabular-nums">
                Score: {state.score} · Level {state.level} · {state.applesEaten} apples
                {state.status === 'GAME_OVER' && state.score > 0
                  ? ' (Saved to SQLite)'
                  : ''}
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                {state.status === 'PAUSED' ? (
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="px-3.5 py-1.5 text-xs font-semibold rounded bg-[#10B981] text-[#052E16] hover:bg-[#34D399] cursor-pointer"
                  >
                    Resume
                  </button>
                ) : (
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => handleRestart()}
                    className="px-3.5 py-1.5 text-xs font-semibold rounded bg-[#10B981] text-[#052E16] hover:bg-[#34D399] cursor-pointer"
                  >
                    Play Again
                  </button>
                )}
                <button
                  type="button"
                  onClick={onExitToShell}
                  className="px-3.5 py-1.5 text-xs font-medium rounded bg-[#232A38] text-[#E2E8F0] hover:bg-[#334155] cursor-pointer"
                >
                  Exit to Shell
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Termux / Touch D-Pad + Control Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-[#262C38]">
        <div className="text-xs text-[#94A3B8]">
          WASD / Arrows / HJKL Move · P Pause · R Restart · Esc Shell
        </div>

        <div className="flex items-center gap-1.5" aria-label="Touch directional controls">
          <button
            type="button"
            aria-label="Move Left"
            onClick={() => handleDirection('LEFT')}
            className="w-9 h-9 flex items-center justify-center rounded bg-[#1E2430] hover:bg-[#2A3242] text-[#E2E8F0] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Move Up"
            onClick={() => handleDirection('UP')}
            className="w-9 h-9 flex items-center justify-center rounded bg-[#1E2430] hover:bg-[#2A3242] text-[#E2E8F0] cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Move Down"
            onClick={() => handleDirection('DOWN')}
            className="w-9 h-9 flex items-center justify-center rounded bg-[#1E2430] hover:bg-[#2A3242] text-[#E2E8F0] cursor-pointer"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Move Right"
            onClick={() => handleDirection('RIGHT')}
            className="w-9 h-9 flex items-center justify-center rounded bg-[#1E2430] hover:bg-[#2A3242] text-[#E2E8F0] cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
