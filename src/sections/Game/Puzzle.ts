// Game of Life puzzle: draw a few cells, press Run, and light every target.
import { createGrid, step, type Grid } from "../../life.ts";

export const SIZE = 12;
export const MAX_GENERATIONS = 100;

export const square = (x: number, y: number) => y * SIZE + x;

export type Level = {
  hint: string;
  zone: { x: number; y: number; size: number }; // where cells can be drawn
  maxCells: number;
  targets: number[];
  solution: number[];
};

const CENTER = { x: 4, y: 4, size: 4 };

export const LEVELS: Level[] = [
  {
    hint: "Three cells in a row flip between flat and upright.",
    zone: CENTER,
    maxCells: 3,
    targets: [square(5, 3)],
    solution: [square(4, 4), square(5, 4), square(6, 4)],
  },
  {
    hint: "Some four-cell shapes bloom evenly in every direction.",
    zone: CENTER,
    maxCells: 4,
    targets: [square(5, 2), square(5, 8), square(2, 5), square(8, 5)],
    solution: [square(5, 4), square(4, 5), square(5, 5), square(6, 5)],
  },
  {
    hint: "One five-cell shape, the glider, walks diagonally forever.",
    zone: { x: 0, y: 0, size: 4 },
    maxCells: 5,
    targets: [square(11, 11)],
    solution: [square(1, 0), square(2, 1), square(0, 2), square(1, 2), square(2, 2)],
  },
  {
    hint: "Go for chaos. Messy shapes spread further than tidy ones.",
    zone: CENTER,
    maxCells: 6,
    targets: [square(5, 1), square(5, 10), square(1, 5), square(10, 5)],
    solution: [
      square(4, 4), square(5, 4), square(6, 4),
      square(5, 6), square(4, 7), square(5, 7),
    ],
  },
  {
    hint: "Reach all four corners. A long arc of cells is a good start.",
    zone: CENTER,
    maxCells: 6,
    targets: [square(2, 2), square(9, 2), square(2, 9), square(9, 9)],
    solution: [
      square(4, 4), square(5, 4), square(6, 4),
      square(7, 5), square(7, 6), square(6, 7),
    ],
  },
];

export const zoneSquares = ({ zone: { x, y, size } }: Level) =>
  Array.from({ length: size * size }, (_, i) =>
    square(x + (i % size), y + Math.floor(i / size))
  );

// The engine never brings its outermost ring to life, so the board sits inside it.
const toGrid = (i: number) =>
  (Math.floor(i / SIZE) + 1) * (SIZE + 2) + (i % SIZE) + 1;

export const isAlive = (grid: Grid, i: number) => grid.cells[toGrid(i)] === 1;

export type Run = { grid: Grid; targets: number[]; lit: Set<number> };

export const createRun = (level: Level, cells: Iterable<number>): Run => {
  const grid = createGrid(SIZE + 2, SIZE + 2);
  for (const i of cells) grid.cells[toGrid(i)] = 1;
  return { grid, targets: level.targets, lit: new Set() };
};

export type Outcome = "won" | "died" | "stuck" | "timeout";

// Advances one generation. Returns null while the run is still going.
export const tick = ({ grid, targets, lit }: Run): Outcome | null => {
  step(grid);
  for (const i of targets) if (isAlive(grid, i)) lit.add(i);
  if (lit.size === targets.length) return "won";
  if (!grid.cells.includes(1)) return "died";
  if (grid.settled) return "stuck";
  return grid.generation >= MAX_GENERATIONS ? "timeout" : null;
};
