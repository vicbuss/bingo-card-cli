import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateAndNormalizeCard } from '../src/card.js';
import { enumerateLines, lineStatus, fullCardStatus } from '../src/patterns.js';

const CARD = validateAndNormalizeCard({
  name: 'C',
  grid: [
    [7, 18, 33, 52, 68],
    [3, 25, 40, 49, 71],
    [12, 29, 'FREE', 55, 63],
    [15, 16, 38, 60, 75],
    [9, 22, 45, 47, 61],
  ],
});

const lines = enumerateLines();
const byKey = (k) => lines.find((l) => l.key === k);

test('enumerates 5 rows + 5 cols + 2 diagonals = 12 lines', () => {
  assert.equal(lines.length, 12);
  assert.equal(lines.filter((l) => l.type === 'row').length, 5);
  assert.equal(lines.filter((l) => l.type === 'col').length, 5);
  assert.equal(lines.filter((l) => l.type === 'diag').length, 2);
});

test('a row containing the free center needs only 4 numbers', () => {
  const s = lineStatus(CARD, byKey('row2'), new Set());
  assert.equal(s.remaining, 4);
  assert.deepEqual(s.missing.sort((a, b) => a - b), [12, 29, 55, 63]);
});

test('a column with no free space needs 5 numbers', () => {
  const s = lineStatus(CARD, byKey('col0'), new Set());
  assert.equal(s.remaining, 5);
});

test('diagonals pass through the free center', () => {
  const main = lineStatus(CARD, byKey('diagMain'), new Set());
  assert.equal(main.remaining, 4); // free center excluded
});

test('lineStatus reports complete when all called', () => {
  const s = lineStatus(CARD, byKey('row2'), new Set([12, 29, 55, 63]));
  assert.equal(s.remaining, 0);
  assert.equal(s.complete, true);
});

test('full card has 24 non-free squares', () => {
  assert.equal(fullCardStatus(CARD, new Set()).remaining, 24);
});
