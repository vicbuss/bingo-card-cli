import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateAndNormalizeCard, findCells, normalizeNumber } from '../src/card.js';

const GOOD = {
  name: 'C',
  grid: [
    [7, 18, 33, 52, 68],
    [3, 25, 40, 49, 71],
    [12, 29, 'FREE', 55, 63],
    [15, 16, 38, 60, 75],
    [9, 22, 45, 47, 61],
  ],
};

test('accepts a valid card and stores free center as null', () => {
  const card = validateAndNormalizeCard(GOOD);
  assert.equal(card.grid[2][2], null);
  assert.equal(card.grid[0][0], 7);
  assert.deepEqual(findCells(card, 38), [{ row: 3, col: 2, letter: 'N' }]);
  assert.deepEqual(findCells(card, 99), []);
});

test('rejects wrong grid size', () => {
  assert.throws(() => validateAndNormalizeCard({ grid: [[1, 2, 3]] }), /5 rows/);
});

test('rejects out-of-range column value', () => {
  const bad = structuredClone(GOOD);
  bad.grid[0][0] = 20; // B column must be 1-15
  assert.throws(() => validateAndNormalizeCard(bad), /out of range/);
});

test('rejects duplicate number', () => {
  const bad = structuredClone(GOOD);
  bad.grid[1][0] = 7; // already in B column
  assert.throws(() => validateAndNormalizeCard(bad), /duplicate/);
});

test('rejects a non-free center', () => {
  const bad = structuredClone(GOOD);
  bad.grid[2][2] = 31;
  assert.throws(() => validateAndNormalizeCard(bad), /center/);
});

test('rejects a free space outside the center', () => {
  const bad = structuredClone(GOOD);
  bad.grid[0][0] = 'FREE';
  assert.throws(() => validateAndNormalizeCard(bad), /center/);
});

test('normalizeNumber coerces strings and rejects bad input', () => {
  assert.equal(normalizeNumber('42'), 42);
  assert.throws(() => normalizeNumber('0'));
  assert.throws(() => normalizeNumber('76'));
  assert.throws(() => normalizeNumber('abc'));
});
