// The project covers. Each one draws the plate at p, its place in the loop from 0 to 1, and p = 0 is the still:
// scripts/covers.mjs renders that to PNG, and Project.astro plays the rest on a canvas.
// pen: dot(x, y, r, colour), path(d, { fill, stroke, width }), t (theme colours).
export const W = 1728, H = 1117;
const light = { bg: '#fdf6e6', hi: '#141210', lo: '#b5ab98', red: '#c1121f' };
export const themes = { dark: { bg: '#0b0b0b', hi: '#fdf0d5', lo: '#5c5850', red: '#c1121f' }, light };

const TAU = Math.PI * 2;
const clamp = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const bump = (d, w) => Math.exp(-((d / w) ** 2)); // 1 at d = 0, gone by 3w
// The part of a polyline between a and b, as fractions of its length.
const trim = (pts, a, b) => {
  const len = pts.slice(1).map((q, k) => Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1])), all = len.reduce((x, y) => x + y);
  const at = f => { let d = f * all, k = 0; while (k < len.length - 1 && d > len[k]) d -= len[k++]; const u = d / len[k]; return [k, pts[k].map((v, n) => v + (pts[k + 1][n] - v) * u)]; };
  const [i, from] = at(a), [j, to] = at(b);
  return b > a ? [from, ...pts.slice(i + 1, j + 1), to] : [];
};
// A path that gets swallowed by its own end, then draws itself again. on(f) is how much of the point at f is there.
const redraw = (pts, p) => {
  const gone = smooth(.02, .3, p), drawn = p < .32 ? 1 : smooth(.32, .8, p), a = p < .32 ? gone : 0;
  return { line: trim(pts, a, drawn), on: f => p < .32 ? smooth(-.04, .04, f - a + .04 * smooth(.05, 0, p)) : smooth(-.01, .05, drawn - f) };
};
const d = pts => pts.length ? `M${pts.join('L')}` : 'M0 0';

// Signed distances, positive inside, so shapes can be shaded by depth.
const disc = (x, y, cx, cy, r) => r - Math.hypot(x - cx, y - cy);
const box = (x, y, l, t, r, b, rad = 0) => {
  const dx = Math.abs(x - (l + r) / 2) - (r - l) / 2 + rad, dy = Math.abs(y - (t + b) / 2) - (b - t) / 2 + rad;
  return rad - Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - Math.min(Math.max(dx, dy), 0);
};
const line = (x, y, ax, ay, bx, by) => {
  const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(x - ax - u * (bx - ax), y - ay - u * (by - ay));
};
const poly = (x, y, pts) => {
  let inside = false, d = Infinity;
  pts.forEach(([ax, ay], k) => {
    const [bx, by] = pts[(k + 1) % pts.length];
    d = Math.min(d, line(x, y, ax, ay, bx, by));
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  });
  return inside ? d : -d;
};
// Fills the plate with dots. at(x, y) returns [size 0..1, colour] or nothing for the faint background.
const field = ({ dot, t }, g, at) => {
  for (let j = 0, y = 14; y < H + g; j++, y += g * .866) for (let x = j % 2 ? g / 2 : 0; x < W + g; x += g) {
    const v = at(x, y);
    v && v[0] * g > 7 ? dot(x, y, g / 2 * v[0], v[1]) : dot(x, y, 3, t.lo);
  }
};
const depth = (d, soft) => .42 + .6 * Math.min(1, d / soft);

