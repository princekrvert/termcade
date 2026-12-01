import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import {
  STARTERS,
  createInitialPokemonState,
  executePlayerTurn,
  nextWildEncounter,
  selectStarter,
  type PokemonBattleState,
} from '../lib/pokemonEngine';
import { soundEngine } from '../lib/sound';

interface PokemonTerminalGameProps {
  onSaveScore: (score: number, detail: string) => void;
  onExitToShell: () => void;
}

function renderAsciiHpBar(hp: number, maxHp: number) {
  const pct = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100))) : 0;
  const barColor =
    pct > 50 ? 'bg-[#22C55E]' : pct > 25 ? 'bg-[#F59E0B]' : 'bg-[#EF4444]';
  const statusLabel = pct > 50 ? 'HEALTHY' : pct > 25 ? 'CAUTION' : 'CRITICAL';
  return { pct, barColor, statusLabel };
}

export function PokemonTerminalGame({
  onSaveScore,
  onExitToShell,
}: PokemonTerminalGameProps) {
  const [battle, setBattle] = useState<PokemonBattleState>(() =>
    createInitialPokemonState(),
  );
  const savedRef = useRef(false);
  const onSaveScoreRef = useRef(onSaveScore);
  onSaveScoreRef.current = onSaveScore;

  useEffect(() => {
    if (battle.lastEffect === 'SUPER') soundEngine.superEffective();
    else if (battle.lastEffect === 'CAPTURE') soundEngine.capture();
    else if (battle.lastEffect === 'HEAL') soundEngine.bonus();
    else if (battle.lastEffect === 'HIT') soundEngine.hit();
    else if (battle.phase === 'DEFEAT') soundEngine.gameOver();
  }, [battle.lastEffect, battle.phase, battle.logs]);

  // Auto-save score on Defeat if score > 0
  useEffect(() => {
    if (battle.phase === 'DEFEAT' && !savedRef.current && battle.score > 0) {
      savedRef.current = true;
      onSaveScoreRef.current(
        battle.score,
        `Streak ${battle.streak} · ${battle.capturedCount} caught`,
      );
    }
  }, [battle.phase, battle.score, battle.streak, battle.capturedCount]);

  const handleChooseStarter = (id: string) => {
    savedRef.current = false;
    soundEngine.click();
    setBattle(selectStarter(id));
  };

  const handleMove = (moveId: string) => {
    setBattle((prev) => executePlayerTurn(prev, moveId));
  };

  const handleNextBattle = () => {
    soundEngine.click();
    setBattle((prev) => nextWildEncounter(prev));
  };

  const handleRestart = () => {
    savedRef.current = false;
    soundEngine.click();
    setBattle(createInitialPokemonState());
  };

  const handleBankScore = () => {
    if (battle.score > 0 && !savedRef.current) {
      savedRef.current = true;
      soundEngine.capture();
      onSaveScoreRef.current(
        battle.score,
        `Streak ${battle.streak} · ${battle.capturedCount} caught`,
      );
      setBattle((prev) => ({
        ...prev,
        logs: [...prev.logs.slice(-2), `Saved ${prev.score} pts to SQLite leaderboard!`],
      }));
    }
  };

  // Keyboard shortcuts (1-4 moves / starter pick, Enter next battle, R restart, Esc exit)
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
      if (key === 'escape') {
        onExitToShell();
        return;
      }
      if (key === 'r') {
        savedRef.current = false;
        setBattle(createInitialPokemonState());
        return;
      }

      if (battle.phase === 'SELECT_STARTER') {
        if (key === '1') handleChooseStarter('pyrokit');
        if (key === '2') handleChooseStarter('aquafin');
        if (key === '3') handleChooseStarter('sproutle');
      } else if (battle.phase === 'BATTLE' && battle.player) {
        const idx = Number(key) - 1;
        if (idx >= 0 && idx < battle.player.moves.length) {
          handleMove(battle.player.moves[idx].id);
        }
      } else if (battle.phase === 'VICTORY' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        handleNextBattle();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [battle.phase, battle.player, onExitToShell]);

  return (
    <div className="space-y-4 font-mono text-xs sm:text-sm text-[#E2E8F0]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#262C38]">
        <div className="flex items-center gap-4 tabular-nums">
          <span className="font-bold text-[#FBBF24]">POCKETMON</span>
          <span>
            Score: <strong className="text-white" data-testid="pokemon-score">{battle.score}</strong>
          </span>
          <span>
            Streak: <strong className="text-[#34D399]">{battle.streak}</strong>
          </span>
          <span>
            Orbs: <strong className="text-white">{battle.orbsRemaining}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {battle.score > 0 && !savedRef.current && battle.phase !== 'DEFEAT' && (
            <button
              type="button"
              onClick={handleBankScore}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded bg-[#0F766E] hover:bg-[#115E59] text-white transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Score</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded bg-[#1E2430] hover:bg-[#2A3242] text-[#CBD5E1] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {battle.phase === 'SELECT_STARTER' ? (
        <div className="p-4 sm:p-5 rounded-lg border border-[#334155] bg-[#0B0E14] space-y-4">
          <div>
            <div className="text-sm font-bold text-[#FBBF24]">
              Choose Your Terminal Starter Companion
            </div>
            <p className="text-xs text-[#94A3B8] mt-1">
              Type triangle: Fire &gt; Grass · Water &gt; Fire · Grass &gt; Water (2x Super Effective)
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {STARTERS.map((starter, idx) => (
              <button
                key={starter.id}
                type="button"
                onClick={() => handleChooseStarter(starter.id)}
                className="text-left p-3.5 rounded-lg border border-[#263042] bg-[#131822] hover:border-[#10B981] hover:bg-[#17202D] transition-colors space-y-2 cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">
                    [{idx + 1}] {starter.name}
                  </span>
                  <span className="text-[#94A3B8]">{starter.type}</span>
                </div>
                <pre className="text-[11px] leading-tight text-[#34D399] py-1">
                  {starter.asciiArt.join('\n')}
                </pre>
                <div className="text-[11px] text-[#94A3B8] tabular-nums">
                  HP {starter.maxHp} · ATK {starter.attack} · Lv.{starter.level}
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-lg border border-[#334155] bg-[#0B0E14] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Wild Enemy */}
            {battle.enemy && (() => {
              const hpMeta = renderAsciiHpBar(battle.enemy.hp, battle.enemy.maxHp);
              return (
                <div className="p-3.5 rounded-lg border border-[#263042] bg-[#131822] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#F87171]">
                      WILD {battle.enemy.name.toUpperCase()}
                    </span>
                    <span className="text-xs text-[#94A3B8] tabular-nums">
                      Lv.{battle.enemy.level} · {battle.enemy.type}
                    </span>
                  </div>
                  <pre className="text-xs leading-tight text-[#FBBF24]">
                    {battle.enemy.asciiArt.join('\n')}
                  </pre>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span data-testid="enemy-hp">
                        HP: {battle.enemy.hp}/{battle.enemy.maxHp}
                      </span>
                      <span className="text-[#94A3B8]">{hpMeta.statusLabel}</span>
                    </div>
                    <div className="h-2 bg-[#1E293B] rounded overflow-hidden">
                      <div
                        className={`h-full transition-all duration-200 ${hpMeta.barColor}`}
                        style={{ width: `${hpMeta.pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Player Companion */}
            {battle.player && (() => {
              const hpMeta = renderAsciiHpBar(battle.player.hp, battle.player.maxHp);
              return (
                <div className="p-3.5 rounded-lg border border-[#263042] bg-[#131822] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#34D399]">
                      YOUR {battle.player.name.toUpperCase()}
                    </span>
                    <span className="text-xs text-[#94A3B8] tabular-nums">
                      Lv.{battle.player.level} · {battle.player.type}
                    </span>
                  </div>
                  <pre className="text-xs leading-tight text-[#34D399]">
                    {battle.player.asciiArt.join('\n')}
                  </pre>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span data-testid="player-hp">
                        HP: {battle.player.hp}/{battle.player.maxHp}
                      </span>
                      <span className="text-[#94A3B8]">{hpMeta.statusLabel}</span>
                    </div>
                    <div className="h-2 bg-[#1E293B] rounded overflow-hidden">
                      <div
                        className={`h-full transition-all duration-200 ${hpMeta.barColor}`}
                        style={{ width: `${hpMeta.pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Battle Log */}
          <div
            aria-live="polite"
            className="p-3 rounded border border-[#232A38] bg-[#11151E] space-y-1 text-xs text-[#CBD5E1]"
          >
            {battle.logs.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>

          {/* Action Controls */}
          {battle.phase === 'BATTLE' && battle.player && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {battle.player.moves.map((move, idx) => {
                const disabled = move.kind === 'CAPTURE' && battle.orbsRemaining <= 0;
                return (
                  <button
                    key={move.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleMove(move.id)}
                    className="text-left px-3.5 py-2.5 rounded-lg border border-[#2B3548] bg-[#161D29] hover:border-[#10B981] hover:bg-[#1A2433] disabled:opacity-45 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-white">
                      <span>
                        [{idx + 1}] {move.name}
                      </span>
                      <span className="text-[#94A3B8]">{move.type}</span>
                    </div>
                    <div className="text-[11px] text-[#94A3B8] mt-0.5">
                      {move.description}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {battle.phase === 'VICTORY' && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs text-[#34D399]">
                Victory! Companion gains +1 Level &amp; heals 35% HP on next encounter.
              </div>
              <button
                type="button"
                onClick={handleNextBattle}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#10B981] text-[#052E16] hover:bg-[#34D399] cursor-pointer"
              >
                Next Wild Encounter (Enter)
              </button>
            </div>
          )}

          {battle.phase === 'DEFEAT' && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs text-[#F87171]">
                Run ended at {battle.score} pts. Score persisted to SQLite ledger.
              </div>
              <button
                type="button"
                onClick={handleRestart}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#FBBF24] text-[#111827] hover:bg-[#FCD34D] cursor-pointer"
              >
                Start New Run (R)
              </button>
            </div>
          )}
        </div>
      )}

      <div className="text-xs text-[#94A3B8] pt-1 border-t border-[#262C38]">
        Keys: 1-4 Choose Starter / Move · Enter Next Encounter · R Restart · Esc Shell
      </div>
    </div>
  );
}
