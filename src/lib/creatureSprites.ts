// Unicode half-block ("▀", "▄", "█") multi-color pixel sprite renderer
// Pairs two pixel rows per terminal character line for double vertical resolution.

export interface HalfBlockCell {
  char: ' ' | '▀' | '▄' | '█';
  fg: string | null;
  bg: string | null;
}

export interface CreatureSpriteSpec {
  id: string;
  palette: Record<string, string>;
  // Each string is 12 pixels wide, 8 rows tall (renders as 4 crisp terminal rows)
  pixels: string[];
}

export const CREATURE_SPRITES: Record<string, CreatureSpriteSpec> = {
  pyrokit: {
    id: 'pyrokit',
    palette: {
      R: '#EF4444', // Flame crimson body
      O: '#F97316', // Ember orange ears/tail
      Y: '#FACC15', // Golden flame tip & chest
      W: '#F8FAFC', // Eye shine
      K: '#0F172A', // Pupils / outline accent
    },
    pixels: [
      '..O......O..',
      '.ORO....ORO.',
      '.RRRRRRRRRR.',
      '.RRWKRRWKRR.',
      '.RRRRYYRRRR.',
      '..RRYYYYRR.Y',
      '..RRRRRRRRO.',
      '..RR....RR..',
    ],
  },
  aquafin: {
    id: 'aquafin',
    palette: {
      B: '#0284C7', // Deep ocean blue
      C: '#38BDF8', // Bright cyan shell/crest
      L: '#BAE6FD', // Pale belly
      W: '#F8FAFC', // Eye highlight
      K: '#0F172A', // Pupil
    },
    pixels: [
      '....CCCC....',
      '..CCBBBBCC..',
      '.BBBBBBBBBB.',
      '.BBWKBBWKBB.',
      '.BBBBLLBBBB.',
      '.CBBLLLLBBC.',
      '..BBBBBBBB..',
      '..BB....BB..',
    ],
  },
  sproutle: {
    id: 'sproutle',
    palette: {
      G: '#16A34A', // Forest green body
      L: '#84CC16', // Bright sprout leaf
      Y: '#FDE047', // Bud accent
      W: '#F8FAFC', // Eye highlight
      K: '#0F172A', // Pupil
    },
    pixels: [
      '...LL..LL...',
      '....LYYL....',
      '..GGGGGGGG..',
      '.GGWKGGWKGG.',
      '.GGGGGGGGGG.',
      '.GGLLLLLLGG.',
      '..GGGGGGGG..',
      '..GG....GG..',
    ],
  },
  bramblex: {
    id: 'bramblex',
    palette: {
      D: '#15803D', // Dark vine green
      L: '#4ADE80', // Leaf spikes
      A: '#F59E0B', // Glowing amber eyes
      T: '#78350F', // Wood bark feet
    },
    pixels: [
      '.L..L..L..L.',
      '..LDDDDDDL..',
      '.LDDDDDDDDL.',
      '.DDADDDDADD.',
      '.DDDDDDDDDD.',
      '..DLDDDDLD..',
      '..DDDDDDDD..',
      '..TT....TT..',
    ],
  },
  cindermite: {
    id: 'cindermite',
    palette: {
      M: '#B91C1C', // Magma carapace
      O: '#FB923C', // Glowing lava ribs
      Y: '#FDE047', // Bright spark eyes
      S: '#334155', // Obsidian legs
    },
    pixels: [
      '.O........O.',
      '..OMMMMMMO..',
      '.MMMMMMMMMM.',
      '.MMYMMMMYMM.',
      '.MMOOOOOOMM.',
      '..MMMMMMMM..',
      '.SS.MMMM.SS.',
      'S...S..S...S',
    ],
  },
  glacipup: {
    id: 'glacipup',
    palette: {
      I: '#E0F2FE', // Snow crystal
      C: '#38BDF8', // Ice coat
      B: '#0369A1', // Deep frost ears/tail
      K: '#0F172A', // Eyes
    },
    pixels: [
      '.B........B.',
      '.BI.IIII.IB.',
      '.CCCCCCCCCC.',
      '.CCKCCCCKCC.',
      '.CCCIICCCCC.',
      '..CCCCCCCCI.',
      '..CCCCCCCC..',
      '..BB....BB..',
    ],
  },
  voltbyte: {
    id: 'voltbyte',
    palette: {
      Y: '#FACC15', // Electric yellow
      A: '#F59E0B', // Deep gold
      C: '#22D3EE', // Cyber cyan sparks
      K: '#0F172A', // Eyes
    },
    pixels: [
      '..C......C..',
      '.YY......YY.',
      '..YYYYYYYY..',
      '.YYKYYYYKYY.',
      '.YAYYYYYYAY.',
      '..YYYYYYYYC.',
      '...YYYYYY...',
      '...AA..AA...',
    ],
  },
};

export function renderHalfBlockSprite(creatureId: string): HalfBlockCell[][] {
  const spec = CREATURE_SPRITES[creatureId] ?? CREATURE_SPRITES.pyrokit;
  const rows: HalfBlockCell[][] = [];

  for (let y = 0; y < spec.pixels.length; y += 2) {
    const topRow = spec.pixels[y] ?? '';
    const botRow = spec.pixels[y + 1] ?? '';
    const width = Math.max(topRow.length, botRow.length);
    const cells: HalfBlockCell[] = [];

    for (let x = 0; x < width; x++) {
      const topChar = topRow[x] ?? '.';
      const botChar = botRow[x] ?? '.';
      const topColor = topChar !== '.' ? (spec.palette[topChar] ?? null) : null;
      const botColor = botChar !== '.' ? (spec.palette[botChar] ?? null) : null;

      if (!topColor && !botColor) {
        cells.push({ char: ' ', fg: null, bg: null });
      } else if (topColor && botColor) {
        if (topColor === botColor) {
          cells.push({ char: '█', fg: topColor, bg: null });
        } else {
          cells.push({ char: '▀', fg: topColor, bg: botColor });
        }
      } else if (topColor) {
        cells.push({ char: '▀', fg: topColor, bg: null });
      } else {
        cells.push({ char: '▄', fg: botColor, bg: null });
      }
    }
    rows.push(cells);
  }

  return rows;
}