// Nearpoint: ripples of vectors around the best match, and a search hopping in, each hop shorter than the last.
function nearpoint({ dot, path, t }, p) {
  const g = 46, h = g * .866, at = (i, j) => [i * g + (j % 2 ? g / 2 : 0), 14 + j * h];
  const hops = [[2, 24], [8, 13], [15, 20], [19, 13], [23, 15], [25, 11]].map(q => at(...q)), [qx, qy] = hops.at(-1);
  const near = (x, y) => Math.min(...hops.slice(1).map((b, k) => line(x, y, ...hops[k], ...b)));
  for (let j = 0; j < 30; j++) for (let i = 0; i < 40; i++) {
    const [x, y] = at(i, j), d = Math.hypot(x - qx, y - qy);
    if (d < 120 || near(x, y) < 34 || hops.some(([a, b]) => Math.hypot(x - a, y - b) < 62)) continue;
    const r = 23 * Math.exp(-((d / 640) ** 2)) * (.58 + .42 * Math.cos((d - 190) / 27.5 - TAU * 3 * p));
    r > 4 ? dot(x, y, r, t.hi) : dot(x, y, 3, t.lo);
  }
  const { line: trail, on } = redraw(hops, p), hit = 1 + .22 * bump(p - .82, .06);
  path(d(trail), { stroke: t.red, width: 16 });
  const len = hops.map((q, k) => k && Math.hypot(q[0] - hops[k - 1][0], q[1] - hops[k - 1][1])), all = len.reduce((a, b) => a + b);
  let f = 0;
  hops.slice(0, -1).forEach(([x, y], k) => dot(x, y, 34 * on((f += len[k]) / all), t.red));
  dot(qx, qy, 98, t.bg); dot(qx, qy, 84 * hit, t.red); dot(qx, qy, 50 * hit, t.hi);
}

// Passerby: two strangers, each a halftone disc with a wake, crossing for a moment.
function passerby({ dot, t }, p) {
  const g = 46, R = 345, lap = 3060, far = lap * (p - .8 * Math.sin(TAU * p) / TAU); // slow while they meet, quick while apart
  const wrap = x => x > W + R + 620 ? x - lap : x;
  const A = { x: wrap(660 + far), y: 480, dir: -1 }, B = { x: W - wrap(660 + far), y: 637, dir: 1 };
  const size = (who, x, y) => {
    const dx = x - who.x, dy = y - who.y, d = Math.hypot(dx, dy);
    if (d < R) return 9 + 15 * (1 - (d / R) ** 2.4);
    const behind = dx * who.dir; // wake: the disc's own width, thinning with distance
    if (behind > 0 && Math.abs(dy) < R) { const edge = Math.sqrt(R * R - dy * dy); return 11 * Math.max(0, 1 - (behind - edge) / 620); }
    return 0;
  };
  for (let j = 0, y = 14; y < H + g; j++, y += g * .866) for (let i = 0, x = j % 2 ? g / 2 : 0; x < W + g; i++, x += g) {
    const a = size(A, x, y), b = size(B, x, y), inA = Math.hypot(x - A.x, y - A.y) < R, inB = Math.hypot(x - B.x, y - B.y) < R;
    if (inA && inB) { dot(x, y, 23, t.red); dot(x, y, 11, t.hi); }
    else if (inA || (!inB && a >= b && a > 0)) dot(x, y, a, t.hi);
    else if (b > 0) dot(x, y, b, t.red);
    else dot(x, y, 3, t.lo);
  }
}

// Call Assist: a phone call as sound, the caller in one colour and the AI answering in the other.
function callAssist({ dot, t }, p) {
  const g = 46, amp = [1, 2, 3, 6, 4, 8, 9, 7, 8, 5, 3, 4, 2, 1, 0, 1, 2, 2, 5, 8, 6, 9, 8, 10, 7, 8, 4, 5, 3, 3, 2, 1];
  // The caller talks, then the AI, each side hushed while the other speaks.
  const talk = Math.sin(Math.PI * p) ** .7, turn = smooth(.42, .56, p);
  const loud = i => 1 - talk * (1 - (i < 17 ? 1 - turn : turn) * (.6 + .4 * Math.sin(i * 1.7 + TAU * 7 * p)) - .12);
  for (let i = 0; i < 38; i++) for (let j = -12; j <= 12; j++) {
    const a = (amp[i - 3] ?? 0) * loud(i), on = Math.abs(j) < a + 1 && i >= 3 && i < 35, x = i * g + 13, y = H / 2 + j * g;
    const r = on ? (21 - 11 * Math.abs(j) / (a + 1)) * Math.min(1, a + 1 - Math.abs(j)) : 0;
    r > 3 ? dot(x, y, r, i < 17 ? t.hi : t.red) : dot(x, y, 3, t.lo);
  }
}

