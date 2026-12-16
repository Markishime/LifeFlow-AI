/**
 * The plate painter: every plate of the atlas, of the project page and of every thumbnail is drawn here,
 * with the 2D canvas API, in a 100 x 125 unit space. No image is ever fetched.
 */
import { INK, PAPER, PLATE_NAMES, WORKFLOWS, pad, type Template, type Workflow } from "./data";

type Ctx = CanvasRenderingContext2D;
const F = { serif: "Georgia, serif", sans: "system-ui, sans-serif", mono: "ui-monospace, monospace" };

/** Gives the painter the real family names of the loaded faces (next/font: `font.style.fontFamily`). */
export function setFonts(fonts: Partial<typeof F>) {
  Object.assign(F, fonts);
}

/** Waits for the four faces the plates are typeset in. */
export async function loadFonts() {
  if (typeof document === "undefined" || !document.fonts) return;
  await Promise.all([
    document.fonts.load(`400 40px ${F.serif}`),
    document.fonts.load(`italic 400 40px ${F.serif}`),
    document.fonts.load(`400 20px ${F.sans}`),
    document.fonts.load(`500 20px ${F.mono}`),
  ]).catch(() => undefined);
}

// ---------------------------------------------------------------- colour
const hex = (c: string) => {
  const v = c.replace("#", "");
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
};
const toHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
/** f < 0 darkens toward black, f > 0 lightens toward white */
const shade = (c: string, f: number) => {
  const [r, g, b] = hex(c);
  return f < 0 ? toHex(r * (1 + f), g * (1 + f), b * (1 + f)) : toHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f);
};
const alpha = (c: string, a: number) => {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
};
const lum = (c: string) => {
  const [r, g, b] = hex(c);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};
/** plate ink on a light colour, paper on a dark one */
const on = (c: string) => (lum(c) > 0.5 ? INK : PAPER);

// ---------------------------------------------------------------- type
function font(ctx: Ctx, size: number, family: "serif" | "sans" | "mono", italic = false) {
  const weight = family === "mono" ? 500 : 400;
  ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${F[family]}`;
  const spacing = family === "mono" ? 0.08 : family === "serif" ? -0.02 : 0;
  if ("letterSpacing" in ctx) (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${(size * spacing).toFixed(3)}px`;
}
function text(ctx: Ctx, s: string, x: number, y: number, size: number, family: "serif" | "sans" | "mono", color: string, align: CanvasTextAlign = "left", italic = false) {
  font(ctx, size, family, italic);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(family === "mono" ? s.toUpperCase() : s, x, y);
}
const mono = (ctx: Ctx, s: string, x: number, y: number, color: string, align: CanvasTextAlign = "left", size = 2.3) => text(ctx, s, x, y, size, "mono", color, align);
/** the font size that gives that width */
function fitted(ctx: Ctx, s: string, width: number, family: "serif" | "mono", italic = false, max = 200) {
  font(ctx, 10, family, italic);
  const w = ctx.measureText(family === "mono" ? s.toUpperCase() : s).width || 1;
  return Math.min(max, (10 * width) / w);
}

