import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateAndNormalizeCard } from '../src/card.js';
import { Engine } from '../src/engine.js';

const RAW = {
  name: 'C',
  grid: [
    [7, 18, 33, 52, 68],
    [3, 25, 40, 49, 71],
    [12, 29, 'FREE', 55, 63],
    [15, 16, 38, 60, 75],
    [9, 22, 45, 47, 61],
  ],
};
const makeEngine = (opts) => new Engine([validateAndNormalizeCard(RAW)], opts);

test('call reports a match with its location', () => {
  const e = makeEngine();
  const r = e.call(7);
  assert.equal(r.matches.length, 1);
  assert.deepEqual(r.matches[0], { cardIndex: 0, cardName: 'C', row: 0, col: 0, letter: 'B' });
});

test('call reports no match for an off-card number', () => {
  const e = makeEngine();
  const r = e.call(8); // not on the card
  assert.equal(r.matches.length, 0);
});

test('duplicate calls are flagged and do not change state', () => {
  const e = makeEngine();
  e.call(7);
  const r = e.call(7);
  assert.equal(r.duplicate, true);
  assert.equal(e.called.length, 1);
});

test('close alert fires on every decrease within the threshold', () => {
  const e = makeEngine({ closeThreshold: 2 });
  // Column B = 7,3,12,15,9
  assert.equal(e.call(7).closeAlerts.length, 0); // remaining 4
  assert.equal(e.call(3).closeAlerts.length, 0); // remaining 3
  const at2 = e.call(12).closeAlerts.find((a) => a.label === 'column B');
  assert.equal(at2.remaining, 2);
  const at1 = e.call(15).closeAlerts.find((a) => a.label === 'column B');
  assert.equal(at1.remaining, 1);
  assert.deepEqual(at1.missing, [9]);
});

test('threshold is honored (1-away only)', () => {
  const e = makeEngine({ closeThreshold: 1 });
  e.call(7);
  e.call(3);
  assert.equal(e.call(12).closeAlerts.length, 0); // remaining 2, below threshold 1
  const at1 = e.call(15).closeAlerts.find((a) => a.label === 'column B');
  assert.equal(at1.remaining, 1);
});

test('completion fires when the last number of a line is called', () => {
  const e = makeEngine();
  for (const n of [7, 3, 12, 15]) e.call(n);
  const r = e.call(9);
  assert.ok(r.completions.some((c) => c.label === 'column B'));
});

test('undo reverts the last call and re-derives state', () => {
  const e = makeEngine();
  e.call(7);
  e.call(3);
  const u = e.undo();
  assert.equal(u.number, 3);
  assert.deepEqual(e.called, [7]);
  assert.equal(e.snapshot[0].full.remaining, 23);
});

test('remove deletes an earlier call and un-marks it', () => {
  const e = makeEngine();
  e.call(7);
  e.call(3);
  e.call(12);
  const r = e.remove(7); // not the most recent
  assert.equal(r.number, 7);
  assert.deepEqual(e.called, [3, 12]);
  // Column B back to 3 remaining (3 and 12 still marked)
  const colB = e.snapshot[0].lines.find((l) => l.label === 'column B');
  assert.equal(colB.remaining, 3);
});

test('remove reports a number that was never called', () => {
  const e = makeEngine();
  assert.equal(e.remove(7).notCalled, true);
});

test('fix swaps a wrong number for the right one', () => {
  const e = makeEngine();
  e.call(8); // mistyped (not on card)
  const r = e.fix(8, 7);
  assert.equal(r.removed.number, 8);
  assert.equal(r.called.matches.length, 1);
  assert.deepEqual(e.called, [7]);
});

test('blackout fires when every non-free square is called', () => {
  const e = makeEngine();
  const all = RAW.grid.flat().filter((v) => v !== 'FREE');
  let last;
  for (const n of all) last = e.call(n);
  assert.equal(last.blackouts.length, 1);
  assert.equal(e.snapshot[0].full.complete, true);
});
