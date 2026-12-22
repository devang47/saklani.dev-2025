// Every level must be playable from core.bin plus its own file. Run with `pnpm test`.
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { source, split } from "./pack.mjs";

const wad = readFileSync(source);
const { core, ...levels } = split(wad);
assert.equal(Object.keys(levels).length, 9);

const text = (at) => wad.toString("latin1", at, at + 8).replace(/\0.*$/s, "").toUpperCase();
const dir = wad.readInt32LE(8);
const lumps = Array.from({ length: wad.readInt32LE(4) }, (_, i) => ({
  at: wad.readInt32LE(dir + i * 16), size: wad.readInt32LE(dir + i * 16 + 4), name: text(dir + i * 16 + 8),
}));

for (const [name, ranges] of Object.entries(levels)) {
  const here = new Uint8Array(wad.length);
  for (const [at, size] of [...core, ...ranges]) {
    assert(at >= 0 && size > 0 && at + size <= wad.length, `${name}: bad range`);
    here.fill(1, at, at + size);
  }
  const need = (l, why) => assert(!here.subarray(l.at, l.at + l.size).includes(0), `${name} lacks ${l.name} (${why})`);

  const marker = lumps.findIndex((l) => l.name === name);
  const map = lumps.slice(marker, marker + 11);
  map.forEach((l) => need(l, "map"));
  const sectors = map[8];
  for (let at = sectors.at; at < sectors.at + sectors.size; at += 26)
    for (const flat of [text(at + 4), text(at + 12)]) need(lumps.findLast((l) => l.name === flat), "flat");
  for (const fixed of ["PLAYPAL", "COLORMAP", "TEXTURE1", "PNAMES", "STBAR", "PISGA0", "DSPISTOL", "D_INTER"])
    need(lumps.findLast((l) => l.name === fixed), "core");
}
console.log("9 levels ok");
