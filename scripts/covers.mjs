// Renders the stills of src/covers.js into src/content/projects, one dark and one light PNG each.
//   node scripts/covers.mjs
import sharp from "sharp";
import { covers, themes, W, H } from "../src/covers.js";

const out = new URL("../src/content/projects", import.meta.url).pathname;

export const svg = (name, theme, p = 0) => {
  const t = themes[theme];
  let s = `<rect width="100%" height="100%" fill="${t.bg}"/>`;
  covers[name]({
    t,
    dot: (x, y, r, f) => { if (r > 1.2) s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${f}"/>`; },
    path: (d, { fill = "none", stroke = "none", width = 0 }) => { s += `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`; },
  }, p);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${s}</svg>`);
};

if (import.meta.main) for (const name in covers) for (const theme in themes)
  await sharp(svg(name, theme)).png({ palette: true }).toFile(`${out}/${name}${theme === "light" ? "-light" : ""}.png`);
