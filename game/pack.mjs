// Splits a WAD into core.bin (needed to start) and one file per level, so each level is only
// downloaded when it's reached. The page rebuilds the WAD in memory, with every piece at its
// original offset, so the engine never knows. astro.config.mjs runs this; the output isn't committed.
//
// Freedoom is the default. Put a doom1.wad or doom.wad you're licensed to distribute in this folder
// and the site serves that instead, with its own name and logo.
//
// Pack format, gzipped: u32 WAD size, u32 count, count x (u32 offset, u32 length), then the bytes.
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

const MAP_LUMPS = 11; // the marker, then THINGS to BLOCKMAP

// Monsters are the big sprites. [thing numbers, sprites, sounds]
const MONSTERS = [
  [[3001], ["TROO", "BAL1"], ["BGSIT1", "BGSIT2", "BGDTH1", "BGDTH2"]],
  [[3002, 58], ["SARG"], ["SGTSIT", "SGTDTH", "SGTATK"]],
  [[3005], ["HEAD", "BAL2"], ["CACSIT", "CACDTH"]],
  [[3006], ["SKUL"], ["SKLATK"]],
  [[3003], ["BOSS", "BAL7"], ["BRSSIT", "BRSDTH"]],
  [[16], ["CYBR"], ["CYBSIT", "CYBDTH", "HOOF"]],
  [[7], ["SPID"], ["SPISIT", "SPIDTH", "METAL"]],
];
// Shown or played only at the end of an episode.
const ENDINGS = {
  E1M8: [],
  E2M8: ["VICTORY2"],
  E3M8: ["PFUB1", "PFUB2", "END0", "END1", "END2", "END3", "END4", "END5", "END6", "D_BUNNY"],
  E4M8: ["ENDPIC"],
};
const EPISODE_4_MUSIC = ["E3M4", "E3M2", "E3M3", "E1M5", "E2M7", "E2M4", "E2M6", "E2M5", "E1M9"];
const FLAT_ANIMATIONS = [["NUKAGE1", "NUKAGE3"], ["FWATER1", "FWATER4"], ["SWATER1", "SWATER4"], ["LAVA1", "LAVA4"], ["BLOOD1", "BLOOD3"]];
// prettier-ignore
const TEXTURE_ANIMATIONS = [
  ["BLODGR1", "BLODGR4"], ["SLADRIP1", "SLADRIP3"], ["BLODRIP1", "BLODRIP4"], ["FIREWALA", "FIREWALL"],
  ["GSTFONT1", "GSTFONT3"], ["FIRELAV3", "FIRELAVA"], ["FIREMAG1", "FIREMAG3"], ["FIREBLU1", "FIREBLU2"],
  ["ROCKRED1", "ROCKRED3"], ["BFALL1", "BFALL4"], ["SFALL1", "SFALL4"], ["WFALL1", "WFALL4"], ["DBRAIN1", "DBRAIN4"],
];
const CORE_FLATS = ["FLOOR7_2", "F_SKY1", "FLOOR4_8", "SFLR6_1", "MFLR8_4", "MFLR8_3"]; // border, sky, endings

