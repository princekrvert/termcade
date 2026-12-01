export interface GameIdea {
  id: string;
  cliCommand: string;
  name: string;
  genre: 'Arcade' | 'Puzzle' | 'RPG & Strategy';
  termuxFit: 'Excellent' | 'Good';
  complexity: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  mechanics: string;
  bubbleTeaHooks: string;
  registrySnippet: string;
}

export const CLASSIC_GAME_IDEAS: GameIdea[] = [
  {
    id: '2048',
    cliCommand: 'termcade play 2048',
    name: 'Term2048',
    genre: 'Puzzle',
    termuxFit: 'Excellent',
    complexity: 'Beginner',
    summary: 'Classic 4x4 sliding tile puzzle where matching powers of two merge toward 2048.',
    mechanics: 'Pure matrix rotation + line compression; zero real-time tick jitter so it runs flawlessly on Termux portrait keyboards.',
    bubbleTeaHooks: 'KeyMsg (WASD/Arrows/HJKL) + Lipgloss tile background color map per exponent.',
    registrySnippet: `r.Register(domain.GameMeta{
\tID:          "2048",
\tName:        "Term2048",
\tDescription: "Classic 4x4 sliding tile math puzzle",
\tControls:    "WASD / Arrows / HJKL · U Undo · Q Quit",
}, func(opts LaunchOptions, svc *service.ScoreService) tea.Model {
\treturn game2048.NewModel(opts.Player, svc)
})`,
  },
  {
    id: 'tetris',
    cliCommand: 'termcade play tetris',
    name: 'TermTris',
    genre: 'Arcade',
    termuxFit: 'Excellent',
    complexity: 'Intermediate',
    summary: 'Falling tetrominoes with hard drop, ghost piece preview, hold queue, and gravity ramp.',
    mechanics: '10x20 grid, Super Rotation System (SRS) wall kicks, line-clear combos saved to SQLite.',
    bubbleTeaHooks: 'tea.Tick gravity loop + Lipgloss double-width block cells ("██").',
    registrySnippet: `r.Register(domain.GameMeta{
\tID:          "tetris",
\tName:        "TermTris",
\tDescription: "Falling tetrominoes with ghost preview & hold queue",
\tControls:    "←/→ Move · ↑ Rotate · Space Hard Drop · C Hold",
}, func(opts LaunchOptions, svc *service.ScoreService) tea.Model {
\treturn tetris.NewModel(opts.Player, svc)
})`,
  },
  {
    id: 'minesweeper',
    cliCommand: 'termcade play minesweeper',
    name: 'TermSweep',
    genre: 'Puzzle',
    termuxFit: 'Good',
    complexity: 'Beginner',
    summary: 'Grid minefield supporting both Vim keyboard cursor movement and terminal mouse clicks.',
    mechanics: 'First-click safe mine generation, BFS flood-fill zero reveal, fastest-time leaderboard.',
    bubbleTeaHooks: 'tea.WithMouseCellMotion() + KeyMsg cursor + Lipgloss color-coded danger numbers.',
    registrySnippet: `r.Register(domain.GameMeta{
\tID:          "minesweeper",
\tName:        "TermSweep",
\tDescription: "Classic minefield with mouse and Vim cursor support",
\tControls:    "HJKL/Arrows Move · Space Reveal · F Flag · Mouse Click",
}, func(opts LaunchOptions, svc *service.ScoreService) tea.Model {
\treturn minesweeper.NewModel(opts.Player, svc)
})`,
  },
  {
    id: 'invaders',
    cliCommand: 'termcade play invaders',
    name: 'TermInvaders',
    genre: 'Arcade',
    termuxFit: 'Good',
    complexity: 'Intermediate',
    summary: 'ASCII alien fleet formations descending toward destructible bunkers and your laser cannon.',
    mechanics: 'Fixed 30Hz tick updates, projectile pooling, wave speed acceleration, accuracy bonus.',
    bubbleTeaHooks: 'tea.Tick 33ms frame clock + WindowSizeMsg responsive arena centering.',
    registrySnippet: `r.Register(domain.GameMeta{
\tID:          "invaders",
\tName:        "TermInvaders",
\tDescription: "Wave-based ASCII space shooter with destructible shields",
\tControls:    "A/D or ←/→ Move · Space Fire · P Pause · Q Quit",
}, func(opts LaunchOptions, svc *service.ScoreService) tea.Model {
\treturn invaders.NewModel(opts.Player, svc)
})`,
  },
  {
    id: 'pacmaze',
    cliCommand: 'termcade play pacmaze',
    name: 'TermChomp',
    genre: 'Arcade',
    termuxFit: 'Good',
    complexity: 'Advanced',
    summary: 'Unicode box-drawing maze chase featuring distinct ghost AI policies and power pellets.',
    mechanics: 'Chaser (direct BFS), Ambusher (target 4 tiles ahead), and Scatter patrol behaviors.',
    bubbleTeaHooks: 'Fixed tick scheduler + Lipgloss bold ANSI glyphs for pellets and frightened ghosts.',
    registrySnippet: `r.Register(domain.GameMeta{
\tID:          "pacmaze",
\tName:        "TermChomp",
\tDescription: "Maze arcade with multi-policy ghost AI and power pellets",
\tControls:    "WASD / Arrows Navigate · P Pause · Q Quit",
}, func(opts LaunchOptions, svc *service.ScoreService) tea.Model {
\treturn pacmaze.NewModel(opts.Player, svc)
})`,
  },
  {
    id: 'roguelike',
    cliCommand: 'termcade play dungeon',
    name: 'TermCrawl',
    genre: 'RPG & Strategy',
    termuxFit: 'Excellent',
    complexity: 'Advanced',
    summary: 'Procedural ASCII dungeon crawler with fog-of-war, loot drops, and permadeath runs.',
    mechanics: 'Reuses PocketMon turn-based damage math plus BSP room carving and SQLite run graveyard.',
    bubbleTeaHooks: 'Turn-driven KeyMsg (zero idle CPU on Termux battery) + split combat log pane.',
    registrySnippet: `r.Register(domain.GameMeta{
\tID:          "dungeon",
\tName:        "TermCrawl",
\tDescription: "Procedural ASCII roguelike with fog-of-war and loot",
\tControls:    "WASD/HJKL Move · G Pickup · I Inventory · Q Quit",
}, func(opts LaunchOptions, svc *service.ScoreService) tea.Model {
\treturn dungeon.NewModel(opts.Player, svc)
})`,
  },
  {
    id: 'wordle',
    cliCommand: 'termcade play wordle',
    name: 'TermWord',
    genre: 'Puzzle',
    termuxFit: 'Excellent',
    complexity: 'Beginner',
    summary: 'Six-attempt 5-letter terminal word puzzle with deterministic daily challenges and streak tracking.',
    mechanics: 'Embedded Go dictionary (`//go:embed words.txt`), exact/present/absent color feedback.',
    bubbleTeaHooks: 'Simple KeyMsg rune input + Lipgloss solid green/amber/slate letter tiles.',
    registrySnippet: `r.Register(domain.GameMeta{
\tID:          "wordle",
\tName:        "TermWord",
\tDescription: "Daily 5-letter terminal word puzzle with streak persistence",
\tControls:    "A-Z Type · Backspace Delete · Enter Submit",
}, func(opts LaunchOptions, svc *service.ScoreService) tea.Model {
\treturn wordle.NewModel(opts.Player, svc)
})`,
  },
];
