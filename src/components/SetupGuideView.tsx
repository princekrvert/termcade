import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';

type PlatformGuide = 'unix' | 'windows' | 'termux';

interface SetupGuideViewProps {
  onDownloadBash: () => void;
  onDownloadPowerShell: () => void;
}

const PLATFORM_STEPS: Record<
  PlatformGuide,
  Array<{ title: string; note: string; command: string }>
> = {
  unix: [
    {
      title: '01. Verify Go 1.23+ Installation',
      note: 'Install from go.dev/dl or via Homebrew (brew install go) on macOS.',
      command: 'go version',
    },
    {
      title: '02. Bootstrap Project & Install Libraries',
      note: 'Pure-Go SQLite (modernc.org/sqlite) requires zero CGO or gcc toolchains.',
      command: `mkdir -p termcade && cd termcade
go mod init github.com/princekrvert/termcade
go get github.com/spf13/cobra@latest
go get github.com/charmbracelet/bubbletea@latest
go get github.com/charmbracelet/lipgloss@latest
go get modernc.org/sqlite@latest`,
    },
    {
      title: '03. Create Separated Architecture Folders',
      note: 'Isolates CLI, config, domain, security, SQLite storage, services, TUI, and games.',
      command: `mkdir -p cmd/termcade \\
  internal/{cli,config,domain,security,storage,service,tui} \\
  internal/games/{snake,pokemon}`,
    },
    {
      title: '04. Run & Cross-Compile Static Binaries',
      note: 'Builds zero-CGO executables for Linux, macOS, Windows, and Termux from one machine.',
      command: `go run ./cmd/termcade

# Cross-compile for all 4 terminals
CGO_ENABLED=0 GOOS=linux   GOARCH=amd64 go build -o dist/termcade-linux ./cmd/termcade
CGO_ENABLED=0 GOOS=darwin  GOARCH=arm64 go build -o dist/termcade-macos ./cmd/termcade
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -o dist/termcade.exe ./cmd/termcade
CGO_ENABLED=0 GOOS=android GOARCH=arm64 go build -o dist/termcade-termux ./cmd/termcade`,
    },
  ],
  windows: [
    {
      title: '01. Install Go & Windows Terminal',
      note: 'Windows Terminal renders Lipgloss TrueColor and Unicode borders smoothly.',
      command: 'winget install GoLang.Go',
    },
    {
      title: '02. Initialize Module & Install Dependencies',
      note: 'No MinGW or C compiler needed because modernc.org/sqlite is 100% pure Go.',
      command: `New-Item -ItemType Directory -Force termcade | Out-Null
Set-Location termcade
go mod init github.com/princekrvert/termcade
go get github.com/spf13/cobra@latest
go get github.com/charmbracelet/bubbletea@latest
go get github.com/charmbracelet/lipgloss@latest
go get modernc.org/sqlite@latest`,
    },
    {
      title: '03. Create Folder Structure in PowerShell',
      note: 'Mirrors the exact modular package layout under internal/.',
      command: `New-Item -ItemType Directory -Force \`
  cmd/termcade, internal/cli, internal/config, internal/domain, \`
  internal/security, internal/storage, internal/service, internal/tui, \`
  internal/games/snake, internal/games/pokemon`,
    },
    {
      title: '04. Build & Run termcade.exe',
      note: 'High scores persist automatically to %APPDATA%\\termcade\\termcade.db.',
      command: `$env:CGO_ENABLED="0"
go build -o termcade.exe ./cmd/termcade
.\\termcade.exe play snake`,
    },
  ],
  termux: [
    {
      title: '01. Install Go & Git inside Termux',
      note: 'Use Termux from F-Droid or GitHub releases so pkg repositories stay current.',
      command: `pkg update && pkg upgrade -y
pkg install golang git -y
go version`,
    },
    {
      title: '02. Bootstrap Project Directly on Android',
      note: 'Pure-Go SQLite compiles cleanly on Android ARM64 without NDK/clang errors.',
      command: `mkdir -p ~/termcade && cd ~/termcade
go mod init github.com/princekrvert/termcade
go get github.com/spf13/cobra@latest
go get github.com/charmbracelet/bubbletea@latest
go get github.com/charmbracelet/lipgloss@latest
go get modernc.org/sqlite@latest`,
    },
    {
      title: '03. Build & Install into Termux $PREFIX/bin',
      note: 'Installing to $PREFIX/bin lets you run `termcade` from any Termux directory.',
      command: `CGO_ENABLED=0 go build -o "$PREFIX/bin/termcade" ./cmd/termcade
termcade doctor
termcade play pokemon`,
    },
    {
      title: '04. Termux Data Path & Controls',
      note: 'Database auto-resolves to $PREFIX/var/lib/termcade/termcade.db. Both WASD and HJKL work cleanly on mobile keyboards.',
      command: `termcade scores --verify`,
    },
  ],
};

