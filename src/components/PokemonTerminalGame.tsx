import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { renderHalfBlockSprite } from '../lib/creatureSprites';
import {
  STARTERS,
  createInitialPokemonState,
  executePlayerTurn,
  nextWildEncounter,
  selectStarter,
  type ElementType,
  type PokemonBattleState,
} from '../lib/pokemonEngine';
import { soundEngine } from '../lib/sound';

interface PokemonTerminalGameProps {
  layout: 'compact' | 'diagonal';
  termCols: number;
  termRows: number;
  isTooSmall?: boolean;
  onSaveScore: (score: number, detail: string) => void;
  onExitToShell: () => void;
}

const ELEMENT_COLORS: Record<ElementType, string> = {
  Fire: '#F97316',
  Water: '#38BDF8',
  Grass: '#4ADE80',
  Electric: '#FACC15',
  Normal: '#CBD5E1',
};

function PixelBlockSprite({
  creatureId,
  scale = 'md',
  flash = false,
  lunge = 'none',
}: {
  creatureId: string;
  scale?: 'sm' | 'md' | 'lg';
  flash?: boolean;
  lunge?: 'none' | 'right' | 'left';
}) {
  const rows = useMemo(() => renderHalfBlockSprite(creatureId), [creatureId]);
  const sizeClass =
    scale === 'lg'
      ? 'text-[17px] sm:text-[20px] leading-[20px] sm:leading-[22px]'
      : scale === 'sm'
        ? 'text-[12px] leading-[14px]'
        : 'text-[15px] sm:text-[17px] leading-[17px] sm:leading-[19px]';

  const lungeClass =
    lunge === 'right'
      ? 'translate-x-2 -translate-y-1'
      : lunge === 'left'
        ? '-translate-x-2 translate-y-1'
        : 'translate-x-0 translate-y-0';

  return (
    <div
      data-testid={`sprite-${creatureId}`}
      aria-hidden="true"
      className={`inline-block font-mono select-none transition-transform duration-150 ${sizeClass} ${lungeClass} ${
        flash ? 'brightness-150 opacity-75' : 'opacity-100'
      }`}
    >
      {rows.map((row, rIdx) => (
        <div key={rIdx} className="whitespace-pre flex">
          {row.map((cell, cIdx) => (
            <span
              key={cIdx}
              style={{
                color: cell.fg ?? 'transparent',
                backgroundColor: cell.bg ?? 'transparent',
              }}
            >
              {cell.char === ' ' ? '\u00A0' : cell.char}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function getHpMeta(hp: number, maxHp: number) {
  const pct = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100))) : 0;
  const barColor =
    pct > 50 ? 'bg-[#22C55E]' : pct > 25 ? 'bg-[#F59E0B]' : 'bg-[#EF4444]';
  const statusLabel = pct > 50 ? 'OK' : pct > 25 ? 'LOW' : 'CRIT';
  return { pct, barColor, statusLabel };
}

export function PokemonTerminalGame({
  layout,
  termCols,
  termRows,
  isTooSmall = false,
  onSaveScore,
  onExitToShell,
}: PokemonTerminalGameProps) {
  const [battle, setBattle] = useState<PokemonBattleState>(() =>
    createInitialPokemonState(),
  );
  const [fxPulse, setFxPulse] = useState<'none' | 'player-hit' | 'enemy-hit'>('none');
  const savedRef = useRef(false);
  const onSaveScoreRef = useRef(onSaveScore);
  onSaveScoreRef.current = onSaveScore;

  // Trigger brief attack lunge / hit flash + retro Web Audio FX
  useEffect(() => {
    if (battle.lastEffect === 'SUPER') {
      soundEngine.superEffective();
      setFxPulse('enemy-hit');
    } else if (battle.lastEffect === 'CAPTURE') {
      soundEngine.capture();
      setFxPulse('enemy-hit');
    } else if (battle.lastEffect === 'HEAL') {
      soundEngine.bonus();
      setFxPulse('none');
    } else if (battle.lastEffect === 'HIT') {
      soundEngine.hit();
      setFxPulse('enemy-hit');
    } else if (battle.phase === 'DEFEAT') {
      soundEngine.gameOver();
      setFxPulse('player-hit');
    }

    const t = window.setTimeout(() => setFxPulse('none'), 220);
    return () => window.clearTimeout(t);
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
        logs: [...prev.logs.slice(-1), `Saved ${prev.score} pts to SQLite leaderboard!`],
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

  if (isTooSmall) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 font-mono text-center">
        <div className="border border-[#334155] rounded-lg bg-[#0B0E14] px-5 py-4 space-y-2 max-w-xs">
          <div className="text-sm font-bold text-[#FBBF24]">Terminal Window Too Small</div>
          <p className="text-xs text-[#CBD5E1] tabular-nums">
            Current: {termCols}×{termRows} · Minimum: 42×18
          </p>
          <p className="text-[11px] text-[#94A3B8]">
            Widen the window or switch to Termux / Desktop preset.
          </p>
        </div>
      </div>
    );
  }

  const isCompact = layout === 'compact';

  return (
    <div className="space-y-3.5 font-mono text-xs sm:text-sm text-[#E2E8F0]">
      {/* Top Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#262C38]">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 tabular-nums">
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

        <div className="flex items-center gap-1.5">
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
        <div
          data-testid="pokemon-starter-select"
          className="p-4 sm:p-5 rounded-lg border-2 border-[#2A3446] bg-[#0C131C] space-y-4"
        >
          <div className="space-y-1">
            <div className="text-sm font-bold text-[#FBBF24]">
              Choose Your Terminal Starter Companion
            </div>
            <p className="text-xs text-[#94A3B8]">
              Classic type triangle: Fire &gt; Grass · Water &gt; Fire · Grass &gt; Water (2× Super Effective)
            </p>
          </div>

          <div
            className={`grid gap-3 ${
              isCompact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {STARTERS.map((starter, idx) => (
              <button
                key={starter.id}
                type="button"
                onClick={() => handleChooseStarter(starter.id)}
                className="text-left p-3.5 rounded-lg border border-[#2B374B] bg-[#111A26] hover:border-[#10B981] hover:bg-[#152232] transition-colors space-y-2.5 cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">
                    [{idx + 1}] {starter.name}
                  </span>
                  <span
                    className="font-semibold"
                    style={{ color: ELEMENT_COLORS[starter.type] }}
                  >
                    {starter.type}
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center py-2.5 rounded bg-[#0A1018] border border-[#1E293B]">
                  <PixelBlockSprite creatureId={starter.id} scale={isCompact ? 'sm' : 'md'} />
                  <div className="mt-1.5 h-1.5 w-20 rounded-full bg-[#1E293B]" aria-hidden="true" />
                </div>

                <div className="text-[11px] text-[#94A3B8] tabular-nums flex items-center justify-between">
                  <span>HP {starter.maxHp} · ATK {starter.attack}</span>
                  <span>Lv.{starter.level}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          data-testid="pokemon-battle-stage"
          data-layout={layout}
          className="rounded-lg border-2 border-[#2D3B4E] bg-[#0C131C] overflow-hidden"
        >
          {/* Classic Game Boy Diagonal Battle Arena (auto-stacks cleanly in Termux compact mode) */}
          <div className="p-3.5 sm:p-5 bg-gradient-to-b from-[#0E1A26] via-[#0C151F] to-[#0E1A19] space-y-4">
            {/* TOP HALF: Wild Enemy Status (Left) + Wild Enemy Pixel Sprite on Platform (Right) */}
            {battle.enemy && (() => {
              const hpMeta = getHpMeta(battle.enemy.hp, battle.enemy.maxHp);
              return (
                <div
                  className={
                    isCompact
                      ? 'space-y-3'
                      : 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4'
                  }
                >
                  {/* Wild Nameplate (Classic angled corner aesthetic) */}
                  <div className="p-3 rounded-lg border border-[#334155] bg-[#131D2B] space-y-2 max-w-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-bold text-white tracking-wide">
                        {battle.enemy.name.toUpperCase()}
                      </span>
                      <span className="text-[11px] tabular-nums text-[#CBD5E1]">
                        Lv.{battle.enemy.level}{' '}
                        <span style={{ color: ELEMENT_COLORS[battle.enemy.type] }}>
                          {battle.enemy.type}
                        </span>
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-[#FBBF24]">HP</span>
                        <div className="flex-1 h-2.5 bg-[#1E293B] rounded-sm overflow-hidden border border-[#334155]">
                          <div
                            className={`h-full transition-all duration-200 ${hpMeta.barColor}`}
                            style={{ width: `${hpMeta.pct}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] tabular-nums text-[#94A3B8]">
                        <span data-testid="enemy-hp">
                          {battle.enemy.hp}/{battle.enemy.maxHp}
                        </span>
                        <span>
                          {battle.lastDamageDealt !== null ? `-${battle.lastDamageDealt} dmg · ` : ''}
                          {hpMeta.statusLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Wild Creature Standing on Elevated Battle Pad */}
                  <div className="relative flex flex-col items-center justify-center px-4">
                    <PixelBlockSprite
                      creatureId={battle.enemy.id}
                      scale={isCompact ? 'sm' : 'md'}
                      flash={fxPulse === 'enemy-hit'}
                      lunge={fxPulse === 'player-hit' ? 'left' : 'none'}
                    />
                    <div
                      aria-hidden="true"
                      className="mt-1 h-3 w-28 sm:w-32 rounded-full bg-[#1E2D3D] border border-[#334155]/70"
                    />
                  </div>
                </div>
              );
            })()}

            {/* BOTTOM HALF: Player Pixel Sprite on Foreground Pad (Left) + Player Status & XP Plate (Right) */}
            {battle.player && (() => {
              const hpMeta = getHpMeta(battle.player.hp, battle.player.maxHp);
              const xpPct = Math.min(100, Math.round((battle.xp / battle.xpToNext) * 100));
              return (
                <div
                  className={
                    isCompact
                      ? 'space-y-3 pt-1 border-t border-[#1E293B]'
                      : 'grid grid-cols-[auto_minmax(0,1fr)] items-end gap-4 pt-2'
                  }
                >
                  {/* Player Creature on Foreground Grass Pad */}
                  <div className="relative flex flex-col items-center justify-center px-4">
                    <PixelBlockSprite
                      creatureId={battle.player.id}
                      scale={isCompact ? 'md' : 'lg'}
                      flash={fxPulse === 'player-hit'}
                      lunge={fxPulse === 'enemy-hit' ? 'right' : 'none'}
                    />
                    <div
                      aria-hidden="true"
                      className="mt-1 h-3.5 w-32 sm:w-40 rounded-full bg-[#173228] border border-[#10B981]/40"
                    />
                  </div>

                  {/* Player Nameplate + HP + XP Bar */}
                  <div className="p-3 rounded-lg border border-[#10B981]/60 bg-[#131D2B] space-y-2 max-w-xs ml-auto w-full">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-bold text-[#34D399] tracking-wide">
                        {battle.player.name.toUpperCase()}
                      </span>
                      <span className="text-[11px] tabular-nums text-[#CBD5E1]">
                        Lv.{battle.player.level}{' '}
                        <span style={{ color: ELEMENT_COLORS[battle.player.type] }}>
                          {battle.player.type}
                        </span>
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-[#FBBF24]">HP</span>
                        <div className="flex-1 h-2.5 bg-[#1E293B] rounded-sm overflow-hidden border border-[#334155]">
                          <div
                            className={`h-full transition-all duration-200 ${hpMeta.barColor}`}
                            style={{ width: `${hpMeta.pct}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] tabular-nums text-[#CBD5E1]">
                        <span data-testid="player-hp">
                          {battle.player.hp}/{battle.player.maxHp}
                        </span>
                        <span className="text-[#94A3B8]">
                          {battle.lastDamageTaken !== null ? `-${battle.lastDamageTaken} · ` : ''}
                          {hpMeta.statusLabel}
                        </span>
                      </div>
                    </div>

                    {/* Classic Game Boy Blue XP Strip */}
                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="text-[10px] font-bold text-[#38BDF8]">XP</span>
                      <div className="flex-1 h-1.5 bg-[#1E293B] rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-[#38BDF8] transition-all duration-200"
                          style={{ width: `${xpPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Classic Double-Bordered Split Dialogue & 2x2 Command Deck */}
          <div
            className={`border-t-2 border-[#334155] bg-[#101621] p-3.5 ${
              isCompact
                ? 'space-y-3'
                : 'grid grid-cols-[minmax(0,1fr)_minmax(260px,1.15fr)] gap-3.5 items-stretch'
            }`}
          >
            {/* Left: Dialogue Box */}
            <div
              aria-live="polite"
              className="p-3 rounded border border-[#2B374B] bg-[#0B1018] flex flex-col justify-between gap-2 text-xs text-[#E2E8F0] leading-relaxed"
            >
              <div className="space-y-1">
                {battle.logs.map((line, i) => (
                  <div key={i} className={i === 0 ? 'text-white' : 'text-[#94A3B8]'}>
                    ▸ {line}
                  </div>
                ))}
              </div>
              {battle.phase === 'BATTLE' && battle.player && (
                <div className="text-[11px] text-[#64748B]">
                  What will {battle.player.name} do?
                </div>
              )}
            </div>

            {/* Right: 2x2 Move Grid or Post-Battle Action */}
            {battle.phase === 'BATTLE' && battle.player ? (
              <div className="grid grid-cols-2 gap-2">
                {battle.player.moves.map((move, idx) => {
                  const disabled = move.kind === 'CAPTURE' && battle.orbsRemaining <= 0;
                  return (
                    <button
                      key={move.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleMove(move.id)}
                      className="text-left px-3 py-2 rounded border border-[#2B374B] bg-[#161F2D] hover:border-[#10B981] hover:bg-[#1B2738] disabled:opacity-45 transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-white truncate">
                        [{idx + 1}] {move.name}
                      </div>
                      <div
                        className="text-[10px] mt-0.5 truncate"
                        style={{ color: ELEMENT_COLORS[move.type] }}
                      >
                        {move.kind === 'CAPTURE'
                          ? `${battle.orbsRemaining} Orbs left`
                          : move.kind === 'HEAL'
                            ? `+${move.power} HP`
                            : `${move.type} · Pwr ${move.power}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : battle.phase === 'VICTORY' ? (
              <div className="p-3 rounded border border-[#10B981]/50 bg-[#0F241D] flex flex-col justify-between gap-2.5">
                <div className="text-xs text-[#A7F3D0]">
                  Victory! Companion gains +1 Level &amp; restores 35% HP.
                </div>
                <button
                  type="button"
                  onClick={handleNextBattle}
                  className="w-full px-3.5 py-2 text-xs font-semibold rounded bg-[#10B981] text-[#052E16] hover:bg-[#34D399] cursor-pointer"
                >
                  Next Wild Encounter (Enter)
                </button>
              </div>
            ) : (
              <div className="p-3 rounded border border-[#EF4444]/50 bg-[#261419] flex flex-col justify-between gap-2.5">
                <div className="text-xs text-[#FECACA]">
                  Run ended at {battle.score} pts. Saved to SQLite ledger.
                </div>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="w-full px-3.5 py-2 text-xs font-semibold rounded bg-[#FBBF24] text-[#111827] hover:bg-[#FCD34D] cursor-pointer"
                >
                  Start New Run (R)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="text-[11px] text-[#94A3B8] pt-1 border-t border-[#262C38]">
        Keys: 1-4 Starter / Move · Enter Next Encounter · R Restart · Esc Shell
      </div>
    </div>
  );
}