// Discord Clone: a message, and someone typing the reply.
function discordClone(pen, p) {
  const { dot, t } = pen, read = 100 + 1500 * p * 1.6;
  const dots = [1010, 1160, 1310].map((x, k) => [x, 735 - 75 * Math.max(0, Math.sin(TAU * (2 * p - k * .13))) ** 2 * smooth(0, .1, p) * smooth(1, .9, p)]);
  field(pen, 42, (x, y) => {
    const a = Math.max(box(x, y, 230, 130, 1090, 610, 130), poly(x, y, [[330, 520], [560, 590], [270, 790]]));
    const b = Math.max(box(x, y, 800, 530, 1520, 940, 130), poly(x, y, [[1230, 900], [1440, 850], [1500, 1070]]));
    if (b > 0) return dots.some(([cx, cy]) => disc(x, y, cx, cy, 62) > 0) ? null : [depth(b, 120), t.red];
    if (b > -34) return;
    if (a > 0) return [depth(a, 190) * (1 - .5 * bump(x - read, 130) * smooth(0, .1, p)), t.hi];
  });
  dots.forEach(([x, y]) => dot(x, y, 46, t.hi));
}

// BanaScript: source code, in braces, parsed into the tree the interpreter walks.
function banascriptInterpreter(pen, p) {
  const { dot, path, t } = pen;
  const brace = [[455, 150], [350, 200], [335, 470], [215, 558], [335, 646], [350, 917], [455, 967]];
  const root = [864, 250], mid = [[690, 545], [1038, 545]], leaves = [[590, 850], [775, 850], [953, 850], [1138, 850]];
  const links = [[root, mid[0]], [root, mid[1]], [mid[0], leaves[0]], [mid[0], leaves[1]], [mid[1], leaves[2]], [mid[1], leaves[3]]];
  // Evaluation: a token walks the tree depth first, and each node swells as it is visited.
  const [m, n] = mid, [a, b, c, e] = leaves, tour = [root, m, a, m, b, m, root, n, c, n, e, n, root];
  const step = Math.min(p * 12, 11.999), k = Math.floor(step), u = smooth(.15, .85, step - k), token = tour[k].map((v, i) => v + (tour[k + 1][i] - v) * u);
  const seen = smooth(0, .4, step) * smooth(12, 11.6, step);
  const node = ([x, y], r, fill) => { r *= 1 + .3 * seen * bump(Math.hypot(x - token[0], y - token[1]), 90); dot(x, y, r + 18, t.bg); dot(x, y, r, fill); };
  field(pen, 40, (x, y) => {
    const left = x > W / 2 ? W - x : x; // the right brace mirrors the left
    const inside = 62 - Math.min(...brace.slice(1).map((p, k) => line(left, y, ...brace[k], ...p)));
    return inside > 0 && [depth(inside, 40), t.hi];
  });
  links.forEach(q => path(d(q), { stroke: t.red, width: 24 }));
  node(root, 88, t.red); mid.forEach(q => node(q, 68, t.red)); leaves.forEach(q => node(q, 56, t.hi));
  dot(...token, 34 * seen, t.hi);
}

