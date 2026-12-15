'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.55;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = m * p;
      a *= 0.55;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    vec2 p = (uv * 2.0 - 1.0);
    p.x *= uResolution.x / max(uResolution.y, 1.0);

    float t = uTime * 0.08;
    vec2 pointer = (uPointer / max(uResolution, vec2(1.0))) * 2.0 - 1.0;
    pointer.x *= uResolution.x / max(uResolution.y, 1.0);
    float pointerGlow = smoothstep(0.9, 0.0, distance(p, pointer)) * 0.18;

    float n1 = fbm(p * 1.25 + vec2(t * 0.4, -t * 0.2));
    float n2 = fbm(p * 2.2 - vec2(t * 0.25, t * 0.35) + n1 * 0.6);
    float n3 = fbm(p * 4.0 + vec2(n2, -n1) * 0.8 + t * 0.15);

    vec3 base = vec3(0.02, 0.04, 0.06);
    vec3 deep = vec3(0.04, 0.10, 0.10);
    vec3 sage = vec3(0.35, 0.72, 0.45);
    vec3 mint = vec3(0.62, 0.95, 0.72);
    vec3 amber = vec3(0.95, 0.72, 0.45);

    float nebula = smoothstep(0.25, 0.95, n1 * 0.7 + n2 * 0.45);
    float ribbons = smoothstep(0.55, 0.9, n3);
    vec3 color = mix(base, deep, uv.y * 0.9 + n1 * 0.2);
    color = mix(color, sage, nebula * 0.55);
    color += mint * ribbons * 0.22;
    color += amber * smoothstep(0.72, 1.0, n2) * 0.08;
    color += vec3(0.55, 0.95, 0.7) * pointerGlow;

    // subtle stars
    vec2 grid = floor(uv * vec2(180.0, 100.0));
    float star = hash(grid);
    float twinkle = 0.5 + 0.5 * sin(uTime * (1.5 + star * 4.0) + star * 20.0);
    float starMask = step(0.9975, star) * twinkle * 0.9;
    color += vec3(starMask);

    // vignette
    float vignette = smoothstep(1.3, 0.15, length(p * vec2(0.85, 1.0)));
    color *= vignette;

    // grain
    float grain = (hash(uv * uResolution + uTime) - 0.5) * 0.05;
    color += grain;

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

export default function WebGLBackdrop() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
    // Force WebGL2 context when available.
    const gl = renderer.getContext();
    if (!gl) return;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geometry = new THREE.PlaneGeometry(2, 2);
    const uniforms = {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uPointer: { value: new THREE.Vector2(window.innerWidth * 0.5, window.innerHeight * 0.35) },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let raf = 0;
    const start = performance.now();
    const targetPointer = uniforms.uPointer.value.clone();
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      uniforms.uResolution.value.set(w, h);
    };
    const onPointer = (event: PointerEvent) => {
      targetPointer.set(event.clientX, window.innerHeight - event.clientY);
    };

    const renderFrame = (now: number) => {
      uniforms.uTime.value = (now - start) / 1000;
      uniforms.uPointer.value.lerp(targetPointer, 0.04);
      renderer.render(scene, camera);
      if (!reduceMotion) raf = window.requestAnimationFrame(renderFrame);
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointer, { passive: true });
    if (reduceMotion) {
      renderFrame(start);
    } else {
      raf = window.requestAnimationFrame(renderFrame);
    }

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointer);
      window.cancelAnimationFrame(raf);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={containerRef} className="webgl-backdrop" aria-hidden="true" />;
}
