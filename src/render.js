// Console rendering: cards (with check marks on marked cells) and a status summary.

import { SIZE, COLUMN_LETTERS } from './card.js';

const ANSI = {
  green: '\x1b[32m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  reset: '\x1b[0m',
};

let useColor = true;
export function setColor(on) {
  useColor = !!on;
}

function paint(code, s) {
  return useColor ? `${code}${s}${ANSI.reset}` : s;
}
const green = (s) => paint(ANSI.green, s);
const bold = (s) => paint(ANSI.bold, s);
const dim = (s) => paint(ANSI.dim, s);

// A fixed-width (4 visible chars) cell: [mark][value right-aligned to 3].
function cellString(card, r, c, calledSet) {
  const v = card.grid[r][c];
  if (v === null) {
    return green('✓' + '★'.padStart(3)); // free space, always marked
  }
  const marked = calledSet.has(v);
  const body = (marked ? '✓' : ' ') + String(v).padStart(3);
  return marked ? green(body) : body;
}

export function renderCard(card, calledSet) {
  const out = [];
  out.push(bold(card.name));
  out.push(dim(COLUMN_LETTERS.map((l) => l.padStart(4)).join(' ')));
  for (let r = 0; r < SIZE; r++) {
    const cells = [];
    for (let c = 0; c < SIZE; c++) cells.push(cellString(card, r, c, calledSet));
    out.push(cells.join(' '));
  }
  return out.join('\n');
}

export function renderAllCards(engine) {
  return engine.cards.map((card) => renderCard(card, engine.calledSet)).join('\n\n');
}

export function renderStatus(engine) {
  const out = [];
  engine.cards.forEach((card, i) => {
    const snap = engine.snapshot[i];
    out.push(bold(card.name));

    const completed = snap.lines.filter((l) => l.complete);
    const close = snap.lines
      .filter((l) => !l.complete && l.remaining <= engine.closeThreshold)
      .sort((a, b) => a.remaining - b.remaining);

    if (completed.length) {
      out.push('  ✅ completed: ' + completed.map((l) => l.label).join(', '));
    }
    for (const l of close) {
      out.push(`  • ${l.label}: ${l.remaining} away (need ${l.missing.join(', ')})`);
    }
    if (!completed.length && !close.length) {
      out.push(dim('  (no lines close yet)'));
    }
    out.push(`  full card: ${snap.full.remaining} to blackout${snap.full.complete ? ' ✅' : ''}`);
  });
  return out.join('\n');
}