const CLI_REFERENCE = [
  { cmd: 'termcade', desc: 'Opens the interactive Bubble Tea arcade launcher menu.' },
  { cmd: 'termcade play snake', desc: 'Launches Snake directly inside an alternate terminal screen.' },
  { cmd: 'termcade play snake --wrap', desc: 'Launches Snake with wrap-around arena borders enabled.' },
  { cmd: 'termcade play pokemon', desc: 'Launches the PocketMon turn-based terminal battle RPG.' },
  { cmd: 'termcade scores', desc: 'Displays the persistent SQLite leaderboard styled with Lipgloss.' },
  { cmd: 'termcade scores --game snake --verify', desc: 'Filters leaderboard by game and checks HMAC-SHA256 signatures.' },
  { cmd: 'termcade doctor', desc: 'Prints OS/Termux detection, SQLite path, and integrity audit counts.' },
];

export function SetupGuideView({
  onDownloadBash,
  onDownloadPowerShell,
}: SetupGuideViewProps) {
  const [platform, setPlatform] = useState<PlatformGuide>('unix');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section aria-labelledby="setup-heading" className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2E6EC]">
        <div className="space-y-1.5">
          <h1
            id="setup-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] text-balance"
          >
            Setup Instructions & Cross-Platform CLI Guide
          </h1>
          <p className="text-sm text-[#4B5563]">
            Zero-CGO builds · Linux, macOS, Windows PowerShell & Termux (Android)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onDownloadBash}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Download setup-termcade.sh</span>
          </button>
          <button
            type="button"
            onClick={onDownloadPowerShell}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#111827] bg-white hover:bg-[#F1F3F6] border border-[#D1D5DB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Download setup-termcade.ps1</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#E9ECEF] rounded-lg w-fit" role="tablist" aria-label="Target platform">
        {(
          [
            { id: 'unix', label: 'Linux / macOS' },
            { id: 'windows', label: 'Windows PowerShell' },
            { id: 'termux', label: 'Termux (Android)' },
          ] as const
        ).map((tab) => {
          const active = platform === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setPlatform(tab.id)}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {PLATFORM_STEPS[platform].map((step) => (
          <article
            key={step.title}
            className="bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-base font-semibold text-[#111827]">
                  {step.title}
                </h2>
                <button
                  type="button"
                  onClick={() => copyText(step.title, step.command)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#374151] hover:text-[#0F766E] bg-[#F8F9FA] hover:bg-[#0F766E]/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedId === step.title ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-sm text-[#4B5563] leading-relaxed">{step.note}</p>
            </div>

            <pre className="p-3.5 rounded-lg bg-[#111318] text-[#E2E8F0] font-mono text-xs leading-relaxed overflow-x-auto term-scroll">
              <code>{step.command}</code>
            </pre>
          </article>
        ))}
      </div>

      <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E6EC]">
          <h2 className="font-display text-lg font-semibold text-[#111827]">
            Cobra CLI Command Reference
          </h2>
          <p className="text-sm text-[#4B5563] mt-0.5">
            Every command below also works inside the Live Terminal tab.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E6EC] bg-[#F8F9FA] text-xs font-semibold text-[#4B5563]">
                <th className="py-3 px-5">Command</th>
                <th className="py-3 px-5">Behavior</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC] text-sm">
              {CLI_REFERENCE.map((item) => (
                <tr key={item.cmd} className="hover:bg-[#F8F9FA]">
                  <td className="py-3 px-5 font-mono text-xs sm:text-sm text-[#0F766E] whitespace-nowrap">
                    {item.cmd}
                  </td>
                  <td className="py-3 px-5 text-[#374151]">{item.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
