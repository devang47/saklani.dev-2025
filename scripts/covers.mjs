// Draws the project covers in src/content/projects, one dark and one light PNG each.
//   node scripts/covers.mjs
import sharp from "sharp";

const out = new URL("../src/content/projects", import.meta.url).pathname;
const W = 1728, H = 1117;
const themes = { '': { bg: '#0b0b0b', hi: '#fdf0d5', lo: '#5c5850', red: '#c1121f' }, '-light': { bg: '#fdf6e6', hi: '#141210', lo: '#b5ab98', red: '#c1121f' } };
const c = (x, y, r, f) => r > 1.2 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${f}"/>` : '';

// Nearpoint: ripples of vectors around the best match, and a search hopping in, each hop shorter than the last.
function nearpoint(t) {
  const g = 46, h = g * .866, at = (i, j) => [i * g + (j % 2 ? g / 2 : 0), 14 + j * h];
  const path = [[2, 24], [8, 13], [15, 20], [19, 13], [23, 15], [25, 11]].map(p => at(...p)), [qx, qy] = path.at(-1);
  const seg = (x, y) => Math.min(...path.slice(1).map(([bx, by], k) => {
    const [ax, ay] = path[k], u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    return Math.hypot(x - ax - u * (bx - ax), y - ay - u * (by - ay)); }));
  let s = '';
  for (let j = 0; j < 30; j++) for (let i = 0; i < 40; i++) {
    const [x, y] = at(i, j), d = Math.hypot(x - qx, y - qy);
    if (d < 120 || seg(x, y) < 34 || path.some(([a, b]) => Math.hypot(x - a, y - b) < 62)) continue;
    const r = 23 * Math.exp(-((d / 640) ** 2)) * (.58 + .42 * Math.cos((d - 190) / 27.5));
    s += r > 4 ? c(x, y, r, t.hi) : c(x, y, 3, t.lo);
  }
  s += `<polyline points="${path.join(' ')}" fill="none" stroke="${t.red}" stroke-width="16" stroke-linejoin="round"/>`;
  path.slice(0, -1).forEach(([x, y]) => s += c(x, y, 34, t.red));
  return s + c(qx, qy, 98, t.bg) + c(qx, qy, 84, t.red) + c(qx, qy, 50, t.hi);
}

// Passerby: two strangers, each a halftone disc with a wake, crossing for a moment.
function passerby(t) {
  let s = ''; const g = 46, R = 345;
  const A = { x: 660, y: 480, dir: -1 }, B = { x: 1068, y: 637, dir: 1 };
  const size = (p, x, y) => {
    const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
    if (d < R) return 9 + 15 * (1 - (d / R) ** 2.4);
    const behind = dx * p.dir; // wake: the disc's own width, thinning with distance
    if (behind > 0 && Math.abs(dy) < R) { const edge = Math.sqrt(R * R - dy * dy); return 11 * Math.max(0, 1 - (behind - edge) / 620); }
    return 0;
  };
  for (let j = 0, y = 14; y < H + g; j++, y += g * .866) for (let i = 0, x = j % 2 ? g / 2 : 0; x < W + g; i++, x += g) {
    const a = size(A, x, y), b = size(B, x, y), inA = Math.hypot(x - A.x, y - A.y) < R, inB = Math.hypot(x - B.x, y - B.y) < R;
    if (inA && inB) s += c(x, y, 23, t.red) + c(x, y, 11, t.hi);
    else if (inA || (!inB && a >= b && a > 0)) s += c(x, y, a, t.hi);
    else if (b > 0) s += c(x, y, b, t.red);
    else s += c(x, y, 3, t.lo);
  }
  return s;
}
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
const field = (t, g, at) => {
  let s = '';
  for (let j = 0, y = 14; y < H + g; j++, y += g * .866) for (let x = j % 2 ? g / 2 : 0; x < W + g; x += g) {
    const v = at(x, y);
    s += v && v[0] * g > 7 ? c(x, y, g / 2 * v[0], v[1]) : c(x, y, 3, t.lo);
  }
  return s;
};
const depth = (d, soft) => .42 + .6 * Math.min(1, d / soft);

// Call Assist: a phone call as sound, the caller in one colour and the AI answering in the other.
function callAssist(t) {
  const g = 46, amp = [1, 2, 3, 6, 4, 8, 9, 7, 8, 5, 3, 4, 2, 1, 0, 1, 2, 2, 5, 8, 6, 9, 8, 10, 7, 8, 4, 5, 3, 3, 2, 1];
  let s = '';
  for (let i = 0; i < 38; i++) for (let j = -12; j <= 12; j++) {
    const a = amp[i - 3] ?? 0, on = Math.abs(j) <= a && i >= 3 && i < 35, x = i * g + 13, y = H / 2 + j * g;
    s += on ? c(x, y, 21 - 11 * Math.abs(j) / (a + 1), i < 17 ? t.hi : t.red) : c(x, y, 3, t.lo);
  }
  return s;
}

