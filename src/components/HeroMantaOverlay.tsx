import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { RefObject } from 'react';
import type { OceanTheme } from '../webgl/heroCanvas';
import {
  NUM_BONES,
  SPINE_SPAN,
  Y_HEAD,
  Y_TAIL_BASE,
  clamp,
  computeMobuliformStroke,
  createBishopFrame,
  curlNoise2D,
  damp,
  evaluateMobuliformFin,
  sampleCentripetalCatmullRom,
  sampleSpine,
  stepMantaSpine,
  stepSpring,
  transportBishopFrame,
  wrapAngle,
  type BishopFrame,
  type SpineBone,
  type SpringState,
  type Vec3,
} from './mantaKinematics';

interface HeroMantaOverlayProps {
  theme: OceanTheme;
  heroRef: RefObject<HTMLElement | null>;
}

interface MantaPalette {
  name: string;
  // Light mode (Shallows)
  lightCore: string;
  lightMid: string;
  lightEdge: string;
  lightRim: string;
  lightGlow: string;
  lightHighlight: string;
  // Dark mode (Abyss)
  darkCore: string;
  darkMid: string;
  darkEdge: string;
  darkRim: string;
  darkGlow: string;
  darkHighlight: string;
}

const MANTA_PALETTES: MantaPalette[] = [
  {
    name: 'ice-cyan',
    lightCore: '62, 144, 194',
    lightMid: '92, 182, 224',
    lightEdge: '142, 214, 245',
    lightRim: '14, 132, 202',
    lightGlow: '56, 189, 248',
    lightHighlight: '235, 252, 255',
    darkCore: '4, 18, 30',
    darkMid: '10, 38, 62',
    darkEdge: '34, 128, 182',
    darkRim: '176, 238, 255',
    darkGlow: '56, 189, 248',
    darkHighlight: '218, 247, 255',
  },
  {
    name: 'coral-red',
    lightCore: '198, 72, 68',
    lightMid: '226, 108, 96',
    lightEdge: '246, 162, 146',
    lightRim: '176, 48, 48',
    lightGlow: '244, 96, 86',
    lightHighlight: '255, 238, 234',
    darkCore: '42, 12, 16',
    darkMid: '92, 24, 30',
    darkEdge: '196, 72, 74',
    darkRim: '255, 178, 168',
    darkGlow: '248, 104, 92',
    darkHighlight: '255, 222, 214',
  },
  {
    name: 'amber-gold',
    lightCore: '194, 138, 32',
    lightMid: '224, 172, 58',
    lightEdge: '245, 208, 114',
    lightRim: '168, 108, 16',
    lightGlow: '245, 178, 46',
    lightHighlight: '255, 248, 224',
    darkCore: '38, 24, 6',
    darkMid: '84, 52, 14',
    darkEdge: '188, 126, 32',
    darkRim: '255, 220, 136',
    darkGlow: '250, 184, 56',
    darkHighlight: '255, 240, 196',
  },
  {
    name: 'seafoam-emerald',
    lightCore: '36, 152, 122',
    lightMid: '64, 186, 152',
    lightEdge: '124, 222, 194',
    lightRim: '18, 124, 96',
    lightGlow: '48, 204, 162',
    lightHighlight: '230, 255, 246',
    darkCore: '6, 28, 22',
    darkMid: '14, 64, 52',
    darkEdge: '36, 154, 122',
    darkRim: '146, 245, 214',
    darkGlow: '52, 211, 153',
    darkHighlight: '208, 252, 236',
  },
  {
    name: 'amethyst-violet',
    lightCore: '116, 86, 196',
    lightMid: '148, 118, 224',
    lightEdge: '190, 166, 246',
    lightRim: '92, 62, 172',
    lightGlow: '146, 112, 244',
    lightHighlight: '244, 238, 255',
    darkCore: '20, 12, 38',
    darkMid: '48, 28, 86',
    darkEdge: '124, 86, 208',
    darkRim: '208, 186, 255',
    darkGlow: '167, 139, 250',
    darkHighlight: '234, 222, 255',
  },
  {
    name: 'sakura-rose',
    lightCore: '196, 82, 138',
    lightMid: '226, 118, 172',
    lightEdge: '246, 172, 208',
    lightRim: '168, 52, 112',
    lightGlow: '238, 108, 168',
    lightHighlight: '255, 236, 246',
    darkCore: '38, 10, 26',
    darkMid: '84, 24, 58',
    darkEdge: '190, 74, 136',
    darkRim: '255, 186, 222',
    darkGlow: '244, 114, 182',
    darkHighlight: '255, 224, 240',
  },
];

function pickDistinctPalettes(count: number): MantaPalette[] {
  const pool = [...MANTA_PALETTES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, count);
}

interface MantaRay {
  x: number;
  y: number;
  z: number;
  heading: number;
  cruiseSpeed: number;
  baseRadius: number;
  flapSpeed: number;
  flapPhase: number;
  splineU: number;
  splineRate: number;
  waypoints: Vec3[];
  wanderAngle: number;
  depthTone: number;
  palette: MantaPalette;
  turnRate: number;
  speed: number;
  bank: number;
  pitch: number;
  depthScale: number;
  leftAmp: number;
  rightAmp: number;
  evadeIntensity: number;
  frame: BishopFrame;
  bankSpring: SpringState;
  pitchSpring: SpringState;
  depthSpring: SpringState;
  leftAmpSpring: SpringState;
  rightAmpSpring: SpringState;
  spine: SpineBone[];
}

interface DorsalSpot {
  x: number;
  y: number;
  ax: number;
  v: number;
  r: number;
  bright: number;
  isRing: boolean;
}

interface MicroSpeckle {
  x: number;
  y: number;
  ax: number;
  v: number;
  size: number;
  alpha: number;
}

// Tuned constants matching user-approved Prototype v5 settings (serene ocean pace)
const PULSE_PERIOD = 3.8;
const MOTION_TRAIL = 0.76;
const OCEAN_CURRENT = 0.3;
const REFRACTION_R = -32;
const REFRACTION_G = -30;
const REFRACTION_B = -28;

const MAP_W = 280;
const MAP_H = 250;
const FAR = 1e20;