// Returns { core, E1M1, ... }, each a sorted list of [offset, length].
export function split(wad) {
  const text = (at) => wad.toString("latin1", at, at + 8).replace(/\0.*$/s, "").toUpperCase();
  const lumps = Array.from({ length: wad.readInt32LE(4) }, (_, i) => {
    const at = wad.readInt32LE(8) + i * 16;
    return { i, at: wad.readInt32LE(at), size: wad.readInt32LE(at + 4), name: text(at + 8) };
  });
  const find = (name) => lumps.findLast((l) => l.name === name);
  const between = (a, b) => lumps.slice(find(a).i + 1, find(b).i);
  const whole = (l) => [l.at, l.size];

  const patches = between("P_START", "P_END").filter((l) => l.size);
  const flats = between("F_START", "F_END").filter((l) => l.size);
  const sprites = between("S_START", "S_END");

  // Textures, as lists of the patches they're made of.
  const names = find("PNAMES");
  const patchNames = Array.from({ length: wad.readInt32LE(names.at) }, (_, i) => text(names.at + 4 + i * 8));
  const textures = ["TEXTURE1", "TEXTURE2"].map(find).filter(Boolean).flatMap(({ at }) =>
    Array.from({ length: wad.readInt32LE(at) }, (_, i) => {
      const t = at + wad.readInt32LE(at + 4 + i * 4);
      return {
        name: text(t),
        patches: Array.from({ length: wad.readInt16LE(t + 20) }, (_, p) => patchNames[wad.readInt16LE(t + 22 + p * 10 + 4)]),
      };
    })
  );
  const withFrames = (used, list, animations) => {
    for (const [first, last] of animations) {
      const range = list.slice(list.findIndex((l) => l.name === first), list.findIndex((l) => l.name === last) + 1);
      if (range.some((l) => used.has(l.name))) range.forEach((l) => used.add(l.name));
    }
  };

  const levels = {};
  const monsterSprites = new Set(MONSTERS.flatMap((m) => m[1]));
  const monsterSounds = new Set(MONSTERS.flatMap((m) => m[2].map((s) => `DS${s}`)));
  for (const marker of lumps.filter((l) => /^E\dM\d$/.test(l.name))) {
    const [, things, , sides, , , , , sectors] = lumps.slice(marker.i, marker.i + MAP_LUMPS);
    const episode = marker.name[1];
    const rows = (l, size) => Array.from({ length: l.size / size }, (_, i) => l.at + i * size);

    const usedTextures = new Set([`SKY${episode}`]);
    for (const at of rows(sides, 30)) for (const field of [4, 12, 20]) usedTextures.add(text(at + field));
    for (const name of [...usedTextures])
      if (/^SW[12]/.test(name)) usedTextures.add(`SW1${name.slice(3)}`).add(`SW2${name.slice(3)}`);
    withFrames(usedTextures, textures, TEXTURE_ANIMATIONS);
    const usedPatches = new Set(textures.filter((t) => usedTextures.has(t.name)).flatMap((t) => t.patches));

    const usedFlats = new Set(rows(sectors, 26).flatMap((at) => [text(at + 4), text(at + 12)]));
    withFrames(usedFlats, flats, FLAT_ANIMATIONS);

    const kinds = new Set(rows(things, 10).map((at) => wad.readInt16LE(at + 6)));
    const monsters = MONSTERS.filter((m) => m[0].some((n) => kinds.has(n)));
    const usedSprites = new Set(monsters.flatMap((m) => m[1]));
    const music = episode === "4" ? EPISODE_4_MUSIC[marker.name[3] - 1] : marker.name;
    const extras = [
      `D_${music}`,
      ...monsters.flatMap((m) => m[2].map((s) => `DS${s}`)),
      ...(ENDINGS[marker.name] ? [...ENDINGS[marker.name], "D_VICTOR"] : []),
    ];

    levels[marker.name] = [
      ...lumps.slice(marker.i, marker.i + MAP_LUMPS),
      ...patches.filter((l) => usedPatches.has(l.name)),
      ...flats.filter((l) => usedFlats.has(l.name)),
      ...sprites.filter((l) => usedSprites.has(l.name.slice(0, 4))),
      ...extras.map(find).filter(Boolean),
    ].filter((l) => l.size).map(whole);
  }

  const mapLumps = new Set(Object.keys(levels).flatMap((name) => lumps.slice(find(name).i, find(name).i + MAP_LUMPS)));
  const endings = new Set(Object.values(ENDINGS).flat().concat("D_VICTOR"));
  const core = [[0, 12], [wad.readInt32LE(8), lumps.length * 16]];
  for (const l of lumps) {
    if (!l.size || mapLumps.has(l) || endings.has(l.name) || monsterSounds.has(l.name)) continue;
    if (/^D_E\dM\d$/.test(l.name)) continue;
    // The engine measures every wall patch and sprite at startup, so their headers are always there.
    if (patches.includes(l)) core.push([l.at, 8 + 4 * wad.readInt16LE(l.at)]);
    else if (flats.includes(l)) CORE_FLATS.includes(l.name) && core.push(whole(l));
    else if (sprites.includes(l) && monsterSprites.has(l.name.slice(0, 4))) core.push([l.at, 8]);
    else core.push(whole(l));
  }
  const tidy = (ranges) => [...new Map(ranges.map((r) => [`${r}`, r])).values()].sort((a, b) => a[0] - b[0]);
  return Object.fromEntries(Object.entries({ core, ...levels }).map(([name, ranges]) => [name, tidy(ranges)]));
}

const here = (file) => new URL(file, import.meta.url);
export const readFreedoom = () => gunzipSync(readFileSync(here("./freedoom1.wad.gz")));

export function pack(out) {
  const source = ["doom.wad", "doom1.wad", "freedoom1.wad.gz"].find((file) => existsSync(here(file)));
  const stamp = `${source} ${statSync(here(source)).mtimeMs}`;
  const stampFile = new URL("source.txt", out);
  if (existsSync(stampFile) && readFileSync(stampFile, "utf8") === stamp) return; // already packed

  const wad = source.endsWith(".gz") ? readFreedoom() : readFileSync(here(source));
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const [name, ranges] of Object.entries(split(wad))) {
    const head = Buffer.alloc(8 + ranges.length * 8);
    head.writeUInt32LE(wad.length, 0);
    head.writeUInt32LE(ranges.length, 4);
    ranges.forEach(([at, size], i) => {
      head.writeUInt32LE(at, 8 + i * 8);
      head.writeUInt32LE(size, 12 + i * 8);
    });
    const body = ranges.map(([at, size]) => wad.subarray(at, at + size));
    writeFileSync(new URL(`${name}.bin`, out), gzipSync(Buffer.concat([head, ...body]), { level: 9 }));
  }
  writeFileSync(stampFile, stamp);
}
