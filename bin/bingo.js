#!/usr/bin/env node
// Entry point: parse args, load cards, start the interactive REPL.

import { loadCards } from '../src/card.js';
import { Engine } from '../src/engine.js';
import { setColor } from '../src/render.js';
import { startRepl } from '../src/repl.js';

const USAGE = `
bingo — track one or more 75-ball bingo cards as numbers are called.

Usage:
  bingo <cardfile.json> [more.json ...] [--close N] [--no-color]

Options:
  --close N     Warn when a line/card is within N numbers (default: 2)
  --no-color    Disable colored output
  -h, --help    Show this help

Card file format (JSON): a single card, an array of cards, or { "cards": [...] }.
Each card: { "name": "Card 1", "grid": [[7,18,33,52,68], ...] } where grid is a
5x5 row-major array; columns are B,I,N,G,O and the center is the free space
("FREE", null, or "*").
`.trim();

function parseArgs(argv) {
  const files = [];
  let close = 2;
  let color = true;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      console.log(USAGE);
      process.exit(0);
    } else if (a === '--no-color') {
      color = false;
    } else if (a === '--close') {
      close = parseInt(argv[++i], 10);
    } else if (a.startsWith('--close=')) {
      close = parseInt(a.slice('--close='.length), 10);
    } else if (a.startsWith('--')) {
      console.error(`Unknown option: ${a}`);
      process.exit(1);
    } else {
      files.push(a);
    }
  }

  if (!Number.isInteger(close) || close < 1) {
    console.error('--close must be a positive integer.');
    process.exit(1);
  }
  return { files, close, color };
}

function main() {
  const { files, close, color } = parseArgs(process.argv.slice(2));

  if (files.length === 0) {
    console.error(USAGE);
    process.exit(1);
  }

  let cards;
  try {
    cards = loadCards(files);
  } catch (e) {
    console.error(`Error loading cards: ${e.message}`);
    process.exit(1);
  }

  setColor(color && process.stdout.isTTY);
  const engine = new Engine(cards, { closeThreshold: close });
  startRepl(engine);
}

main();
