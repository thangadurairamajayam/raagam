// Generates the shared SVG mark and antialiased PWA icons without dependencies.
// Run again after changing the logo geometry or brand colours below.
//   node scripts/make-icons.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const OUT = new URL("../public/", import.meta.url);
mkdirSync(OUT, { recursive: true });

const BG = [20, 11, 24];        // --bg
const MARIGOLD = [242, 169, 59];
const ROSE = [236, 83, 130];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = c ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

// One geometry definition for the sidebar, favicon and installed app icons.
// The foreground fits within the central 80% maskable-icon safe circle.
const SHAPES = [
  { kind: "ring", cx: 40, cy: 59, r: 25, width: 7, colour: MARIGOLD },
  { kind: "ring", cx: 40, cy: 59, r: 15.5, width: 1.5, colour: [103, 68, 53] },
  { kind: "disc", cx: 40, cy: 59, r: 7.5, colour: ROSE },
  { kind: "disc", cx: 40, cy: 59, r: 2.3, colour: BG },
  { kind: "arc", cx: 40, cy: 59, r: 39, width: 5, start: -65, end: -15, colour: MARIGOLD },
  { kind: "arc", cx: 40, cy: 59, r: 49, width: 5, start: -65, end: -15, colour: ROSE },
].map(s => ({ ...s, cx: 50 + (s.cx - 50) * .95, cy: 50 + (s.cy - 50) * .95,
  r: s.r * .95, ...(s.width ? { width: s.width * .95 } : {}) }));
const radians = angle => angle * Math.PI / 180;
const point = (s, angle) => [s.cx + s.r * Math.cos(radians(angle)), s.cy + s.r * Math.sin(radians(angle))];
const hex = rgb => "#" + rgb.map(v => v.toString(16).padStart(2, "0")).join("");

function contains(s, x, y) {
  const d = Math.hypot(x - s.cx, y - s.cy);
  if (s.kind === "disc") return d <= s.r;
  if (s.kind === "ring") return Math.abs(d - s.r) <= s.width / 2;
  const angle = Math.atan2(y - s.cy, x - s.cx) * 180 / Math.PI;
  if (angle >= s.start && angle <= s.end) return Math.abs(d - s.r) <= s.width / 2;
  return [s.start, s.end].some(a => {
    const [px, py] = point(s, a);
    return Math.hypot(x - px, y - py) <= s.width / 2;
  });
}

function svg() {
  const elements = SHAPES.map(s => {
    const colour = hex(s.colour);
    if (s.kind === "disc") return `<circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" fill="${colour}"/>`;
    const stroke = `fill="none" stroke="${colour}" stroke-width="${s.width}"`;
    if (s.kind === "ring") return `<circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" ${stroke}/>`;
    const coordinates = a => point(s, a).map(v => v.toFixed(3)).join(" ");
    return `<path d="M ${coordinates(s.start)} A ${s.r} ${s.r} 0 0 1 ${coordinates(s.end)}" ${stroke} stroke-linecap="round"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${hex(BG)}"/>${elements.join("")}</svg>\n`;
}

function pixels(size) {
  const rows = [];
  const samples = 4;
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3); // Leading PNG filter byte 0.
    for (let x = 0; x < size; x++) {
      const rgb = [0, 0, 0];
      for (let sy = 0; sy < samples; sy++) for (let sx = 0; sx < samples; sx++) {
        const px = (x + (sx + .5) / samples) * 100 / size;
        const py = (y + (sy + .5) / samples) * 100 / size;
        let colour = BG;
        for (const shape of SHAPES) if (contains(shape, px, py)) colour = shape.colour;
        colour.forEach((v, i) => { rgb[i] += v; });
      }
      rgb.forEach((v, i) => { row[1 + x * 3 + i] = Math.round(v / (samples * samples)); });
    }
    rows.push(row);
  }
  return Buffer.concat(rows);
}

function png(size) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 2;   // truecolour
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(pixels(size), { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

for (const size of [180, 192, 512]) {
  const file = new URL(`icon-${size}.png`, OUT);
  writeFileSync(file, png(size));
  console.log("wrote", file.pathname.split("/").pop(), `${size}x${size}`);
}

writeFileSync(new URL("../src/assets/raagam-mark.svg", import.meta.url), svg());
console.log("wrote raagam-mark.svg");
