// Card model: load, validate and normalize 75-ball bingo cards.
//
// Normalized card shape:
//   { name: string, grid: (number|null)[][], index: Map<number,{row,col}> }
// where grid is 5x5 row-major (each row left->right = B,I,N,G,O) and the free
// center square is stored as null.

import { readFileSync } from 'node:fs';

export const SIZE = 5;
export const COLUMN_LETTERS = ['B', 'I', 'N', 'G', 'O'];
export const MIN_NUMBER = 1;
export const MAX_NUMBER = 75;

// Column c (0..4) holds numbers in [c*15+1, c*15+15].
export function columnRange(c) {
  return [c * 15 + 1, c * 15 + 15];
}

function isFreeToken(v) {
  if (v === null) return true;
  if (typeof v === 'string') {
    const t = v.trim().toLowerCase();
    return t === 'free' || t === '*' || t === '';
  }
  return false;
}

// Coerce user/file input into a valid bingo number, or throw a clear error.
export function normalizeNumber(n) {
  const v = typeof n === 'string' ? Number(n.trim()) : n;
  if (!Number.isInteger(v) || v < MIN_NUMBER || v > MAX_NUMBER) {
    throw new Error(`"${n}" is not a valid bingo number (expected ${MIN_NUMBER}-${MAX_NUMBER}).`);
  }
  return v;
}

export function validateAndNormalizeCard(raw, idx = 0) {
  const name = raw && raw.name != null ? String(raw.name) : `Card ${idx + 1}`;
  const grid = raw && raw.grid;
  if (!Array.isArray(grid) || grid.length !== SIZE) {
    throw new Error(`${name}: "grid" must be an array of ${SIZE} rows.`);
  }

  const norm = [];
  const seen = new Set();
  for (let r = 0; r < SIZE; r++) {
    const row = grid[r];
    if (!Array.isArray(row) || row.length !== SIZE) {
      throw new Error(`${name}: row ${r + 1} must have exactly ${SIZE} columns.`);
    }
    const nrow = [];
    for (let c = 0; c < SIZE; c++) {
      const cell = row[c];
      const isCenter = r === 2 && c === 2;

      if (isCenter) {
        if (!isFreeToken(cell)) {
          throw new Error(`${name}: the center cell must be the free space (use "FREE", null, or "*").`);
        }
        nrow.push(null);
        continue;
      }

      if (isFreeToken(cell)) {
        throw new Error(`${name}: a free space is only allowed in the center (row 3, column N).`);
      }

      const v = typeof cell === 'string' ? Number(cell) : cell;
      if (!Number.isInteger(v)) {
        throw new Error(`${name}: cell at row ${r + 1}, column ${COLUMN_LETTERS[c]} is not a whole number.`);
      }
      const [lo, hi] = columnRange(c);
      if (v < lo || v > hi) {
        throw new Error(`${name}: ${v} at column ${COLUMN_LETTERS[c]} is out of range (${lo}-${hi}).`);
      }
      if (seen.has(v)) {
        throw new Error(`${name}: duplicate number ${v}.`);
      }
      seen.add(v);
      nrow.push(v);
    }
    norm.push(nrow);
  }

  const index = new Map();
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const v = norm[r][c];
      if (v !== null) index.set(v, { row: r, col: c });
    }
  }

  return { name, grid: norm, index };
}

// Return the cell(s) on a card holding number n (at most one, given uniqueness).
export function findCells(card, n) {
  const hit = card.index.get(n);
  return hit ? [{ row: hit.row, col: hit.col, letter: COLUMN_LETTERS[hit.col] }] : [];
}

// Load and validate one or more card files. Each file may be a single card
// object, an array of cards, or { cards: [...] }.
export function loadCards(paths) {
  const cards = [];
  for (const p of paths) {
    let raw;
    try {
      raw = JSON.parse(readFileSync(p, 'utf8'));
    } catch (e) {
      throw new Error(`Could not read/parse "${p}": ${e.message}`);
    }

    let list;
    if (Array.isArray(raw)) list = raw;
    else if (raw && Array.isArray(raw.cards)) list = raw.cards;
    else list = [raw];

    for (const rc of list) {
      cards.push(validateAndNormalizeCard(rc, cards.length));
    }
  }
  if (cards.length === 0) {
    throw new Error('No cards found in the provided file(s).');
  }
  return cards;
}
