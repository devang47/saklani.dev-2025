// Checks every level can be won, and by brute force that it isn't a giveaway.
// Run: pnpm test
import assert from "node:assert";
import { LEVELS, createRun, tick, zoneSquares, type Level } from "./Puzzle.ts";

const play = (level: Level, cells: number[]) => {
  const run = createRun(level, cells);
  let outcome = tick(run);
  while (!outcome) outcome = tick(run);
  return { outcome, generation: run.grid.generation };
};

LEVELS.forEach((level, n) => {
  const { maxCells, solution, targets } = level;
  const zone = zoneSquares(level);
  assert(solution.length <= maxCells, `level ${n + 1}: solution uses too many cells`);
  assert(solution.every((i) => zone.includes(i)), `level ${n + 1}: solution outside the zone`);
  assert(!targets.some((i) => zone.includes(i)), `level ${n + 1}: target inside the zone`);
  const { outcome, generation } = play(level, solution);
  assert.strictEqual(outcome, "won", `level ${n + 1}: stored solution fails`);

  let tried = 0;
  let wins = 0;
  const search = (from: number, cells: number[]) => {
    if (cells.length) {
      tried++;
      if (play(level, cells).outcome === "won") wins++;
    }
    if (cells.length === maxCells) return;
    for (let j = from; j < zone.length; j++) search(j + 1, [...cells, zone[j]]);
  };
  search(0, []);
  assert(wins / tried < 0.05, `level ${n + 1}: too easy, ${wins} of ${tried} patterns win`);
  console.log(`level ${n + 1}: won in ${generation} generations, ${wins} of ${tried} patterns win`);
});

assert.strictEqual(play(LEVELS[0], [LEVELS[0].solution[0]]).outcome, "died");
