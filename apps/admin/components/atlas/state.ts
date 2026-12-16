// state.ts: shared state, events, scroll ranges
/** One mutable object shared by the page (GSAP, DOM) and the scene (three.js), plus four events. */
export type Cell = { I: number; J: number };
export const S = {
  reduced: false,
  intro: 0, deal: 0, // intro, 0..1: the globe rises, the plates are dealt
  p: { hero: 0, toWall: 0, work: 0, toIndex: 0, index: 0, set: 0, rise: 0 }, // scroll ranges, 0..1
  theme: 0, // 0 day .. 1 night
  m: { heroEnd: 1, workTop: 2, workEnd: 3, indexTop: 4, practiceTop: 5, contactTop: 6, vh: 1 }, // page offsets, px
  mouse: { x: 0, y: 0, has: false }, // pointer in px; `has` once a mouse has moved
  user: { x: 0, y: 0 }, userT: { x: 0, y: 0 }, fling: { x: 0, y: 0 }, follow: 12, // the visitor's offset of the plane, its target, its inertia
  scroll: { x: 0, y: 0 }, // the scroll-driven offset of the plane, written by the scene
  focus: -1, // project highlighted from the index (-1: none)
  open: 0, openCell: null as Cell | null, openRect: { x: 0, y: 0, w: 1, h: 1 }, // flight into a plate: progress, cell, landing rectangle (px)
  paused: false, // true while the project page covers the canvas
};
type Events = { hover: (project: number) => void; centre: (project: number, cell: Cell) => void; pick: (project: number, cell: Cell) => void; ready: () => void };
const handlers: { [K in keyof Events]: Set<Events[K]> } = { hover: new Set(), centre: new Set(), pick: new Set(), ready: new Set() };
export const on = <K extends keyof Events>(name: K, fn: Events[K]) => (handlers[name].add(fn), () => void handlers[name].delete(fn));
export const emit = <K extends keyof Events>(name: K, ...args: Parameters<Events[K]>) => handlers[name].forEach((fn) => (fn as (...a: unknown[]) => void)(...args));
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Reads the page offsets the scroll ranges are built from. Call after layout and on every resize. */
export function measure() {
  const el = (id: string) => document.getElementById(id), vh = window.innerHeight;
  const top = (id: string) => (el(id) ? el(id)!.getBoundingClientRect().top + window.scrollY : 0);
  S.m = { heroEnd: Math.max(1, (el("top")?.offsetHeight ?? vh) - vh), workTop: top("work"), workEnd: top("work") + (el("work")?.offsetHeight ?? vh) - vh, indexTop: top("index"), practiceTop: top("practice"), contactTop: top("contact"), vh };
}
/** Scroll position -> the progress of every range, and the theme. Called every frame. */
export function updateProgress() {
  if (S.reduced) return;
  const y = window.scrollY, { heroEnd, workTop, workEnd, indexTop, practiceTop, contactTop, vh } = S.m, p = S.p;
  p.hero = clamp01(y / heroEnd); // pinned hero: the globe turns under the statement
  p.toWall = clamp01((y - heroEnd) / Math.max(1, workTop - heroEnd)); // orbit from the horizon to straight above
  p.work = clamp01((y - workTop) / Math.max(1, workEnd - workTop)); // pinned wall: it pans sideways
  p.toIndex = clamp01((y - workEnd) / (0.62 * vh)); // orbit to the side, day turns to night
  p.index = clamp01((y - (indexTop - vh)) / Math.max(1, practiceTop - indexTop + vh));
  p.set = clamp01((y - (practiceTop - 0.62 * vh)) / (0.55 * vh)); // the globe leaves to the right
  p.rise = clamp01((y - (contactTop - vh)) / vh); // and rises again with the last section
  const t = clamp01((p.toIndex - 0.05) / 0.55);
  S.theme = t * t * (3 - 2 * t);
}
