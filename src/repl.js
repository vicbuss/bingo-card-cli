// Interactive REPL: enter called numbers and commands, get instant feedback.

import readline from 'node:readline';
import { renderAllCards, renderStatus } from './render.js';

const HELP = `
Commands:
  <number>        Call a number (e.g. 42)
  print, p        Print all cards (✓ marks called numbers)
  status, s       Show how close each card is
  called, c       List the numbers called so far
  undo, u         Undo the most recent call
  remove <n>, rm  Remove a number called earlier (fix a mistype)
  fix <old> <new> Replace a wrong number with the correct one
  help, h, ?      Show this help
  quit, q         Exit
`.trim();

export function startRepl(engine) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: '> ',
  });

  console.log(`Loaded ${engine.cards.length} card(s). "close" threshold: ${engine.closeThreshold}.`);
  console.log(HELP);
  console.log('');
  console.log(renderAllCards(engine));
  console.log('');
  rl.prompt();

  rl.on('line', (line) => {
    try {
      handle(engine, line.trim());
    } catch (e) {
      console.log(e.message);
    }
    rl.prompt();
  });

  rl.on('close', () => {
    console.log('\nGoodbye! 🎱');
    process.exit(0);
  });
}

function handle(engine, input) {
  if (!input) return;
  const parts = input.split(/\s+/);
  const cmd = parts[0].toLowerCase();

  switch (cmd) {
    case 'help':
    case 'h':
    case '?':
      console.log(HELP);
      return;

    case 'quit':
    case 'q':
    case 'exit':
      process.exit(0);
      return;

    case 'print':
    case 'p':
      console.log(renderAllCards(engine));
      return;

    case 'status':
    case 's':
      console.log(renderStatus(engine));
      return;

    case 'called':
    case 'c':
      console.log(
        engine.called.length
          ? `Called (${engine.called.length}): ${engine.called.join(', ')}`
          : 'No numbers called yet.'
      );
      return;

    case 'undo':
    case 'u': {
      const r = engine.undo();
      console.log(r.empty ? 'Nothing to undo.' : `Undid call ${r.number}.`);
      return;
    }

    case 'remove':
    case 'rm': {
      if (parts.length < 2) {
        console.log('Usage: remove <number>');
        return;
      }
      const r = engine.remove(parts[1]);
      console.log(
        r.notCalled
          ? `${r.number} was not in the called list.`
          : `Removed ${r.number} from the called numbers.`
      );
      return;
    }

    case 'fix': {
      if (parts.length < 3) {
        console.log('Usage: fix <wrong-number> <correct-number>');
        return;
      }
      const r = engine.fix(parts[1], parts[2]);
      console.log(
        r.removed.notCalled
          ? `(${r.removed.number} was not called)`
          : `Removed ${r.removed.number}.`
      );
      printCallResult(engine, r.called);
      return;
    }

    default:
      printCallResult(engine, engine.call(parts[0]));
  }
}

function printCallResult(engine, res) {
  if (res.duplicate) {
    console.log(`${res.number} was already called.`);
    return;
  }

  if (res.matches.length === 0) {
    console.log(`${res.number}: no match on any card.`);
  } else {
    for (const m of res.matches) {
      console.log(`✓ ${m.cardName}: matched ${res.number} (${m.letter}, row ${m.row + 1}).`);
    }
  }

  for (const c of res.completions) {
    console.log(`🎉 ${c.cardName}: ${c.label} COMPLETE!`);
  }
  for (const b of res.blackouts) {
    console.log(`🏆 ${b.cardName}: FULL CARD — BLACKOUT!`);
  }
  for (const a of res.closeAlerts) {
    console.log(`   ${a.cardName}: ${a.label} is ${a.remaining} away (need ${a.missing.join(', ')}).`);
  }

  // Full-card distance for every card that matched this number.
  const matchedCards = new Set(res.matches.map((m) => m.cardIndex));
  for (const i of matchedCards) {
    const full = engine.snapshot[i].full;
    if (!full.complete) {
      console.log(`   ${engine.cards[i].name}: ${full.remaining} to blackout.`);
    }
  }
}