// ---------------------------------------------------------------- shapes
function shadow(ctx: Ctx, blur = 5, ox = 2, oy = 3, a = 0.36) {
  ctx.shadowColor = `rgba(0,0,0,${a})`;
  ctx.shadowBlur = blur * (ctx.getTransform().a || 1);
  ctx.shadowOffsetX = ox * (ctx.getTransform().a || 1);
  ctx.shadowOffsetY = oy * (ctx.getTransform().a || 1);
}
function noShadow(ctx: Ctx) {
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
}
function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function round(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, color: string | CanvasGradient) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}
function disc(ctx: Ctx, x: number, y: number, r: number, color: string | CanvasGradient) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}
function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, w = 0.25) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
}
function vgrad(ctx: Ctx, c: string, top = 0.12, bottom = -0.14) {
  const g = ctx.createLinearGradient(0, 0, 0, 125);
  g.addColorStop(0, shade(c, top));
  g.addColorStop(1, shade(c, bottom));
  return g;
}
function dgrad(ctx: Ctx, c: string) {
  const g = ctx.createLinearGradient(0, 0, 100, 125);
  g.addColorStop(0, shade(c, 0.14));
  g.addColorStop(1, shade(c, -0.18));
  return g;
}
function barcode(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, seed: number) {
  const r = rng(seed);
  let cx = x;
  ctx.fillStyle = color;
  while (cx < x + w) {
    const bw = 0.25 + r() * 0.9;
    if (r() > 0.35) ctx.fillRect(cx, y, Math.min(bw, x + w - cx), h);
    cx += bw + 0.3 + r() * 0.5;
  }
}
function textLines(ctx: Ctx, x: number, y: number, w: number, rows: number, gap: number, color: string, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < rows; i++) rect(ctx, x, y + i * gap, w * (i === rows - 1 ? 0.55 : 0.75 + r() * 0.25), 0.7, color);
}
function rng(seed: number) {
  let a = seed * 2654435761 + 1013904223;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const words = (t: string) => t.split(" ");
const initial = (t: string) => words(t)[words(t).length - 1][0];
const initials = (t: string) => words(t).map((v) => v[0]).join("");
const amount = (i: number) => (1180 + ((i * 937) % 4700) + ((i * 53) % 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// ---------------------------------------------------------------- frame
function corners(ctx: Ctx, P: Workflow, color: string) {
  mono(ctx, `No. ${pad(P.n)}`, 6, 9, color);
  mono(ctx, P.cadence, 94, 9, color, "right");
}
function foot(ctx: Ctx, P: Workflow, color: string, y = 119) {
  mono(ctx, P.title, 6, y, color);
  mono(ctx, P.kind, 94, y, color, "right");
}

let grainTile: HTMLCanvasElement | null = null;
function grain() {
  if (grainTile) return grainTile;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const img = g.createImageData(128, 128), r = rng(7);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r() > 0.5 ? 255 : 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = Math.floor(r() * 0.07 * 255);
  }
  g.putImageData(img, 0, 0);
  grainTile = c;
  return c;
}

// ---------------------------------------------------------------- the eighteen templates
type Paint = (ctx: Ctx, P: Workflow, i: number) => void;

const T: Record<Template, Paint> = {
  bill(ctx, P, i) {
    const { k, p, s } = P.colors;
    rect(ctx, 0, 0, 100, 96, vgrad(ctx, s));
    rect(ctx, 0, 96, 100, 29, shade(s, -0.3));
    corners(ctx, P, on(s));
    ctx.save();
    ctx.translate(50, 56);
    ctx.rotate(-0.035);
    shadow(ctx, 6, 2, 3.5, 0.36);
    rect(ctx, -30, -40, 60, 82, PAPER);
    noShadow(ctx);
    rect(ctx, -30, -40, 60, 9, p);
    mono(ctx, "Statement of account", -26, -34.2, on(p), "left", 2);
    mono(ctx, `Acct ${pad(i * 7 + 3)}-${pad(i * 13 % 97)}`, -26, -24, alpha(INK, 0.6), "left", 1.9);
    textLines(ctx, -26, -19, 30, 3, 2.6, alpha(INK, 0.22), i);
    mono(ctx, "Amount due", -26, -2, alpha(INK, 0.7), "left", 2);
    text(ctx, amount(i), -26, 9, 10.5, "serif", INK);
    mono(ctx, "PHP", 26, 9, alpha(INK, 0.6), "right", 2);
    line(ctx, -26, 13, 26, 13, alpha(INK, 0.3));
    round(ctx, -26, 16.5, 25, 7, 3.5, k);
    mono(ctx, `Due ${12 + (i % 15)} ${MONTHS[i % 12].slice(0, 3)}`, -13.5, 21, on(k), "center", 1.9);
    textLines(ctx, -26, 28, 52, 2, 2.4, alpha(INK, 0.16), i + 4);
    barcode(ctx, -26, 34, 52, 4.5, INK, i + 11);
    ctx.restore();
    foot(ctx, P, on(shade(s, -0.3)));
  },
  wordmark(ctx, P) {
    const { k, p } = P.colors, ink = on(k), ws = words(P.title);
    rect(ctx, 0, 0, 100, 125, k);
    const longest = ws.reduce((a, b) => (b.length > a.length ? b : a));
    const size = fitted(ctx, longest, 78, "serif", false, 34);
    let y = 18 + size * 0.8;
    ws.forEach((wd, n) => {
      text(ctx, wd, 6, y, size, "serif", ink, "left", n === ws.length - 1);
      y += size * 0.9;
    });
    disc(ctx, 90, 11, 3, p);
    mono(ctx, `No. ${pad(P.n)}`, 6, 9, alpha(ink, 0.8));
    line(ctx, 6, 98, 94, 98, alpha(ink, 0.35));
    mono(ctx, P.kind, 6, 104, alpha(ink, 0.85));
    mono(ctx, P.area, 6, 109, alpha(ink, 0.6));
    mono(ctx, P.cadence, 94, 104, alpha(ink, 0.85), "right");
    mono(ctx, "Reviewed · on time", 94, 109, alpha(ink, 0.6), "right");
    mono(ctx, "LifeFlow — summary", 6, 119, alpha(ink, 0.6));
  },
  letter(ctx, P) {
    const { g, p } = P.colors, ink = on(g), L = initial(P.title);
    rect(ctx, 0, 0, 100, 125, g);
    const size = fitted(ctx, L, 92, "serif", true, 128);
    font(ctx, size, "serif", true);
    const m = ctx.measureText(L);
    const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    text(ctx, L, 50, 60 + h / 2 - m.actualBoundingBoxDescent, size, "serif", p, "center", true);
    corners(ctx, P, ink);
    text(ctx, P.title, 6, 112, 7.5, "serif", ink);
    mono(ctx, P.kind, 6, 119, alpha(ink, 0.75));
    mono(ctx, P.area, 94, 119, alpha(ink, 0.75), "right");
  },
  passbook(ctx, P, i) {
    const { g, p, s } = P.colors, ink = on(g);
    rect(ctx, 0, 0, 100, 125, vgrad(ctx, s));
    corners(ctx, P, on(s));
    const x = 24.5, y = 20;
    shadow(ctx, 7, 3, 4, 0.4);
    rect(ctx, x, y, 51, 80, g);
    noShadow(ctx);
    rect(ctx, x + 51, y + 1.2, 1.6, 77.6, shade(PAPER, -0.08));
    for (let n = 0; n < 6; n++) line(ctx, x + 51.3, y + 3 + n * 13, x + 52.4, y + 3 + n * 13, alpha(INK, 0.15), 0.2);
    const sp = ctx.createLinearGradient(x, 0, x + 6, 0);
    sp.addColorStop(0, shade(g, -0.35));
    sp.addColorStop(1, alpha(shade(g, -0.05), 0));
    rect(ctx, x, y, 6, 80, sp);
    const ws = words(P.title);
    const longest = ws.reduce((a, b) => (b.length > a.length ? b : a));
    const size = fitted(ctx, longest, 36, "serif", false, 12);
    ws.forEach((wd, n) => text(ctx, wd, x + 9, y + 14 + n * size * 0.95, size, "serif", ink, "left", n === ws.length - 1));
    disc(ctx, x + 43, y + 70, 2.6, p);
    mono(ctx, "Record", x + 9, y + 73, alpha(ink, 0.7), "left", 2);
    mono(ctx, `${2018 + (i % 8)}`, x + 9, y + 69, alpha(ink, 0.5), "left", 2);
    foot(ctx, P, on(s));
  },
  glow(ctx, P, i) {
    const { g, k, p, s } = P.colors;
    const base = shade(lum(g) < lum(k) ? g : k, -0.4);
    rect(ctx, 0, 0, 100, 125, base);
    ctx.globalCompositeOperation = "screen";
    const r = rng(i + 3);
    const glow = (x: number, y: number, rad: number, c: string, a: number) => {
      const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, alpha(c, a));
      gr.addColorStop(1, alpha(c, 0));
      rect(ctx, 0, 0, 100, 125, gr);
    };
    glow(30 + r() * 20, 40, 48, p, 0.75);
    glow(72, 70 + r() * 10, 40, s, 0.55);
    glow(50, 98, 34, PAPER, 0.28);
    glow(78, 22, 26, p, 0.4);
    for (let n = 0; n < 9; n++) disc(ctx, 10 + r() * 80, 12 + r() * 100, 3 + r() * 9, alpha(PAPER, 0.13));
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = alpha(PAPER, 0.55);
    ctx.lineWidth = 0.25;
    ctx.strokeRect(6, 6, 88, 113);
    text(ctx, "21:00", 10, 22, 13, "serif", PAPER, "left", true);
    mono(ctx, "Reminder · tonight", 10, 28, alpha(PAPER, 0.8));
    mono(ctx, `No. ${pad(P.n)} — ${P.title}`, 10, 114, alpha(PAPER, 0.85));
    mono(ctx, PLATE_NAMES.glow, 90, 114, alpha(PAPER, 0.6), "right");
  },
  calendar(ctx, P, i) {
    const { g, k, p, s } = P.colors;
    rect(ctx, 0, 0, 100, 125, g);
    corners(ctx, P, on(g));
    const x = 15, y = 19;
    shadow(ctx, 6, 2, 3.5, 0.36);
    rect(ctx, x, y, 70, 80, PAPER);
    noShadow(ctx);
    rect(ctx, x, y, 70, 17, s);
    disc(ctx, x + 18, y + 2.5, 1.6, shade(s, -0.4));
    disc(ctx, x + 52, y + 2.5, 1.6, shade(s, -0.4));
    const month = MONTHS[(i * 5) % 12];
    text(ctx, month, x + 5, y + 13, 9, "serif", on(s), "left", true);
    mono(ctx, `${2026 + (i % 2)}`, x + 65, y + 13, alpha(on(s), 0.8), "right", 2);
    const days = ["M", "T", "W", "T", "F", "S", "S"];
    days.forEach((d, n) => mono(ctx, d, x + 7 + n * 9.3, y + 24, alpha(INK, 0.5), "center", 1.9));
    const start = i % 7, due = 9 + ((i * 3) % 18);
    for (let d = 1; d <= 31; d++) {
      const c = (start + d - 1) % 7, r = Math.floor((start + d - 1) / 7);
      const cx = x + 7 + c * 9.3, cy = y + 32 + r * 9;
      if (d === due) {
        disc(ctx, cx, cy - 0.8, 3.9, p);
        mono(ctx, String(d), cx, cy, on(p), "center", 2.2);
      } else mono(ctx, String(d), cx, cy, alpha(INK, c > 4 ? 0.4 : 0.75), "center", 2.2);
    }
    line(ctx, x + 5, y + 74, x + 65, y + 74, alpha(INK, 0.2));
    mono(ctx, `Due — ${P.title}`, x + 5, y + 78, k === INK ? INK : shade(k, -0.2), "left", 1.9);
    foot(ctx, P, on(g));
  },
  rings(ctx, P, i) {
    const { g, p, s } = P.colors;
    rect(ctx, 0, 0, 100, 125, g);
    const mode = i % 4;
    const [cx, cy, R] = mode === 1 ? [50, 125, 74] : [50, 62, 43];
    const cols = [p, g, s, g, p, on(p)];
    [1, 0.8, 0.6, 0.42, 0.24, 0.09].forEach((f, n) => disc(ctx, cx, cy, R * f, cols[n]));
    if (mode === 3) {
      for (let n = 0; n < 18; n++) {
        const a = (n / 18) * Math.PI * 2;
        line(ctx, cx + Math.cos(a) * R * 0.12, cy + Math.sin(a) * R * 0.12, cx + Math.cos(a) * R, cy + Math.sin(a) * R, alpha(on(g), 0.55), 0.35);
      }
    }
    if (mode !== 1) {
      // a countdown: an arc of the days left
      ctx.beginPath();
      ctx.arc(cx, cy, R + 3.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (0.25 + (i % 5) * 0.12));
      ctx.strokeStyle = on(g);
      ctx.lineWidth = 0.6;
      ctx.stroke();
      mono(ctx, `${3 + (i % 9)} days left`, 94, 113, alpha(on(g), 0.8), "right");
    }
    corners(ctx, P, on(g));
    foot(ctx, P, mode === 1 ? on(p) : on(g));
  },
  phone(ctx, P, i) {
    const { g, k, p, s } = P.colors;
    rect(ctx, 0, 0, 100, 125, dgrad(ctx, g));
    corners(ctx, P, on(g));
    shadow(ctx, 7, 3, 4, 0.4);
    round(ctx, 27, 17, 46, 88, 7, INK);
    noShadow(ctx);
    const scr = ctx.createLinearGradient(0, 19, 0, 103);
    scr.addColorStop(0, shade(s === PAPER ? k : s, -0.35));
    scr.addColorStop(1, shade(k, -0.5));
    round(ctx, 29.2, 19.2, 41.6, 83.6, 5.4, scr);
    round(ctx, 44, 21.5, 12, 2.6, 1.3, INK);
    text(ctx, `0${7 + (i % 3)}:00`, 50, 39, 13, "serif", PAPER, "center");
    mono(ctx, "Monday", 50, 44, alpha(PAPER, 0.7), "center", 1.9);
    shadow(ctx, 3, 0, 1.5, 0.32);
    round(ctx, 31.5, 52, 37, 21, 3, alpha(PAPER, 0.96));
    noShadow(ctx);
    disc(ctx, 35.2, 56.2, 1.5, p);
    mono(ctx, "LifeFlow · now", 38, 57, alpha(INK, 0.6), "left", 1.7);
    const verb = P.steps[P.steps.length - 1];
    const size = fitted(ctx, P.title, 30, "serif", false, 5);
    text(ctx, P.title, 34, 64, size, "serif", INK);
    mono(ctx, verb, 34, 69.5, alpha(INK, 0.65), "left", 1.6);
    round(ctx, 31.5, 76, 37, 9, 3, alpha(PAPER, 0.16));
    mono(ctx, "Mark as done", 50, 81.5, PAPER, "center", 1.8);
    round(ctx, 43, 98.5, 14, 1, 0.5, alpha(PAPER, 0.6));
    foot(ctx, P, on(g));
  },
  ticket(ctx, P) {
    const { g, k, p } = P.colors;
    rect(ctx, 0, 0, 100, 125, g);
    corners(ctx, P, on(g));
    ctx.save();
    ctx.translate(50, 62);
    ctx.rotate(-0.14);
    const tk = new Path2D();
    tk.moveTo(-38, -22);
    tk.lineTo(14 - 2.6, -22);
    tk.arc(14, -22, 2.6, Math.PI, 0, true);
    tk.lineTo(38, -22);
    tk.lineTo(38, 22);
    tk.lineTo(14 + 2.6, 22);
    tk.arc(14, 22, 2.6, 0, Math.PI, true);
    tk.lineTo(-38, 22);
    tk.closePath();
    shadow(ctx, 6, 2, 3.5, 0.38);
    ctx.fillStyle = PAPER;
    ctx.fill(tk);
    noShadow(ctx);
    ctx.setLineDash([1, 1]);
    line(ctx, 14, -19, 14, 19, alpha(INK, 0.45), 0.3);
    ctx.setLineDash([]);
    rect(ctx, -38, -22, 3, 44, p);
    mono(ctx, "Now serving", -31, -14, alpha(INK, 0.7), "left", 2);
    const size = fitted(ctx, P.title, 40, "serif", false, 9);
    text(ctx, P.title, -31, -4, size, "serif", INK);
    mono(ctx, P.kind, -31, 2, alpha(INK, 0.6), "left", 1.8);
    barcode(ctx, -31, 9, 38, 6, INK, P.n);
    mono(ctx, "No.", 26, -10, alpha(INK, 0.6), "center", 1.9);
    text(ctx, pad(P.n), 26, 5, 17, "serif", k === INK || lum(k) < 0.5 ? k : INK, "center");
    mono(ctx, "Window 3", 26, 13, alpha(INK, 0.6), "center", 1.7);
    ctx.restore();
    foot(ctx, P, on(g));
  },
  stamp(ctx, P, i) {
    const { k, p } = P.colors;
    rect(ctx, 0, 0, 100, 125, PAPER);
    corners(ctx, P, INK);
    text(ctx, P.title, 8, 24, 8, "serif", INK);
    mono(ctx, P.kind, 8, 30, alpha(INK, 0.6));
    textLines(ctx, 8, 38, 84, 10, 4.2, alpha(INK, 0.13), i + 2);
    // a signature
    ctx.beginPath();
    ctx.moveTo(14, 94);
    ctx.bezierCurveTo(22, 82, 26, 102, 33, 90);
    ctx.bezierCurveTo(38, 84, 40, 98, 48, 92);
    ctx.strokeStyle = alpha(lum(k) < 0.5 ? k : INK, 0.85);
    ctx.lineWidth = 0.55;
    ctx.stroke();
    line(ctx, 10, 98, 50, 98, alpha(INK, 0.3));
    ctx.save();
    ctx.translate(66, 78);
    ctx.rotate(-0.26);
    ctx.globalAlpha = 0.88;
    ctx.globalCompositeOperation = "multiply";
    ctx.strokeStyle = p;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.arc(0, 0, 16.5, 0, Math.PI * 2); ctx.stroke();
    text(ctx, "Done", 0, 4, 12, "serif", p, "center", true);
    mono(ctx, "Received", 0, -8, p, "center", 2.2);
    mono(ctx, `${pad(1 + (i % 28))} · ${MONTHS[i % 12].slice(0, 3)}`, 0, 11, p, "center", 2);
    ctx.restore();
    foot(ctx, P, INK);
  },
  cards(ctx, P, i) {
    const { g, k, p, s } = P.colors;
    rect(ctx, 0, 0, 100, 125, dgrad(ctx, g));
    corners(ctx, P, on(g));
    const card = (x: number, y: number, rot: number, c: string, last: boolean) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      shadow(ctx, 5, 1.5, 3, 0.34);
      round(ctx, -25, -15, 50, 30, 1.8, c);
      noShadow(ctx);
      const ink = on(c);
      if (last) {
        text(ctx, initials(P.title), -21, 4, 14, "serif", ink, "left", true);
        mono(ctx, P.title, -21, 10.5, alpha(ink, 0.8), "left", 1.9);
        disc(ctx, 19, -9, 2.2, p);
      } else {
        rect(ctx, -21, -11, 9, 11, alpha(ink, 0.18));
        textLines(ctx, -9, -10, 28, 4, 3, alpha(ink, 0.3), i + x);
        mono(ctx, `${pad(i)}${pad(P.n * 3)} ${pad(i * 7 % 99)}`, -21, 10, alpha(ink, 0.7), "left", 1.9);
      }
      ctx.restore();
    };
    card(44, 40, -0.3, k, false);
    card(56, 62, 0.16, s, false);
    card(48, 85, -0.07, PAPER, true);
    foot(ctx, P, on(g));
  },
  receipt(ctx, P, i) {
    const { g, p } = P.colors;
    rect(ctx, 0, 0, 100, 125, g);
    corners(ctx, P, on(g));
    const x = 26, y = 13, w = 48, h = 92;
    const path = new Path2D();
    path.moveTo(x, y);
    path.lineTo(x + w, y);
    path.lineTo(x + w, y + h);
    for (let n = 0; n < 12; n++) {
      path.lineTo(x + w - (n + 0.5) * (w / 12), y + h - 2.4);
      path.lineTo(x + w - (n + 1) * (w / 12), y + h);
    }
    path.closePath();
    shadow(ctx, 5, 1.5, 3, 0.34);
    ctx.fillStyle = PAPER;
    ctx.fill(path);
    noShadow(ctx);
    mono(ctx, "Official receipt", 50, y + 8, INK, "center", 2.2);
    mono(ctx, `OR No. ${pad(P.n)}${pad(i * 17 % 100)}${pad(i * 29 % 100)}`, 50, y + 12.5, alpha(INK, 0.55), "center", 1.8);
    ctx.setLineDash([0.8, 0.8]);
    line(ctx, x + 4, y + 16, x + w - 4, y + 16, alpha(INK, 0.4), 0.25);
    const r = rng(i + 9);
    const items = ["Premium", "Service fee", "Period", "Penalty", "Adjustment"];
    items.forEach((it, n) => {
      const yy = y + 23 + n * 6;
      mono(ctx, it, x + 4, yy, alpha(INK, 0.75), "left", 1.9);
      mono(ctx, n === 3 ? "0.00" : (r() * 900 + 40).toFixed(2), x + w - 4, yy, alpha(INK, 0.75), "right", 1.9);
    });
    line(ctx, x + 4, y + 54, x + w - 4, y + 54, alpha(INK, 0.4), 0.25);
    ctx.setLineDash([]);
    mono(ctx, "Total", x + 4, y + 62, INK, "left", 2);
    text(ctx, amount(i + 3), x + w - 4, y + 63, 7, "serif", INK, "right");
    ctx.save();
    ctx.translate(50, y + 75);
    ctx.rotate(-0.12);
    ctx.strokeStyle = p;
    ctx.lineWidth = 0.7;
    ctx.strokeRect(-12, -5.5, 24, 9);
    mono(ctx, "Paid", 0, 1, p, "center", 3.4);
    ctx.restore();
    barcode(ctx, x + 6, y + 82, w - 12, 3.5, INK, i + 5);
    foot(ctx, P, on(g));
  },
  checklist(ctx, P, i) {
    const { p, s } = P.colors;
    rect(ctx, 0, 0, 100, 125, PAPER);
    mono(ctx, `No. ${pad(P.n)} — checklist`, 6, 9, INK);
    mono(ctx, P.cadence, 94, 9, INK, "right");
    const size = fitted(ctx, P.title, 80, "serif", false, 14);
    text(ctx, P.title, 6, 22 + size * 0.5, size, "serif", INK);
    const steps = [...P.steps, "Keep the proof"];
    const done = 1 + (i % 3);
    steps.forEach((st, n) => {
      const y = 46 + n * 15;
      line(ctx, 6, y - 6, 94, y - 6, alpha(INK, 0.18));
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.4;
      ctx.strokeRect(6, y - 2.4, 5.2, 5.2);
      if (n < done) {
        ctx.beginPath();
        ctx.moveTo(6.9, y + 0.2);
        ctx.lineTo(8.6, y + 2);
        ctx.lineTo(12.6, y - 3.4);
        ctx.strokeStyle = p;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      text(ctx, st, 16, y + 2.4, 6.2, "serif", n < done ? alpha(INK, 0.45) : INK, "left", n === done);
      mono(ctx, n < done ? "Done" : n === done ? "Next" : "Later", 94, y + 2, n === done ? p : alpha(INK, 0.55), "right", 1.9);
    });
    line(ctx, 6, 46 + steps.length * 15 - 6, 94, 46 + steps.length * 15 - 6, alpha(INK, 0.18));
    rect(ctx, 6, 106, 88, 1.2, alpha(INK, 0.1));
    rect(ctx, 6, 106, 88 * (done / steps.length), 1.2, s === PAPER ? p : s);
    mono(ctx, `${done} of ${steps.length} done`, 6, 112, alpha(INK, 0.7));
    foot(ctx, P, INK);
  },
  stripes(ctx, P, i) {
    const { g, k, p, s } = P.colors;
    rect(ctx, 0, 0, 100, 125, g);
    const widths = [3, 6, 2, 9, 4], gaps = [5, 3, 7, 4];
    const cols = [p, s, k];
    const bend = i % 2 === 1;
    let x = -2, n = 0;
    while (x < 104) {
      const w = widths[n % 5], c = cols[n % 3];
      ctx.fillStyle = c;
      if (bend) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + w, 0);
        ctx.lineTo(x + w, 30);
        ctx.quadraticCurveTo(x + w, 60, x + w + 22, 76);
        ctx.lineTo(x + w + 22, 125);
        ctx.lineTo(x + 22, 125);
        ctx.lineTo(x + 22, 76);
        ctx.quadraticCurveTo(x, 60, x, 30);
        ctx.closePath();
        ctx.fill();
      } else ctx.fillRect(x, 0, w, 125);
      x += w + gaps[n % 4];
      n++;
    }
    shadow(ctx, 4, 1, 2, 0.3);
    disc(ctx, 50, 52, 19, PAPER);
    noShadow(ctx);
    text(ctx, initial(P.title), 50, 61, 26, "serif", INK, "center", true);
    rect(ctx, 0, 1, 100, 13, PAPER);
    mono(ctx, `No. ${pad(P.n)}`, 6, 9, INK);
    mono(ctx, P.cadence, 94, 9, INK, "right");
    rect(ctx, 0, 112, 100, 13, PAPER);
    foot(ctx, P, INK);
  },
  envelope(ctx, P, i) {
    const { g, k, p, s } = P.colors;
    rect(ctx, 0, 0, 100, 125, vgrad(ctx, s));
    corners(ctx, P, on(s));
    const x = 12, y = 38, w = 76, h = 50;
    shadow(ctx, 6, 2, 3.5, 0.36);
    rect(ctx, x, y, w, h, g);
    noShadow(ctx);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w / 2, y + h * 0.52);
    ctx.lineTo(x + w, y);
    ctx.strokeStyle = alpha(shade(g, -0.4), 0.5);
    ctx.lineWidth = 0.3;
    ctx.stroke();
    // address window
    rect(ctx, x + 8, y + 26, 36, 15, shade(PAPER, -0.02));
    mono(ctx, "To:", x + 10, y + 30.5, alpha(INK, 0.6), "left", 1.7);
    text(ctx, P.title, x + 10, y + 35.5, fitted(ctx, P.title, 31, "serif", false, 5), "serif", INK);
    textLines(ctx, x + 10, y + 37.5, 26, 1, 2, alpha(INK, 0.25), i);
    // postage stamp
    const sx = x + w - 17, sy = y + 4;
    rect(ctx, sx, sy, 13, 16, PAPER);
    for (let n = 0; n <= 6; n++) {
      disc(ctx, sx + n * (13 / 6), sy, 0.55, g);
      disc(ctx, sx + n * (13 / 6), sy + 16, 0.55, g);
    }
    rect(ctx, sx + 1.5, sy + 1.5, 10, 13, p);
    text(ctx, initial(P.title), sx + 6.5, sy + 11, 9, "serif", on(p), "center", true);
    ctx.strokeStyle = alpha(lum(k) < 0.5 ? k : INK, 0.55);
    ctx.lineWidth = 0.3;
    ctx.beginPath(); ctx.arc(sx - 3, sy + 13, 6, 0, Math.PI * 2); ctx.stroke();
    for (let n = 0; n < 3; n++) {
      ctx.beginPath();
      ctx.moveTo(sx + 3, sy + 18 + n * 1.6);
      ctx.bezierCurveTo(sx + 7, sy + 16.5 + n * 1.6, sx + 10, sy + 19.5 + n * 1.6, sx + 15, sy + 18 + n * 1.6);
      ctx.stroke();
    }
    mono(ctx, "Priority · do not bend", x, y + h + 6, alpha(on(s), 0.75));
    foot(ctx, P, on(s));
  },
  halftone(ctx, P) {
    const { g, k } = P.colors;
    rect(ctx, 0, 0, 100, 125, g);
    const cols = 26, rows = 27, cw = 100 / cols, ch = 125 / rows;
    ctx.fillStyle = k;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c + 0.5 + (r % 2) * 0.5) * cw, y = (r + 0.5) * ch;
        const m = Math.max(1 - Math.hypot(x - 58, y - 46) / 50, 0.8 * (1 - Math.hypot(x - 28, y - 92) / 40));
        const rad = 0.62 * cw * Math.pow(Math.max(0.07, m), 1.25);
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    rect(ctx, 0, 0, 100, 13, g);
    corners(ctx, P, on(g));
    rect(ctx, 0, 100, 100, 25, k);
    text(ctx, P.title, 6, 112, fitted(ctx, P.title, 70, "serif", true, 9), "serif", on(k), "left", true);
    mono(ctx, P.kind, 6, 119, alpha(on(k), 0.75));
    mono(ctx, PLATE_NAMES.halftone, 94, 119, alpha(on(k), 0.75), "right");
  },
  idcard(ctx, P, i) {
    const { g, k, p, s } = P.colors;
    rect(ctx, 0, 0, 100, 125, dgrad(ctx, g));
    corners(ctx, P, on(g));
    ctx.save();
    ctx.translate(50, 62);
    ctx.rotate(0.05);
    shadow(ctx, 6, 2, 3.5, 0.38);
    round(ctx, -38, -25, 76, 50, 3, PAPER);
    noShadow(ctx);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-38, -25, 76, 50, 3);
    ctx.clip();
    rect(ctx, -38, -25, 76, 9, p);
    ctx.restore();
    mono(ctx, "Republic · identification", -34, -19.3, on(p), "left", 1.9);
    rect(ctx, -34, -12, 19, 24, s === PAPER ? shade(g, 0.3) : s);
    disc(ctx, -24.5, -3, 4.5, alpha(INK, 0.45));
    ctx.beginPath();
    ctx.ellipse(-24.5, 11, 8, 6.5, 0, Math.PI, 0);
    ctx.fillStyle = alpha(INK, 0.45);
    ctx.fill();
    mono(ctx, "Name", -11, -8.5, alpha(INK, 0.5), "left", 1.6);
    text(ctx, P.title, -11, -3, fitted(ctx, P.title, 44, "serif", false, 6.5), "serif", INK);
    mono(ctx, "Valid until", -11, 3.5, alpha(INK, 0.5), "left", 1.6);
    mono(ctx, `${pad(1 + (i % 28))} ${MONTHS[(i * 7) % 12].slice(0, 3)} ${2027 + (i % 4)}`, -11, 7.5, INK, "left", 2);
    round(ctx, 22, -12, 9, 7, 1.2, shade("#C9A64A", lum(k) > 0.5 ? 0 : -0.05));
    line(ctx, 26.5, -12, 26.5, -5, alpha(INK, 0.3), 0.2);
    mono(ctx, `<<${P.title.toUpperCase().replace(/[^A-Z]/g, "<").slice(0, 12)}<<<<${pad(P.n)}${pad(i)}<<`, -34, 20, alpha(INK, 0.55), "left", 1.8);
    ctx.restore();
    foot(ctx, P, on(g));
  },
  grid(ctx, P, i) {
    const { k, p, s } = P.colors;
    rect(ctx, 0, 0, 100, 125, PAPER);
    text(ctx, pad(P.n), 5, 42, 50, "serif", INK);
    const log = ["Read · 08:02", "Reviewed · 08:10", "Reminder sent · 07:00", "Delivered · 07:00", "Done · 18:24"];
    log.forEach((l, n) => mono(ctx, l, 94, 12 + n * 4.6, alpha(INK, n === log.length - 1 ? 1 : 0.65), "right", 2));
    const x = 6, y = 52;
    rect(ctx, x, y, 43, 43, p);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, 43, 43);
    ctx.clip();
    disc(ctx, x, y + 43, 43, alpha("#FFFFFF", 0.22));
    ctx.restore();
    rect(ctx, x + 47, y, 41, 20, lum(k) < 0.5 ? k : INK);
    mono(ctx, "Trace", x + 50, y + 5, PAPER, "left", 2);
    mono(ctx, `${5 + (i % 4)} events`, x + 50, y + 17, alpha(PAPER, 0.7), "left", 1.9);
    rect(ctx, x + 47, y + 23, 20, 20, s === PAPER ? shade(p, -0.3) : s);
    disc(ctx, x + 78, y + 33, 10, p);
    foot(ctx, P, INK);
  },
};

