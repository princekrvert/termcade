export interface HighlightToken {
  text: string;
  className: string;
}

const GO_KEYWORDS = new Set([
  'package',
  'import',
  'func',
  'return',
  'type',
  'struct',
  'interface',
  'var',
  'const',
  'if',
  'else',
  'for',
  'range',
  'switch',
  'case',
  'default',
  'defer',
  'go',
  'map',
  'chan',
  'nil',
  'true',
  'false',
  'error',
  'string',
  'int',
  'int64',
  'float64',
  'bool',
  'byte',
]);

export function tokenizeGoLine(
  line: string,
  language: 'go' | 'makefile' | 'gomod' | 'markdown',
): HighlightToken[] {
  if (!line) return [{ text: ' ', className: 'text-[#E2E8F0]' }];

  const trimmed = line.trimStart();

  if (language === 'markdown') {
    if (trimmed.startsWith('#')) {
      return [{ text: line, className: 'text-[#5EEAD4] font-semibold' }];
    }
    if (trimmed.startsWith('```')) {
      return [{ text: line, className: 'text-[#94A3B8]' }];
    }
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      return [{ text: line, className: 'text-[#93C5FD]' }];
    }
    if (trimmed.startsWith('>')) {
      return [{ text: line, className: 'text-[#FCD34D] italic' }];
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      return [{ text: line, className: 'text-[#E2E8F0]' }];
    }
    return [{ text: line, className: 'text-[#CBD5E1]' }];
  }

  // Comment line
  if (
    (language === 'go' && trimmed.startsWith('//')) ||
    (language !== 'go' && trimmed.startsWith('#'))
  ) {
    return [{ text: line, className: 'text-[#64748B] italic' }];
  }

  if (language !== 'go') {
    const colonIdx = line.indexOf(':');
    if (language === 'makefile' && colonIdx > 0 && !line.startsWith('\t')) {
      return [
        { text: line.slice(0, colonIdx + 1), className: 'text-[#5EEAD4] font-semibold' },
        { text: line.slice(colonIdx + 1), className: 'text-[#E2E8F0]' },
      ];
    }
    if (language === 'gomod') {
      const m = line.match(/^(\s*)(module|go|require)(\b.*)$/);
      if (m) {
        return [
          { text: m[1], className: 'text-[#E2E8F0]' },
          { text: m[2], className: 'text-[#5EEAD4] font-semibold' },
          { text: m[3], className: 'text-[#FCD34D]' },
        ];
      }
    }
    return [{ text: line, className: 'text-[#E2E8F0]' }];
  }

  const tokens: HighlightToken[] = [];
  const regex = /(\/\/.*$)|("(?:\\.|[^"\\])*")|(`[^`]*`)|(\b[A-Za-z_][A-Za-z0-9_]*\b)|(\b\d+(?:\.\d+)?\b)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({
        text: line.slice(lastIndex, match.index),
        className: 'text-[#CBD5E1]',
      });
    }

    const [full, comment, dblStr, rawStr, ident, num] = match;
    if (comment) {
      tokens.push({ text: full, className: 'text-[#64748B] italic' });
    } else if (dblStr || rawStr) {
      tokens.push({ text: full, className: 'text-[#FCD34D]' });
    } else if (num) {
      tokens.push({ text: full, className: 'text-[#FCA5A5]' });
    } else if (ident) {
      if (GO_KEYWORDS.has(ident)) {
        tokens.push({ text: full, className: 'text-[#5EEAD4] font-medium' });
      } else if (/^[A-Z]/.test(ident)) {
        tokens.push({ text: full, className: 'text-[#93C5FD]' });
      } else {
        tokens.push({ text: full, className: 'text-[#E2E8F0]' });
      }
    }

    lastIndex = match.index + full.length;
  }

  if (lastIndex < line.length) {
    tokens.push({
      text: line.slice(lastIndex),
      className: 'text-[#CBD5E1]',
    });
  }

  return tokens;
}
