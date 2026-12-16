"use client";
// Globe.tsx: the scene
/**
 * The atlas: an endless plane of plates wrapped on a paper globe.
 * One plane, three draw calls (ground, shadows, plates); every position is computed in the vertex shader.
 */
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { S, emit, updateProgress, type Cell } from "./state";
export const PX = 1.22, PY = 1.47; // pitch of the plates, plane units (a plate is 1 x 1.25)
const NC = 18, NR = 12; // instances: columns x rows, wrapped endlessly
const CAM_Z = 12;
const FLY = 5 * PY, PAN = 9 * PX; // travel of the plane during the two pinned ranges
const PLANE = /* glsl */ `
uniform vec2 uOffset;   // where the plane has been dragged / scrolled to (plane units)
uniform float uKappa;   // curvature of the globe, 1 / radius
uniform vec4 uPointer;  // xy: the pointer on the plane, z: strength 0..1, w: radius
uniform float uDeal;    // 0..1 intro: plates are dealt from the apex outward
uniform vec3 uOpen;     // xy: cell of the opened plate, z: 0..1 (every other plate shrinks away)
const vec2 PITCH = vec2(1.22, 1.47);
const vec2 FIELD = vec2(18.0, 12.0);
// plane -> globe: azimuthal equidistant wrap around the apex (0, 0); n is the surface normal
vec3 globe(vec2 q, float lift, out vec3 n) {
  float r = max(length(q), 1e-5), a = r * uKappa;
  vec2 d = q / r;
  n = vec3(d * sin(a), cos(a));
  return vec3(d * sin(a), cos(a) - 1.0) / uKappa + n * lift;
}
// centre of this instance after wrapping, its endless cell (I, J) and its plate id (0..47)
vec2 tile(vec2 cell, out vec2 ij, out float id) {
  vec2 span = FIELD * PITCH;
  float ry = cell.y * PITCH.y - uOffset.y;
  float wy = floor(ry / span.y + 0.5);
  float J = cell.y - wy * FIELD.y;
  float rx = cell.x * PITCH.x + mod(J, 2.0) * 0.5 * PITCH.x - uOffset.x;   // odd rows are shifted half a pitch
  float wx = floor(rx / span.x + 0.5);
  float I = cell.x - wx * FIELD.x;
  ij = vec2(I, J);
  id = mod(I + 7.0 * J, 48.0);
  return vec2(rx - wx * span.x, ry - wy * span.y);
}
// x: scale, y: lift above the paper, z: swell under the pointer (0..1)
vec3 stance(vec2 c, vec2 ij) {
  vec2 d = c - uPointer.xy;
  float w = uPointer.z * exp(-dot(d, d) / (uPointer.w * uPointer.w));
  float t = clamp(uDeal * 2.6 - length(c) * 0.1, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  float keep = mix(1.0, step(abs(ij.x - uOpen.x) + abs(ij.y - uOpen.y), 0.5), uOpen.z);
  return vec3(t * keep * (1.0 + 0.07 * w), 0.012 + 0.42 * w + (1.0 - t) * 0.9, w);
}
`;
const PAPER = /* glsl */ `
uniform vec3 uDay; uniform vec3 uNight; uniform vec3 uRimDay; uniform vec3 uRimNight;
uniform vec3 uKey;      // key light direction (world)
uniform float uTheme;   // 0 day .. 1 night; the terminator sweeps across the globe
vec3 paper(vec3 n, vec3 v, out float night) {
  night = smoothstep(-0.4, 0.4, uTheme * 2.8 - 1.4 + n.x * 0.9);
  float lit = 0.8 + 0.2 * smoothstep(-0.3, 0.9, dot(n, uKey));
  vec3 col = mix(uDay, uNight, night) * lit;
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  return mix(col, mix(uRimDay, uRimNight, night), rim * 0.6);
}
`;
const GROUND_VERT = /* glsl */ `
${PLANE}
varying vec2 vQ; varying vec3 vN; varying vec3 vW;
void main() {
  vec3 n; vec3 p = globe(position.xy, 0.0, n);
  vec4 world = modelMatrix * vec4(p, 1.0);
  vQ = position.xy; vN = mat3(modelMatrix) * n; vW = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;
const GROUND_FRAG = /* glsl */ `
${PAPER}
uniform vec2 uOffset; uniform vec4 uPointer; uniform vec3 uInk;
varying vec2 vQ; varying vec3 vN; varying vec3 vW;
const vec2 PITCH = vec2(1.22, 1.47);
void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
  float night; vec3 col = paper(n, v, night);
  // crop marks at the corners of every cell: they travel with the plates
  vec2 c = vQ + uOffset;
  float J = floor(c.y / PITCH.y + 0.5);
  float lx = c.x - mod(J, 2.0) * 0.5 * PITCH.x;
  vec2 l = vec2(mod(lx + 0.5 * PITCH.x, PITCH.x) - 0.5 * PITCH.x, c.y - J * PITCH.y);
  vec2 e = 0.5 * PITCH - abs(l);
  float aa = fwidth(c.x) + fwidth(c.y);
  float mark = max((1.0 - smoothstep(0.003, 0.003 + aa, e.y)) * step(e.x, 0.05), (1.0 - smoothstep(0.003, 0.003 + aa, e.x)) * step(e.y, 0.05));
  col = mix(col, mix(uInk, uRimNight * 1.6, night), mark * 0.42 * smoothstep(0.1, 0.5, dot(n, v)));
  vec2 d = vQ - uPointer.xy;
  col += uPointer.z * 0.035 * exp(-dot(d, d) / (uPointer.w * uPointer.w * 1.6));
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.016;
  gl_FragColor = vec4(col, 1.0);
}`;
const SHADOW_VERT = /* glsl */ `
${PLANE}
attribute vec2 aCell;
varying vec2 vP; varying float vSwell; varying float vScale;
void main() {
  vec2 ij; float id; vec2 c = tile(aCell, ij, id);
  vec3 st = stance(c, ij);
  vec3 n; vec3 p = globe(c + position.xy * st.x + vec2(0.05, -0.07) * (1.0 + 7.0 * st.z), 0.005, n);
  vP = position.xy; vSwell = st.z; vScale = st.x;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
}`;
const SHADOW_FRAG = /* glsl */ `
uniform vec3 uInk; uniform float uTheme;
varying vec2 vP; varying float vSwell; varying float vScale;
void main() {
  vec2 d = abs(vP) - vec2(0.5, 0.625);
  float sd = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  float blur = 0.06 + 0.2 * vSwell;
  float a = (1.0 - smoothstep(-blur * 0.5, blur, sd)) * mix(0.34, 0.22, vSwell);
  gl_FragColor = vec4(uInk, a * (1.0 - 0.75 * uTheme) * step(0.02, vScale));
}`;
const TILE_VERT = /* glsl */ `
${PLANE}
attribute vec2 aCell;
varying vec2 vUv; varying float vId; varying vec3 vN; varying vec3 vW; varying float vSwell;
void main() {
  vec2 ij; float id; vec2 c = tile(aCell, ij, id);
  vec3 st = stance(c, ij);
  vec3 n; vec3 p = globe(c + position.xy * st.x, st.y, n);
  vec4 world = modelMatrix * vec4(p, 1.0);
  vUv = uv; vId = id; vN = mat3(modelMatrix) * n; vW = world.xyz; vSwell = st.z;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;
const TILE_FRAG = /* glsl */ `
${PAPER}
uniform sampler2D uAtlas;   // 8 x 6 plates
uniform vec3 uBack;         // raking light for the sheen
uniform vec2 uVel;          // velocity of the plane: chromatic split
uniform vec2 uFocus;        // x: project to keep, y: 0..1 dimming of the others
varying vec2 vUv; varying float vId; varying vec3 vN; varying vec3 vW; varying float vSwell;
vec3 plate(float id, vec2 st) {
  st = clamp(st, 0.006, 0.994);
  return texture2D(uAtlas, vec2(mod(id, 8.0) + st.x, 5.0 - floor(id / 8.0) + st.y) / vec2(8.0, 6.0)).rgb;
}
void main() {
  float id = floor(vId + 0.5);
  vec2 ca = uVel * 0.0011;
  vec3 col = vec3(plate(id, vUv + ca).r, plate(id, vUv).g, plate(id, vUv - ca).b);
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
  float night; vec3 pap = paper(n, v, night);
  col *= 0.85 + 0.19 * smoothstep(-0.3, 0.9, dot(n, uKey));
  col += pow(max(dot(reflect(-uBack, n), v), 0.0), 14.0) * 0.2 * (1.0 - 0.5 * night) + vSwell * 0.03;
  float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y) * 1.25);
  col *= 1.0 - 0.1 * (1.0 - smoothstep(0.0, 0.012, edge));
  col = mix(col, pap, uFocus.y * step(0.5, abs(floor(id / 3.0) - uFocus.x)) * 0.84);
  col = mix(col, pap, pow(1.0 - max(dot(n, v), 0.0), 2.5) * 0.7);
  gl_FragColor = vec4(col, 1.0);
}`;
type Pose = { rx: number; ry: number; x: number; y: number; z: number; k: number };
const rad = (deg: number) => (deg * Math.PI) / 180;
const mix = (a: Pose, b: Pose, t: number): Pose => ({ rx: a.rx + (b.rx - a.rx) * t, ry: a.ry + (b.ry - a.ry) * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, k: a.k + (b.k - a.k) * t });
const io = (t: number) => t * t * (3 - 2 * t);
/**
 * A globe of radius R seen so that it spans `alpha` degrees around its centre, with its limb (horizon) at `ndc`
 * of the screen: at the top of the globe ("top", ndc is y) or on its left ("left", ndc is x).
 * `gamma` is how far, in degrees toward the limb, the apex of the plane sits from the point under the camera.
 */
function limb(side: "top" | "left", R: number, alpha: number, ndc: number, gamma: number, th: number, aspect: number): Pose {
  const a = rad(alpha), dc = R / Math.sin(a);
  if (side === "top") {
    const beta = a - Math.atan(ndc * th), psi = beta + rad(gamma);
    return { rx: -psi, ry: 0, x: 0, y: -dc * Math.sin(beta) + R * Math.sin(psi), z: CAM_Z - dc * Math.cos(beta) + R * Math.cos(psi), k: 1 / R };
  }
  const beta = a + Math.atan(ndc * th * aspect), psi = beta + rad(gamma);
  return { rx: 0, ry: -psi, x: dc * Math.sin(beta) - R * Math.sin(psi), y: 0, z: CAM_Z - dc * Math.cos(beta) + R * Math.cos(psi), k: 1 / R };
}
function buildPoses(aspect: number) {
  const tall = aspect < 0.8, fov = tall ? 50 : 32, th = Math.tan(rad(fov / 2)), R = tall ? 21 : 15;
  const d = Math.max(3.5 / (2 * th), 2.7 / (2 * th * aspect)); // the wall shows at least 3.5 units of height and 2.7 of width
  const top = (ndc: number, r = R) => limb("top", r, 52, ndc, 25, th, aspect);
  return {
    fov, th,
    T0: top(-1.25, R * 0.8), // intro: just below the screen
    T: top(tall ? -0.1 : 0.12), // hero: the limb at 44 % of the height (55 % on a phone)
    W: { rx: -0.12, ry: 0, x: 0, y: 0, z: CAM_Z - d, k: tall ? 0.05 : 0.08 } as Pose, // the wall, seen from above
    I: tall ? top(-1.9) : limb("left", 14, 50, 0.14, 25, th, aspect), // index: the limb at 57 % of the width
    Iset: tall ? top(-1.9) : limb("left", 14, 50, 1.7, 25, th, aspect), // set: gone to the right
    // finale: the limb rises with the page, 45 % of a screen below the top of the contact section
    N: (rise: number) => top((tall ? -0.02 : 0.1) - 2 * (1 - rise)),
  };
}
const mod = (n: number, m: number) => ((n % m) + m) % m;
/** The plate at a point of the endless plane, or null between plates. */
export function cellAt(X: number, Y: number): (Cell & { id: number }) | null {
  const J = Math.round(Y / PY), bx = mod(J, 2) * 0.5 * PX, I = Math.round((X - bx) / PX);
  if (Math.abs(X - bx - I * PX) > 0.5 || Math.abs(Y - J * PY) > 0.625) return null;
  return { I, J, id: mod(I + 7 * J, 48) };
}
/** Slides the plane so that a plate sits exactly on the apex (the flight into a plate starts with this). */
export function centreOn(cell: Cell) {
  S.userT.x = cell.I * PX + mod(cell.J, 2) * 0.5 * PX - S.scroll.x; S.userT.y = cell.J * PY - S.scroll.y;
  S.fling.x = S.fling.y = 0; S.follow = 7;
}
/** Slides the plane so the middle plate of a project sits on the apex (used by the index). */
export function glideTo(project: number) {
  const want = project * 3 + 1, cx = S.user.x + S.scroll.x, cy = S.user.y + S.scroll.y, Jc = Math.round(cy / PY);
  let best = { X: cx, Y: cy }, bd = Infinity;
  for (let J = Jc - 24; J <= Jc + 24; J++) {
    const bx = mod(J, 2) * 0.5 * PX, base = mod(want - 7 * J, 48);
    const I = base + 48 * Math.round(((cx - bx) / PX - base) / 48);
    const X = I * PX + bx, Y = J * PY, dist = Math.hypot(X - cx, Y - cy);
    if (dist < bd) { bd = dist; best = { X, Y }; }
  }
  S.userT.x = best.X - S.scroll.x; S.userT.y = best.Y - S.scroll.y;
  S.fling.x = S.fling.y = 0; S.follow = 4.5;
}
function Atlas({ atlas, version }: { atlas: HTMLCanvasElement; version: number }) {
  const group = useRef<THREE.Group>(null!);
  const { gl, scene, camera, size } = useThree();
  const aspect = size.width / size.height;
  const poses = useMemo(() => buildPoses(aspect), [aspect]);
  const { U, ground, shadows, tiles, texture } = useMemo(() => {
    const texture = new THREE.CanvasTexture(atlas);
    texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    const v3 = (hex: string) => { const c = new THREE.Color(); c.setStyle(hex, THREE.NoColorSpace); return new THREE.Vector3(c.r, c.g, c.b); };
    const U = {
      uOffset: { value: new THREE.Vector2() }, uKappa: { value: 1 / 15 }, uPointer: { value: new THREE.Vector4(0, 0, 0, 1.7) }, uDeal: { value: 0 }, uOpen: { value: new THREE.Vector3() },
      uDay: { value: v3("#F4F0E8") }, uNight: { value: v3("#181613") }, uRimDay: { value: v3("#CDC6B6") }, uRimNight: { value: v3("#5E584D") }, uInk: { value: v3("#0E0D0B") },
      uKey: { value: new THREE.Vector3(-0.45, 0.75, 0.5).normalize() }, uBack: { value: new THREE.Vector3(-0.17, 0.78, -0.6).normalize() },
      uTheme: { value: 0 }, uAtlas: { value: texture }, uVel: { value: new THREE.Vector2() }, uFocus: { value: new THREE.Vector2(0, 0) },
    };
    const cells = new Float32Array(NC * NR * 2);
    for (let j = 0, n = 0; j < NR; j++) for (let i = 0; i < NC; i++) { cells[n++] = i - NC / 2; cells[n++] = j - NR / 2; }
    const instanced = (w: number, h: number, sx: number, sy: number) => {
      const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(w, h, sx, sy) as unknown as THREE.InstancedBufferGeometry);
      g.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 2));
      g.instanceCount = NC * NR;
      return g;
    };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(46, 46, 84, 84), new THREE.ShaderMaterial({ uniforms: U, vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG }));
    const shadows = new THREE.Mesh(instanced(1.6, 1.85, 1, 1), new THREE.ShaderMaterial({ uniforms: U, vertexShader: SHADOW_VERT, fragmentShader: SHADOW_FRAG, transparent: true, depthWrite: false }));
    const tiles = new THREE.Mesh(instanced(1, 1.25, 4, 5), new THREE.ShaderMaterial({ uniforms: U, vertexShader: TILE_VERT, fragmentShader: TILE_FRAG }));
    for (const m of [ground, shadows, tiles]) m.frustumCulled = false; // positions are computed in the shader
    return { U, ground, shadows, tiles, texture };
  }, [atlas, gl]);
  // the atlas is painted progressively: upload it again each time a batch of plates is finished
  useEffect(() => { texture.needsUpdate = true; }, [texture, version]);
  useEffect(() => () => {
    texture.dispose();
    for (const m of [ground, shadows, tiles]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
  }, [texture, ground, shadows, tiles]);
  const st = useRef({ inv: new THREE.Matrix4(), k: 1 / 15, ox: 0, oy: 0, px: 0, py: 0, first: true, vx: 0, vy: 0, bend: 0, parX: 0, parY: 0, swell: 0, focus: 0, hover: -1, centre: -1, cursor: "", frames: 0, cleared: false, rect: { left: 0, top: 0, width: 1, height: 1 } });
  const drag = useRef<null | { id: number; x: number; y: number; t0: number; t: number; moved: number; gx: number; gy: number; vx: number; vy: number }>(null);
  const tmp = useMemo(() => ({ o: new THREE.Vector3(), d: new THREE.Vector3() }), []);
  /** pointer (px) -> point of the plane under it (apex at 0, 0), or null when the ray misses the globe */
  const castAt = (px: number, py: number): [number, number] | null => {
    const s = st.current, r = s.rect, th = poses.th;
    const nx = ((px - r.left) / r.width) * 2 - 1, ny = 1 - ((py - r.top) / r.height) * 2;
    const o = tmp.o.set(0, 0, CAM_Z).applyMatrix4(s.inv), d = tmp.d.set(nx * th * (r.width / r.height), ny * th, -1).transformDirection(s.inv);
    const R = 1 / s.k, cz = o.z + R; // the globe is centred on (0, 0, -R)
    const b = o.x * d.x + o.y * d.y + cz * d.z, disc = b * b - (o.x * o.x + o.y * o.y + cz * cz - R * R);
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc);
    if (t < 0) return null;
    const hx = (o.x + d.x * t) / R, hy = (o.y + d.y * t) / R, hz = (cz + d.z * t) / R, len = Math.hypot(hx, hy);
    const arc = Math.acos(Math.min(1, Math.max(-1, hz))) * R;
    return len < 1e-6 ? [0, 0] : [(hx / len) * arc, (hy / len) * arc];
  };
  useEffect(() => {
    (camera as THREE.PerspectiveCamera).fov = poses.fov;
    camera.updateProjectionMatrix();
    st.current.frames = 0;
  }, [camera, poses]);
  useEffect(() => {
    const s = st.current;
    const isUi = (t: EventTarget | null) => t instanceof Element && !!t.closest("a,button,input,[data-ui]");
    const live = () => !S.paused && S.open === 0 && !(S.p.set >= 1 && S.p.rise <= 0);
    const down = (e: PointerEvent) => {
      if (!live() || isUi(e.target) || (e.pointerType === "mouse" && e.button !== 0)) return;
      const q = castAt(e.clientX, e.clientY);
      if (!q) return;
      const now = performance.now();
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: now, t: now, moved: 0, gx: q[0] + s.ox, gy: q[1] + s.oy, vx: 0, vy: 0 };
      S.fling.x = S.fling.y = 0;
      S.follow = 14;
      if (e.pointerType === "mouse") e.preventDefault();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") { S.mouse.x = e.clientX; S.mouse.y = e.clientY; S.mouse.has = !S.reduced; }
      const d = drag.current;
      if (!d || d.id !== e.pointerId || S.reduced) return;
      d.moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y);
      const q = castAt(e.clientX, e.clientY), now = performance.now(), dt = Math.max(8, now - d.t) / 1000;
      // keep the grabbed point of the plane under the pointer; off the globe, fall back to the screen delta
      let dx = q ? d.gx - q[0] - s.ox : -(e.clientX - d.x) * 0.006, dy = q ? d.gy - q[1] - s.oy : (e.clientY - d.y) * 0.012;
      // on touch, the vertical part of a swipe scrolls the page (touch-action: pan-y): only pan sideways
      if (e.pointerType === "touch") dy = 0;
      const len = Math.hypot(dx, dy);
      if (len > 1.6) { dx *= 1.6 / len; dy *= 1.6 / len; }
      const tx = S.user.x + dx, ty = S.user.y + dy;
      d.vx += ((tx - S.userT.x) / dt - d.vx) * 0.5; d.vy += ((ty - S.userT.y) / dt - d.vy) * 0.5;
      S.userT.x = tx; S.userT.y = ty;
      d.x = e.clientX; d.y = e.clientY; d.t = now;
    };
    const up = (e: PointerEvent) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      drag.current = null;
      S.follow = 12;
      if (d.moved < 7 && performance.now() - d.t0 < 600) {
        const q = castAt(e.clientX, e.clientY), cell = q && cellAt(q[0] + s.ox, q[1] + s.oy);
        S.userT.x = S.user.x; S.userT.y = S.user.y;
        if (cell) emit("pick", Math.floor(cell.id / 3), cell);
      } else if (performance.now() - d.t < 120) {
        const cl = (v: number) => Math.max(-22, Math.min(22, v));
        S.fling.x = cl(d.vx); S.fling.y = cl(d.vy);
      }
    };
    const cancel = () => { drag.current = null; };
    const leave = () => { S.mouse.has = false; };
    const listen = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", cancel]] as const;
    listen.forEach(([name, fn]) => window.addEventListener(name, fn as EventListener));
    document.documentElement.addEventListener("mouseleave", leave);
    return () => {
      listen.forEach(([name, fn]) => window.removeEventListener(name, fn as EventListener));
      document.documentElement.removeEventListener("mouseleave", leave);
      document.body.style.cursor = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poses]);
  useFrame((_, raw) => {
    if (typeof document !== "undefined" && document.hidden) return;
    const dt = Math.min(Math.max(raw, 1e-3), 0.1), s = st.current, P = S.p, g = group.current;
    updateProgress();
    const hidden = S.paused || (P.set >= 1 && P.rise <= 0);
    const r = gl.domElement.getBoundingClientRect();
    s.rect = { left: r.left, top: r.top, width: r.width || 1, height: r.height || 1 };
    // ---- the plane's offset: scroll + the user's drag and inertia + a drift that follows the pointer
    S.scroll.x = PAN * P.work;
    S.scroll.y = FLY * P.hero + 2.4 * P.index + 3 * P.rise - (1 - S.intro) * 5;
    if (!drag.current) {
      const f = Math.exp(-3.2 * dt);
      S.userT.x += S.fling.x * dt; S.userT.y += S.fling.y * dt;
      S.fling.x *= f; S.fling.y *= f;
    }
    const fol = 1 - Math.exp(-S.follow * dt);
    S.user.x += (S.userT.x - S.user.x) * fol; S.user.y += (S.userT.y - S.user.y) * fol;
    const mx = S.mouse.has ? ((S.mouse.x - s.rect.left) / s.rect.width) * 2 - 1 : 0, my = S.mouse.has ? 1 - ((S.mouse.y - s.rect.top) / s.rect.height) * 2 : 0;
    const pf = 1 - Math.exp(-4 * dt), calm = 1 - S.open;
    s.parX += (mx - s.parX) * pf; s.parY += (my - s.parY) * pf;
    const ox = S.user.x + S.scroll.x + s.parX * 0.9 * calm, oy = S.user.y + S.scroll.y + s.parY * 0.5 * calm;
    // ---- speed bends the plane like a lens
    if (s.first) { s.px = ox; s.py = oy; s.first = false; }
    const vf = 1 - Math.exp(-10 * dt);
    s.vx += ((ox - s.px) / dt - s.vx) * vf; s.vy += ((oy - s.py) / dt - s.vy) * vf;
    s.px = ox; s.py = oy;
    const speed = Math.hypot(s.vx, s.vy), want = Math.min(0.05, speed * 0.0045);
    s.bend += (want - s.bend) * (1 - Math.exp(-(want > s.bend ? 9 : 2.5) * dt));
    // ---- the pose: where the globe is seen from, by scroll range
    let pose = mix(poses.T0, poses.T, S.intro);
    if (P.toWall > 0) pose = mix(pose, poses.W, io(P.toWall));
    if (P.toIndex > 0) pose = mix(pose, poses.I, io(P.toIndex));
    if (P.set > 0) pose = mix(pose, poses.Iset, io(P.set));
    if (P.rise > 0) pose = poses.N(P.rise);
    if (S.open > 0) {
      // flight into a plate: it lands, flat and facing the camera, exactly on the rectangle of the project page
      const q = S.openRect, d = 1.25 / (2 * poses.th * (q.h / s.rect.height));
      const nx = ((q.x + q.w / 2) / s.rect.width) * 2 - 1, ny = 1 - ((q.y + q.h / 2) / s.rect.height) * 2;
      pose = mix(pose, { rx: 0, ry: 0, x: nx * d * poses.th * aspect, y: ny * d * poses.th, z: CAM_Z - d, k: 0.02 }, S.open);
    }
    s.k = pose.k + s.bend * calm;
    g.position.set(pose.x, pose.y, pose.z);
    g.rotation.set(pose.rx - s.parY * 0.012 * calm, pose.ry + s.parX * 0.02 * calm, 0);
    g.updateMatrixWorld();
    s.inv.copy(g.matrixWorld).invert();
    s.ox = ox; s.oy = oy;
    // ---- what the pointer is over
    const q = S.mouse.has && S.open === 0 && !hidden ? castAt(S.mouse.x, S.mouse.y) : null;
    let hover = -1;
    if (q) {
      U.uPointer.value.x = q[0]; U.uPointer.value.y = q[1];
      const cell = cellAt(q[0] + ox, q[1] + oy);
      if (cell) hover = Math.floor(cell.id / 3);
    }
    s.swell += ((q ? 1 : 0) - s.swell) * (1 - Math.exp(-6 * dt));
    U.uPointer.value.z = s.swell * calm;
    if (hover !== s.hover) { s.hover = hover; emit("hover", hover); }
    const cursor = drag.current ? "grabbing" : hover >= 0 ? "pointer" : q ? "grab" : "";
    if (cursor !== s.cursor) { s.cursor = cursor; document.body.style.cursor = cursor; }
    if (P.toWall > 0.5 && P.toIndex < 0.5) {
      const mid = castAt(s.rect.left + s.rect.width / 2, s.rect.top + s.rect.height / 2);
      const cell = mid && cellAt(mid[0] + ox, mid[1] + oy);
      if (cell && cell.id !== s.centre) { s.centre = cell.id; emit("centre", Math.floor(cell.id / 3), cell); }
    }
    // ---- uniforms
    const wx = 48 * PX, wy = 48 * PY; // the plates repeat every 48 cells: keep the numbers small
    U.uOffset.value.set(mod(ox, wx), mod(oy, wy));
    U.uKappa.value = s.k;
    U.uDeal.value = S.deal;
    U.uTheme.value = S.theme;
    const vl = Math.min(1, 14 / Math.max(speed, 1e-3));
    U.uVel.value.set(s.vx * vl, s.vy * vl);
    s.focus += ((S.focus >= 0 ? 1 : 0) - s.focus) * (1 - Math.exp(-8 * dt));
    if (S.focus >= 0) U.uFocus.value.x = S.focus;
    U.uFocus.value.y = s.focus;
    if (S.openCell) U.uOpen.value.set(S.openCell.I - 48 * Math.floor(ox / wx), S.openCell.J - 48 * Math.floor(oy / wy), Math.min(1, S.open * 1.8));
    else U.uOpen.value.z = 0;
    // ---- render only while the globe can be seen (reduced motion: a still frame)
    const still = S.reduced && s.frames > 3;
    if ((!hidden && !still) || (hidden && !s.cleared)) {
      gl.render(scene, camera);
      s.cleared = hidden;
      if (s.frames++ === 8) emit("ready"); // the intro starts once the first frames are out
    }
  }, 1);
  return <group ref={group}><primitive object={ground} /><primitive object={shadows} /><primitive object={tiles} /></group>;
}
export default function Globe({ atlas, version = 0 }: { atlas: HTMLCanvasElement; version?: number }) {
  const created = ({ gl }: { gl: THREE.WebGLRenderer }) => {
    gl.setClearColor(0x000000, 0);
  };
  return (
    <Canvas dpr={[1, 1.75]} flat gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} camera={{ fov: 32, position: [0, 0, CAM_Z], near: 0.1, far: 120 }} style={{ pointerEvents: "none" }} onCreated={created} aria-hidden="true">
      <Atlas atlas={atlas} version={version} />
    </Canvas>
  );
}
