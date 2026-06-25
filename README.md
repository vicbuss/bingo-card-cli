# bingo-card-cli

A zero-dependency Node.js CLI that tracks one or more **75-ball (US) bingo cards**
as numbers are called. It tells you on every call whether the number matched,
how close each row / column / diagonal and the whole card are to completing
(and by how many numbers), and announces completions.

## Requirements

Node.js ≥ 18 (developed on v24). No npm dependencies.

## Usage

```bash
node bin/bingo.js cards/example.json
# or, with options:
node bin/bingo.js card1.json card2.json --close 2 --no-color
```

Options:

| Option        | Description                                          |
| ------------- | ---------------------------------------------------- |
| `--close N`   | Warn when a line/card is within N numbers (default 2)|
| `--no-color`  | Disable colored output                               |
| `-h, --help`  | Show usage                                           |

### REPL commands

| Command            | Action                                             |
| ------------------ | -------------------------------------------------- |
| `<number>`         | Call a number (e.g. `42`)                          |
| `print`, `p`       | Print all cards (✓ marks called numbers)           |
| `status`, `s`      | Show how close each card is                        |
| `called`, `c`      | List the numbers called so far                     |
| `undo`, `u`        | Undo the most recent call                          |
| `remove <n>`, `rm` | Remove a number called earlier (fix a mistype)     |
| `fix <old> <new>`  | Replace a wrong number with the correct one        |
| `help`, `h`, `?`   | Show help                                          |
| `quit`, `q`        | Exit                                               |

## Card file format

A JSON file containing a single card, an array of cards, or `{ "cards": [...] }`.
`grid` is a 5×5 **row-major** array (rows top→bottom; each row left→right is the
B, I, N, G, O columns). The center free square is written as `"FREE"` (also
accepts `null` or `"*"`).

```json
{
  "name": "Card 1",
  "grid": [
    [7, 18, 33, 52, 68],
    [3, 25, 40, 49, 71],
    [12, 29, "FREE", 55, 63],
    [15, 16, 38, 60, 75],
    [9, 22, 45, 47, 61]
  ]
}
```

To track several cards in one file, use a JSON **array** (or `{ "cards": [...] }`):

```json
[
  {
    "name": "Card 1",
    "grid": [
      [7, 18, 33, 52, 68],
      [3, 25, 40, 49, 71],
      [12, 29, "FREE", 55, 63],
      [15, 16, 38, 60, 75],
      [9, 22, 45, 47, 61]
    ]
  },
  {
    "name": "Card 2",
    "grid": [
      [5, 17, 31, 46, 62],
      [10, 20, 35, 50, 70],
      [14, 28, "FREE", 58, 66],
      [2, 24, 42, 53, 74],
      [8, 30, 44, 48, 64]
    ]
  }
]
```

Cards are validated on load: 5×5 grid, column ranges (B 1–15, I 16–30, N 31–45,
G 46–60, O 61–75), a free center, and no duplicate numbers.

## Tests

```bash
npm test
```
