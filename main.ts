// news-image-20261127 — "The World Today": one image summing up Friday 27 November 2026.
// Draws the whole image programmatically (own PNG encoder, own 5x7 bitmap font).
// Node 22, stdlib only, no network. Writes exactly one file: $MAKEFUN_OUTPUT_DIR/entry.png
// (default /output). No relative writes. Deterministic: two runs = byte-identical bytes.
// Design: CAND env var selects "A" (front page) or "B" (globe); default is the winner.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- PNG encoder
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(rgb: Uint8Array, w: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0; // filter none
    raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (1 + w * 3) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows of 5 bits, written as strings. Uppercase + digits + punctuation.
// Lowercase input is mapped to uppercase (all-caps newspaper style).
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
};
const BLANK = ["00000", "00000", "00000", "00000", "00000", "00000", "00000"];

// ---------------------------------------------------------------- canvas
type RGB = [number, number, number];
class Canvas {
  buf: Uint8Array;
  constructor() {
    this.buf = new Uint8Array(W * H * 3);
  }
  fill(c: RGB) {
    for (let i = 0; i < W * H; i++) {
      this.buf[i * 3] = c[0];
      this.buf[i * 3 + 1] = c[1];
      this.buf[i * 3 + 2] = c[2];
    }
  }
  px(x: number, y: number, c: RGB) {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
    const i = (yi * W + xi) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: RGB) {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(W, Math.round(x + w));
    const y1 = Math.min(H, Math.round(y + h));
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) {
        const i = (yy * W + xx) * 3;
        this.buf[i] = c[0];
        this.buf[i + 1] = c[1];
        this.buf[i + 2] = c[2];
      }
    }
  }
  frame(x: number, y: number, w: number, h: number, t: number, c: RGB) {
    this.rect(x, y, w, t, c);
    this.rect(x, y + h - t, w, t, c);
    this.rect(x, y, t, h, c);
    this.rect(x + w - t, y, t, h, c);
  }
  circle(cx: number, cy: number, r: number, c: RGB) {
    const r2 = r * r;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) this.px(x, y, c);
      }
    }
  }
  ring(cx: number, cy: number, r: number, t: number, c: RGB) {
    const r2o = r * r;
    const r2i = (r - t) * (r - t);
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 <= r2o && d2 >= r2i) this.px(x, y, c);
      }
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.px(x, y, c);
      }
    }
  }
  // ellipse outline drawn as plotted dots (for atom orbits)
  ellipseDots(cx: number, cy: number, rx: number, ry: number, rot: number, c: RGB, dot: number) {
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    for (let a = 0; a < Math.PI * 2; a += 0.02) {
      const ex = rx * Math.cos(a);
      const ey = ry * Math.sin(a);
      const x = cx + ex * cos - ey * sin;
      const y = cy + ex * sin + ey * cos;
      this.circle(x, y, dot, c);
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))) + 1;
    for (let i = 0; i <= steps; i++) {
      const x = x0 + (dx * i) / steps;
      const y = y0 + (dy * i) / steps;
      this.circle(x, y, t / 2, c);
    }
  }
  poly(points: [number, number][], c: RGB) {
    // scanline fill
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of points) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
      const xs: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const [x0, y0] = points[i];
        const [x1, y1] = points[(i + 1) % points.length];
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
          xs.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) this.px(x, y, c);
      }
    }
  }
  text(s: string, x: number, y: number, scale: number, c: RGB) {
    const up = s.toUpperCase();
    let cx = x;
    for (const ch of up) {
      const g = FONT[ch] ?? BLANK;
      for (let r = 0; r < 7; r++) {
        for (let col = 0; col < 5; col++) {
          if (g[r][col] === "1") this.rect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
      cx += 6 * scale;
    }
    return cx;
  }
  textW(s: string, scale: number): number {
    return s.toUpperCase().length * 6 * scale - scale;
  }
  center(s: string, y: number, scale: number, c: RGB, x0 = 0, x1 = W) {
    const w = this.textW(s, scale);
    this.text(s, x0 + (x1 - x0 - w) / 2, y, scale, c);
  }
  wrap(s: string, maxW: number, scale: number): string[] {
    const words = s.toUpperCase().split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const trial = cur ? cur + " " + w : w;
      if (this.textW(trial, scale) <= maxW) {
        cur = trial;
      } else {
        if (cur) lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }
  para(s: string, x: number, y: number, maxW: number, scale: number, c: RGB, lh?: number) {
    const lines = this.wrap(s, maxW, scale);
    const step = lh ?? 9 * scale;
    lines.forEach((ln, i) => this.text(ln, x, y + i * step, scale, c));
    return lines.length;
  }
}

// ---------------------------------------------------------------- palette
const INK: RGB = [17, 17, 17];
const PAPER: RGB = [247, 242, 231];
const RED: RGB = [178, 34, 34];
const GOLD: RGB = [196, 141, 30];
const NAVY: RGB = [14, 38, 63];
const NAVY2: RGB = [20, 52, 84];
const WHITE: RGB = [255, 255, 255];
const SKY: RGB = [120, 180, 220];
const GREEN: RGB = [46, 139, 87];
const ORANGE: RGB = [230, 126, 34];
const GREY: RGB = [90, 90, 90];

// ---------------------------------------------------------------- pictograms (drawn in a box: cx,cy = centre, s = size)
function picAtom(cv: Canvas, cx: number, cy: number, s: number, c: RGB, accent: RGB) {
  cv.ellipseDots(cx, cy, s * 0.48, s * 0.18, 0, c, 3);
  cv.ellipseDots(cx, cy, s * 0.48, s * 0.18, Math.PI / 3, c, 3);
  cv.ellipseDots(cx, cy, s * 0.48, s * 0.18, -Math.PI / 3, c, 3);
  cv.circle(cx, cy, s * 0.11, accent);
  cv.circle(cx + s * 0.48, cy, s * 0.045, c);
  cv.circle(cx - s * 0.24, cy - s * 0.28, s * 0.045, c);
  cv.circle(cx - s * 0.24, cy + s * 0.28, s * 0.045, c);
}
function picBallot(cv: Canvas, cx: number, cy: number, s: number, c: RGB, accent: RGB) {
  const w = s * 0.62;
  const h = s * 0.42;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2 + s * 0.12;
  cv.rect(x0, y0, w, h, c);
  cv.rect(x0 - s * 0.04, y0 + h, w + s * 0.08, s * 0.06, c);
  cv.rect(cx - w * 0.3, y0 - s * 0.3, w * 0.6, s * 0.3, PAPER);
  cv.frame(cx - w * 0.3, y0 - s * 0.3, w * 0.6, s * 0.3, 3, c);
  cv.line(cx - w * 0.22, y0 - s * 0.16, cx - w * 0.05, y0 - s * 0.05, 5, accent);
  cv.line(cx - w * 0.05, y0 - s * 0.05, cx + w * 0.24, y0 - s * 0.26, 5, accent);
}
function picShip(cv: Canvas, cx: number, cy: number, s: number, c: RGB, accent: RGB) {
  cv.poly(
    [
      [cx - s * 0.45, cy - s * 0.05],
      [cx + s * 0.45, cy - s * 0.05],
      [cx + s * 0.28, cy + s * 0.28],
      [cx - s * 0.28, cy + s * 0.28],
    ],
    c
  );
  cv.rect(cx - s * 0.1, cy - s * 0.38, s * 0.2, s * 0.33, c);
  cv.rect(cx - s * 0.16, cy - s * 0.28, s * 0.32, s * 0.08, accent);
  cv.line(cx - s * 0.55, cy + s * 0.38, cx + s * 0.55, cy + s * 0.38, 5, SKY);
  cv.line(cx - s * 0.4, cy + s * 0.48, cx + s * 0.4, cy + s * 0.48, 5, SKY);
}
function picChart(cv: Canvas, cx: number, cy: number, s: number, c: RGB, accent: RGB) {
  const bw = s * 0.2;
  const base = cy + s * 0.35;
  cv.rect(cx - s * 0.42, base - s * 0.25, bw, s * 0.25, c);
  cv.rect(cx - s * 0.1, base - s * 0.45, bw, s * 0.45, c);
  cv.rect(cx + s * 0.22, base - s * 0.68, bw, s * 0.68, accent);
  cv.line(cx - s * 0.42, base - s * 0.3, cx + s * 0.42, base - s * 0.72, 6, RED);
  cv.poly(
    [
      [cx + s * 0.42, base - s * 0.72],
      [cx + s * 0.2, base - s * 0.66],
      [cx + s * 0.36, base - s * 0.5],
    ],
    RED
  );
  cv.line(cx - s * 0.5, base, cx + s * 0.5, base, 4, c);
}
function picRook(cv: Canvas, cx: number, cy: number, s: number, c: RGB, _accent: RGB) {
  const w = s * 0.5;
  const x0 = cx - w / 2;
  const top = cy - s * 0.4;
  cv.rect(x0, top, w * 0.28, s * 0.16, c);
  cv.rect(cx - w * 0.14, top, w * 0.28, s * 0.16, c);
  cv.rect(x0 + w * 0.72, top, w * 0.28, s * 0.16, c);
  cv.rect(x0, top + s * 0.16, w, s * 0.1, c);
  cv.poly(
    [
      [x0 + w * 0.08, top + s * 0.26],
      [x0 + w * 0.92, top + s * 0.26],
      [x0 + w * 0.78, top + s * 0.66],
      [x0 + w * 0.22, top + s * 0.66],
    ],
    c
  );
  cv.rect(x0 - s * 0.05, top + s * 0.66, w + s * 0.1, s * 0.1, c);
}
function picRocket(cv: Canvas, cx: number, cy: number, s: number, c: RGB, accent: RGB) {
  cv.poly(
    [
      [cx, cy - s * 0.5],
      [cx + s * 0.16, cy - s * 0.18],
      [cx - s * 0.16, cy - s * 0.18],
    ],
    c
  );
  cv.rect(cx - s * 0.16, cy - s * 0.18, s * 0.32, s * 0.42, c);
  cv.poly(
    [
      [cx - s * 0.16, cy + s * 0.1],
      [cx - s * 0.38, cy + s * 0.34],
      [cx - s * 0.16, cy + s * 0.24],
    ],
    accent
  );
  cv.poly(
    [
      [cx + s * 0.16, cy + s * 0.1],
      [cx + s * 0.38, cy + s * 0.34],
      [cx + s * 0.16, cy + s * 0.24],
    ],
    accent
  );
  cv.circle(cx, cy - s * 0.02, s * 0.08, PAPER);
  cv.ring(cx, cy - s * 0.02, s * 0.08, 3, c);
  cv.poly(
    [
      [cx - s * 0.09, cy + s * 0.24],
      [cx + s * 0.09, cy + s * 0.24],
      [cx, cy + s * 0.5],
    ],
    ORANGE
  );
}

// ---------------------------------------------------------------- stories
interface Story {
  tag: string;
  head: string;
  body: string;
  pic: (cv: Canvas, cx: number, cy: number, s: number, c: RGB, a: RGB) => void;
}
const STORIES: Story[] = [
  {
    tag: "NORTH KOREA",
    head: "KIM ORDERS MORE TACTICAL NUKES",
    body: "KIM JONG UN INSPECTS NUCLEAR SITES AND CALLS FOR MORE TACTICAL NUKES.",
    pic: picAtom,
  },
  {
    tag: "NEW ZEALAND",
    head: "NEW ZEALAND DECIDES TODAY",
    body: "FINAL COUNT OUT TODAY: 400,000 SPECIAL VOTES SETTLE A KNIFE-EDGE PARLIAMENT.",
    pic: picBallot,
  },
  {
    tag: "EUROPE",
    head: "TANKER CAPSIZES OFF IBIZA",
    body: "DIESEL TANKER WITH UP TO 7,000 TONNES CAPSIZES NEAR IBIZA. ONE KILLED.",
    pic: picShip,
  },
  {
    tag: "UNITED STATES",
    head: "US GROWTH REVISED TO 4.3%",
    body: "US ECONOMY GREW 4.3% IN Q3. TRUMP DEMANDS A PROBE INTO 'FAKE' GDP FIGURES.",
    pic: picChart,
  },
  {
    tag: "SPORT",
    head: "MARATHON DRAW IN CHESS",
    body: "WORLD CHAMPIONSHIP GAME 3: GUKESH AND SINDAROV DRAW AFTER A MARATHON BATTLE.",
    pic: picRook,
  },
  {
    tag: "TECH",
    head: "SHARES FOR EVERY US CHILD",
    body: "ELON MUSK SAYS EVERY CHILD IN THE US WILL GET TWO SPACEX SHARES.",
    pic: picRocket,
  },
];

// ---------------------------------------------------------------- design A: front page
// Masthead + lead story panel + five full-width rows. Every block sizes its
// text from the wrapped line count, so nothing overlaps.
function designA(cv: Canvas) {
  cv.fill(PAPER);
  const M = 36;
  const CW = W - 2 * M; // 952
  // masthead
  cv.center("THE WORLD TODAY", 26, 8, INK);
  cv.rect(M, 96, CW, 6, RED);
  cv.center("FRIDAY 27 NOVEMBER 2026", 110, 5, RED);
  cv.center("SIX STORIES FROM AROUND THE WORLD - ONE DAY", 156, 3, GREY);
  cv.rect(M, 182, CW, 3, INK);
  // lead story (Kim): icon left, tag + headline (1 line) + body (2 lines)
  const lead = STORIES[0];
  const ly = 194;
  const lh = 130;
  cv.rect(M, ly, CW, lh, [255, 255, 255]);
  cv.frame(M, ly, CW, lh, 3, INK);
  lead.pic(cv, M + 72, ly + 65, 116, INK, RED);
  cv.text(lead.tag, M + 160, ly + 12, 3, RED);
  cv.text(lead.head, M + 160, ly + 40, 4, INK);
  cv.para(lead.body, M + 160, ly + 74, CW - 176, 3, INK);
  // five full-width rows
  const rh = 126;
  const gap = 12;
  let y = ly + lh + gap;
  for (let i = 1; i < STORIES.length; i++) {
    const st = STORIES[i];
    cv.rect(M, y, CW, rh, [255, 255, 255]);
    cv.frame(M, y, CW, rh, 3, INK);
    st.pic(cv, M + 62, y + 63, 88, INK, RED);
    cv.text(st.tag, M + 124, y + 10, 3, RED);
    cv.text(st.head, M + 124, y + 36, 4, INK);
    cv.para(st.body, M + 124, y + 68, CW - 140, 3, GREY);
    y += rh + gap;
  }
}

// ---------------------------------------------------------------- design B: globe
function designB(cv: Canvas) {
  cv.fill(NAVY);
  // deterministic stars
  let seed = 20261127;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W;
    const y = rnd() * 300;
    const r = 1 + rnd() * 2;
    cv.circle(x, y, r, [200, 220, 240]);
  }
  // globe (smaller, so six 92px rows fit below)
  const gx = 512;
  const gy = 168;
  const gr = 118;
  cv.circle(gx, gy, gr, SKY);
  cv.circle(gx, gy, gr, [52, 120, 170]);
  // continents (blobs)
  const land: [number, number, number, number][] = [
    [-46, -34, 42, 24],
    [22, -46, 50, 27],
    [50, 22, 37, 21],
    [-42, 42, 32, 19],
    [6, 50, 27, 16],
    [-6, -62, 21, 13],
  ];
  for (const [dx, dy, rx, ry] of land) {
    cv.ellipse(gx + dx, gy + dy, rx, ry, GREEN);
  }
  cv.ring(gx, gy, gr, 6, WHITE);
  cv.ring(gx, gy, gr - 12, 2, [255, 255, 255]);
  // title + date
  cv.center("THE WORLD TODAY", 316, 6, WHITE);
  cv.center("FRIDAY 27 NOVEMBER 2026", 372, 6, GOLD);
  cv.rect(112, 436, W - 224, 4, GOLD);
  // six rows, 88px each: tag + headline + body (2 lines max)
  let y = 458;
  const rh = 88;
  for (const st of STORIES) {
    cv.circle(92, y + 38, 30, NAVY2);
    cv.ring(92, y + 38, 30, 3, GOLD);
    st.pic(cv, 92, y + 38, 44, WHITE, GOLD);
    cv.text(st.tag, 140, y + 6, 3, GOLD);
    cv.text(st.head, 140, y + 30, 4, WHITE);
    cv.para(st.body, 140, y + 60, W - 140 - 40, 2, [205, 215, 228]);
    y += rh;
  }
}

// ---------------------------------------------------------------- main
function main() {
  const mode = (process.env.CAND ?? "A").toUpperCase();
  const cv = new Canvas();
  if (mode === "B") designB(cv);
  else designA(cv);
  const png = encodePNG(cv.buf, W, H);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "entry.png"), png);
}

main();
