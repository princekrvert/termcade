export type TerminalSizePreset = 'auto' | 'termux' | 'standard' | 'wide';

export interface TerminalDimensions {
  cols: number;
  rows: number;
  isCompact: boolean;
  isTooSmall: boolean;
  snakeBoardWidth: number;
  snakeBoardHeight: number;
  pokemonLayout: 'compact' | 'diagonal';
}

export const PRESET_DIMENSIONS: Record<
  Exclude<TerminalSizePreset, 'auto'>,
  { label: string; cols: number; rows: number; maxWidthPx: number }
> = {
  termux: {
    label: 'Termux 48×22',
    cols: 48,
    rows: 22,
    maxWidthPx: 430,
  },
  standard: {
    label: 'Standard 80×24',
    cols: 80,
    rows: 24,
    maxWidthPx: 740,
  },
  wide: {
    label: 'Wide 112×32',
    cols: 112,
    rows: 32,
    maxWidthPx: 1080,
  },
};

export function measureTerminalColsRows(widthPx: number, heightPx: number): {
  cols: number;
  rows: number;
} {
  // Approximate monospace 13px character cell dimensions (8.2px wide, 20px tall)
  const usableW = Math.max(240, widthPx - 36);
  const usableH = Math.max(300, heightPx - 120);
  const cols = Math.max(36, Math.min(140, Math.floor(usableW / 8.2)));
  const rows = Math.max(16, Math.min(44, Math.floor(usableH / 20)));
  return { cols, rows };
}

export function calculateAdaptiveLayout(cols: number, rows: number): TerminalDimensions {
  const safeCols = Math.max(20, Math.round(cols));
  const safeRows = Math.max(12, Math.round(rows));
  const isTooSmall = safeCols < 42 || safeRows < 18;
  const isCompact = safeCols < 64;

  // Each snake cell renders as 2 terminal columns (e.g. "██")
  const snakeBoardWidth = Math.max(12, Math.min(34, Math.floor((safeCols - 8) / 2)));
  const snakeBoardHeight = Math.max(9, Math.min(18, safeRows - 9));

  return {
    cols: safeCols,
    rows: safeRows,
    isCompact,
    isTooSmall,
    snakeBoardWidth,
    snakeBoardHeight,
    pokemonLayout: isCompact ? 'compact' : 'diagonal',
  };
}
