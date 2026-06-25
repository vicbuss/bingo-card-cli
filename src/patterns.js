// Winning patterns: the 5 rows, 5 columns, 2 diagonals, and the full card.
// The free center square always counts as marked.

import { SIZE, COLUMN_LETTERS } from './card.js';

// Enumerate the 12 lines as { type, key, label, cells:[{row,col}] }.
// Cell positions are identical for every card, so this is computed once.
export function enumerateLines() {
  const lines = [];

  for (let r = 0; r < SIZE; r++) {
    lines.push({
      type: 'row',
      key: `row${r}`,
      label: `row ${r + 1}`,
      cells: Array.from({ length: SIZE }, (_, c) => ({ row: r, col: c })),
    });
  }

  for (let c = 0; c < SIZE; c++) {
    lines.push({
      type: 'col',
      key: `col${c}`,
      label: `column ${COLUMN_LETTERS[c]}`,
      cells: Array.from({ length: SIZE }, (_, r) => ({ row: r, col: c })),
    });
  }

  lines.push({
    type: 'diag',
    key: 'diagMain',
    label: 'main diagonal (↘)',
    cells: Array.from({ length: SIZE }, (_, i) => ({ row: i, col: i })),
  });
  lines.push({
    type: 'diag',
    key: 'diagAnti',
    label: 'anti-diagonal (↗)',
    cells: Array.from({ length: SIZE }, (_, i) => ({ row: i, col: SIZE - 1 - i })),
  });

  return lines;
}

// Status of a single line for a card given the set of called numbers.
// Free center cells (grid value null) are always considered marked.
export function lineStatus(card, line, calledSet) {
  const missing = [];
  for (const cell of line.cells) {
    const v = card.grid[cell.row][cell.col];
    if (v === null) continue; // free space
    if (!calledSet.has(v)) missing.push(v);
  }
  return {
    key: line.key,
    type: line.type,
    label: line.label,
    remaining: missing.length,
    missing,
    complete: missing.length === 0,
  };
}

// Progress toward a full-card blackout. There are 24 non-free squares.
export function fullCardStatus(card, calledSet) {
  let remaining = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const v = card.grid[r][c];
      if (v === null) continue;
      if (!calledSet.has(v)) remaining++;
    }
  }
  return { remaining, complete: remaining === 0 };
}

// Full per-card snapshot: every line plus the full card.
export function cardSnapshot(card, lines, calledSet) {
  return {
    lines: lines.map((line) => lineStatus(card, line, calledSet)),
    full: fullCardStatus(card, calledSet),
  };
}
