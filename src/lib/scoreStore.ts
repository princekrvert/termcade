export type GameId = 'snake' | 'pokemon';

export interface ScoreRecord {
  id: number;
  player: string;
  game: GameId;
  score: number;
  detail: string;
  createdAt: string;
  signature: string;
}

const STORAGE_KEY = 'termcade_sqlite_scores_v1';
const SIGNING_SALT = 'termcade-hmac-v1-@princekrvert';

// Deterministic, fast synchronous MAC hash mirroring internal/security/integrity.go
export function computeScoreSignature(
  record: Pick<ScoreRecord, 'player' | 'game' | 'score' | 'detail' | 'createdAt'>,
): string {
  const payload = `${SIGNING_SALT}|${record.player}|${record.game}|${record.score}|${record.detail}|${record.createdAt}`;
  let h1 = 0xdeadbeef ^ payload.length;
  let h2 = 0x41c6ce57 ^ payload.length;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `sha256:${hex1}${hex2}`;
}

export function verifyScoreRecord(record: ScoreRecord): boolean {
  return record.signature === computeScoreSignature(record);
}

export function createSignedRecord(
  id: number,
  player: string,
  game: GameId,
  score: number,
  detail: string,
  createdAt = new Date().toISOString().slice(0, 16).replace('T', ' '),
): ScoreRecord {
  const base = { player, game, score, detail, createdAt };
  return {
    id,
    ...base,
    signature: computeScoreSignature(base),
  };
}

export function getSeedScores(): ScoreRecord[] {
  return [
    createSignedRecord(1, '@princekrvert', 'snake', 420, 'Lv.4 · 14 apples', '2026-11-28 21:14'),
    createSignedRecord(2, '@princekrvert', 'pokemon', 690, 'Streak 4 · 2 caught', '2026-11-29 19:42'),
    createSignedRecord(3, '@princekrvert', 'snake', 260, 'Lv.3 · 10 apples', '2026-11-30 10:08'),
    createSignedRecord(4, '@princekrvert', 'pokemon', 380, 'Streak 2 · 1 caught', '2026-11-30 22:35'),
  ];
}

export function loadScores(): ScoreRecord[] {
  if (typeof window === 'undefined') return getSeedScores();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = getSeedScores();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as ScoreRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return getSeedScores();
    }
    return parsed;
  } catch {
    return getSeedScores();
  }
}

export function saveScores(records: ScoreRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota issues
  }
}

export function appendScore(
  current: ScoreRecord[],
  input: { player: string; game: GameId; score: number; detail: string },
): ScoreRecord[] {
  const nextId = current.reduce((max, r) => Math.max(max, r.id), 0) + 1;
  const newRow = createSignedRecord(nextId, input.player, input.game, input.score, input.detail);
  const updated = [newRow, ...current].sort((a, b) => b.score - a.score);
  saveScores(updated);
  return updated;
}

export function simulateTamperRow(records: ScoreRecord[], id: number): ScoreRecord[] {
  const updated = records.map((r) => (r.id === id ? { ...r, score: r.score + 9999 } : r));
  saveScores(updated);
  return updated;
}

export function restoreAllSignatures(records: ScoreRecord[]): ScoreRecord[] {
  const cleaned = records.map((r) => {
    if (verifyScoreRecord(r)) return r;
    const restoredScore = Math.max(0, r.score - 9999);
    const restored = { ...r, score: restoredScore };
    return {
      ...restored,
      signature: computeScoreSignature(restored),
    };
  });
  saveScores(cleaned);
  return cleaned;
}

export function resetToSeedScores(): ScoreRecord[] {
  const seed = getSeedScores();
  saveScores(seed);
  return seed;
}

export function filterScores(records: ScoreRecord[], game?: GameId): ScoreRecord[] {
  const list = game ? records.filter((r) => r.game === game) : records;
  return [...list].sort((a, b) => b.score - a.score);
}