/**
 * Draws plate `plate` (0..2) of project `project` (0..15) at (x, y), `width` pixels wide (4:5).
 * `accent` replaces the accent slot of the palettes (the palettes are already resolved).
 */
export function drawPlate(ctx: Ctx, project: number, plate: number, x: number, y: number, width: number, accent?: string) {
  const P0 = WORKFLOWS[project], tpl = P0.plates[plate];
  const P = accent && accent !== "#F0421C" ? { ...P0, colors: Object.fromEntries(Object.entries(P0.colors).map(([key, v]) => [key, v === "#F0421C" ? accent : v])) as Workflow["colors"] } : P0;
  const sc = width / 100;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.beginPath();
  ctx.rect(0, 0, 100, 125);
  ctx.clip();
  ctx.lineCap = "butt";
  T[tpl](ctx, P, project * 3 + plate);
  noShadow(ctx);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.setLineDash([]);
  // a radial vignette
  const v = ctx.createRadialGradient(50, 62.5, 40, 50, 62.5, 92);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.13)");
  rect(ctx, 0, 0, 100, 125, v);
  ctx.restore();
  // a pixel grain, at device scale
  ctx.save();
  const m = ctx.getTransform();
  ctx.beginPath();
  ctx.rect(x, y, width, width * 1.25);
  ctx.clip();
  ctx.setTransform(1, 0, 0, 1, m.e, m.f);
  const pattern = ctx.createPattern(grain(), "repeat");
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(x * m.a, y * m.d, width * m.a, width * 1.25 * m.d);
  }
  ctx.restore();
}

/** Paints the 8 x 6 atlas: eight plates, then it yields, and continues. */
export async function paintAtlas(canvas: HTMLCanvasElement, cell: number, accent?: string, onBatch?: (done: number) => void) {
  canvas.width = cell * 8;
  canvas.height = Math.round(cell * 1.25) * 6;
  const ctx = canvas.getContext("2d")!;
  const ch = Math.round(cell * 1.25);
  for (let n = 0; n < 48; n++) {
    drawPlate(ctx, Math.floor(n / 3), n % 3, (n % 8) * cell, Math.floor(n / 8) * ch, cell, accent);
    if (n % 8 === 7) {
      onBatch?.(n + 1);
      await new Promise((r) => setTimeout(r, 0));
    }
  }
}

/** Paints one plate on its own canvas (project page, thumbnails, strips), `width` device pixels wide. */
export function paintPlate(canvas: HTMLCanvasElement, project: number, plate: number, width: number) {
  const w = Math.round(width);
  canvas.width = w;
  canvas.height = Math.round(w * 1.25);
  const ctx = canvas.getContext("2d")!;
  drawPlate(ctx, project, plate, 0, 0, w);
}
