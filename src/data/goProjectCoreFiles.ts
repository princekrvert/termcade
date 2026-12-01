import type { GoProjectFile } from '../lib/scaffoldGenerator';

export const GO_CORE_FILES: GoProjectFile[] = [
  {
    path: 'go.mod',
    layer: 'Build & Config',
    summary: 'Go module definition using Cobra, Bubble Tea, Lipgloss, and pure-Go modernc.org/sqlite (no CGO needed).',
    language: 'gomod',
    content: `module github.com/princekrvert/termcade

go 1.23.0

require (
	github.com/charmbracelet/bubbletea v1.3.4
	github.com/charmbracelet/lipgloss v1.1.0
	github.com/spf13/cobra v1.9.1
	modernc.org/sqlite v1.36.0
)`,
  },
  {
    path: 'Makefile',
    layer: 'Build & Config',
    summary: 'Cross-compilation targets with CGO_ENABLED=0 for Linux, macOS, Windows, and Termux (Android ARM64).',
    language: 'makefile',
    content: `APP_NAME := termcade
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
	rm -rf $(DIST)`,
  },
  {
    path: 'cmd/termcade/main.go',
    layer: 'Entry & CLI',
    summary: 'Thin executable entrypoint that wires configuration, SQLite, security, service layer, and Cobra root command.',
    language: 'go',
    content: `package main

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
		fmt.Fprintf(os.Stderr, "termcade: failed to resolve data paths: %v\\n", err)
		os.Exit(1)
	}

	signer, err := security.NewSigner(paths.KeyFile)
	if err != nil {
		fmt.Fprintf(os.Stderr, "termcade: failed to initialize integrity signer: %v\\n", err)
		os.Exit(1)
	}

	repo, err := storage.NewSQLiteRepository(paths.DBFile)
	if err != nil {
		fmt.Fprintf(os.Stderr, "termcade: failed to open sqlite database: %v\\n", err)
		os.Exit(1)
	}
	defer repo.Close()

	scoreSvc := service.NewScoreService(repo, signer)
	registry := games.NewDefaultRegistry(scoreSvc)

	rootCmd := cli.NewRootCmd(paths, scoreSvc, registry)
	if err := rootCmd.Execute(); err != nil {
		fmt.Fprintf(os.Stderr, "error: %v\\n", err)
		os.Exit(1)
	}
}`,
  },
  {
    path: 'internal/cli/root.go',
    layer: 'Entry & CLI',
    summary: 'Cobra root command. Running `termcade` with no arguments launches the interactive Bubble Tea arcade menu.',
    language: 'go',
    content: `package cli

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
}`,
  },
  {
    path: 'internal/cli/play.go',
    layer: 'Entry & CLI',
    summary: 'Implements `termcade play <game>` with optional flags like `--wrap` for Snake.',
    language: 'go',
    content: `package cli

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
}`,
  },
  {
    path: 'internal/cli/scores.go',
    layer: 'Entry & CLI',
    summary: 'Implements `termcade scores` with `--game`, `--limit`, and `--verify` cryptographic tamper auditing.',
    language: 'go',
    content: `package cli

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
			b.WriteString(tui.TitleStyle.Render("TERMCADE HIGH SCORES") + "\\n\\n")
			b.WriteString(fmt.Sprintf("%-4s %-15s %-10s %8s  %-20s %-10s\\n", "RANK", "PLAYER", "GAME", "SCORE", "DETAIL", "INTEGRITY"))
			b.WriteString(strings.Repeat("─", 74) + "\\n")

			tamperedCount := 0
			for i, r := range rows {
				status := tui.SuccessStyle.Render("VALID")
				if !r.IntegrityOK {
					tamperedCount++
					status = tui.DangerStyle.Render("TAMPERED")
				}
				b.WriteString(fmt.Sprintf(
					"#%-3d %-15s %-10s %8d  %-20s %s\\n",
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
}`,
  },
  {
    path: 'internal/cli/doctor.go',
    layer: 'Entry & CLI',
    summary: 'Implements `termcade doctor` to diagnose OS/Termux environment, database path, and score integrity.',
    language: 'go',
    content: `package cli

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

			fmt.Printf("Platform   : %s/%s (Termux=%v)\\n", runtime.GOOS, runtime.GOARCH, paths.IsTermux)
			fmt.Printf("Data Dir   : %s\\n", paths.DataDir)
			fmt.Printf("SQLite DB  : %s\\n", paths.DBFile)
			fmt.Printf("Key File   : %s\\n", paths.KeyFile)
			fmt.Printf("Records    : %d total (%d verified)\\n", len(rows), valid)
			return nil
		},
	}
}`,
  },
  {
    path: 'internal/config/paths.go',
    layer: 'Core & Security',
    summary: 'Resolves cross-platform storage directories for Linux (XDG), macOS, Windows (%APPDATA%), and Termux ($PREFIX).',
    language: 'go',
    content: `package config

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
}`,
  },
  {
    path: 'internal/domain/models.go',
    layer: 'Core & Security',
    summary: 'Pure domain entities shared across CLI, service, security, storage, and games without circular imports.',
    language: 'go',
    content: `package domain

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
}`,
  },
  {
    path: 'internal/security/integrity.go',
    layer: 'Core & Security',
    summary: 'Generates a local 256-bit key with 0600 permissions and signs/verifies SQLite score records via HMAC-SHA256.',
    language: 'go',
    content: `package security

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
}`,
  },
  {
    path: 'internal/storage/sqlite.go',
    layer: 'Data & Services',
    summary: 'Pure-Go SQLite persistence using modernc.org/sqlite with WAL mode, schema migration, and parameterized queries.',
    language: 'go',
    content: `package storage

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
	const schema = \`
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
	\`
	_, err := r.db.Exec(schema)
	return err
}

func (r *SQLiteRepository) InsertScore(rec domain.ScoreRecord) error {
	const q = \`
	INSERT INTO scores (player, game, score, detail, created_at, signature)
	VALUES (?, ?, ?, ?, ?, ?);
	\`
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
			\`SELECT id, player, game, score, detail, created_at, signature
			 FROM scores WHERE game = ? ORDER BY score DESC LIMIT ?\`,
			game, limit,
		)
	} else {
		rows, err = r.db.Query(
			\`SELECT id, player, game, score, detail, created_at, signature
			 FROM scores ORDER BY score DESC LIMIT ?\`,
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
}`,
  },
  {
    path: 'internal/service/score_service.go',
    layer: 'Data & Services',
    summary: 'Service layer decoupling Bubble Tea games from storage and security: validates, signs, persists, and verifies rows.',
    language: 'go',
    content: `package service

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
}`,
  },
];
