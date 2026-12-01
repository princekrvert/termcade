import type { GoProjectFile } from '../lib/scaffoldGenerator';

export const GO_GAME_FILES: GoProjectFile[] = [
  {
    path: 'internal/tui/theme.go',
    layer: 'TUI & Games',
    summary: 'Shared Lipgloss palette and box styles that adapt cleanly to desktop terminals and narrow Termux screens.',
    language: 'go',
    content: `package tui

import "github.com/charmbracelet/lipgloss"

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
)`,
  },
  {
    path: 'internal/tui/menu.go',
    layer: 'TUI & Games',
    summary: 'Interactive Bubble Tea main menu launcher that lists all registered games and delegates directly into any game.',
    language: 'go',
    content: `package tui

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
}

func NewMenuModel(registry *games.Registry, scoreSvc *service.ScoreService) MenuModel {
	return MenuModel{
		registry: registry,
		scoreSvc: scoreSvc,
		items:    registry.List(),
	}
}

func (m MenuModel) Init() tea.Cmd { return nil }

func (m MenuModel) Update(msg tea.Msg) (tea.Model, tea.Cmd) {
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
				m.activeGame = model
				return m, model.Init()
			}
		}
	}
	return m, nil
}

func (m MenuModel) View() string {
	if m.activeGame != nil {
		return m.activeGame.View()
	}

	var b strings.Builder
	b.WriteString(TitleStyle.Render("TERMCADE ARCADE") + "\\n")
	b.WriteString(SubtitleStyle.Render("github.com/princekrvert/termcade · Go + Cobra + Bubble Tea") + "\\n\\n")

	for i, item := range m.items {
		line := fmt.Sprintf("%-12s %s", item.Name, item.Description)
		if i == m.cursor {
			b.WriteString(SelectedItemStyle.Render("> "+line) + "\\n")
		} else {
			b.WriteString("  " + line + "\\n")
		}
	}

	b.WriteString("\\n" + MutedStyle.Render("↑/↓ or W/S Navigate · Enter Play · Q Quit"))
	return BoxStyle.Render(b.String())
}`,
  },
  {
    path: 'internal/games/registry.go',
    layer: 'TUI & Games',
    summary: 'Pluggable game contract and registry. Adding a future classic game only requires one factory registration here.',
    language: 'go',
    content: `package games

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
		Description: "Classic grid arcade with speed ramp & golden bonus fruit",
		Controls:    "WASD / Arrows / HJKL · P Pause · R Restart · Q Quit",
	}, func(opts LaunchOptions, svc *service.ScoreService) tea.Model {
		return snake.NewModel(opts.Player, opts.WallWrap, svc)
	})

	r.Register(domain.GameMeta{
		ID:          "pokemon",
		Name:        "PocketMon",
		Description: "Turn-based terminal creature battles, elemental types & capture orbs",
		Controls:    "1-4 Moves · Enter Confirm · R Restart · Q Quit",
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
}`,
  },
  {
    path: 'internal/games/snake/model.go',
    layer: 'TUI & Games',
    summary: 'Complete Bubble Tea Snake game with directional queue, speed scaling, Termux/WASD/HJKL support, and SQLite score persistence.',
    language: 'go',
    content: `package snake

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
	width, height int
	snake         []point
	dir, queued   point
	food          point
	score         int
	apples        int
	level         int
	wallWrap      bool
	paused        bool
	gameOver      bool
	saved         bool
	player        string
	scoreSvc      *service.ScoreService
}

func NewModel(player string, wallWrap bool, svc *service.ScoreService) Model {
	m := Model{
		width:    24,
		height:   14,
		wallWrap: wallWrap,
		player:   player,
		scoreSvc: svc,
	}
	m.reset()
	return m
}

func (m *Model) reset() {
	startX, startY := m.width/3, m.height/2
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
	for {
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
		if m.gameOver || m.paused {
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
	headStyle := lipgloss.NewStyle().Foreground(lipgloss.Color("#22C55E")).Bold(true)
	bodyStyle := lipgloss.NewStyle().Foreground(lipgloss.Color("#10B981"))
	foodStyle := lipgloss.NewStyle().Foreground(lipgloss.Color("#EF4444")).Bold(true)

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
				grid.WriteString("· ")
			}
		}
		if y < m.height-1 {
			grid.WriteByte('\\n')
		}
	}

	status := fmt.Sprintf("SNAKE  |  Score: %d  |  Level: %d  |  Apples: %d", m.score, m.level, m.apples)
	if m.paused {
		status += "  [PAUSED]"
	}
	if m.gameOver {
		status += "  [GAME OVER - Press R to Retry]"
	}

	frame := lipgloss.NewStyle().
		Border(lipgloss.DoubleBorder()).
		BorderForeground(lipgloss.Color("#10B981")).
		Render(grid.String())

	return status + "\\n" + frame + "\\nWASD/Arrows/HJKL Move · P Pause · R Restart · Q Quit"
}`,
  },
  {
    path: 'internal/games/pokemon/model.go',
    layer: 'TUI & Games',
    summary: 'Complete Bubble Tea Pokémon-style terminal battle RPG with starters, elemental effectiveness, capture orbs, and SQLite high scores.',
    language: 'go',
    content: `package pokemon

import (
	"fmt"
	"math/rand"
	"strings"

	tea "github.com/charmbracelet/bubbletea"
	"github.com/charmbracelet/lipgloss"

	"github.com/princekrvert/termcade/internal/service"
)

type Creature struct {
	Name   string
	Type   string
	Level  int
	HP     int
	MaxHP  int
	Attack int
}

type Model struct {
	phase    string // "starter", "battle", "victory", "defeat"
	player   Creature
	enemy    Creature
	streak   int
	captured int
	score    int
	orbs     int
	logLine  string
	handle   string
	scoreSvc *service.ScoreService
}

func NewModel(handle string, svc *service.ScoreService) Model {
	return Model{
		phase:    "starter",
		orbs:     4,
		handle:   handle,
		scoreSvc: svc,
		logLine:  "Choose your starter: [1] Pyrokit (Fire)  [2] Aquafin (Water)  [3] Sproutle (Grass)",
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
		{Name: "Bramblex", Type: "Grass"},
		{Name: "Cindermite", Type: "Fire"},
		{Name: "Glacipup", Type: "Water"},
	}
	pick := pool[rand.Intn(len(pool))]
	pick.Level = 4 + streak
	pick.MaxHP = 64 + streak*10
	pick.HP = pick.MaxHP
	pick.Attack = 12 + streak*2
	return pick
}

func (m Model) Update(msg tea.Msg) (tea.Model, tea.Cmd) {
	key, ok := msg.(tea.KeyMsg)
	if !ok {
		return m, nil
	}

	switch key.String() {
	case "ctrl+c", "q":
		return m, tea.Quit
	case "r":
		return NewModel(m.handle, m.scoreSvc), nil
	}

	if m.phase == "starter" {
		switch key.String() {
		case "1":
			m.player = Creature{Name: "Pyrokit", Type: "Fire", Level: 5, HP: 64, MaxHP: 64, Attack: 16}
		case "2":
			m.player = Creature{Name: "Aquafin", Type: "Water", Level: 5, HP: 68, MaxHP: 68, Attack: 15}
		case "3":
			m.player = Creature{Name: "Sproutle", Type: "Grass", Level: 5, HP: 70, MaxHP: 70, Attack: 14}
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
		m.player.HP = min(m.player.MaxHP, m.player.HP+20)
		m.player.Attack += 2
		m.enemy = spawnWild(m.streak)
		m.phase = "battle"
		m.logLine = fmt.Sprintf("Wild %s (Lv.%d %s) stepped onto the trail!", m.enemy.Name, m.enemy.Level, m.enemy.Type)
		return m, nil
	}

	if m.phase != "battle" {
		return m, nil
	}

	switch key.String() {
	case "1": // Elemental move
		mult := effectiveness(m.player.Type, m.enemy.Type)
		dmg := max(5, int(float64(18+m.player.Attack/2)*mult))
		m.enemy.HP = max(0, m.enemy.HP-dmg)
		m.logLine = fmt.Sprintf("%s used %s Strike for %d dmg (%.1fx)!", m.player.Name, m.player.Type, dmg, mult)
	case "2": // Normal strike
		dmg := 13 + m.player.Attack/3
		m.enemy.HP = max(0, m.enemy.HP-dmg)
		m.logLine = fmt.Sprintf("%s used Quick Tackle for %d dmg!", m.player.Name, dmg)
	case "3": // Heal
		m.player.HP = min(m.player.MaxHP, m.player.HP+22)
		m.logLine = fmt.Sprintf("%s rested and restored HP to %d/%d.", m.player.Name, m.player.HP, m.player.MaxHP)
	case "4": // Capture Orb
		if m.orbs <= 0 {
			m.logLine = "No Capture Orbs left!"
			return m, nil
		}
		m.orbs--
		chance := 1.0 - (float64(m.enemy.HP)/float64(m.enemy.MaxHP))*0.85
		if rand.Float64() <= chance {
			m.captured++
			m.streak++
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
		m.score += 100 + m.enemy.Level*20
		m.phase = "victory"
		m.logLine = fmt.Sprintf("Wild %s fainted! Press Enter to continue (Score: %d).", m.enemy.Name, m.score)
		return m, nil
	}

	// Wild counterattack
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
		m.logLine = fmt.Sprintf("%s fainted! Final Score: %d (Saved to SQLite). Press R to restart.", m.player.Name, m.score)
	}

	return m, nil
}

func hpBar(hp, maxHP int) string {
	const width = 16
	filled := 0
	if maxHP > 0 {
		filled = (hp * width) / maxHP
	}
	return fmt.Sprintf("[%s%s] %d/%d HP", strings.Repeat("█", filled), strings.Repeat("░", width-filled), hp, maxHP)
}

func (m Model) View() string {
	box := lipgloss.NewStyle().Border(lipgloss.RoundedBorder()).BorderForeground(lipgloss.Color("#F59E0B")).Padding(1, 2)
	if m.phase == "starter" {
		return box.Render("POCKETMON TERMINAL ARENA\\n\\n" + m.logLine + "\\n\\nPress 1, 2, or 3 to pick your companion · Q Quit")
	}

	body := fmt.Sprintf(
		"POCKETMON  |  Score: %d  |  Streak: %d  |  Orbs: %d\\n\\n"+
			"WILD %-10s (Lv.%d %s)\\n%s\\n\\n"+
			"YOUR %-10s (Lv.%d %s)\\n%s\\n\\n"+
			"Log: %s\\n\\n"+
			"[1] %s Strike   [2] Quick Tackle   [3] Rest (+22 HP)   [4] Throw Orb (%d)\\n"+
			"R Restart · Q Quit",
		m.score, m.streak, m.orbs,
		m.enemy.Name, m.enemy.Level, m.enemy.Type, hpBar(m.enemy.HP, m.enemy.MaxHP),
		m.player.Name, m.player.Level, m.player.Type, hpBar(m.player.HP, m.player.MaxHP),
		m.logLine,
		m.player.Type, m.orbs,
	)
	return box.Render(body)
}`,
  },
];