// Discord Clone: a message, and someone typing the reply.
function discordClone(t) {
  const dots = [[1010, 735], [1160, 735], [1310, 735]];
  const s = field(t, 42, (x, y) => {
    const a = Math.max(box(x, y, 230, 130, 1090, 610, 130), poly(x, y, [[330, 520], [560, 590], [270, 790]]));
    const b = Math.max(box(x, y, 800, 530, 1520, 940, 130), poly(x, y, [[1230, 900], [1440, 850], [1500, 1070]]));
    if (b > 0) return dots.some(([cx, cy]) => disc(x, y, cx, cy, 62) > 0) ? null : [depth(b, 120), t.red];
    if (b > -34) return;
    if (a > 0) return [depth(a, 190), t.hi];
  });
  return s + dots.map(([x, y]) => c(x, y, 46, t.hi)).join('');
}

// BanaScript: source code, in braces, parsed into the tree the interpreter walks.
function banascriptInterpreter(t) {
  const brace = [[455, 150], [350, 200], [335, 470], [215, 558], [335, 646], [350, 917], [455, 967]];
  const root = [864, 250], mid = [[690, 545], [1038, 545]], leaves = [[590, 850], [775, 850], [953, 850], [1138, 850]];
  const links = [[root, mid[0]], [root, mid[1]], [mid[0], leaves[0]], [mid[0], leaves[1]], [mid[1], leaves[2]], [mid[1], leaves[3]]];
  const node = ([x, y], r, fill) => c(x, y, r + 18, t.bg) + c(x, y, r, fill);
  return field(t, 40, (x, y) => {
    const left = x > W / 2 ? W - x : x; // the right brace mirrors the left
    const d = 62 - Math.min(...brace.slice(1).map((p, k) => line(left, y, ...brace[k], ...p)));
    return d > 0 && [depth(d, 40), t.hi];
  }) + links.map(([p, q]) => `<path d="M${p}L${q}" stroke="${t.red}" stroke-width="24"/>`).join('')
    + node(root, 88, t.red) + mid.map(p => node(p, 68, t.red)).join('') + leaves.map(p => node(p, 56, t.hi)).join('');
}

// ChatRooms: two devices, one direct line between them.
function chatrooms(t) {
  return field(t, 40, (x, y) => {
    const phone = box(x, y, 190, 250, 560, 880, 70), screen = box(x, y, 960, 190, 1580, 730, 60);
    const stand = Math.max(box(x, y, 1210, 730, 1330, 860), box(x, y, 1080, 850, 1460, 925, 30));
    const wire = Math.abs(y - (500 - 150 * Math.sin((x - 375) / 900 * Math.PI)));
    if (x > 375 && x < 1275 && wire < 46) return [.55 + .4 * Math.cos((x - 375) / 48) ** 2, t.red];
    if (disc(x, y, 375, 500, 80) > 0 || disc(x, y, 1275, 500, 80) > 0) return [.98, t.red];
    if (phone > 0) return phone < 52 ? [.9, t.hi] : [.3, t.hi];
    if (screen > 0) return screen < 52 ? [.9, t.hi] : [.3, t.hi];
    if (stand > 0) return [.9, t.hi];
  });
}

// MicroGit: a branch leaves main and merges back.
function microgit(t) {
  const main = 700, side = 350, commits = [190, 520, 1210, 1540], work = [745, 985];
  const branch = [[520, main], [745, side], [985, side], [1210, main]];
  let s = field(t, 46, (x, y) => {
    const d = Math.min(Math.abs(y - main), ...branch.slice(1).map((b, k) => line(x, y, ...branch[k], ...b)));
    return d > 75 && [.85 * Math.exp(-(((d - 75) / 95) ** 2)), t.lo];
  });
  s += `<path d="M0 ${main}H${W}" stroke="${t.hi}" stroke-width="26"/><polyline points="${branch.join(' ')}" fill="none" stroke="${t.red}" stroke-width="26" stroke-linejoin="round"/>`;
  for (const x of commits) s += c(x, main, 84, t.bg) + c(x, main, 66, t.hi) + c(x, main, 30, t.bg);
  for (const x of work) s += c(x, side, 84, t.bg) + c(x, side, 66, t.red) + c(x, side, 30, t.bg);
  return s;
}

// Socialzilla: a profile with friends behind it, and a like.
function socialzilla(t) {
  const person = (x, y, cx, cy, r) => Math.max(disc(x, y, cx, cy, r), // head, then shoulders
    (1 - Math.hypot((x - cx) / (r * 1.95), (y - cy - r * 3.55) / (r * 2.2))) * r * 1.95);
  let heart = '';
  for (let a = 0; a < Math.PI * 2; a += .08) heart += `${(1255 + 11.5 * 16 * Math.sin(a) ** 3).toFixed(1)},${(265 - 11.5 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))).toFixed(1)} `;
  return field(t, 40, (x, y) => {
    const me = person(x, y, 864, 400, 195), friend = Math.max(person(x, y, 370, 560, 130), person(x, y, 1358, 560, 130));
    if (me > 0) return [depth(me, 130), t.hi];
    if (me > -45) return;
    if (friend > 0) return [depth(friend, 90), t.lo];
  }) + `<polygon points="${heart}" fill="${t.red}" stroke="${t.bg}" stroke-width="44" stroke-linejoin="round" paint-order="stroke"/>`;
}

const covers = { nearpoint, passerby, 'call-assist': callAssist, 'discord-clone': discordClone, 'banascript-interpreter': banascriptInterpreter, chatrooms, microgit, socialzilla };
for (const [name, f] of Object.entries(covers)) for (const [k, t] of Object.entries(themes))
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${t.bg}"/>${f(t)}</svg>`)).png({ palette: true }).toFile(`${out}/${name}${k}.png`);
