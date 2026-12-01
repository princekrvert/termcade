import { useEffect, useState } from 'react';
import { CodebaseView } from './components/CodebaseView';
import { GameRoadmapView } from './components/GameRoadmapView';
import { Header, type ActiveTab } from './components/Header';
import { SetupGuideView } from './components/SetupGuideView';
import { TerminalPreviewView } from './components/TerminalPreviewView';
import { GO_PROJECT_FILES } from './data/goProjectFiles';
import {
  generateBashBootstrapScript,
  generatePowerShellBootstrapScript,
} from './lib/scaffoldGenerator';
import {
  appendScore,
  loadScores,
  resetToSeedScores,
  restoreAllSignatures,
  simulateTamperRow,
  type GameId,
  type ScoreRecord,
} from './lib/scoreStore';

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'terminal';
      }
    }
    return 'codebase';
  });

  const [terminalStartMode, setTerminalStartMode] = useState<'shell' | 'snake' | 'pokemon'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'snake';
      }
    }
    return 'shell';
  });

  const [scores, setScores] = useState<ScoreRecord[]>(() => loadScores());
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 2800);
    return () => window.clearTimeout(t);
  }, [notice]);

  const handleDownloadBash = () => {
    const script = generateBashBootstrapScript(GO_PROJECT_FILES);
    downloadTextFile('setup-termcade.sh', script);
    setNotice('Downloaded setup-termcade.sh (Linux / macOS / Termux)');
  };

  const handleDownloadPowerShell = () => {
    const script = generatePowerShellBootstrapScript(GO_PROJECT_FILES);
    downloadTextFile('setup-termcade.ps1', script);
    setNotice('Downloaded setup-termcade.ps1 (Windows PowerShell)');
  };

  const handleRecordScore = (game: GameId, score: number, detail: string) => {
    setScores((prev) =>
      appendScore(prev, {
        player: '@princekrvert',
        game,
        score,
        detail,
      }),
    );
    setNotice(`Saved ${score} pts (${game}) to SQLite ledger with HMAC signature.`);
  };

  const handleSimulateTamper = (id: number) => {
    setScores((prev) => simulateTamperRow(prev, id));
    setNotice('Simulated unauthorized SQLite edit — HMAC check flagged tampered row.');
  };

  const handleRestoreIntegrity = () => {
    setScores((prev) => restoreAllSignatures(prev));
    setNotice('Restored valid HMAC-SHA256 signatures across all SQLite rows.');
  };

  const handleResetDemoScores = () => {
    setScores(resetToSeedScores());
    setNotice('Reset SQLite ledger to default demo records.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#111827]">
      <Header
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'terminal') {
            setTerminalStartMode('shell');
          }
        }}
        onDownloadProject={handleDownloadBash}
      />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 max-w-sm bg-[#111827] text-white text-xs sm:text-sm py-2.5 px-4 rounded-lg border border-[#374151] shadow-lg"
        >
          {notice}
        </div>
      )}

      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'codebase' && (
          <CodebaseView
            onOpenTerminal={() => {
              setTerminalStartMode('snake');
              setActiveTab('terminal');
            }}
            onDownloadBash={handleDownloadBash}
            onDownloadPowerShell={handleDownloadPowerShell}
          />
        )}

        {activeTab === 'terminal' && (
          <TerminalPreviewView
            initialMode={terminalStartMode}
            scores={scores}
            onRecordScore={handleRecordScore}
            onSimulateTamper={handleSimulateTamper}
            onRestoreIntegrity={handleRestoreIntegrity}
            onResetDemoScores={handleResetDemoScores}
          />
        )}

        {activeTab === 'setup' && (
          <SetupGuideView
            onDownloadBash={handleDownloadBash}
            onDownloadPowerShell={handleDownloadPowerShell}
          />
        )}

        {activeTab === 'roadmap' && <GameRoadmapView />}
      </main>

      <footer className="border-t border-[#E2E6EC] bg-white">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B7280]">
          <span>github.com/princekrvert/termcade · Designed for Linux, macOS, Windows &amp; Termux</span>
          <span>Go 1.23 · Cobra · Bubble Tea · Lipgloss · modernc.org/sqlite</span>
        </div>
      </footer>
    </div>
  );
}