function rayLeadY(ax: number): number {
  const snout = -0.15 * Math.exp(-Math.pow(ax / 0.125, 2));
  const neck = 0.032 * Math.exp(-Math.pow((ax - 0.165) / 0.055, 2));
  const sweep = -0.49 + 0.67 * Math.pow(ax, 1.04);
  return sweep + snout + neck;
}

function rayTrailY(ax: number): number {
  const base = 0.68 - 0.5 * Math.pow(ax, 0.72);
  const scallop = -0.135 * Math.sin(Math.pow(ax, 0.85) * Math.PI);
  const pelvicLobe = 0.055 * Math.exp(-Math.pow((ax - 0.13) / 0.075, 2));
  return base + scallop + pelvicLobe;
}

function distanceLine(
  f: Float64Array,
  d: Float64Array,
  v: Int32Array,
  z: Float64Array,
  n: number
) {
  let k = 0;
  v[0] = 0;
  z[0] = -FAR;
  z[1] = FAR;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = FAR;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
  }
}

function distanceGrid(grid: Float32Array, w: number, h: number) {
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
    distanceLine(f, d, v, z, h);
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = grid[y * w + x];
    distanceLine(f, d, v, z, w);
    for (let x = 0; x < w; x++) grid[y * w + x] = d[x];
  }
}

function blurLine(
  src: Float32Array,
  dst: Float32Array,
  offset: number,
  stride: number,
  n: number,
  r: number
) {
  const scale = 1 / (2 * r + 1);
  let sum = src[offset] * (r + 1);
  for (let i = 1; i <= r; i++) {
    sum += src[offset + Math.min(i, n - 1) * stride];
  }
  for (let i = 0; i < n; i++) {
    dst[offset + i * stride] = sum * scale;
    sum +=
      src[offset + Math.min(i + r + 1, n - 1) * stride] -
      src[offset + Math.max(i - r, 0) * stride];
  }
}

function blurGrid(grid: Float32Array, w: number, h: number, r: number) {
  const tmp = new Float32Array(w * h);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) blurLine(grid, tmp, y * w, 1, w, r);
    for (let x = 0; x < w; x++) blurLine(tmp, grid, x, w, h, r);
  }
}

function buildRayGlassAssets(): { mapUrl: string; maskUrl: string } | null {
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = MAP_W;
  maskCanvas.height = MAP_H;
  const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!mctx) return null;

  mctx.clearRect(0, 0, MAP_W, MAP_H);
  mctx.save();
  mctx.translate(MAP_W * 0.5, MAP_H * 0.5);
  const s = Math.min(MAP_W, MAP_H) * 0.45;
  mctx.fillStyle = '#ffffff';
  mctx.beginPath();
  const steps = 80;
  for (let i = 0; i <= steps; i++) {
    const x = -1 + (2 * i) / steps;
    const y = rayLeadY(Math.abs(x));
    if (i === 0) mctx.moveTo(x * s, y * s);
    else mctx.lineTo(x * s, y * s);
  }
  for (let i = steps; i >= 0; i--) {
    const x = -1 + (2 * i) / steps;
    const y = rayTrailY(Math.abs(x));
    mctx.lineTo(x * s, y * s);
  }
  mctx.closePath();
  mctx.fill();
  mctx.restore();

  const softMaskCanvas = document.createElement('canvas');
  softMaskCanvas.width = MAP_W;
  softMaskCanvas.height = MAP_H;
  const sctx = softMaskCanvas.getContext('2d');
  if (!sctx) return null;
  sctx.filter = 'blur(2.5px)';
  sctx.drawImage(maskCanvas, 0, 0);

  const pixels = mctx.getImageData(0, 0, MAP_W, MAP_H).data;
  const outside = new Float32Array(MAP_W * MAP_H);
  const inside = new Float32Array(MAP_W * MAP_H);
  for (let i = 0; i < MAP_W * MAP_H; i++) {
    const edge = 0.5 - pixels[i * 4 + 3] / 255;
    outside[i] = edge >= 0.5 ? FAR : Math.max(edge, 0) ** 2;
    inside[i] = edge <= -0.5 ? FAR : Math.min(edge, 0) ** 2;
  }
  distanceGrid(outside, MAP_W, MAP_H);
  distanceGrid(inside, MAP_W, MAP_H);

  const depth = new Float32Array(MAP_W * MAP_H);
  let maxDepth = 1;
  for (let i = 0; i < MAP_W * MAP_H; i++) {
    const val = Math.sqrt(inside[i]) - Math.sqrt(outside[i]);
    depth[i] = val;
    if (val > maxDepth) maxDepth = val;
  }

  const field = new Float32Array(MAP_W * MAP_H);
  for (let i = 0; i < MAP_W * MAP_H; i++) {
    field[i] = Math.pow(Math.max(0, depth[i]) / maxDepth, 0.55) * 30.0;
  }
  blurGrid(field, MAP_W, MAP_H, 5);

  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = MAP_W;
  mapCanvas.height = MAP_H;
  const dctx = mapCanvas.getContext('2d');
  if (!dctx) return null;
  const img = dctx.createImageData(MAP_W, MAP_H);
  const data = img.data;
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const i = y * MAP_W + x;
      const dx =
        field[i + (x < MAP_W - 1 ? 1 : 0)] - field[i - (x > 0 ? 1 : 0)];
      const dy =
        field[i + (y < MAP_H - 1 ? MAP_W : 0)] - field[i - (y > 0 ? MAP_W : 0)];
      data[i * 4] = Math.max(0, Math.min(255, Math.round(255 * (0.5 + dx * 0.24))));
      data[i * 4 + 1] = Math.max(
        0,
        Math.min(255, Math.round(255 * (0.5 + dy * 0.24)))
      );
      data[i * 4 + 2] = 128;
      data[i * 4 + 3] = 255;
    }
  }
  dctx.putImageData(img, 0, 0);

  return {
    mapUrl: mapCanvas.toDataURL('image/png'),
    maskUrl: softMaskCanvas.toDataURL('image/png'),
  };
}

function supportsSvgBackdropFilter(): boolean {
  if (typeof window === 'undefined') return false;
  const agent = navigator.userAgent;
  const webkit = /AppleWebKit/.test(agent) && !/Chrome|Chromium|Edg\//.test(agent);
  if (webkit || /Firefox\//.test(agent)) return false;
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
    if (CSS.supports('backdrop-filter', 'url(#manta-glass-probe)')) return true;
  }
  const probe = document.createElement('div');
  probe.style.backdropFilter = 'url(#manta-glass-probe)';
  return probe.style.backdropFilter !== '';
}

