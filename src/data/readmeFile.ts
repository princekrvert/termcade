import type { GoProjectFile } from '../lib/scaffoldGenerator';

export const README_FILE: GoProjectFile = {
  path: 'README.md',
  layer: 'Documentation',
  summary: 'Complete GitHub documentation covering architecture, adaptive terminal sizing, installation across Linux/macOS/Windows/Termux, CLI commands, security model, and plugin roadmap.',
  language: 'markdown',
  content: `# TermCade

**A cross-platform terminal arcade CLI built with Go, Cobra, Bubble Tea, Lipgloss, and pure-Go SQLite.**

> Crafted by **Prince Kumar** ([@princekrvert](https://github.com/princekrvert)) · Go 1.23+ · Zero-CGO · Linux, macOS, Windows & Termux

---

## Highlights

- **Adaptive Terminal Viewport**: Every Bubble Tea screen responds dynamically to \`tea.WindowSizeMsg\` (\`SIGWINCH\`), centering frames cleanly, clamping Snake's arena to fit narrow Termux phones or ultrawide desktop monitors, and displaying a clean resize guard below \`42×18\`.
- **Classic Game Boy–Style PocketMon Battle Arena**: Diagonal two-platform battle stage with multi-color Unicode half-block pixel sprites (\`▀\`, \`▄\`, \`█\`), elemental type effectiveness (\`2×\` / \`0.5×\`), Capture Orbs, HP/XP progression, and automatic compact stacking on narrow screens.
- **Smooth Terminal Snake**: Tick-based speed ramp, directional input queue (preventing accidental 180° self-collisions), optional wall-wrap mode, and golden bonus fruit.
- **Persistent Pure-Go SQLite**: Uses \`modernc.org/sqlite\` in WAL mode with \`CGO_ENABLED=0\`—zero C compiler or NDK required on Windows or Termux.
- **Tamper-Evident Security Layer**: Every score record is signed with a local 256-bit HMAC-SHA256 secret key stored with owner-only \`0600\` permissions and auditable via \`termcade scores --verify\`.
- **Pluggable Game Architecture**: Add future classics (2048, Tetris, Minesweeper, Space Invaders, Pac-Maze, Roguelike) by implementing \`tea.Model\` and registering one factory line in \`internal/games/registry.go\`.

---

## System Architecture

\`\`\`text
┌─────────────────────────────────────────────────────────────────────────┐
│                         cmd/termcade/main.go                            │
│  Wires OS/Termux paths, HMAC Signer, SQLite Repo, ScoreService & CLI    │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      internal/cli (Cobra Commands)                      │
│   termcade  │  termcade play <game>  │  termcade scores  │  doctor      │
└──────────────────┬─────────────────────────────┬────────────────────────┘
                   │                             │
                   ▼                             ▼
┌────────────────────────────────────┐  ┌─────────────────────────────────┐
│  internal/tui & internal/games     │  │   internal/service              │
│  • Adaptive tea.WindowSizeMsg      │  │   • Score validation            │
│  • Lipgloss half-block sprites     ├──►   • Delegates signing & CRUD    │
│  • Pluggable Game Registry         │  └───────────┬────────────┬────────┘
│  • Snake & PocketMon models        │              │            │
└────────────────────────────────────┘              ▼            ▼
                                         ┌──────────────┐ ┌───────────────┐
                                         │   security   │ │    storage    │
                                         │ HMAC-SHA256  │ │ modernc SQLite│
                                         │ 0600 keyfile │ │ WAL + indices │
                                         └──────────────┘ └───────────────┘
\`\`\`

### Layer Responsibilities

| Layer | Package | Responsibility |
| :--- | :--- | :--- |
| **Entrypoint** | \`cmd/termcade\` | Composition root wiring dependencies and launching Cobra. |
| **CLI** | \`internal/cli\` | Cobra subcommands, flag parsing, and terminal health diagnostics. |
| **Config** | \`internal/config\` | Detects Linux XDG, macOS App Support, Windows \`%APPDATA%\`, and Termux \`$PREFIX\`. |
| **Domain** | \`internal/domain\` | Shared structs (\`ScoreRecord\`, \`GameMeta\`) keeping layers decoupled. |
| **Security** | \`internal/security\` | Generates 256-bit key (\`0600\`) and signs/verifies score rows via HMAC-SHA256. |
| **Storage** | \`internal/storage\` | Pure-Go SQLite schema migrations, WAL configuration, and parameterized queries. |
| **Service** | \`internal/service\` | Orchestrates validation, cryptographic signing, persistence, and verification. |
| **TUI & Games** | \`internal/tui\`, \`internal/games\` | Shared Lipgloss styles, interactive launcher menu, game registry, Snake, and PocketMon. |

---

## Installation

### Prerequisites
- **Linux / macOS / Windows**: Go **1.23+** ([go.dev/dl](https://go.dev/dl/))
- **Termux (Android)**:
  \`\`\`bash
  pkg update && pkg upgrade -y
  pkg install golang git -y
  \`\`\`

### Quick Install from Source
\`\`\`bash
git clone https://github.com/princekrvert/termcade.git
cd termcade
go mod tidy
go run ./cmd/termcade
\`\`\`

### Install Global Binary

**Linux / macOS:**
\`\`\`bash
CGO_ENABLED=0 go build -ldflags="-s -w" -o /usr/local/bin/termcade ./cmd/termcade
\`\`\`

**Windows (PowerShell):**
\`\`\`powershell
$env:CGO_ENABLED = "0"
go build -ldflags="-s -w" -o termcade.exe ./cmd/termcade
.\\termcade.exe
\`\`\`

**Termux (Android):**
\`\`\`bash
CGO_ENABLED=0 go build -ldflags="-s -w" -o "$PREFIX/bin/termcade" ./cmd/termcade
termcade doctor
\`\`\`

### Cross-Compile All Platforms from One Machine
\`\`\`bash
make build-all
# Outputs static zero-CGO binaries in dist/:
#   dist/termcade-linux-amd64
#   dist/termcade-macos-arm64
#   dist/termcade-windows-amd64.exe
#   dist/termcade-termux-arm64
\`\`\`

---

## CLI Usage & Controls

| Command | Description |
| :--- | :--- |
| \`termcade\` | Launches the interactive Bubble Tea arcade menu |
| \`termcade play snake\` | Starts Snake directly inside an alternate terminal screen |
| \`termcade play snake --wrap\` | Starts Snake with wrap-around walls enabled |
| \`termcade play pokemon\` | Launches the PocketMon Game Boy–style battle arena |
| \`termcade scores\` | Prints the Lipgloss-styled persistent high score table |
| \`termcade scores --game snake --verify\` | Filters by game and verifies every HMAC-SHA256 signature |
| \`termcade doctor\` | Prints OS/Termux detection, SQLite path, and integrity summary |

### Universal Terminal Controls (Desktop & Termux)

| Context | Keys |
| :--- | :--- |
| **Navigation / Snake** | \`W A S D\` · \`Arrow Keys\` · \`H J K L\` (Vim keys) |
| **PocketMon Moves** | \`1\` \`2\` \`3\` \`4\` (Select starter / execute move / throw Capture Orb) |
| **Utility** | \`P\` Pause · \`R\` Restart · \`Enter\` Confirm / Next Battle · \`Esc\` Menu · \`Q\` Quit |

---

## Cross-Platform SQLite & Security Model

Data paths resolve automatically without manual configuration:

| Platform | SQLite Database Path |
| :--- | :--- |
| **Linux** | \`~/.config/termcade/termcade.db\` |
| **macOS** | \`~/Library/Application Support/termcade/termcade.db\` |
| **Windows** | \`%APPDATA%\\termcade\\termcade.db\` |
| **Termux (Android)** | \`$PREFIX/var/lib/termcade/termcade.db\` |

Each score record is signed using \`HMAC-SHA256(secret, player|game|score|detail|created_at)\`. Running \`termcade scores --verify\` audits every stored row in constant time (\`hmac.Equal\`) and flags any record edited manually outside the CLI.

---

## Adding a New Classic Game

1. Create a new package under \`internal/games/<yourgame>/model.go\` implementing \`tea.Model\` (including \`tea.WindowSizeMsg\` handling).
2. Inject \`*service.ScoreService\` to persist verified scores on run completion.
3. Register one factory in \`internal/games/registry.go\`:

\`\`\`go
r.Register(domain.GameMeta{
	ID:          "2048",
	Name:        "Term2048",
	Description: "Classic 4x4 sliding tile math puzzle",
	Controls:    "WASD / Arrows / HJKL · Q Quit",
}, func(opts LaunchOptions, svc *service.ScoreService) tea.Model {
	return game2048.NewModel(opts.Player, svc)
})
\`\`\`

Cobra (\`termcade play 2048\`) and the main Bubble Tea menu discover the new game automatically.

---

## Future Roadmap

- [ ] **Term2048** — 4×4 sliding tile puzzle tailored for Termux portrait screens
- [ ] **TermTris** — Falling tetrominoes with ghost preview and hold queue
- [ ] **TermSweep** — Minesweeper with both mouse clicks and Vim cursor movement
- [ ] **TermInvaders** — Wave-based ASCII space shooter with destructible shields
- [ ] **TermCrawl** — Procedural roguelike dungeon reusing PocketMon combat math

---

## Author & License

Built by **Prince Kumar** ([@princekrvert](https://github.com/princekrvert)). Released under the **MIT License**.
`,
};
