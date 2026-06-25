// Game engine: holds the cards and the ordered list of called numbers, applies
// calls/corrections, and derives announcements by diffing snapshots.
//
// Announcements are computed by recomputing the full state from the called-numbers
// list and diffing against the previous snapshot — there are no sticky flags, so
// undo()/remove() are automatically correct and decreasing "close" counts are reported.

import { normalizeNumber, findCells } from './card.js';
import { enumerateLines, cardSnapshot } from './patterns.js';

export class Engine {
  constructor(cards, { closeThreshold = 2 } = {}) {
    this.cards = cards;
    this.lines = enumerateLines();
    this.closeThreshold = closeThreshold;
    this.called = []; // ordered list of called numbers
    this.calledSet = new Set();
    this.snapshot = this._snapshot();
  }

  _snapshot() {
    return this.cards.map((c) => cardSnapshot(c, this.lines, this.calledSet));
  }

  // Apply a state change (mutator already ran), recompute, and return events.
  _commit(prev) {
    this.snapshot = this._snapshot();
    return this._diff(prev, this.snapshot);
  }

  call(n) {
    const num = normalizeNumber(n);
    if (this.calledSet.has(num)) {
      return { type: 'call', number: num, duplicate: true, matches: [], completions: [], blackouts: [], closeAlerts: [] };
    }
    const prev = this.snapshot;
    this.called.push(num);
    this.calledSet.add(num);
    const events = this._commit(prev);
    return { type: 'call', number: num, matches: this._matches(num), ...events };
  }

  undo() {
    if (this.called.length === 0) return { type: 'undo', empty: true };
    const num = this.called.pop();
    this.calledSet.delete(num);
    this.snapshot = this._snapshot();
    return { type: 'undo', number: num };
  }

  // Remove an arbitrary previously-called number (correct a mistype).
  remove(n) {
    const num = normalizeNumber(n);
    if (!this.calledSet.has(num)) return { type: 'remove', number: num, notCalled: true };
    this.called = this.called.filter((x) => x !== num);
    this.calledSet.delete(num);
    this.snapshot = this._snapshot();
    return { type: 'remove', number: num };
  }

  // Replace a wrong number with the correct one in a single step.
  fix(oldN, newN) {
    const removed = this.remove(oldN);
    const called = this.call(newN);
    return { type: 'fix', removed, called };
  }

  _matches(num) {
    const out = [];
    this.cards.forEach((card, i) => {
      for (const cell of findCells(card, num)) {
        out.push({ cardIndex: i, cardName: card.name, ...cell });
      }
    });
    return out;
  }

  // Compare two snapshots to find newly completed lines, newly-closer lines
  // (within the threshold), and full-card blackouts.
  _diff(prev, next) {
    const completions = [];
    const closeAlerts = [];
    const blackouts = [];

    this.cards.forEach((card, i) => {
      this.lines.forEach((line, j) => {
        const before = prev[i].lines[j].remaining;
        const after = next[i].lines[j];
        if (after.remaining === 0 && before > 0) {
          completions.push({ cardIndex: i, cardName: card.name, label: line.label });
        } else if (after.remaining < before && after.remaining >= 1 && after.remaining <= this.closeThreshold) {
          closeAlerts.push({
            cardIndex: i,
            cardName: card.name,
            label: line.label,
            remaining: after.remaining,
            missing: after.missing,
          });
        }
      });
      if (next[i].full.remaining === 0 && prev[i].full.remaining > 0) {
        blackouts.push({ cardIndex: i, cardName: card.name });
      }
    });

    return { completions, closeAlerts, blackouts };
  }
}
