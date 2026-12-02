import { useEffect, useRef, useState } from 'react';
import {
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { parseCobraCommand } from '../lib/cliParser';
import {
  filterScores,
  verifyScoreRecord,
  type GameId,
  type ScoreRecord,
} from '../lib/scoreStore';
import { soundEngine } from '../lib/sound';
import {
  PRESET_DIMENSIONS,
  calculateAdaptiveLayout,
  measureTerminalColsRows,
  type TerminalSizePreset,
} from '../lib/terminalLayout';
import { PokemonTerminalGame } from './PokemonTerminalGame';
import { SnakeTerminalGame } from './SnakeTerminalGame';

type TerminalMode = 'shell' | 'snake' | 'pokemon';
type OsProfile = 'linux' | 'macos' | 'windows' | 'termux';

interface TerminalPreviewViewProps {
  initialMode?: TerminalMode;
  scores: ScoreRecord[];
  onRecordScore: (game: GameId, score: number, detail: string) => void;
  onSimulateTamper: (id: number) => void;
  onRestoreIntegrity: () => void;
  onResetDemoScores: () => void;
}

const OS_CONFIG: Record<
  OsProfile,
  { label: string; prompt: string; dbPath: string; keyPath: string }
> = {
  linux: {
    label: 'Linux',
    prompt: 'prince@arch:~/termcade $',
    dbPath: '~/.config/termcade/termcade.db',
    keyPath: '~/.config/termcade/.secret.key (0600)',
  },
  macos: {
    label: 'macOS',
    prompt: 'prince@macbook termcade %',
    dbPath: '~/Library/Application Support/termcade/termcade.db',
    keyPath: '~/Library/Application Support/termcade/.secret.key',
  },
  windows: {
    label: 'Windows',
    prompt: 'PS C:\\Users\\prince\\termcade>',
    dbPath: '%APPDATA%\\termcade\\termcade.db',
    keyPath: '%APPDATA%\\termcade\\.secret.key',
  },
  termux: {
    label: 'Termux',
    prompt: '~ $',
    dbPath: '$PREFIX/var/lib/termcade/termcade.db',
    keyPath: '$PREFIX/var/lib/termcade/.secret.key (0600)',
  },
};

interface ShellEntry {
  id: number;
  command?: string;
  lines: string[];
  tone?: 'normal' | 'error' | 'success';
}

export function TerminalPreviewView({
  initialMode = 'shell',
  scores,
  onRecordScore,
  onSimulateTamper,
  onRestoreIntegrity,
  onResetDemoScores,
}: TerminalPreviewViewProps) {
  const [mode, setMode] = useState<TerminalMode>(initialMode);
  const [snakeWrap, setSnakeWrap] = useState<boolean>(false);
  const [osProfile, setOsProfile] = useState<OsProfile>('linux');
  const [sizePreset, setSizePreset] = useState<TerminalSizePreset>('auto');
  const [measuredDims, setMeasuredDims] = useState<{ cols: number; rows: number }>({
    cols: 86,
    rows: 26,
  });
  const [muted, setMuted] = useState<boolean>(false);
  const [commandInput, setCommandInput] = useState<string>('');
  const [history, setHistory] = useState<ShellEntry[]>([
    {
      id: 1,
      lines: [
        'TermCade CLI Simulator — github.com/princekrvert/termcade',
        'Terminal viewport adapts automatically via tea.WindowSizeMsg (try Auto / Termux / Wide presets above).',
        'Try: termcade play pokemon  |  termcade play snake  |  termcade scores --verify  |  termcade doctor',
      ],
    },
  ]);

  const terminalHostRef = useRef<HTMLDivElement | null>(null);
  const shellEndRef = useRef<HTMLDivElement | null>(null);
  const nextEntryId = useRef(2);

  // Measure live container size continuously via ResizeObserver for Auto-Fit mode
  useEffect(() => {
    const el = terminalHostRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        const next = measureTerminalColsRows(rect.width, Math.max(rect.height, 480));
        setMeasuredDims((prev) =>
          prev.cols === next.cols && prev.rows === next.rows ? prev : next,
        );
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    shellEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const effectiveCols =
    sizePreset === 'auto' ? measuredDims.cols : PRESET_DIMENSIONS[sizePreset].cols;
  const effectiveRows =
    sizePreset === 'auto' ? measuredDims.rows : PRESET_DIMENSIONS[sizePreset].rows;
  const layout = calculateAdaptiveLayout(effectiveCols, effectiveRows);

  const activeOs = OS_CONFIG[osProfile];
  const tamperedRows = scores.filter((r) => !verifyScoreRecord(r));
  const sortedScores = filterScores(scores);

  const handleSelectSizePreset = (preset: TerminalSizePreset) => {
    setSizePreset(preset);
    if (preset === 'termux') {
      setOsProfile('termux');
    }
  };

  const appendShell = (
    command: string | undefined,
    lines: string[],
    tone: ShellEntry['tone'] = 'normal',
  ) => {
    const id = nextEntryId.current++;
    setHistory((prev) => [...prev.slice(-18), { id, command, lines, tone }]);
  };

  const runCliCommand = (raw: string) => {
    const parsed = parseCobraCommand(raw);
    if (parsed.type === 'CLEAR') {
      setHistory([]);
      return;
    }

    if (parsed.type === 'LAUNCH_GAME') {
      appendShell(
        raw,
        [
          `Launching Bubble Tea TUI for "${parsed.game}" (${layout.cols}×${layout.rows}, alt-screen)...`,
        ],
        'success',
      );
      if (parsed.game === 'snake') {
        setSnakeWrap(Boolean(parsed.wallWrap));
        setMode('snake');
      } else {
        setMode('pokemon');
      }
      return;
    }

    if (parsed.type === 'SHOW_HELP') {
      appendShell(raw, [
        'Usage:',
        '  termcade [command]',
        '',
        'Available Commands:',
        '  play <snake|pokemon>   Launch adaptive Bubble Tea game (--wrap for Snake)',
        '  scores                 Display SQLite leaderboard (--game, --verify)',
        '  doctor                 Check OS/Termux paths, terminal size & SQLite HMAC integrity',
        '  clear                  Clear terminal output',
      ]);
      return;
    }

    if (parsed.type === 'SHOW_DOCTOR') {
      const validCount = scores.length - tamperedRows.length;
      appendShell(
        raw,
        [
          `Platform   : ${activeOs.label} (Termux=${osProfile === 'termux'})`,
          `Viewport   : ${layout.cols}×${layout.rows} (${layout.isCompact ? 'Compact' : 'Desktop'} · Snake ${layout.snakeBoardWidth}×${layout.snakeBoardHeight})`,
          `SQLite DB  : ${activeOs.dbPath}`,
          `Key File   : ${activeOs.keyPath}`,
          `Driver     : modernc.org/sqlite (CGO_ENABLED=0)`,
          `Records    : ${scores.length} total (${validCount} verified, ${tamperedRows.length} tampered)`,
        ],
        tamperedRows.length > 0 ? 'error' : 'success',
      );
      return;
    }

    if (parsed.type === 'SHOW_SCORES') {
      const rows = filterScores(scores, parsed.game);
      const tableLines = [
        `TERMCADE HIGH SCORES${parsed.game ? ` (${parsed.game.toUpperCase()})` : ''}`,
        'RANK  PLAYER          GAME      SCORE   DETAIL                INTEGRITY',
        '────────────────────────────────────────────────────────────────────────',
        ...rows.slice(0, 8).map((r, i) => {
          const ok = verifyScoreRecord(r);
          return `#${String(i + 1).padEnd(4)} ${r.player.padEnd(15)} ${r.game.padEnd(9)} ${String(r.score).padStart(5)}   ${r.detail.padEnd(21)} ${ok ? 'VALID' : 'TAMPERED'}`;
        }),
      ];
      const bad = rows.filter((r) => !verifyScoreRecord(r)).length;
      if (parsed.verify && bad > 0) {
        tableLines.push('');
        tableLines.push(`integrity check failed: ${bad} row(s) modified outside termcade`);
        appendShell(raw, tableLines, 'error');
      } else {
        if (parsed.verify) {
          tableLines.push('');
          tableLines.push('All HMAC-SHA256 signatures verified cleanly.');
        }
        appendShell(raw, tableLines, 'success');
      }
      return;
    }

    appendShell(raw, [`Error: ${parsed.message}`], 'error');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = commandInput.trim();
    if (!cmd) return;
    setCommandInput('');
    runCliCommand(cmd);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.muted = next;
  };

  const chassisMaxWidth =
    sizePreset === 'auto' ? undefined : `${PRESET_DIMENSIONS[sizePreset].maxWidthPx}px`;

  return (
    <section aria-labelledby="terminal-heading" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E2E6EC]">
        <div className="space-y-1">
          <h1
            id="terminal-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]"
          >
            Interactive Adaptive Terminal
          </h1>
          <p className="text-sm text-[#4B5563]">
            Auto-fits your live viewport or test Termux &amp; Desktop window dimensions · Scores persist locally with HMAC integrity
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Adaptive Terminal Size Presets */}
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-[#E9ECEF] rounded-lg w-fit"
            role="group"
            aria-label="Terminal window size preset"
          >
            <button
              type="button"
              aria-pressed={sizePreset === 'auto'}
              onClick={() => handleSelectSizePreset('auto')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sizePreset === 'auto'
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              Auto-Fit
            </button>
            {(['termux', 'standard', 'wide'] as const).map((preset) => {
              const active = sizePreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectSizePreset(preset)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {PRESET_DIMENSIONS[preset].label}
                </button>
              );
            })}
          </div>

          {/* Target OS Environment */}
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-[#E9ECEF] rounded-lg w-fit"
            role="group"
            aria-label="Target terminal environment"
          >
            {(Object.keys(OS_CONFIG) as OsProfile[]).map((key) => {
              const active = osProfile === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setOsProfile(key)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {OS_CONFIG[key].label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_350px] gap-6 items-start">
        {/* Dominant Obsidian Adaptive Terminal Chassis */}
        <div ref={terminalHostRef} className="w-full flex justify-center">
          <div
            data-testid="terminal-chassis"
            style={{ maxWidth: chassisMaxWidth }}
            className="w-full bg-[#111318] border border-[#232833] rounded-xl overflow-hidden text-[#E2E8F0] transition-all duration-200"
          >
            {/* Terminal Top Control Strip */}
            <div className="px-4 py-3 bg-[#161A22] border-b border-[#232833] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs font-mono text-[#94A3B8] tabular-nums">
                <Terminal className="w-4 h-4 text-[#34D399] shrink-0" aria-hidden="true" />
                <span>
                  {mode === 'shell'
                    ? `termcade (${activeOs.label})`
                    : mode === 'snake'
                      ? 'termcade play snake'
                      : 'termcade play pokemon'}
                </span>
                <span aria-hidden="true">·</span>
                <span data-testid="terminal-dims" className="text-[#CBD5E1]">
                  {layout.cols}×{layout.rows}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMode('shell')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'shell'
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#212734] text-[#CBD5E1] hover:bg-[#2B3344]'
                  }`}
                >
                  Cobra Shell
                </button>
                <button
                  type="button"
                  onClick={() => setMode('snake')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'snake'
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#212734] text-[#CBD5E1] hover:bg-[#2B3344]'
                  }`}
                >
                  Play Snake
                </button>
                <button
                  type="button"
                  onClick={() => setMode('pokemon')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'pokemon'
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#212734] text-[#CBD5E1] hover:bg-[#2B3344]'
                  }`}
                >
                  Play PocketMon
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('shell');
                    runCliCommand('termcade scores --verify');
                  }}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#212734] text-[#CBD5E1] hover:bg-[#2B3344] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Scores
                </button>
                <button
                  type="button"
                  aria-label={muted ? 'Unmute terminal audio' : 'Mute terminal audio'}
                  onClick={toggleMute}
                  className="p-1.5 rounded-md bg-[#212734] text-[#CBD5E1] hover:bg-[#2B3344] transition-colors cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Terminal Viewport Body */}
            <div className="p-3.5 sm:p-5 min-h-[480px] flex flex-col justify-between">
              {mode === 'snake' ? (
                <SnakeTerminalGame
                  initialWallWrap={snakeWrap}
                  boardWidth={layout.snakeBoardWidth}
                  boardHeight={layout.snakeBoardHeight}
                  termCols={layout.cols}
                  termRows={layout.rows}
                  isTooSmall={layout.isTooSmall}
                  onSaveScore={(score, detail) => onRecordScore('snake', score, detail)}
                  onExitToShell={() => setMode('shell')}
                />
              ) : mode === 'pokemon' ? (
                <PokemonTerminalGame
                  layout={layout.pokemonLayout}
                  termCols={layout.cols}
                  termRows={layout.rows}
                  isTooSmall={layout.isTooSmall}
                  onSaveScore={(score, detail) => onRecordScore('pokemon', score, detail)}
                  onExitToShell={() => setMode('shell')}
                />
              ) : (
                <div className="flex flex-col justify-between flex-1 gap-4 font-mono text-xs sm:text-[13px]">
                  <div className="space-y-4 max-h-[380px] overflow-y-auto term-scroll pr-1">
                    {history.map((entry) => (
                      <div key={entry.id} className="space-y-1">
                        {entry.command && (
                          <div className="flex items-baseline gap-2">
                            <span className="text-[#34D399] shrink-0">{activeOs.prompt}</span>
                            <span className="text-white">{entry.command}</span>
                          </div>
                        )}
                        <pre
                          className={`whitespace-pre-wrap leading-relaxed ${
                            entry.tone === 'error'
                              ? 'text-[#FCA5A5]'
                              : entry.tone === 'success'
                                ? 'text-[#A7F3D0]'
                                : 'text-[#CBD5E1]'
                          }`}
                        >
                          {entry.lines.join('\n')}
                        </pre>
                      </div>
                    ))}
                    <div ref={shellEndRef} />
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-[#232833]">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
                      <span>Quick commands:</span>
                      {[
                        'termcade play pokemon',
                        'termcade play snake',
                        'termcade scores --verify',
                        'termcade doctor',
                      ].map((cmd) => (
                        <button
                          key={cmd}
                          type="button"
                          onClick={() => runCliCommand(cmd)}
                          className="px-2 py-1 rounded bg-[#1B212D] hover:bg-[#263042] text-[#CBD5E1] transition-colors cursor-pointer"
                        >
                          {cmd}
                        </button>
                      ))}
                    </div>

                    <form onSubmit={handleSubmit} className="flex items-center gap-2">
                      <label htmlFor="cli-input" className="text-[#34D399] shrink-0">
                        {activeOs.prompt}
                      </label>
                      <input
                        id="cli-input"
                        type="text"
                        value={commandInput}
                        onChange={(e) => setCommandInput(e.target.value)}
                        placeholder="termcade play pokemon"
                        autoComplete="off"
                        spellCheck={false}
                        className="flex-1 bg-transparent text-white placeholder:text-[#4B5563] focus:outline-none font-mono text-xs sm:text-sm min-w-0"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 text-xs font-medium rounded bg-[#0F766E] hover:bg-[#115E59] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Run
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Companion: Live SQLite & Security Layer Inspector */}
        <aside
          aria-label="SQLite and Security Inspector"
          className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden"
        >
          <div className="px-4 py-3.5 border-b border-[#E2E6EC] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-[#111827]">
                SQLite &amp; Security Ledger
              </h2>
              <p
                className="text-xs text-[#6B7280] font-mono truncate max-w-[230px]"
                title={activeOs.dbPath}
              >
                {activeOs.dbPath}
              </p>
            </div>
            <button
              type="button"
              onClick={onResetDemoScores}
              aria-label="Reset demo scores"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827] bg-[#F3F4F6] hover:bg-[#E5E7EB] rounded-md transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="p-4 space-y-4">
            <div
              data-testid="integrity-summary"
              className={`p-3 rounded-lg border text-xs flex items-start gap-2.5 ${
                tamperedRows.length > 0
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
              }`}
            >
              {tamperedRows.length > 0 ? (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#16A34A]" aria-hidden="true" />
              )}
              <div className="space-y-1">
                <div className="font-semibold">
                  {tamperedRows.length > 0
                    ? `Tamper Alert: ${tamperedRows.length} invalid signature`
                    : `Verified: ${scores.length}/${scores.length} rows valid`}
                </div>
                <p className="leading-relaxed opacity-90">
                  {tamperedRows.length > 0
                    ? 'HMAC-SHA256 mismatch caught by internal/security/integrity.go.'
                    : 'Every SQLite row matches its HMAC-SHA256 signature.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {tamperedRows.length === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (sortedScores[0]) onSimulateTamper(sortedScores[0].id);
                  }}
                  className="flex-1 px-3 py-2 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-lg transition-colors cursor-pointer"
                >
                  Test Tamper Detection
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRestoreIntegrity}
                  className="flex-1 px-3 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors cursor-pointer"
                >
                  Restore Valid Signatures
                </button>
              )}
            </div>

            <div className="overflow-x-auto border border-[#E2E6EC] rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8F9FA] border-b border-[#E2E6EC] text-[#4B5563]">
                    <th className="py-2 px-2.5 font-semibold">Game</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Score</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {sortedScores.slice(0, 7).map((row) => {
                    const ok = verifyScoreRecord(row);
                    return (
                      <tr key={row.id} className="hover:bg-[#F8F9FA]">
                        <td className="py-2 px-2.5">
                          <div className="font-medium text-[#111827] capitalize">{row.game}</div>
                          <div className="text-[11px] text-[#6B7280] truncate max-w-[130px]">
                            {row.detail}
                          </div>
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-semibold text-[#111827] tabular-nums">
                          {row.score}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono">
                          <span
                            className={
                              ok
                                ? 'text-[#15803D] font-semibold'
                                : 'text-[#DC2626] font-semibold'
                            }
                          >
                            {ok ? 'Valid' : 'Tampered'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="text-[11px] text-[#6B7280] font-mono leading-relaxed pt-1 border-t border-[#E2E6EC]">
              Table: scores (id, player, game, score, detail, created_at, signature) · WAL mode
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