// ChatRooms: two devices, one direct line between them.
function chatrooms(pen, p) {
  // A message runs down the line and lights the screen, then the answer runs back.
  const { t } = pen, sent = Math.PI * 4 * (1 - Math.cos(TAU * p)), there = .45 * bump(p - .5, .13), back = .45 * bump(p - .87, .05);
  field(pen, 40, (x, y) => {
    const phone = box(x, y, 190, 250, 560, 880, 70), screen = box(x, y, 960, 190, 1580, 730, 60);
    const stand = Math.max(box(x, y, 1210, 730, 1330, 860), box(x, y, 1080, 850, 1460, 925, 30));
    const wire = Math.abs(y - (500 - 150 * Math.sin((x - 375) / 900 * Math.PI)));
    if (x > 375 && x < 1275 && wire < 46) return [.55 + .4 * Math.cos((x - 375) / 48 - sent) ** 2, t.red];
    if (disc(x, y, 375, 500, 80) > 0 || disc(x, y, 1275, 500, 80) > 0) return [.98, t.red];
    if (phone > 0) return phone < 52 ? [.9, t.hi] : [.3 + back, t.hi];
    if (screen > 0) return screen < 52 ? [.9, t.hi] : [.3 + there, t.hi];
    if (stand > 0) return [.9, t.hi];
  });
}

// MicroGit: a branch leaves main and merges back.
function microgit(pen, p) {
  const { dot, path, t } = pen;
  const main = 700, side = 350, commits = [190, 520, 1210, 1540], work = [745, 985];
  const branch = [[520, main], [745, side], [985, side], [1210, main]];
  field(pen, 46, (x, y) => {
    const away = Math.min(Math.abs(y - main), ...branch.slice(1).map((b, k) => line(x, y, ...branch[k], ...b)));
    return away > 75 && [.85 * bump(away - 75, 95), t.lo];
  });
  const { line: drawn, on } = redraw(branch, p);
  path(`M0 ${main}H${W}`, { stroke: t.hi, width: 26 });
  path(d(drawn), { stroke: t.red, width: 26 });
  const commit = (x, y, fill, s) => { dot(x, y, 84 * s, t.bg); dot(x, y, 66 * s, fill); dot(x, y, 30 * s, t.bg); };
  for (const x of commits) commit(x, main, t.hi, 1 + (x === 1210 ? .3 * bump(p - .8, .06) : 0)); // the merge lands
  commit(work[0], side, t.red, on(.358)); commit(work[1], side, t.red, on(.62));
}

// Socialzilla: a profile with friends behind it, and a like.
function socialzilla(pen, p) {
  // The heart beats twice, and the like spreads out through the crowd.
  const { path, t } = pen, beat = 1 + .2 * bump(p - .12, .05) + .13 * bump(p - .28, .05), ring = (p - .12) * 2300;
  const hop = x => 45 * bump(ring - Math.hypot(x - 1255, 360), 210) * smooth(0, .1, p);
  const person = (x, y, cx, cy, r) => Math.max(disc(x, y, cx, cy, r), // head, then shoulders
    (1 - Math.hypot((x - cx) / (r * 1.95), (y - cy - r * 3.55) / (r * 2.2))) * r * 1.95);
  let heart = '';
  for (let a = 0; a < Math.PI * 2; a += .08) heart += `${(1255 + beat * 11.5 * 16 * Math.sin(a) ** 3).toFixed(1)},${(265 - beat * 11.5 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))).toFixed(1)} `;
  field(pen, 40, (x, y) => {
    const me = person(x, y, 864, 400, 195), friend = Math.max(person(x, y, 370, 560 - hop(370), 130), person(x, y, 1358, 560 - hop(1358), 130));
    const wave = p && smooth(0, 200, ring) * bump(Math.hypot(x - 1255, y - 265) - ring, 75);
    if (me > 0) return [depth(me, 130) * (1 - .4 * wave), t.hi];
    if (me > -45) return;
    if (friend > 0) return [depth(friend, 90), wave > .4 ? t.red : t.lo];
    return wave > .2 && [.45 * wave, t.red];
  });
  path(`M${heart}Z`, { stroke: t.bg, width: 44 });
  path(`M${heart}Z`, { fill: t.red });
}

export const covers = { nearpoint, passerby, 'call-assist': callAssist, 'discord-clone': discordClone, 'banascript-interpreter': banascriptInterpreter, chatrooms, microgit, socialzilla };
