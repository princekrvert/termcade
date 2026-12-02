#!/usr/bin/env bash
set -euo pipefail

# TermCade Bootstrap Script for Linux, macOS, and Termux
# Generated for github.com/princekrvert/termcade
# Smart directory guard: writes into current folder if already named "termcade",
# preventing a nested termcade/termcade folder.

if [ "$(basename "$PWD")" != "termcade" ] && [ ! -d ".git" ]; then
  mkdir -p "termcade"
  cd "termcade"
fi

cat << 'TERMCADE_EOF' > "README.md"
# TermCade

**A cross-platform terminal arcade CLI built with Go, Cobra, Bubble Tea, Lipgloss, and pure-Go SQLite.**

> Crafted by **Prince Kumar** ([@princekrvert](https://github.com/princekrvert)) · Go 1.23+ · Zero-CGO · Linux, macOS, Windows & Termux

---

## Highlights

- **Adaptive Terminal Viewport**: Every Bubble Tea screen responds dynamically to `tea.WindowSizeMsg` (`SIGWINCH`), centering frames cleanly, clamping Snake's arena to fit narrow Termux phones or ultrawide desktop monitors, and displaying a clean resize guard below `42×18`.
- **Classic Game Boy–Style PocketMon Battle Arena**: Diagonal two-platform battle stage with multi-color Unicode half-block pixel sprites (`▀`, `▄`, `█`), elemental type effectiveness (`2×` / `0.5×`), Capture Orbs, HP/XP progression, and automatic compact stacking on narrow screens.
- **Smooth Terminal Snake**: Tick-based speed ramp, directional input queue (preventing accidental 180° self-collisions), optional wall-wrap mode, and golden bonus fruit.
- **Persistent Pure-Go SQLite**: Uses `modernc.org/sqlite` in WAL mode with `CGO_ENABLED=0`—zero C compiler or NDK required on Windows or Termux.
- **Tamper-Evident Security Layer**: Every score record is signed with a local 256-bit HMAC-SHA256 secret key stored with owner-only `0600` permissions and auditable via `termcade scores --verify`.
- **Pluggable Game Architecture**: Add future classics (2048, Tetris, Minesweeper, Space Invaders, Pac-Maze, Roguelike) by implementing `tea.Model` and registering one factory line in `internal/games/registry.go`.

---

## System Architecture

```text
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
```

### Layer Responsibilities

| Layer | Package | Responsibility |
| :--- | :--- | :--- |
| **Entrypoint** | `cmd/termcade` | Composition root wiring dependencies and launching Cobra. |
| **CLI** | `internal/cli` | Cobra subcommands, flag parsing, and terminal health diagnostics. |
| **Config** | `internal/config` | Detects Linux XDG, macOS App Support, Windows `%APPDATA%`, and Termux `$PREFIX`. |
| **Domain** | `internal/domain` | Shared structs (`ScoreRecord`, `GameMeta`) keeping layers decoupled. |
| **Security** | `internal/security` | Generates 256-bit key (`0600`) and signs/verifies score rows via HMAC-SHA256. |
| **Storage** | `internal/storage` | Pure-Go SQLite schema migrations, WAL configuration, and parameterized queries. |
| **Service** | `internal/service` | Orchestrates validation, cryptographic signing, persistence, and verification. |
| **TUI & Games** | `internal/tui`, `internal/games` | Shared Lipgloss styles, interactive launcher menu, game registry, Snake, and PocketMon. |

---

## Installation

### Prerequisites
- **Linux / macOS / Windows**: Go **1.23+** ([go.dev/dl](https://go.dev/dl/))
- **Termux (Android)**:
  ```bash
  pkg update && pkg upgrade -y
  pkg install golang git -y
  ```

### Quick Install from Source
```bash
git clone https://github.com/princekrvert/termcade.git
cd termcade
go mod tidy
go run ./cmd/termcade
```

### Install Global Binary

**Linux / macOS:**
```bash
CGO_ENABLED=0 go build -ldflags="-s -w" -o /usr/local/bin/termcade ./cmd/termcade
```

**Windows (PowerShell):**
```powershell
$env:CGO_ENABLED = "0"
go build -ldflags="-s -w" -o termcade.exe ./cmd/termcade
.\termcade.exe
```

**Termux (Android):**
```bash
CGO_ENABLED=0 go build -ldflags="-s -w" -o "$PREFIX/bin/termcade" ./cmd/termcade
termcade doctor
```

### Cross-Compile All Platforms from One Machine
```bash
make build-all
# Outputs static zero-CGO binaries in dist/:
#   dist/termcade-linux-amd64
#   dist/termcade-macos-arm64
#   dist/termcade-windows-amd64.exe
#   dist/termcade-termux-arm64
```

---

## CLI Usage & Controls

| Command | Description |
| :--- | :--- |
| `termcade` | Launches the interactive Bubble Tea arcade menu |
| `termcade play snake` | Starts Snake directly inside an alternate terminal screen |
| `termcade play snake --wrap` | Starts Snake with wrap-around walls enabled |
| `termcade play pokemon` | Launches the PocketMon Game Boy–style battle arena |
| `termcade scores` | Prints the Lipgloss-styled persistent high score table |
| `termcade scores --game snake --verify` | Filters by game and verifies every HMAC-SHA256 signature |
| `termcade doctor` | Prints OS/Termux detection, SQLite path, and integrity summary |

### Universal Terminal Controls (Desktop & Termux)

| Context | Keys |
| :--- | :--- |
| **Navigation / Snake** | `W A S D` · `Arrow Keys` · `H J K L` (Vim keys) |
| **PocketMon Moves** | `1` `2` `3` `4` (Select starter / execute move / throw Capture Orb) |
| **Utility** | `P` Pause · `R` Restart · `Enter` Confirm / Next Battle · `Esc` Menu · `Q` Quit |

---

## Cross-Platform SQLite & Security Model

Data paths resolve automatically without manual configuration:

| Platform | SQLite Database Path |
| :--- | :--- |
| **Linux** | `~/.config/termcade/termcade.db` |
| **macOS** | `~/Library/Application Support/termcade/termcade.db` |
| **Windows** | `%APPDATA%\termcade\termcade.db` |
| **Termux (Android)** | `$PREFIX/var/lib/termcade/termcade.db` |

Each score record is signed using `HMAC-SHA256(secret, player|game|score|detail|created_at)`. Running `termcade scores --verify` audits every stored row in constant time (`hmac.Equal`) and flags any record edited manually outside the CLI.

---

## Adding a New Classic Game

1. Create a new package under `internal/games/<yourgame>/model.go` implementing `tea.Model` (including `tea.WindowSizeMsg` handling).
2. Inject `*service.ScoreService` to persist verified scores on run completion.
3. Register one factory in `internal/games/registry.go`:

```go
r.Register(domain.GameMeta{
	ID:          "2048",
	Name:        "Term2048",
	Description: "Classic 4x4 sliding tile math puzzle",
	Controls:    "WASD / Arrows / HJKL · Q Quit",
}, func(opts LaunchOptions, svc *service.ScoreService) tea.Model {
	return game2048.NewModel(opts.Player, svc)
})
```

Cobra (`termcade play 2048`) and the main Bubble Tea menu discover the new game automatically.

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

TERMCADE_EOF

cat << 'TERMCADE_EOF' > "go.mod"
module github.com/princekrvert/termcade

go 1.23.0

require (
	github.com/charmbracelet/bubbletea v1.3.4
	github.com/charmbracelet/lipgloss v1.1.0
	github.com/spf13/cobra v1.9.1
	modernc.org/sqlite v1.36.0
)
TERMCADE_EOF

cat << 'TERMCADE_EOF' > "Makefile"
APP_NAME := termcade
PKG := ./cmd/termcade
DIST := dist

.PHONY: run build test build-all clean

run:
	go run $(PKG)

test:
	go test ./...

build:
	CGO_ENABLED=0 go build -ldflags="-s -w" -o $(DIST)/$(APP_NAME) $(PKG)

build-all:
	mkdir -p $(DIST)
	CGO_ENABLED=0 GOOS=linux   GOARCH=amd64 go build -ldflags="-s -w" -o $(DIST)/$(APP_NAME)-linux-amd64 $(PKG)
	CGO_ENABLED=0 GOOS=darwin  GOARCH=arm64 go build -ldflags="-s -w" -o $(DIST)/$(APP_NAME)-macos-arm64 $(PKG)
	CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -ldflags="-s -w" -o $(DIST)/$(APP_NAME)-windows-amd64.exe $(PKG)
	CGO_ENABLED=0 GOOS=android GOARCH=arm64 go build -ldflags="-s -w" -o $(DIST)/$(APP_NAME)-termux-arm64 $(PKG)

clean:
	rm -rf $(DIST)
TERMCADE_EOF

mkdir -p "cmd/termcade"
cat << 'TERMCADE_EOF' > "cmd/termcade/main.go"
package main

import (
	"fmt"
	"os"

	"github.com/princekrvert/termcade/internal/cli"
	"github.com/princekrvert/termcade/internal/config"
	"github.com/princekrvert/termcade/internal/games"
	"github.com/princekrvert/termcade/internal/security"
	"github.com/princekrvert/termcade/internal/service"
	"github.com/princekrvert/termcade/internal/storage"
)

func main() {
	paths, err := config.ResolvePaths()
	if err != nil {
		fmt.Fprintf(os.Stderr, "termcade: failed to resolve data paths: %v\n", err)
		os.Exit(1)
	}

	signer, err := security.NewSigner(paths.KeyFile)
	if err != nil {
		fmt.Fprintf(os.Stderr, "termcade: failed to initialize integrity signer: %v\n", err)
		os.Exit(1)
	}

	repo, err := storage.NewSQLiteRepository(paths.DBFile)
	if err != nil {
		fmt.Fprintf(os.Stderr, "termcade: failed to open sqlite database: %v\n", err)
		os.Exit(1)
	}
	defer repo.Close()

	scoreSvc := service.NewScoreService(repo, signer)
	registry := games.NewDefaultRegistry(scoreSvc)

	rootCmd := cli.NewRootCmd(paths, scoreSvc, registry)
	if err := rootCmd.Execute(); err != nil {
		fmt.Fprintf(os.Stderr, "error: %v\n", err)
		os.Exit(1)
	}
}
TERMCADE_EOF

mkdir -p "internal/cli"
cat << 'TERMCADE_EOF' > "internal/cli/root.go"
package cli

import (
	tea "github.com/charmbracelet/bubbletea"
	"github.com/spf13/cobra"

	"github.com/princekrvert/termcade/internal/config"
	"github.com/princekrvert/termcade/internal/games"
	"github.com/princekrvert/termcade/internal/service"
	"github.com/princekrvert/termcade/internal/tui"
)

func NewRootCmd(paths config.Paths, scoreSvc *service.ScoreService, registry *games.Registry) *cobra.Command {
	rootCmd := &cobra.Command{
		Use:   "termcade",
		Short: "Classic terminal arcade powered by Cobra, Bubble Tea, Lipgloss, and SQLite",
		Long:  "TermCade by @princekrvert — play Snake, Pokemon-style battles, and track verified SQLite high scores across Linux, macOS, Windows, and Termux.",
		RunE: func(cmd *cobra.Command, args []string) error {
			menu := tui.NewMenuModel(registry, scoreSvc)
			p := tea.NewProgram(menu, tea.WithAltScreen())
			_, err := p.Run()
			return err
		},
	}

	rootCmd.AddCommand(
		NewPlayCmd(registry),
		NewScoresCmd(scoreSvc),
		NewDoctorCmd(paths, scoreSvc),
	)

	return rootCmd
}
TERMCADE_EOF

mkdir -p "internal/cli"
cat << 'TERMCADE_EOF' > "internal/cli/play.go"
package cli

import (
	"fmt"
	"strings"

	tea "github.com/charmbracelet/bubbletea"
	"github.com/spf13/cobra"

	"github.com/princekrvert/termcade/internal/games"
)

func NewPlayCmd(registry *games.Registry) *cobra.Command {
	var wallWrap bool
	var player string

	cmd := &cobra.Command{
		Use:   "play <game>",
		Short: "Launch a terminal game directly (snake, pokemon)",
		Args:  cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			gameID := strings.ToLower(strings.TrimSpace(args[0]))
			opts := games.LaunchOptions{
				Player:   player,
				WallWrap: wallWrap,
			}

			model, err := registry.Build(gameID, opts)
			if err != nil {
				return fmt.Errorf("%w (available: %s)", err, strings.Join(registry.IDs(), ", "))
			}

			p := tea.NewProgram(model, tea.WithAltScreen())
			_, err = p.Run()
			return err
		},
	}

	cmd.Flags().BoolVar(&wallWrap, "wrap", false, "Allow wrapping through arena walls in Snake")
	cmd.Flags().StringVarP(&player, "player", "p", "@princekrvert", "Player handle for high score records")
	return cmd
}
TERMCADE_EOF

mkdir -p "internal/cli"
cat << 'TERMCADE_EOF' > "internal/cli/scores.go"
package cli

import (
	"fmt"
	"strings"

	"github.com/spf13/cobra"

	"github.com/princekrvert/termcade/internal/service"
	"github.com/princekrvert/termcade/internal/tui"
)

func NewScoresCmd(scoreSvc *service.ScoreService) *cobra.Command {
	var gameFilter string
	var limit int
	var verify bool

	cmd := &cobra.Command{
		Use:   "scores",
		Short: "View persistent SQLite high scores and verify integrity",
		RunE: func(cmd *cobra.Command, args []string) error {
			rows, err := scoreSvc.ListScores(gameFilter, limit)
			if err != nil {
				return err
			}

			if len(rows) == 0 {
				fmt.Println(tui.MutedStyle.Render("No scores recorded yet. Run 'termcade play snake' to set a record."))
				return nil
			}

			var b strings.Builder
			b.WriteString(tui.TitleStyle.Render("TERMCADE HIGH SCORES") + "\n\n")
			b.WriteString(fmt.Sprintf("%-4s %-15s %-10s %8s  %-20s %-10s\n", "RANK", "PLAYER", "GAME", "SCORE", "DETAIL", "INTEGRITY"))
			b.WriteString(strings.Repeat("─", 74) + "\n")

			tamperedCount := 0
			for i, r := range rows {
				status := tui.SuccessStyle.Render("VALID")
				if !r.IntegrityOK {
					tamperedCount++
					status = tui.DangerStyle.Render("TAMPERED")
				}
				b.WriteString(fmt.Sprintf(
					"#%-3d %-15s %-10s %8d  %-20s %s\n",
					i+1, r.Player, r.Game, r.Score, r.Detail, status,
				))
			}

			fmt.Println(tui.BoxStyle.Render(b.String()))
			if verify && tamperedCount > 0 {
				return fmt.Errorf("integrity check failed: %d score row(s) were modified outside termcade", tamperedCount)
			}
			return nil
		},
	}

	cmd.Flags().StringVarP(&gameFilter, "game", "g", "", "Filter scores by game ID (snake, pokemon)")
	cmd.Flags().IntVarP(&limit, "limit", "n", 15, "Maximum number of rows to display")
	cmd.Flags().BoolVar(&verify, "verify", false, "Return non-zero exit code if any row fails HMAC verification")
	return cmd
}
TERMCADE_EOF

mkdir -p "internal/cli"
cat << 'TERMCADE_EOF' > "internal/cli/doctor.go"
package cli

import (
	"fmt"
	"runtime"

	"github.com/spf13/cobra"

	"github.com/princekrvert/termcade/internal/config"
	"github.com/princekrvert/termcade/internal/service"
)

func NewDoctorCmd(paths config.Paths, scoreSvc *service.ScoreService) *cobra.Command {
	return &cobra.Command{
		Use:   "doctor",
		Short: "Check platform paths, Termux detection, and SQLite health",
		RunE: func(cmd *cobra.Command, args []string) error {
			rows, err := scoreSvc.ListScores("", 100)
			if err != nil {
				return err
			}

			valid := 0
			for _, r := range rows {
				if r.IntegrityOK {
					valid++
				}
			}

			fmt.Printf("Platform   : %s/%s (Termux=%v)\n", runtime.GOOS, runtime.GOARCH, paths.IsTermux)
			fmt.Printf("Data Dir   : %s\n", paths.DataDir)
			fmt.Printf("SQLite DB  : %s\n", paths.DBFile)
			fmt.Printf("Key File   : %s\n", paths.KeyFile)
			fmt.Printf("Records    : %d total (%d verified)\n", len(rows), valid)
			return nil
		},
	}
}
TERMCADE_EOF

mkdir -p "internal/config"
cat << 'TERMCADE_EOF' > "internal/config/paths.go"
package config

import (
	"os"
	"path/filepath"
	"strings"
)

type Paths struct {
	DataDir  string
	DBFile   string
	KeyFile  string
	IsTermux bool
}

func ResolvePaths() (Paths, error) {
	prefix := os.Getenv("PREFIX")
	isTermux := strings.Contains(prefix, "com.termux") || os.Getenv("TERMUX_VERSION") != ""

	var baseDir string
	if isTermux && prefix != "" {
		baseDir = filepath.Join(prefix, "var", "lib", "termcade")
	} else {
		userConfig, err := os.UserConfigDir()
		if err != nil {
			home, homeErr := os.UserHomeDir()
			if homeErr != nil {
				return Paths{}, homeErr
			}
			baseDir = filepath.Join(home, ".termcade")
		} else {
			baseDir = filepath.Join(userConfig, "termcade")
		}
	}

	if err := os.MkdirAll(baseDir, 0o700); err != nil {
		return Paths{}, err
	}

	return Paths{
		DataDir:  baseDir,
		DBFile:   filepath.Join(baseDir, "termcade.db"),
		KeyFile:  filepath.Join(baseDir, ".secret.key"),
		IsTermux: isTermux,
	}, nil
}
TERMCADE_EOF

mkdir -p "internal/domain"
cat << 'TERMCADE_EOF' > "internal/domain/models.go"
package domain

import "time"

type ScoreRecord struct {
	ID          int64
	Player      string
	Game        string
	Score       int
	Detail      string
	CreatedAt   time.Time
	Signature   string
	IntegrityOK bool
}

type GameMeta struct {
	ID          string
	Name        string
	Description string
	Controls    string
}
TERMCADE_EOF

mkdir -p "internal/security"
cat << 'TERMCADE_EOF' > "internal/security/integrity.go"
package security

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"os"

	"github.com/princekrvert/termcade/internal/domain"
)

type Signer struct {
	secret []byte
}

func NewSigner(keyFile string) (*Signer, error) {
	if raw, err := os.ReadFile(keyFile); err == nil && len(raw) >= 32 {
		return &Signer{secret: raw}, nil
	}

	key := make([]byte, 32)
	if _, err := rand.Read(key); err != nil {
		return nil, fmt.Errorf("generate secret key: %w", err)
	}

	// Owner-only permissions (0600); safely ignored on Windows ACLs
	if err := os.WriteFile(keyFile, key, 0o600); err != nil {
		return nil, fmt.Errorf("persist secret key: %w", err)
	}
	return &Signer{secret: key}, nil
}

func (s *Signer) Sign(r domain.ScoreRecord) string {
	mac := hmac.New(sha256.New, s.secret)
	payload := fmt.Sprintf("%s|%s|%d|%s|%d", r.Player, r.Game, r.Score, r.Detail, r.CreatedAt.UTC().Unix())
	mac.Write([]byte(payload))
	return hex.EncodeToString(mac.Sum(nil))
}

func (s *Signer) Verify(r domain.ScoreRecord) bool {
	expected := s.Sign(r)
	return hmac.Equal([]byte(expected), []byte(r.Signature))
}
TERMCADE_EOF

mkdir -p "internal/storage"
cat << 'TERMCADE_EOF' > "internal/storage/sqlite.go"
package storage

import (
	"database/sql"
	"fmt"
	"time"

	_ "modernc.org/sqlite"

	"github.com/princekrvert/termcade/internal/domain"
)

type SQLiteRepository struct {
	db *sql.DB
}

func NewSQLiteRepository(dbPath string) (*SQLiteRepository, error) {
	dsn := fmt.Sprintf("file:%s?_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)", dbPath)
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, err
	}

	repo := &SQLiteRepository{db: db}
	if err := repo.migrate(); err != nil {
		_ = db.Close()
		return nil, err
	}
	return repo, nil
}

func (r *SQLiteRepository) migrate() error {
	const schema = `
	CREATE TABLE IF NOT EXISTS scores (
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		player     TEXT    NOT NULL,
		game       TEXT    NOT NULL,
		score      INTEGER NOT NULL CHECK(score >= 0),
		detail     TEXT    NOT NULL DEFAULT '',
		created_at INTEGER NOT NULL,
		signature  TEXT    NOT NULL
	);
	CREATE INDEX IF NOT EXISTS idx_scores_game_score ON scores(game, score DESC);
	`
	_, err := r.db.Exec(schema)
	return err
}

func (r *SQLiteRepository) InsertScore(rec domain.ScoreRecord) error {
	const q = `
	INSERT INTO scores (player, game, score, detail, created_at, signature)
	VALUES (?, ?, ?, ?, ?, ?);
	`
	_, err := r.db.Exec(q, rec.Player, rec.Game, rec.Score, rec.Detail, rec.CreatedAt.UTC().Unix(), rec.Signature)
	return err
}

func (r *SQLiteRepository) ListScores(game string, limit int) ([]domain.ScoreRecord, error) {
	if limit <= 0 {
		limit = 15
	}

	var (
		rows *sql.Rows
		err  error
	)
	if game != "" {
		rows, err = r.db.Query(
			`SELECT id, player, game, score, detail, created_at, signature
			 FROM scores WHERE game = ? ORDER BY score DESC LIMIT ?`,
			game, limit,
		)
	} else {
		rows, err = r.db.Query(
			`SELECT id, player, game, score, detail, created_at, signature
			 FROM scores ORDER BY score DESC LIMIT ?`,
			limit,
		)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var result []domain.ScoreRecord
	for rows.Next() {
		var (
			rec  domain.ScoreRecord
			unix int64
		)
		if err := rows.Scan(&rec.ID, &rec.Player, &rec.Game, &rec.Score, &rec.Detail, &unix, &rec.Signature); err != nil {
			return nil, err
		}
		rec.CreatedAt = time.Unix(unix, 0).UTC()
		result = append(result, rec)
	}
	return result, rows.Err()
}

func (r *SQLiteRepository) Close() error {
	return r.db.Close()
}
TERMCADE_EOF

mkdir -p "internal/service"
cat << 'TERMCADE_EOF' > "internal/service/score_service.go"
package service

import (
	"fmt"
	"strings"
	"time"

	"github.com/princekrvert/termcade/internal/domain"
	"github.com/princekrvert/termcade/internal/security"
)

type ScoreRepository interface {
	InsertScore(rec domain.ScoreRecord) error
	ListScores(game string, limit int) ([]domain.ScoreRecord, error)
}

type ScoreService struct {
	repo   ScoreRepository
	signer *security.Signer
}

func NewScoreService(repo ScoreRepository, signer *security.Signer) *ScoreService {
	return &ScoreService{repo: repo, signer: signer}
}

func (s *ScoreService) RecordScore(player, game string, score int, detail string) error {
	if score < 0 {
		return fmt.Errorf("score cannot be negative")
	}
	player = strings.TrimSpace(player)
	if player == "" {
		player = "@princekrvert"
	}

	rec := domain.ScoreRecord{
		Player:    player,
		Game:      strings.ToLower(strings.TrimSpace(game)),
		Score:     score,
		Detail:    strings.TrimSpace(detail),
		CreatedAt: time.Now().UTC(),
	}
	rec.Signature = s.signer.Sign(rec)
	return s.repo.InsertScore(rec)
}

func (s *ScoreService) ListScores(game string, limit int) ([]domain.ScoreRecord, error) {
	rows, err := s.repo.ListScores(strings.ToLower(strings.TrimSpace(game)), limit)
	if err != nil {
		return nil, err
	}
	for i := range rows {
		rows[i].IntegrityOK = s.signer.Verify(rows[i])
	}
	return rows, nil
}
TERMCADE_EOF

mkdir -p "internal/tui"
cat << 'TERMCADE_EOF' > "internal/tui/theme.go"
package tui

import (
	"fmt"

	"github.com/charmbracelet/lipgloss"
)

const (
	MinTermWidth  = 42
	MinTermHeight = 18
)

var (
	TitleStyle = lipgloss.NewStyle().
			Bold(true).
			Foreground(lipgloss.Color("#10B981"))

	SubtitleStyle = lipgloss.NewStyle().
			Foreground(lipgloss.Color("#94A3B8"))

	AccentStyle = lipgloss.NewStyle().
			Bold(true).
			Foreground(lipgloss.Color("#F59E0B"))

	SuccessStyle = lipgloss.NewStyle().
			Bold(true).
			Foreground(lipgloss.Color("#22C55E"))

	DangerStyle = lipgloss.NewStyle().
			Bold(true).
			Foreground(lipgloss.Color("#EF4444"))

	MutedStyle = lipgloss.NewStyle().
			Foreground(lipgloss.Color("#64748B"))

	BoxStyle = lipgloss.NewStyle().
			Border(lipgloss.RoundedBorder()).
			BorderForeground(lipgloss.Color("#334155")).
			Padding(1, 2)

	SelectedItemStyle = lipgloss.NewStyle().
				Bold(true).
				Foreground(lipgloss.Color("#0F172A")).
				Background(lipgloss.Color("#10B981")).
				Padding(0, 1)
)

// CenterInTerminal centers content inside the live terminal window dimensions.
func CenterInTerminal(width, height int, content string) string {
	if width <= 0 || height <= 0 {
		return content
	}
	return lipgloss.Place(width, height, lipgloss.Center, lipgloss.Center, content)
}

// TooSmallView renders a clean resize prompt when the terminal drops below 42x18.
func TooSmallView(width, height int) string {
	msg := fmt.Sprintf(
		"%s\n\nCurrent size: %dx%d\nMinimum size: %dx%d\n\nResize your terminal window or rotate Termux.",
		AccentStyle.Render("Terminal Window Too Small"),
		width, height, MinTermWidth, MinTermHeight,
	)
	return CenterInTerminal(width, height, BoxStyle.Render(msg))
}
TERMCADE_EOF

mkdir -p "internal/tui"
cat << 'TERMCADE_EOF' > "internal/tui/menu.go"
package tui

import (
	"fmt"
	"strings"

	tea "github.com/charmbracelet/bubbletea"

	"github.com/princekrvert/termcade/internal/domain"
	"github.com/princekrvert/termcade/internal/games"
	"github.com/princekrvert/termcade/internal/service"
)

type MenuModel struct {
	registry   *games.Registry
	scoreSvc   *service.ScoreService
	items      []domain.GameMeta
	cursor     int
	activeGame tea.Model
	termWidth  int
	termHeight int
}

func NewMenuModel(registry *games.Registry, scoreSvc *service.ScoreService) MenuModel {
	return MenuModel{
		registry:   registry,
		scoreSvc:   scoreSvc,
		items:      registry.List(),
		termWidth:  80,
		termHeight: 24,
	}
}

func (m MenuModel) Init() tea.Cmd { return nil }

func (m MenuModel) Update(msg tea.Msg) (tea.Model, tea.Cmd) {
	if ws, ok := msg.(tea.WindowSizeMsg); ok {
		m.termWidth = ws.Width
		m.termHeight = ws.Height
		if m.activeGame != nil {
			updated, cmd := m.activeGame.Update(ws)
			m.activeGame = updated
			return m, cmd
		}
		return m, nil
	}

	if m.activeGame != nil {
		if key, ok := msg.(tea.KeyMsg); ok && key.String() == "esc" {
			m.activeGame = nil
			return m, nil
		}
		updated, cmd := m.activeGame.Update(msg)
		m.activeGame = updated
		return m, cmd
	}

	switch msg := msg.(type) {
	case tea.KeyMsg:
		switch msg.String() {
		case "ctrl+c", "q":
			return m, tea.Quit
		case "up", "w", "k":
			if m.cursor > 0 {
				m.cursor--
			}
		case "down", "s", "j":
			if m.cursor < len(m.items)-1 {
				m.cursor++
			}
		case "enter", " ":
			selected := m.items[m.cursor]
			model, err := m.registry.Build(selected.ID, games.LaunchOptions{Player: "@princekrvert"})
			if err == nil {
				// Immediately inform the launched game of current terminal dimensions
				resized, sizeCmd := model.Update(tea.WindowSizeMsg{Width: m.termWidth, Height: m.termHeight})
				m.activeGame = resized
				return m, tea.Batch(resized.Init(), sizeCmd)
			}
		}
	}
	return m, nil
}

func (m MenuModel) View() string {
	if m.activeGame != nil {
		return m.activeGame.View()
	}
	if m.termWidth < MinTermWidth || m.termHeight < MinTermHeight {
		return TooSmallView(m.termWidth, m.termHeight)
	}

	var b strings.Builder
	b.WriteString(TitleStyle.Render("TERMCADE ARCADE") + "\n")
	b.WriteString(SubtitleStyle.Render(fmt.Sprintf("github.com/princekrvert/termcade · %dx%d", m.termWidth, m.termHeight)) + "\n\n")

	compact := m.termWidth < 60
	for i, item := range m.items {
		line := fmt.Sprintf("%-11s %s", item.Name, item.Description)
		if compact {
			line = item.Name
		}
		if i == m.cursor {
			b.WriteString(SelectedItemStyle.Render("> "+line) + "\n")
		} else {
			b.WriteString("  " + line + "\n")
		}
	}

	b.WriteString("\n" + MutedStyle.Render("↑/↓ or W/S Navigate · Enter Play · Q Quit"))
	return CenterInTerminal(m.termWidth, m.termHeight, BoxStyle.Render(b.String()))
}
TERMCADE_EOF

mkdir -p "internal/games"
cat << 'TERMCADE_EOF' > "internal/games/registry.go"
package games

import (
	"fmt"
	"sort"

	tea "github.com/charmbracelet/bubbletea"

	"github.com/princekrvert/termcade/internal/domain"
	"github.com/princekrvert/termcade/internal/games/pokemon"
	"github.com/princekrvert/termcade/internal/games/snake"
	"github.com/princekrvert/termcade/internal/service"
)

type LaunchOptions struct {
	Player   string
	WallWrap bool
}

type Factory func(opts LaunchOptions, scoreSvc *service.ScoreService) tea.Model

type entry struct {
	meta    domain.GameMeta
	factory Factory
}

type Registry struct {
	scoreSvc *service.ScoreService
	entries  map[string]entry
}

func NewDefaultRegistry(scoreSvc *service.ScoreService) *Registry {
	r := &Registry{
		scoreSvc: scoreSvc,
		entries:  make(map[string]entry),
	}

	r.Register(domain.GameMeta{
		ID:          "snake",
		Name:        "Snake",
		Description: "Adaptive terminal grid arcade with speed ramp & bonus fruit",
		Controls:    "WASD / Arrows / HJKL · P Pause · R Restart · Q Quit",
	}, func(opts LaunchOptions, svc *service.ScoreService) tea.Model {
		return snake.NewModel(opts.Player, opts.WallWrap, svc)
	})

	r.Register(domain.GameMeta{
		ID:          "pokemon",
		Name:        "PocketMon",
		Description: "Classic Game Boy battle stage with colored block sprites & capture orbs",
		Controls:    "1-4 Moves · Enter Next Battle · R Restart · Q Quit",
	}, func(opts LaunchOptions, svc *service.ScoreService) tea.Model {
		return pokemon.NewModel(opts.Player, svc)
	})

	return r
}

func (r *Registry) Register(meta domain.GameMeta, factory Factory) {
	r.entries[meta.ID] = entry{meta: meta, factory: factory}
}

func (r *Registry) Build(id string, opts LaunchOptions) (tea.Model, error) {
	e, ok := r.entries[id]
	if !ok {
		return nil, fmt.Errorf("unknown game %q", id)
	}
	return e.factory(opts, r.scoreSvc), nil
}

func (r *Registry) List() []domain.GameMeta {
	out := make([]domain.GameMeta, 0, len(r.entries))
	for _, e := range r.entries {
		out = append(out, e.meta)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID < out[j].ID })
	return out
}

func (r *Registry) IDs() []string {
	list := r.List()
	ids := make([]string, len(list))
	for i, m := range list {
		ids[i] = m.ID
	}
	return ids
}
TERMCADE_EOF

mkdir -p "internal/games/snake"
cat << 'TERMCADE_EOF' > "internal/games/snake/model.go"
package snake

import (
	"fmt"
	"math/rand"
	"strings"
	"time"

	tea "github.com/charmbracelet/bubbletea"
	"github.com/charmbracelet/lipgloss"

	"github.com/princekrvert/termcade/internal/service"
)

type point struct{ x, y int }
type tickMsg time.Time

type Model struct {
	termWidth, termHeight int
	width, height         int
	snake                 []point
	dir, queued           point
	food                  point
	score                 int
	apples                int
	level                 int
	wallWrap              bool
	paused                bool
	gameOver              bool
	saved                 bool
	player                string
	scoreSvc              *service.ScoreService
}

func NewModel(player string, wallWrap bool, svc *service.ScoreService) Model {
	m := Model{
		termWidth:  80,
		termHeight: 24,
		width:      24,
		height:     14,
		wallWrap:   wallWrap,
		player:     player,
		scoreSvc:   svc,
	}
	m.reset()
	return m
}

func (m *Model) adaptBoard(termW, termH int) {
	m.termWidth = termW
	m.termHeight = termH

	nextW := max(12, min(34, (termW-8)/2))
	nextH := max(9, min(18, termH-9))
	if nextW == m.width && nextH == m.height {
		return
	}

	m.width = nextW
	m.height = nextH

	// Safely clamp snake segments inside resized terminal bounds
	for i := range m.snake {
		m.snake[i].x = max(0, min(m.width-1, m.snake[i].x))
		m.snake[i].y = max(0, min(m.height-1, m.snake[i].y))
	}
	if m.food.x >= m.width || m.food.y >= m.height || m.occupies(m.food) {
		m.spawnFood()
	}
}

func (m *Model) reset() {
	startX, startY := max(2, m.width/3), m.height/2
	m.snake = []point{{startX, startY}, {startX - 1, startY}, {startX - 2, startY}}
	m.dir = point{1, 0}
	m.queued = m.dir
	m.score = 0
	m.apples = 0
	m.level = 1
	m.paused = false
	m.gameOver = false
	m.saved = false
	m.spawnFood()
}

func (m *Model) spawnFood() {
	for i := 0; i < m.width*m.height*2; i++ {
		p := point{rand.Intn(m.width), rand.Intn(m.height)}
		if !m.occupies(p) {
			m.food = p
			return
		}
	}
}

func (m Model) occupies(p point) bool {
	for _, s := range m.snake {
		if s == p {
			return true
		}
	}
	return false
}

func (m Model) tickCmd() tea.Cmd {
	ms := max(70, 155-(m.level-1)*12)
	return tea.Tick(time.Duration(ms)*time.Millisecond, func(t time.Time) tea.Msg {
		return tickMsg(t)
	})
}

func (m Model) Init() tea.Cmd { return m.tickCmd() }

func (m Model) Update(msg tea.Msg) (tea.Model, tea.Cmd) {
	switch msg := msg.(type) {
	case tea.WindowSizeMsg:
		m.adaptBoard(msg.Width, msg.Height)
		return m, nil

	case tea.KeyMsg:
		switch msg.String() {
		case "ctrl+c", "q":
			return m, tea.Quit
		case "p":
			if !m.gameOver {
				m.paused = !m.paused
			}
		case "r":
			m.reset()
			return m, m.tickCmd()
		case "up", "w", "k":
			if m.dir.y != 1 {
				m.queued = point{0, -1}
			}
		case "down", "s", "j":
			if m.dir.y != -1 {
				m.queued = point{0, 1}
			}
		case "left", "a", "h":
			if m.dir.x != 1 {
				m.queued = point{-1, 0}
			}
		case "right", "d", "l":
			if m.dir.x != -1 {
				m.queued = point{1, 0}
			}
		}

	case tickMsg:
		if m.gameOver || m.paused || m.termWidth < 42 || m.termHeight < 18 {
			return m, m.tickCmd()
		}
		m.dir = m.queued
		next := point{m.snake[0].x + m.dir.x, m.snake[0].y + m.dir.y}

		if m.wallWrap {
			next.x = (next.x + m.width) % m.width
			next.y = (next.y + m.height) % m.height
		} else if next.x < 0 || next.x >= m.width || next.y < 0 || next.y >= m.height {
			m.finishRun()
			return m, nil
		}

		ate := next == m.food
		bodyLimit := len(m.snake) - 1
		if ate {
			bodyLimit = len(m.snake)
		}
		for i := 0; i < bodyLimit; i++ {
			if m.snake[i] == next {
				m.finishRun()
				return m, nil
			}
		}

		if ate {
			m.snake = append([]point{next}, m.snake...)
			m.apples++
			m.score += 10 * m.level
			m.level = min(8, 1+m.apples/4)
			m.spawnFood()
		} else {
			m.snake = append([]point{next}, m.snake[:len(m.snake)-1]...)
		}
		return m, m.tickCmd()
	}

	return m, nil
}

func (m *Model) finishRun() {
	m.gameOver = true
	if !m.saved && m.scoreSvc != nil && m.score > 0 {
		detail := fmt.Sprintf("Lv.%d · %d apples", m.level, m.apples)
		_ = m.scoreSvc.RecordScore(m.player, "snake", m.score, detail)
		m.saved = true
	}
}

func (m Model) View() string {
	if m.termWidth < 42 || m.termHeight < 18 {
		warn := lipgloss.NewStyle().Border(lipgloss.RoundedBorder()).Padding(1, 2).
			Render(fmt.Sprintf("Resize terminal to at least 42x18 (current: %dx%d)", m.termWidth, m.termHeight))
		return lipgloss.Place(m.termWidth, m.termHeight, lipgloss.Center, lipgloss.Center, warn)
	}

	headStyle := lipgloss.NewStyle().Foreground(lipgloss.Color("#22C55E")).Bold(true)
	bodyStyle := lipgloss.NewStyle().Foreground(lipgloss.Color("#10B981"))
	foodStyle := lipgloss.NewStyle().Foreground(lipgloss.Color("#EF4444")).Bold(true)
	emptyStyle := lipgloss.NewStyle().Foreground(lipgloss.Color("#334155"))

	var grid strings.Builder
	for y := 0; y < m.height; y++ {
		for x := 0; x < m.width; x++ {
			p := point{x, y}
			switch {
			case m.snake[0] == p:
				grid.WriteString(headStyle.Render("██"))
			case m.occupies(p):
				grid.WriteString(bodyStyle.Render("▓▓"))
			case m.food == p:
				grid.WriteString(foodStyle.Render("◉ "))
			default:
				grid.WriteString(emptyStyle.Render("· "))
			}
		}
		if y < m.height-1 {
			grid.WriteByte('\n')
		}
	}

	status := fmt.Sprintf("SNAKE (%dx%d) | Score: %d | Lv.%d | Apples: %d", m.width, m.height, m.score, m.level, m.apples)
	if m.paused {
		status += " [PAUSED]"
	}
	if m.gameOver {
		status += " [GAME OVER - Press R]"
	}

	frame := lipgloss.NewStyle().
		Border(lipgloss.DoubleBorder()).
		BorderForeground(lipgloss.Color("#10B981")).
		Render(grid.String())

	view := status + "\n" + frame + "\nWASD/Arrows/HJKL Move · P Pause · R Restart · Q Quit"
	return lipgloss.Place(m.termWidth, m.termHeight, lipgloss.Center, lipgloss.Center, view)
}
TERMCADE_EOF

mkdir -p "internal/games/pokemon"
cat << 'TERMCADE_EOF' > "internal/games/pokemon/model.go"
package pokemon

import (
	"fmt"
	"math/rand"
	"strings"

	tea "github.com/charmbracelet/bubbletea"
	"github.com/charmbracelet/lipgloss"

	"github.com/princekrvert/termcade/internal/service"
)

type Creature struct {
	ID     string
	Name   string
	Type   string
	Level  int
	HP     int
	MaxHP  int
	Attack int
}

type spriteSpec struct {
	palette map[rune]string
	pixels  []string
}

var sprites = map[string]spriteSpec{
	"pyrokit": {
		palette: map[rune]string{'R': "#EF4444", 'O': "#F97316", 'Y': "#FACC15", 'W': "#F8FAFC", 'K': "#0F172A"},
		pixels: []string{
			"..O......O..",
			".ORO....ORO.",
			".RRRRRRRRRR.",
			".RRWKRRWKRR.",
			".RRRRYYRRRR.",
			"..RRYYYYRR.Y",
			"..RRRRRRRRO.",
			"..RR....RR..",
		},
	},
	"aquafin": {
		palette: map[rune]string{'B': "#0284C7", 'C': "#38BDF8", 'L': "#BAE6FD", 'W': "#F8FAFC", 'K': "#0F172A"},
		pixels: []string{
			"....CCCC....",
			"..CCBBBBCC..",
			".BBBBBBBBBB.",
			".BBWKBBWKBB.",
			".BBBBLLBBBB.",
			".CBBLLLLBBC.",
			"..BBBBBBBB..",
			"..BB....BB..",
		},
	},
	"sproutle": {
		palette: map[rune]string{'G': "#16A34A", 'L': "#84CC16", 'Y': "#FDE047", 'W': "#F8FAFC", 'K': "#0F172A"},
		pixels: []string{
			"...LL..LL...",
			"....LYYL....",
			"..GGGGGGGG..",
			".GGWKGGWKGG.",
			".GGGGGGGGGG.",
			".GGLLLLLLGG.",
			"..GGGGGGGG..",
			"..GG....GG..",
		},
	},
	"bramblex": {
		palette: map[rune]string{'D': "#15803D", 'L': "#4ADE80", 'A': "#F59E0B", 'T': "#78350F"},
		pixels: []string{
			".L..L..L..L.",
			"..LDDDDDDL..",
			".LDDDDDDDDL.",
			".DDADDDDADD.",
			".DDDDDDDDDD.",
			"..DLDDDDLD..",
			"..DDDDDDDD..",
			"..TT....TT..",
		},
	},
	"cindermite": {
		palette: map[rune]string{'M': "#B91C1C", 'O': "#FB923C", 'Y': "#FDE047", 'S': "#334155"},
		pixels: []string{
			".O........O.",
			"..OMMMMMMO..",
			".MMMMMMMMMM.",
			".MMYMMMMYMM.",
			".MMOOOOOOMM.",
			"..MMMMMMMM..",
			".SS.MMMM.SS.",
			"S...S..S...S",
		},
	},
	"glacipup": {
		palette: map[rune]string{'I': "#E0F2FE", 'C': "#38BDF8", 'B': "#0369A1", 'K': "#0F172A"},
		pixels: []string{
			".B........B.",
			".BI.IIII.IB.",
			".CCCCCCCCCC.",
			".CCKCCCCKCC.",
			".CCCIICCCCC.",
			"..CCCCCCCCI.",
			"..CCCCCCCC..",
			"..BB....BB..",
		},
	},
}

// renderHalfBlockSprite packs 2 pixel rows into 1 terminal line using ▀/▄/█ and Lipgloss TrueColor.
func renderHalfBlockSprite(id string) string {
	spec, ok := sprites[id]
	if !ok {
		spec = sprites["pyrokit"]
	}
	var out strings.Builder
	for y := 0; y < len(spec.pixels); y += 2 {
		top := []rune(spec.pixels[y])
		bot := []rune(spec.pixels[y+1])
		for x := 0; x < len(top); x++ {
			tc, tok := spec.palette[top[x]]
			bc, bok := spec.palette[bot[x]]
			switch {
			case !tok && !bok:
				out.WriteByte(' ')
			case tok && bok && tc == bc:
				out.WriteString(lipgloss.NewStyle().Foreground(lipgloss.Color(tc)).Render("█"))
			case tok && bok:
				out.WriteString(lipgloss.NewStyle().Foreground(lipgloss.Color(tc)).Background(lipgloss.Color(bc)).Render("▀"))
			case tok:
				out.WriteString(lipgloss.NewStyle().Foreground(lipgloss.Color(tc)).Render("▀"))
			default:
				out.WriteString(lipgloss.NewStyle().Foreground(lipgloss.Color(bc)).Render("▄"))
			}
		}
		if y+2 < len(spec.pixels) {
			out.WriteByte('\n')
		}
	}
	return out.String()
}

type Model struct {
	termWidth, termHeight int
	phase                 string // "starter", "battle", "victory", "defeat"
	player                Creature
	enemy                 Creature
	streak                int
	captured              int
	score                 int
	xp                    int
	orbs                  int
	logLine               string
	handle                string
	scoreSvc              *service.ScoreService
}

func NewModel(handle string, svc *service.ScoreService) Model {
	return Model{
		termWidth:  80,
		termHeight: 24,
		phase:      "starter",
		orbs:       4,
		handle:     handle,
		scoreSvc:   svc,
		logLine:    "Choose your starter: [1] Pyrokit (Fire)  [2] Aquafin (Water)  [3] Sproutle (Grass)",
	}
}

func (m Model) Init() tea.Cmd { return nil }

func effectiveness(atkType, defType string) float64 {
	if (atkType == "Fire" && defType == "Grass") ||
		(atkType == "Water" && defType == "Fire") ||
		(atkType == "Grass" && defType == "Water") {
		return 2.0
	}
	if (atkType == "Fire" && defType == "Water") ||
		(atkType == "Water" && defType == "Grass") ||
		(atkType == "Grass" && defType == "Fire") {
		return 0.5
	}
	return 1.0
}

func spawnWild(streak int) Creature {
	pool := []Creature{
		{ID: "bramblex", Name: "Bramblex", Type: "Grass"},
		{ID: "cindermite", Name: "Cindermite", Type: "Fire"},
		{ID: "glacipup", Name: "Glacipup", Type: "Water"},
	}
	pick := pool[rand.Intn(len(pool))]
	pick.Level = 4 + streak
	pick.MaxHP = 64 + streak*10
	pick.HP = pick.MaxHP
	pick.Attack = 12 + streak*2
	return pick
}

func (m Model) Update(msg tea.Msg) (tea.Model, tea.Cmd) {
	if ws, ok := msg.(tea.WindowSizeMsg); ok {
		m.termWidth = ws.Width
		m.termHeight = ws.Height
		return m, nil
	}

	key, ok := msg.(tea.KeyMsg)
	if !ok {
		return m, nil
	}

	switch key.String() {
	case "ctrl+c", "q":
		return m, tea.Quit
	case "r":
		next := NewModel(m.handle, m.scoreSvc)
		next.termWidth, next.termHeight = m.termWidth, m.termHeight
		return next, nil
	}

	if m.phase == "starter" {
		switch key.String() {
		case "1":
			m.player = Creature{ID: "pyrokit", Name: "Pyrokit", Type: "Fire", Level: 5, HP: 64, MaxHP: 64, Attack: 16}
		case "2":
			m.player = Creature{ID: "aquafin", Name: "Aquafin", Type: "Water", Level: 5, HP: 68, MaxHP: 68, Attack: 15}
		case "3":
			m.player = Creature{ID: "sproutle", Name: "Sproutle", Type: "Grass", Level: 5, HP: 70, MaxHP: 70, Attack: 14}
		default:
			return m, nil
		}
		m.enemy = spawnWild(0)
		m.phase = "battle"
		m.logLine = fmt.Sprintf("Wild %s (Lv.%d %s) appeared!", m.enemy.Name, m.enemy.Level, m.enemy.Type)
		return m, nil
	}

	if m.phase == "victory" && (key.String() == "enter" || key.String() == " ") {
		m.player.Level++
		m.player.MaxHP += 6
		m.player.HP = min(m.player.MaxHP, m.player.HP+22)
		m.player.Attack += 2
		m.xp = 0
		m.enemy = spawnWild(m.streak)
		m.phase = "battle"
		m.logLine = fmt.Sprintf("Wild %s (Lv.%d %s) stepped onto the trail!", m.enemy.Name, m.enemy.Level, m.enemy.Type)
		return m, nil
	}

	if m.phase != "battle" {
		return m, nil
	}

	switch key.String() {
	case "1":
		mult := effectiveness(m.player.Type, m.enemy.Type)
		dmg := max(5, int(float64(18+m.player.Attack/2)*mult))
		m.enemy.HP = max(0, m.enemy.HP-dmg)
		m.logLine = fmt.Sprintf("%s used %s Burst for %d dmg (%.1fx)!", m.player.Name, m.player.Type, dmg, mult)
	case "2":
		dmg := 13 + m.player.Attack/3
		m.enemy.HP = max(0, m.enemy.HP-dmg)
		m.logLine = fmt.Sprintf("%s used Quick Strike for %d dmg!", m.player.Name, dmg)
	case "3":
		m.player.HP = min(m.player.MaxHP, m.player.HP+22)
		m.logLine = fmt.Sprintf("%s restored HP to %d/%d.", m.player.Name, m.player.HP, m.player.MaxHP)
	case "4":
		if m.orbs <= 0 {
			m.logLine = "No Capture Orbs left!"
			return m, nil
		}
		m.orbs--
		chance := 1.0 - (float64(m.enemy.HP)/float64(m.enemy.MaxHP))*0.85
		if rand.Float64() <= chance {
			m.captured++
			m.streak++
			m.xp = 100
			m.score += 150 + m.enemy.Level*25
			m.phase = "victory"
			m.logLine = fmt.Sprintf("Gotcha! Captured %s! Press Enter for next battle.", m.enemy.Name)
			return m, nil
		}
		m.logLine = fmt.Sprintf("%s broke free from the Orb!", m.enemy.Name)
	default:
		return m, nil
	}

	if m.enemy.HP <= 0 {
		m.streak++
		m.xp = 100
		m.score += 100 + m.enemy.Level*20
		m.phase = "victory"
		m.logLine = fmt.Sprintf("Wild %s fainted! Press Enter to continue (Score: %d).", m.enemy.Name, m.score)
		return m, nil
	}

	m.xp = min(90, m.xp+25)
	counterMult := effectiveness(m.enemy.Type, m.player.Type)
	counterDmg := max(4, int(float64(12+m.enemy.Attack/3)*counterMult))
	m.player.HP = max(0, m.player.HP-counterDmg)
	m.logLine += fmt.Sprintf(" | Wild %s countered for %d dmg.", m.enemy.Name, counterDmg)

	if m.player.HP <= 0 {
		m.phase = "defeat"
		if m.scoreSvc != nil && m.score > 0 {
			detail := fmt.Sprintf("Streak %d · %d caught", m.streak, m.captured)
			_ = m.scoreSvc.RecordScore(m.handle, "pokemon", m.score, detail)
		}
		m.logLine = fmt.Sprintf("%s fainted! Final Score: %d (Saved to SQLite). Press R.", m.player.Name, m.score)
	}

	return m, nil
}

func hpGauge(hp, maxHP, width int) string {
	filled := 0
	if maxHP > 0 {
		filled = (hp * width) / maxHP
	}
	color := "#22C55E"
	if maxHP > 0 && hp*100/maxHP <= 25 {
		color = "#EF4444"
	} else if maxHP > 0 && hp*100/maxHP <= 50 {
		color = "#F59E0B"
	}
	bar := lipgloss.NewStyle().Foreground(lipgloss.Color(color)).Render(strings.Repeat("█", filled)) +
		lipgloss.NewStyle().Foreground(lipgloss.Color("#334155")).Render(strings.Repeat("░", width-filled))
	return fmt.Sprintf("HP [%s] %d/%d", bar, hp, maxHP)
}

func (m Model) View() string {
	if m.termWidth < 42 || m.termHeight < 18 {
		warn := lipgloss.NewStyle().Border(lipgloss.RoundedBorder()).Padding(1, 2).
			Render(fmt.Sprintf("Resize terminal to at least 42x18 (current: %dx%d)", m.termWidth, m.termHeight))
		return lipgloss.Place(m.termWidth, m.termHeight, lipgloss.Center, lipgloss.Center, warn)
	}

	arenaBorder := lipgloss.NewStyle().
		Border(lipgloss.DoubleBorder()).
		BorderForeground(lipgloss.Color("#334155")).
		Padding(0, 1)

	if m.phase == "starter" {
		cards := []string{
			fmt.Sprintf("[1] Pyrokit (Fire)\n%s", renderHalfBlockSprite("pyrokit")),
			fmt.Sprintf("[2] Aquafin (Water)\n%s", renderHalfBlockSprite("aquafin")),
			fmt.Sprintf("[3] Sproutle (Grass)\n%s", renderHalfBlockSprite("sproutle")),
		}
		row := lipgloss.JoinHorizontal(lipgloss.Top,
			lipgloss.NewStyle().Border(lipgloss.RoundedBorder()).Padding(0, 1).Render(cards[0]),
			" ",
			lipgloss.NewStyle().Border(lipgloss.RoundedBorder()).Padding(0, 1).Render(cards[1]),
			" ",
			lipgloss.NewStyle().Border(lipgloss.RoundedBorder()).Padding(0, 1).Render(cards[2]),
		)
		if m.termWidth < 64 {
			row = strings.Join(cards, "\n\n")
		}
		content := "POCKETMON TERMINAL ARENA\n\n" + row + "\n\nPress 1, 2, or 3 to pick your starter · Q Quit"
		return lipgloss.Place(m.termWidth, m.termHeight, lipgloss.Center, lipgloss.Center, arenaBorder.Render(content))
	}

	enemyPlate := lipgloss.NewStyle().Border(lipgloss.RoundedBorder()).BorderForeground(lipgloss.Color("#475569")).Padding(0, 1).Render(
		fmt.Sprintf("WILD %s  Lv.%d (%s)\n%s", strings.ToUpper(m.enemy.Name), m.enemy.Level, m.enemy.Type, hpGauge(m.enemy.HP, m.enemy.MaxHP, 12)),
	)
	playerPlate := lipgloss.NewStyle().Border(lipgloss.RoundedBorder()).BorderForeground(lipgloss.Color("#10B981")).Padding(0, 1).Render(
		fmt.Sprintf("%s  Lv.%d (%s)\n%s\nXP: %d/100  Streak: %d", strings.ToUpper(m.player.Name), m.player.Level, m.player.Type, hpGauge(m.player.HP, m.player.MaxHP, 12), m.xp, m.streak),
	)

	enemySprite := renderHalfBlockSprite(m.enemy.ID) + "\n" + lipgloss.NewStyle().Foreground(lipgloss.Color("#334155")).Render("  ▄▄▄▄▄▄▄▄  ")
	playerSprite := renderHalfBlockSprite(m.player.ID) + "\n" + lipgloss.NewStyle().Foreground(lipgloss.Color("#1E3A2F")).Render(" ▄▄▄▄▄▄▄▄▄▄ ")

	var stage string
	if m.termWidth >= 64 {
		// Classic Game Boy Diagonal Battle Stage
		topRow := lipgloss.JoinHorizontal(lipgloss.Center, enemyPlate, "      ", enemySprite)
		botRow := lipgloss.JoinHorizontal(lipgloss.Center, "   ", playerSprite, "      ", playerPlate)
		stage = topRow + "\n\n" + botRow
	} else {
		// Compact Termux Stacked Layout
		stage = enemyPlate + "\n" + enemySprite + "\n" + playerSprite + "\n" + playerPlate
	}

	cmdBar := lipgloss.NewStyle().Border(lipgloss.NormalBorder()).BorderForeground(lipgloss.Color("#475569")).Padding(0, 1).Render(
		fmt.Sprintf("▸ %s\n[1] %s Burst  [2] Strike  [3] Rest  [4] Orb(%d)", m.logLine, m.player.Type, m.orbs),
	)

	header := fmt.Sprintf("POCKETMON (%dx%d) | Score: %d | Orbs: %d", m.termWidth, m.termHeight, m.score, m.orbs)
	full := header + "\n" + arenaBorder.Render(stage+"\n"+cmdBar)
	return lipgloss.Place(m.termWidth, m.termHeight, lipgloss.Center, lipgloss.Center, full)
}
TERMCADE_EOF

echo "Installing Go dependencies..."
go mod tidy
echo ""
echo "TermCade is ready! Run:"
echo "  go run ./cmd/termcade"