export default function HeroMantaOverlay({
  theme,
  heroRef,
}: HeroMantaOverlayProps) {
  const uniqueId = useId().replace(/:/g, '-');
  const filterId = `manta-glass-filter-${uniqueId}`;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasLayerRef = useRef<HTMLDivElement | null>(null);
  const glassLayerRef = useRef<HTMLDivElement | null>(null);
  const lensRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const feImageRef = useRef<SVGFEImageElement | null>(null);
  const themeRef = useRef<OceanTheme>(theme);
  themeRef.current = theme;

  const [glassEnabled, setGlassEnabled] = useState(false);
  const [maskUrl, setMaskUrl] = useState('');
  const [mapUrl, setMapUrl] = useState('');

  useEffect(() => {
    if (!supportsSvgBackdropFilter()) return;
    const assets = buildRayGlassAssets();
    if (!assets) return;
    setMaskUrl(assets.maskUrl);
    setMapUrl(assets.mapUrl);
    setGlassEnabled(true);
  }, []);

  useEffect(() => {
    if (glassEnabled && mapUrl && feImageRef.current) {
      feImageRef.current.setAttribute('href', mapUrl);
    }
  }, [glassEnabled, mapUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const heroEl = heroRef.current;
    if (!canvas || !heroEl) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const trailCanvas = document.createElement('canvas');
    const trailCtx = trailCanvas.getContext('2d');
    if (!trailCtx) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let W = heroEl.clientWidth || window.innerWidth;
    let H = heroEl.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let sizeMult = W < 768 ? 0.92 : 1.42;

    const resize = () => {
      const rect = heroEl.getBoundingClientRect();
      W = Math.max(1, Math.round(rect.width || window.innerWidth));
      H = Math.max(1, Math.round(rect.height || window.innerHeight));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      sizeMult = W < 768 ? 0.92 : W < 1100 ? 1.18 : 1.42;

      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      trailCanvas.width = Math.round(W * dpr);
      trailCanvas.height = Math.round(H * dpr);
      trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Deterministic PRNG for organic dorsal spots & fine starlight glints
    let seed = 55109;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const dorsalSpots: DorsalSpot[] = [];
    for (let i = 0; i < 58; i++) {
      const ax = 0.04 + Math.pow(rand(), 0.78) * 0.85;
      const yL = rayLeadY(ax);
      const yT = rayTrailY(ax);
      const v = 0.14 + rand() * 0.76;
      const y = yL + v * (yT - yL);
      const r = (0.008 + rand() * 0.015) * (1 - ax * 0.25);
      const bright = 0.45 + rand() * 0.55;
      const isRing = rand() > 0.65;
      dorsalSpots.push({ x: ax, y, ax, v, r, bright, isRing });
      if (ax > 0.07) {
        dorsalSpots.push({
          x: -ax + (rand() - 0.5) * 0.025,
          y: y + (rand() - 0.5) * 0.025,
          ax,
          v,
          r: r * (0.85 + rand() * 0.3),
          bright,
          isRing,
        });
      }
    }

    const microSpeckles: MicroSpeckle[] = [];
    for (let i = 0; i < 230; i++) {
      const x = (rand() * 2 - 1) * 0.96;
      const ax = Math.abs(x);
      const yL = rayLeadY(ax);
      const yT = rayTrailY(ax);
      const v = rand();
      const y = yL + v * (yT - yL);
      microSpeckles.push({
        x,
        y,
        ax,
        v,
        size: 0.7 + rand() * 1.15,
        alpha: 0.24 + rand() * 0.55,
      });
    }

    const createRay = (cfg: {
      x: number;
      y: number;
      heading: number;
      cruiseSpeed: number;
      baseRadius: number;
      flapSpeed: number;
      flapPhase: number;
      splineU: number;
      splineRate: number;
      waypoints: Vec3[];
      depthTone: number;
      palette: MantaPalette;
    }): MantaRay => {
      const spine: SpineBone[] = [];
      const backAngle = wrapAngle(cfg.heading + Math.PI);
      const dx = Math.cos(backAngle);
      const dy = Math.sin(backAngle);
      const seg = (cfg.baseRadius * sizeMult * 0.88 * SPINE_SPAN) / (NUM_BONES - 1);
      for (let i = 0; i < NUM_BONES; i++) {
        spine.push({
          x: cfg.x + dx * i * seg,
          y: cfg.y + dy * i * seg,
          z: 0,
          tx: Math.cos(cfg.heading),
          ty: Math.sin(cfg.heading),
          rx: -Math.sin(cfg.heading),
          ry: Math.cos(cfg.heading),
          angle: backAngle,
          angVel: 0,
        });
      }
      return {
        ...cfg,
        z: 0,
        wanderAngle: cfg.flapPhase,
        turnRate: 0,
        speed: cfg.cruiseSpeed,
        bank: 0,
        pitch: 0,
        depthScale: 1,
        leftAmp: 1,
        rightAmp: 1,
        evadeIntensity: 0,
        frame: createBishopFrame(cfg.heading),
        bankSpring: { value: 0, velocity: 0 },
        pitchSpring: { value: 0, velocity: 0 },
        depthSpring: { value: 0, velocity: 0 },
        leftAmpSpring: { value: 1, velocity: 0 },
        rightAmpSpring: { value: 1, velocity: 0 },
        spine,
      };
    };

    // Pick 3 distinct random colors once per session (new trio on page refresh)
    const sessionPalettes = pickDistinctPalettes(3);

    // 3 independent centripetal Catmull-Rom 3D patrol loops (x, y normalized + z swoop/dive depth)
    const rays: MantaRay[] = [
      createRay({
        x: W * 0.24,
        y: H * 0.52,
        heading: -0.35,
        cruiseSpeed: 46,
        baseRadius: 268,
        flapSpeed: 1.18,
        flapPhase: 0.2,
        splineU: 0.08,
        splineRate: 0.013,
        waypoints: [
          { x: 0.16, y: 0.56, z: 0.12 },
          { x: 0.34, y: 0.24, z: 0.36 },
          { x: 0.54, y: 0.42, z: -0.26 },
          { x: 0.42, y: 0.74, z: -0.34 },
          { x: 0.2, y: 0.78, z: 0.08 },
          { x: 0.14, y: 0.36, z: 0.28 },
        ],
        depthTone: 1.0,
        palette: sessionPalettes[0],
      }),
      createRay({
        x: W * 0.78,
        y: H * 0.24,
        heading: 2.62,
        cruiseSpeed: 40,
        baseRadius: 204,
        flapSpeed: 1.32,
        flapPhase: 2.9,
        splineU: 0.37,
        splineRate: 0.011,
        waypoints: [
          { x: 0.84, y: 0.2, z: 0.24 },
          { x: 0.62, y: 0.16, z: -0.28 },
          { x: 0.52, y: 0.34, z: -0.18 },
          { x: 0.74, y: 0.44, z: 0.32 },
          { x: 0.88, y: 0.34, z: 0.1 },
          { x: 0.78, y: 0.14, z: -0.14 },
        ],
        depthTone: 0.8,
        palette: sessionPalettes[1],
      }),
      createRay({
        x: W * 0.68,
        y: H * 0.79,
        heading: -2.42,
        cruiseSpeed: 36,
        baseRadius: 186,
        flapSpeed: 1.04,
        flapPhase: 4.8,
        splineU: 0.68,
        splineRate: 0.01,
        waypoints: [
          { x: 0.82, y: 0.82, z: -0.22 },
          { x: 0.58, y: 0.86, z: 0.26 },
          { x: 0.44, y: 0.66, z: 0.34 },
          { x: 0.66, y: 0.6, z: -0.3 },
          { x: 0.86, y: 0.68, z: -0.08 },
          { x: 0.72, y: 0.88, z: 0.16 },
        ],
        depthTone: 0.72,
        palette: sessionPalettes[2],
      }),
    ];

    const sampleCurrent = (x: number, y: number, t: number) => {
      const c = curlNoise2D(x * 0.0016, y * 0.0016, t);
      return {
        x: c.x * 26 * OCEAN_CURRENT,
        y: c.y * 26 * OCEAN_CURRENT,
      };
    };

    const projectSurface = (
      m: MantaRay,
      x: number,
      y: number,
      flap: number,
      scalePx: number
    ) =>
      evaluateMobuliformFin(
        m.spine,
        x,
        y,
        flap,
        m.leftAmp,
        m.rightAmp,
        m.bank,
        m.pitch,
        m.depthScale,
        scalePx
      );

    const pointer = {
      x: -9999,
      y: -9999,
      clientX: -9999,
      clientY: -9999,
      active: false,
    };
    let isInViewport = true;
    let isTabVisible = !document.hidden;
    let rafId = 0;
    let prevTheme: OceanTheme = themeRef.current;

    const updateSkeleton = (
      m: MantaRay,
      rayIndex: number,
      t: number,
      dt: number,
      scalePx: number
    ) => {
      const head = m.spine[0];
      const bodyCenter = m.spine[10];

      // 1. Advance centripetal Catmull-Rom 3D patrol target + slow organic drift
      m.splineU = (m.splineU + m.splineRate * dt) % 1;
      const splinePt = sampleCentripetalCatmullRom(m.waypoints, m.splineU);
      const driftX = Math.sin(t * 0.13 + rayIndex * 2.1) * W * 0.045;
      const driftY = Math.cos(t * 0.11 + rayIndex * 1.7) * H * 0.045;
      const targetX = splinePt.x * W + driftX;
      const targetY = splinePt.y * H + driftY;
      const targetDepthZ =
        splinePt.z + Math.sin(t * 0.34 + m.flapPhase) * 0.14;

      // 2. Spline seek + divergence-free curl-noise perturbation + Reynolds wander
      let desiredX = targetX - head.x;
      let desiredY = targetY - head.y;
      const dLen = Math.hypot(desiredX, desiredY) || 1;
      desiredX /= dLen;
      desiredY /= dLen;

      const curl = curlNoise2D(head.x * 0.0022 + rayIndex * 3.1, head.y * 0.0022, t * 0.85);
      m.wanderAngle += (curl.x - curl.y) * dt * 0.65;
      desiredX += curl.x * 0.34 + Math.cos(m.wanderAngle) * 0.14;
      desiredY += curl.y * 0.34 + Math.sin(m.wanderAngle) * 0.14;

      // 3. Smooth ray-to-ray separation so mantas never stack or follow in a train
      for (let j = 0; j < rays.length; j++) {
        if (j === rayIndex) continue;
        const other = rays[j];
        const otherCenter = other.spine[10];
        const sx = bodyCenter.x - otherCenter.x;
        const sy = bodyCenter.y - otherCenter.y;
        const sDist = Math.hypot(sx, sy);
        const sepRadius = (m.baseRadius + other.baseRadius) * sizeMult * 0.94;
        if (sDist < sepRadius && sDist > 1) {
          const sw = Math.pow((sepRadius - sDist) / sepRadius, 1.35);
          desiredX += (sx / sDist) * sw * 2.6;
          desiredY += (sy / sDist) * sw * 2.6;
        }
      }

      // 4. Responsive pointer evasion (checks both head and body center) -> banked escape surge
      let boost = 0;
      let evadeTarget = 0;
      if (pointer.active) {
        const dxHead = head.x - pointer.x;
        const dyHead = head.y - pointer.y;
        const dHead = Math.hypot(dxHead, dyHead);

        const dxBody = bodyCenter.x - pointer.x;
        const dyBody = bodyCenter.y - pointer.y;
        const dBody = Math.hypot(dxBody, dyBody);

        const useHead = dHead <= dBody;
        const dist = useHead ? dHead : dBody;
        const dx = useHead ? dxHead : dxBody;
        const dy = useHead ? dyHead : dyBody;

        const evadeRadius = Math.max(280, m.baseRadius * sizeMult * 0.96);
        if (dist < evadeRadius && dist > 1) {
          const w = Math.pow((evadeRadius - dist) / evadeRadius, 1.15);
          desiredX += (dx / dist) * w * 3.9;
          desiredY += (dy / dist) * w * 3.9;
          boost = w * 115;
          evadeTarget = w;
        }
      }
      m.evadeIntensity = damp(m.evadeIntensity, evadeTarget, 5.5, dt);

      // Soft viewport containment
      const padX = W * 0.1;
      const padY = H * 0.1;
      if (head.x < padX) desiredX += ((padX - head.x) / padX) * 1.9;
      if (head.x > W - padX) desiredX -= ((head.x - (W - padX)) / padX) * 1.9;
      if (head.y < padY) desiredY += ((padY - head.y) / padY) * 1.9;
      if (head.y > H - padY) desiredY -= ((head.y - (H - padY)) / padY) * 1.9;

      // 5. Smooth heading & curvature-driven banked turn
      const targetHeading = Math.atan2(desiredY, desiredX);
      const angleErr = wrapAngle(targetHeading - m.heading);

      const maxTurn = 0.68 + m.evadeIntensity * 1.45;
      const turnGain = 1.15 + m.evadeIntensity * 1.35;
      const desiredTurnRate = clamp(angleErr * turnGain, -maxTurn, maxTurn);
      m.turnRate = damp(m.turnRate, desiredTurnRate, 2.6 + m.evadeIntensity * 3.4, dt);
      m.heading = wrapAngle(m.heading + m.turnRate * dt);

      // 6. Mobuliform propulsion & water drag
      const { flap, jetPulse } = computeMobuliformStroke(
        t,
        PULSE_PERIOD,
        m.flapSpeed,
        m.flapPhase
      );
      const flapBoost = 1 + m.evadeIntensity * 0.65;
      const jetAccel =
        m.cruiseSpeed * 1.52 * (0.36 + 1.18 * jetPulse * flapBoost) +
        boost * 2.15;
      const waterDrag = 1.32;
      m.speed = m.speed * Math.exp(-waterDrag * dt) + jetAccel * dt;
      m.speed = clamp(
        m.cruiseSpeed * 0.48,
        m.cruiseSpeed * 2.35 + boost,
        m.speed
      );

      // 7. 3D swoop/dive depth, pitch, curvature-driven bank, and Bishop parallel-transport frame
      const prevZ = m.z;
      m.z = stepSpring(m.depthSpring, targetDepthZ - m.evadeIntensity * 0.22, 1.35, 0.92, dt);
      const dzDt = (m.z - prevZ) / Math.max(0.001, dt);
      m.depthScale = 1 + m.z * 0.19; // gentle 3D perspective size shift during swoop/dive

      const targetPitch = clamp(dzDt * 0.55, -0.34, 0.34);
      m.pitch = stepSpring(m.pitchSpring, targetPitch, 2.8, 0.92, dt);

      // Curvature kappa = |turnRate| / speed -> theta_bank = clamp(atan(k_b * v^2 * kappa), -max, max)
      const speedNorm = m.speed / Math.max(1, m.cruiseSpeed);
      const bankSigned = Math.atan(0.42 * speedNorm * m.turnRate);
      const targetBank = clamp(bankSigned, -0.36, 0.36);
      m.bank = stepSpring(m.bankSpring, targetBank, 3.2, 0.88, dt);

      m.frame = transportBishopFrame(
        m.frame,
        Math.cos(m.heading) * Math.cos(m.pitch),
        Math.sin(m.heading) * Math.cos(m.pitch),
        Math.sin(m.pitch),
        dt
      );

      // 8. Fish et al. (2018 JEB) differential outboard vs inboard wing amplitude during turns
      const turnNorm = clamp(m.turnRate / 0.85, -1, 1);
      // Turning right (+turnRate) => left wing is outboard (sweeps deeper up to ~1.58x)
      const targetLeftAmp = clamp(
        1.0 + turnNorm * 0.52 + m.evadeIntensity * 0.25,
        0.72,
        1.68
      );
      const targetRightAmp = clamp(
        1.0 - turnNorm * 0.52 + m.evadeIntensity * 0.25,
        0.72,
        1.68
      );
      m.leftAmp = stepSpring(m.leftAmpSpring, targetLeftAmp, 4.4, 0.9, dt);
      m.rightAmp = stepSpring(m.rightAmpSpring, targetRightAmp, 4.4, 0.9, dt);

      // 9. Advance head in world space + solve second-order spring-damper spine & whip tail
      const curHead = sampleCurrent(head.x, head.y, t);
      const nextHeadX = head.x + (Math.cos(m.heading) * m.speed + curHead.x) * dt;
      const nextHeadY = head.y + (Math.sin(m.heading) * m.speed + curHead.y) * dt;

      stepMantaSpine(
        m.spine,
        nextHeadX,
        nextHeadY,
        m.z,
        m.heading,
        flap,
        scalePx * m.depthScale,
        (sx, sy) => sampleCurrent(sx, sy, t),
        dt
      );
    };

    const drawRay = (
      m: MantaRay,
      t: number,
      scalePx: number,
      isDark: boolean
    ) => {
      const { flap } = computeMobuliformStroke(
        t,
        PULSE_PERIOD,
        m.flapSpeed,
        m.flapPhase
      );
      const pal = m.palette;
      const coreRgb = isDark ? pal.darkCore : pal.lightCore;
      const midRgb = isDark ? pal.darkMid : pal.lightMid;
      const edgeRgb = isDark ? pal.darkEdge : pal.lightEdge;
      const rimRgb = isDark ? pal.darkRim : pal.lightRim;
      const glowRgb = isDark ? pal.darkGlow : pal.lightGlow;
      const hiRgb = isDark ? pal.darkHighlight : pal.lightHighlight;

      // All-in fidelity contour sampling for silky banked wing curves
      const STEPS = 72;

      const leadPts = [];
      const trailPts = [];
      for (let i = 0; i <= STEPS; i++) {
        const x = -1 + (2 * i) / STEPS;
        const ax = Math.abs(x);
        leadPts.push(projectSurface(m, x, rayLeadY(ax), flap, scalePx));
        trailPts.push(projectSurface(m, x, rayTrailY(ax), flap, scalePx));
      }

      const centerP = projectSurface(m, 0, 0.05, flap, scalePx);
      const leftTip = leadPts[0];
      const rightTip = leadPts[STEPS];

      // 1. Segmented Whip Tail
      const tailStartBone =
        Math.floor(((Y_TAIL_BASE - Y_HEAD) / SPINE_SPAN) * (NUM_BONES - 1)) - 1;
      ctx.save();
      for (let i = tailStartBone; i < NUM_BONES - 1; i++) {
        const frac = (i - tailStartBone) / (NUM_BONES - 1 - tailStartBone);
        const b0 = m.spine[i];
        const b1 = m.spine[i + 1];
        ctx.beginPath();
        ctx.moveTo(b0.x, b0.y);
        ctx.lineTo(b1.x, b1.y);
        ctx.lineWidth = Math.max(0.8, (1 - frac) * 3.8 * sizeMult * 0.72);
        ctx.lineCap = 'round';
        const tailAlpha =
          (1 - frac * 0.78) * (isDark ? 0.68 : 0.48) * m.depthTone;
        ctx.strokeStyle = `rgba(${rimRgb}, ${tailAlpha.toFixed(3)})`;
        ctx.stroke();
      }
      for (let i = tailStartBone + 1; i < NUM_BONES - 1; i++) {
        const before = m.spine[i - 1];
        const after = m.spine[i + 1];
        const bone = m.spine[i];
        const dx = after.x - before.x;
        const dy = after.y - before.y;
        const len = Math.hypot(dx, dy) || 1;
        const frac = (i - tailStartBone) / (NUM_BONES - 1 - tailStartBone);
        const half = Math.max(0.35, (1 - frac) * 1.65 * sizeMult);
        ctx.beginPath();
        ctx.moveTo(bone.x - (dy / len) * half, bone.y + (dx / len) * half);
        ctx.lineTo(bone.x + (dy / len) * half, bone.y - (dx / len) * half);
        ctx.strokeStyle = `rgba(${hiRgb}, ${(0.34 * (1 - frac * 0.65) * m.depthTone).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.55, 0.9 * (1 - frac * 0.45));
        ctx.stroke();
      }
      ctx.restore();

      // 2. Translucent Shaded Silhouette
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= STEPS; i++) {
        const p = leadPts[i];
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      for (let i = STEPS; i >= 0; i--) {
        const p = trailPts[i];
        ctx.lineTo(p.sx, p.sy);
      }
      ctx.closePath();

      const grad = ctx.createRadialGradient(
        centerP.sx,
        centerP.sy,
        scalePx * 0.06,
        centerP.sx,
        centerP.sy,
        scalePx * 1.05
      );
      if (isDark) {
        grad.addColorStop(0, `rgba(${coreRgb}, ${(0.42 * m.depthTone).toFixed(3)})`);
        grad.addColorStop(0.58, `rgba(${midRgb}, ${(0.36 * m.depthTone).toFixed(3)})`);
        grad.addColorStop(0.88, `rgba(${edgeRgb}, ${(0.32 * m.depthTone).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rimRgb}, ${(0.48 * m.depthTone).toFixed(3)})`);
      } else {
        grad.addColorStop(0, `rgba(${coreRgb}, ${(0.23 * m.depthTone).toFixed(3)})`);
        grad.addColorStop(0.6, `rgba(${midRgb}, ${(0.2 * m.depthTone).toFixed(3)})`);
        grad.addColorStop(0.9, `rgba(${edgeRgb}, ${(0.2 * m.depthTone).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${hiRgb}, ${(0.48 * m.depthTone).toFixed(3)})`);
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.clip();

      // 3D wing-fold sheen
      const sheenGrad = ctx.createLinearGradient(
        leftTip.sx,
        leftTip.sy,
        rightTip.sx,
        rightTip.sy
      );
      const leftGlow = 0.08 + Math.max(0, leftTip.slope) * 0.22;
      const rightGlow = 0.08 + Math.max(0, rightTip.slope) * 0.22;
      if (isDark) {
        sheenGrad.addColorStop(0, `rgba(${rimRgb}, ${(leftGlow * 1.4).toFixed(3)})`);
        sheenGrad.addColorStop(0.5, `rgba(${coreRgb}, 0)`);
        sheenGrad.addColorStop(1, `rgba(${rimRgb}, ${(rightGlow * 1.4).toFixed(3)})`);
      } else {
        sheenGrad.addColorStop(0, `rgba(255, 255, 255, ${(leftGlow * 1.5).toFixed(3)})`);
        sheenGrad.addColorStop(0.5, `rgba(${coreRgb}, 0)`);
        sheenGrad.addColorStop(1, `rgba(255, 255, 255, ${(rightGlow * 1.5).toFixed(3)})`);
      }
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(0, 0, W, H);

      // Fine moving caustic threads (all-in fidelity: 10 strands per wing)
      ctx.save();
      ctx.globalCompositeOperation = isDark ? 'screen' : 'lighter';
      ctx.lineCap = 'round';
      for (let side = -1; side <= 1; side += 2) {
        for (let strand = 0; strand < 10; strand++) {
          const start = 0.09 + strand * 0.082;
          ctx.beginPath();
          for (let step = 0; step <= 8; step++) {
            const q = step / 8;
            const ax = Math.min(0.94, start + q * 0.075);
            const x = side * ax;
            const yL = rayLeadY(ax);
            const yT = rayTrailY(ax);
            const v =
              0.25 +
              0.48 * q +
              Math.sin(t * 0.62 + strand * 1.9 + q * 4.1) * 0.055;
            const p = projectSurface(m, x, yL + (yT - yL) * v, flap, scalePx);
            if (step === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          }
          ctx.strokeStyle = isDark
            ? `rgba(${rimRgb}, 0.11)`
            : 'rgba(255, 255, 255, 0.28)';
          ctx.lineWidth = 0.65 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.8 + strand));
          ctx.shadowColor = `rgba(${glowRgb}, ${isDark ? 0.28 : 0.38})`;
          ctx.shadowBlur = 3;
          ctx.stroke();
        }
      }
      ctx.restore();

      // Delicate starlight dorsal glints
      for (let i = 0; i < dorsalSpots.length; i++) {
        const sp = dorsalSpots[i];
        const p = projectSurface(m, sp.x, sp.y, flap, scalePx);
        const rad = sp.r * scalePx * p.persp;
        const lightBoost = 0.65 + Math.max(0, p.slope) * 0.45;
        const a = Math.min(
          0.85,
          sp.bright * lightBoost * (isDark ? 0.6 : 0.46) * m.depthTone
        );
        if (sp.isRing) {
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, rad * 1.12, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${hiRgb}, ${(a * (isDark ? 0.85 : 1.15)).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.75, rad * 0.3);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${hiRgb}, ${(a * (isDark ? 1.0 : 1.2)).toFixed(3)})`;
          ctx.fill();
        }
      }

      // Fine micro-sparkles
      for (let i = 0; i < microSpeckles.length; i++) {
        const sp = microSpeckles[i];
        const p = projectSurface(m, sp.x, sp.y, flap, scalePx);
        const a = sp.alpha * (isDark ? 0.55 : 0.38) * m.depthTone;
        ctx.fillStyle = `rgba(${hiRgb}, ${(a * (isDark ? 1.0 : 1.1)).toFixed(3)})`;
        const s = sp.size * p.persp;
        ctx.fillRect(p.sx - s * 0.5, p.sy - s * 0.5, s, s);
      }

      // Paired cephalic lobes & glowing mouth (no eyes)
      for (const side of [-1, 1]) {
        const lobeA = projectSurface(m, side * 0.045, -0.57, flap, scalePx);
        const lobeB = projectSurface(m, side * 0.14, -0.46, flap, scalePx);
        ctx.beginPath();
        ctx.moveTo(lobeA.sx, lobeA.sy);
        ctx.quadraticCurveTo(
          (lobeA.sx + lobeB.sx) * 0.5,
          (lobeA.sy + lobeB.sy) * 0.5 - 2,
          lobeB.sx,
          lobeB.sy
        );
        ctx.strokeStyle = `rgba(${isDark ? rimRgb : midRgb}, ${isDark ? 0.44 : 0.42})`;
        ctx.lineWidth = Math.max(1, scalePx * 0.009);
        ctx.stroke();
      }
      const mouthL = projectSurface(m, -0.035, -0.585, flap, scalePx);
      const mouthC = projectSurface(m, 0, -0.6, flap, scalePx);
      const mouthR = projectSurface(m, 0.035, -0.585, flap, scalePx);
      ctx.beginPath();
      ctx.moveTo(mouthL.sx, mouthL.sy);
      ctx.quadraticCurveTo(mouthC.sx, mouthC.sy + 1, mouthR.sx, mouthR.sy);
      ctx.strokeStyle = `rgba(${hiRgb}, 0.98)`;
      ctx.lineWidth = Math.max(1.5, scalePx * 0.016);
      ctx.shadowColor = `rgba(${glowRgb}, ${isDark ? 0.95 : 0.78})`;
      ctx.shadowBlur = isDark ? 12 : 9;
      ctx.stroke();
      ctx.restore();

      // 3. Luminous Leading & Trailing Rim Glow + Offscreen Silk Trail Stamp
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= STEPS; i++) {
        const p = leadPts[i];
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = `rgba(${rimRgb}, ${((isDark ? 0.88 : 0.62) * m.depthTone).toFixed(3)})`;
      ctx.lineWidth = isDark ? 1.85 : 1.55;
      ctx.shadowColor = `rgba(${glowRgb}, ${isDark ? 0.85 : 0.45})`;
      ctx.shadowBlur = isDark ? 12 : 7;
      ctx.stroke();

      // Stamp silk motion-trail echo onto offscreen persistence buffer
      trailCtx.save();
      trailCtx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';
      trailCtx.beginPath();
      for (let i = 0; i <= STEPS; i++) {
        const p = leadPts[i];
        if (i === 0) trailCtx.moveTo(p.sx, p.sy);
        else trailCtx.lineTo(p.sx, p.sy);
      }
      trailCtx.strokeStyle = `rgba(${glowRgb}, ${((isDark ? 0.18 : 0.12) * m.depthTone).toFixed(3)})`;
      trailCtx.lineWidth = 2.0;
      trailCtx.shadowColor = `rgba(${glowRgb}, ${isDark ? 0.6 : 0.25})`;
      trailCtx.shadowBlur = isDark ? 10 : 5;
      trailCtx.stroke();

      for (const tip of [leftTip, rightTip]) {
        trailCtx.beginPath();
        trailCtx.arc(tip.sx, tip.sy, 2.6 * m.depthTone, 0, Math.PI * 2);
        trailCtx.fillStyle = `rgba(${rimRgb}, ${((isDark ? 0.28 : 0.18) * m.depthTone).toFixed(3)})`;
        trailCtx.fill();
      }

      trailCtx.beginPath();
      for (let i = tailStartBone; i < NUM_BONES; i++) {
        const b = m.spine[i];
        if (i === tailStartBone) trailCtx.moveTo(b.x, b.y);
        else trailCtx.lineTo(b.x, b.y);
      }
      trailCtx.strokeStyle = `rgba(${edgeRgb}, ${((isDark ? 0.14 : 0.1) * m.depthTone).toFixed(3)})`;
      trailCtx.lineWidth = 1.4;
      trailCtx.stroke();
      trailCtx.restore();

      ctx.beginPath();
      for (let i = 0; i <= STEPS; i++) {
        const p = trailPts[i];
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = `rgba(${isDark ? rimRgb : coreRgb}, ${((isDark ? 0.42 : 0.34) * m.depthTone).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.shadowBlur = 4;
      ctx.stroke();
      ctx.restore();
    };

    const syncGlassPortal = () => {
      const rect = heroEl.getBoundingClientRect();
      const visible =
        isInViewport && rect.bottom > 0 && rect.top < window.innerHeight;
      const top = Math.max(0, rect.top);
      const height = Math.max(
        0,
        Math.min(window.innerHeight, rect.bottom) - top
      );

      // Keep the manta ray canvas layer aligned & clipped above the glass lens (no self-refraction)
      const canvasLayer = canvasLayerRef.current;
      if (canvasLayer) {
        canvasLayer.style.visibility = visible ? 'visible' : 'hidden';
        if (visible) {
          canvasLayer.style.top = `${top}px`;
          canvasLayer.style.height = `${height}px`;
        }
      }
      if (canvas) {
        canvas.style.transform = `translate3d(0, ${(rect.top - top).toFixed(1)}px, 0)`;
      }

      const layer = glassLayerRef.current;
      if (!layer) return;
      layer.style.visibility = visible ? 'visible' : 'hidden';
      if (!visible) return;
      layer.style.top = `${top}px`;
      layer.style.height = `${height}px`;

      const layerTop = top;
      const lensW = 520;
      const lensH = 460;

      rays.forEach((m, idx) => {
        const lensEl = lensRefs.current[idx];
        if (!lensEl) return;
        const scalePx = m.baseRadius * sizeMult * 0.88 * m.depthScale;
        const bodyCenter = sampleSpine(m.spine, 0.235);
        const bodyAngle =
          Math.atan2(bodyCenter.ty, bodyCenter.tx) + Math.PI * 0.5;
        const tx = rect.left + bodyCenter.x - lensW * 0.5;
        const ty = rect.top - layerTop + bodyCenter.y - lensH * 0.5;
        // Exact match to buildRayGlassAssets() s = min(280,250)*0.45 = 112.5 scaled to 520x460
        const glassScaleX = scalePx / (112.5 * (lensW / MAP_W));
        const glassScaleY = scalePx / (112.5 * (lensH / MAP_H));
        const bankScaleX = Math.max(0.76, Math.cos(m.bank));
        const pitchScaleY = Math.max(0.84, Math.cos(m.pitch));
        lensEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${bodyAngle.toFixed(4)}rad) scale(${(glassScaleX * bankScaleX).toFixed(3)}, ${(glassScaleY * pitchScaleY).toFixed(3)})`;
      });
    };

    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = prefersReduced ? 1.8 : now * 0.001;
      const isDark = themeRef.current === 'dark';

      if (prevTheme !== themeRef.current) {
        prevTheme = themeRef.current;
        trailCtx.clearRect(0, 0, W, H);
      }

      // Transparent clear so the main WebGL2 ocean backdrop shines through 100% intact
      ctx.clearRect(0, 0, W, H);

      // Fade offscreen silk motion-trail persistence buffer cleanly
      trailCtx.save();
      trailCtx.globalCompositeOperation = 'destination-out';
      const fadeRate = Math.max(0.04, (1 - MOTION_TRAIL) * 0.65);
      trailCtx.fillStyle = `rgba(0, 0, 0, ${fadeRate.toFixed(3)})`;
      trailCtx.fillRect(0, 0, W, H);
      trailCtx.restore();
      ctx.drawImage(trailCanvas, 0, 0, W, H);

      rays.forEach((m, idx) => {
        const scalePx = m.baseRadius * sizeMult * 0.88;
        if (!prefersReduced) {
          updateSkeleton(m, idx, t, dt, scalePx);
        }
        drawRay(m, t, scalePx, isDark);
      });

      syncGlassPortal();
    };

    const render = (now: number) => {
      rafId = 0;
      if (!isInViewport || !isTabVisible) return;
      drawFrame(now);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    const startLoop = () => {
      if (prefersReduced || rafId !== 0 || !isInViewport || !isTabVisible) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(render);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const updatePointerFromClient = (clientX: number, clientY: number) => {
      if (!isInViewport) {
        pointer.active = false;
        return;
      }
      const rect = heroEl.getBoundingClientRect();
      const inside =
        clientX >= rect.left - 40 &&
        clientX <= rect.right + 40 &&
        clientY >= rect.top - 40 &&
        clientY <= rect.bottom + 40;
      pointer.active = inside;
      if (!inside) return;
      pointer.x = clientX - rect.left;
      pointer.y = clientY - rect.top;
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.clientX = e.clientX;
      pointer.clientY = e.clientY;
      updatePointerFromClient(e.clientX, e.clientY);
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onScroll = () => {
      if (pointer.clientX > -9000) {
        updatePointerFromClient(pointer.clientX, pointer.clientY);
      }
      syncGlassPortal();
    };

    const onResize = () => {
      resize();
      if (prefersReduced) drawFrame(performance.now());
    };

    const onVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isInViewport) startLoop();
      else stopLoop();
    };

    const io = new IntersectionObserver(
      (entries) => {
        isInViewport = entries.some((entry) => entry.isIntersecting);
        if (isInViewport && isTabVisible) {
          if (prefersReduced) drawFrame(performance.now());
          else startLoop();
        } else {
          pointer.active = false;
          stopLoop();
          syncGlassPortal();
        }
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(heroEl);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    if (prefersReduced) {
      drawFrame(performance.now());
    } else {
      startLoop();
    }

    return () => {
      stopLoop();
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [heroRef]);

  const portalContent =
    glassEnabled && maskUrl && typeof document !== 'undefined' ? (
      <>
        <svg
          className="hero-manta-svg-defs"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <filter
              id={filterId}
              colorInterpolationFilters="sRGB"
              x="0%"
              y="0%"
              width="100%"
              height="100%"
            >
              <feImage
                ref={feImageRef}
                href={mapUrl}
                x="0"
                y="0"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                result="map"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="map"
                scale={REFRACTION_R}
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispRed"
              />
              <feColorMatrix
                in="dispRed"
                type="matrix"
                values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="red"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="map"
                scale={REFRACTION_G}
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispGreen"
              />
              <feColorMatrix
                in="dispGreen"
                type="matrix"
                values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="green"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="map"
                scale={REFRACTION_B}
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispBlue"
              />
              <feColorMatrix
                in="dispBlue"
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
                result="blue"
              />
              <feBlend in="red" in2="green" mode="screen" result="rg" />
              <feBlend in="rg" in2="blue" mode="screen" result="output" />
              <feGaussianBlur in="output" stdDeviation="0.2" />
            </filter>
          </defs>
        </svg>

        <div
          ref={glassLayerRef}
          className="hero-manta-glass-layer"
          aria-hidden="true"
        >
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              ref={(el) => {
                lensRefs.current[idx] = el;
              }}
              className="hero-manta-glass-lens"
              style={{
                backdropFilter: `url(#${filterId}) saturate(1.1)`,
                WebkitBackdropFilter: `url(#${filterId}) saturate(1.1)`,
                maskImage: `url(${maskUrl})`,
                WebkitMaskImage: `url(${maskUrl})`,
              }}
            />
          ))}
        </div>
      </>
    ) : null;

  const canvasPortal = (
    <div
      ref={canvasLayerRef}
      className="hero-manta-canvas-layer"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="hero-manta-canvas" />
    </div>
  );

  if (typeof document === 'undefined') return null;

  return (
    <>
      {portalContent ? createPortal(portalContent, document.body) : null}
      {createPortal(canvasPortal, document.body)}
    </>
  );
}
