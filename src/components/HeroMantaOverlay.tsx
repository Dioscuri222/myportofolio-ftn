import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { RefObject } from 'react';
import type { OceanTheme } from '../webgl/heroCanvas';

interface HeroMantaOverlayProps {
  theme: OceanTheme;
  heroRef: RefObject<HTMLElement | null>;
}

interface SpineBone {
  x: number;
  y: number;
  tx: number;
  ty: number;
  rx: number;
  ry: number;
}

interface MantaRay {
  x: number;
  y: number;
  heading: number;
  cruiseSpeed: number;
  baseRadius: number;
  flapSpeed: number;
  flapPhase: number;
  homeX: number;
  homeY: number;
  orbitAmpX: number;
  orbitAmpY: number;
  orbitFreqX: number;
  orbitFreqY: number;
  orbitPhase: number;
  depthTone: number;
  turnRate: number;
  speed: number;
  bank: number;
  evadeIntensity: number;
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

const Y_HEAD = -0.64;
const Y_TAIL_BASE = 0.68;
const Y_TAIL_END = 2.08;
const SPINE_SPAN = Y_TAIL_END - Y_HEAD;
const NUM_BONES = 38;

// Tuned constants matching user-approved Prototype v5 settings
const PULSE_PERIOD = 2.8;
const MOTION_TRAIL = 0.72;
const OCEAN_CURRENT = 0.45;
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

function wrapAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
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

    const createRay = (
      cfg: Omit<MantaRay, 'turnRate' | 'speed' | 'bank' | 'evadeIntensity' | 'spine'>
    ): MantaRay => {
      const spine: SpineBone[] = [];
      const dx = -Math.cos(cfg.heading);
      const dy = -Math.sin(cfg.heading);
      const seg = (cfg.baseRadius * sizeMult * 0.88 * SPINE_SPAN) / (NUM_BONES - 1);
      for (let i = 0; i < NUM_BONES; i++) {
        spine.push({
          x: cfg.x + dx * i * seg,
          y: cfg.y + dy * i * seg,
          tx: Math.cos(cfg.heading),
          ty: Math.sin(cfg.heading),
          rx: -Math.sin(cfg.heading),
          ry: Math.cos(cfg.heading),
        });
      }
      return {
        ...cfg,
        turnRate: 0,
        speed: cfg.cruiseSpeed,
        bank: 0,
        evadeIntensity: 0,
        spine,
      };
    };

    // Each manta owns an independent patrol zone across the hero so they swim separately
    const rays: MantaRay[] = [
      createRay({
        x: W * 0.24,
        y: H * 0.52,
        heading: -0.35,
        cruiseSpeed: 74,
        baseRadius: 268,
        flapSpeed: 1.28,
        flapPhase: 0.2,
        homeX: 0.3,
        homeY: 0.48,
        orbitAmpX: 0.24,
        orbitAmpY: 0.28,
        orbitFreqX: 0.105,
        orbitFreqY: 0.145,
        orbitPhase: 0.4,
        depthTone: 1.0,
      }),
      createRay({
        x: W * 0.78,
        y: H * 0.24,
        heading: 2.62,
        cruiseSpeed: 64,
        baseRadius: 204,
        flapSpeed: 1.48,
        flapPhase: 2.9,
        homeX: 0.74,
        homeY: 0.26,
        orbitAmpX: 0.2,
        orbitAmpY: 0.16,
        orbitFreqX: 0.088,
        orbitFreqY: 0.125,
        orbitPhase: 3.1,
        depthTone: 0.78,
      }),
      createRay({
        x: W * 0.68,
        y: H * 0.79,
        heading: -2.42,
        cruiseSpeed: 58,
        baseRadius: 186,
        flapSpeed: 1.12,
        flapPhase: 4.8,
        homeX: 0.64,
        homeY: 0.76,
        orbitAmpX: 0.25,
        orbitAmpY: 0.15,
        orbitFreqX: 0.072,
        orbitFreqY: 0.112,
        orbitPhase: 5.4,
        depthTone: 0.7,
      }),
    ];

    const sampleCurrent = (x: number, y: number, t: number) => ({
      x:
        (Math.sin(y * 0.0024 + t * 0.32) * 20 +
          Math.cos((x + y) * 0.0014 - t * 0.18) * 9) *
        OCEAN_CURRENT,
      y:
        (Math.cos(x * 0.0021 - t * 0.25) * 14 +
          Math.sin((x - y) * 0.0016 + t * 0.21) * 7) *
        OCEAN_CURRENT,
    });

    const strokeKinematics = (m: MantaRay, t: number) => {
      const cycle =
        ((t / PULSE_PERIOD) * (m.flapSpeed / 1.28) + m.flapPhase / (Math.PI * 2)) %
        1;
      const c = cycle < 0 ? cycle + 1 : cycle;
      const jetPulse =
        c < 0.38 ? Math.pow(Math.sin((c / 0.38) * Math.PI), 1.65) : 0;
      const flap =
        c < 0.42
          ? (c / 0.42) * Math.PI
          : Math.PI + ((c - 0.42) / 0.58) * Math.PI;
      return { flap, jetPulse };
    };

    const sampleSpine = (spine: SpineBone[], u: number) => {
      const clamped = Math.max(0, Math.min(1, u));
      const f = clamped * (NUM_BONES - 1);
      const i0 = Math.min(NUM_BONES - 2, Math.max(0, Math.floor(f)));
      const frac = f - i0;
      const b0 = spine[i0];
      const b1 = spine[i0 + 1];
      const rx = b0.rx + (b1.rx - b0.rx) * frac;
      const ry = b0.ry + (b1.ry - b0.ry) * frac;
      const rl = Math.hypot(rx, ry) || 1;
      return {
        x: b0.x + (b1.x - b0.x) * frac,
        y: b0.y + (b1.y - b0.y) * frac,
        rx: rx / rl,
        ry: ry / rl,
        tx: b0.tx + (b1.tx - b0.tx) * frac,
        ty: b0.ty + (b1.ty - b0.ty) * frac,
      };
    };

    const projectSurface = (
      m: MantaRay,
      x: number,
      y: number,
      flap: number,
      scalePx: number
    ) => {
      const ax = Math.abs(x);
      const u = (y - Y_HEAD) / SPINE_SPAN;
      const bone = sampleSpine(m.spine, u);

      const amp = Math.pow(ax, 1.48) * 0.36;
      const phase = flap - y * 2.0 - ax * 1.95;
      const lz = amp * Math.sin(phase);

      const latX = x * (1 - Math.abs(lz) * 0.16);
      const sweepShift = Math.abs(lz) * 0.065 * ax;

      const cosB = Math.cos(m.bank);
      const sinB = Math.sin(m.bank);
      const rolledLat = latX * cosB + lz * sinB;
      const rolledZ = -latX * sinB + lz * cosB;
      const persp = 4.2 / (4.2 - rolledZ);

      // Stay purely in the manta's body frame (no global -Y shear so it never looks skewed)
      const sx =
        bone.x +
        bone.rx * (rolledLat * scalePx * persp) -
        bone.tx * (sweepShift * scalePx);
      const sy =
        bone.y +
        bone.ry * (rolledLat * scalePx * persp) -
        bone.ty * (sweepShift * scalePx);

      const slope = Math.cos(phase) * ax;
      return { sx, sy, z: rolledZ, persp, slope };
    };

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
      const bodyCenter = m.spine[9];
      const targetX =
        W * (m.homeX + m.orbitAmpX * Math.sin(t * m.orbitFreqX + m.orbitPhase));
      const targetY =
        H *
        (m.homeY +
          m.orbitAmpY * Math.sin(t * m.orbitFreqY + m.orbitPhase * 1.32));

      let desiredX = targetX - head.x;
      let desiredY = targetY - head.y;
      const dLen = Math.hypot(desiredX, desiredY) || 1;
      desiredX /= dLen;
      desiredY /= dLen;

      // Smooth ray-to-ray separation so mantas never stack or follow in a train
      for (let j = 0; j < rays.length; j++) {
        if (j === rayIndex) continue;
        const other = rays[j];
        const otherCenter = other.spine[9];
        const sx = bodyCenter.x - otherCenter.x;
        const sy = bodyCenter.y - otherCenter.y;
        const sDist = Math.hypot(sx, sy);
        const sepRadius = (m.baseRadius + other.baseRadius) * sizeMult * 0.92;
        if (sDist < sepRadius && sDist > 1) {
          const sw = Math.pow((sepRadius - sDist) / sepRadius, 1.35);
          desiredX += (sx / sDist) * sw * 2.4;
          desiredY += (sy / sDist) * sw * 2.4;
        }
      }

      // Responsive pointer evasion checking both head and body center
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

        const evadeRadius = Math.max(280, m.baseRadius * sizeMult * 0.95);
        if (dist < evadeRadius && dist > 1) {
          const w = Math.pow((evadeRadius - dist) / evadeRadius, 1.15);
          desiredX += (dx / dist) * w * 3.8;
          desiredY += (dy / dist) * w * 3.8;
          boost = w * 145;
          evadeTarget = w;
        }
      }
      m.evadeIntensity +=
        (evadeTarget - m.evadeIntensity) * Math.min(1, dt * 6.0);

      const padX = W * 0.1;
      const padY = H * 0.1;
      if (head.x < padX) desiredX += ((padX - head.x) / padX) * 1.8;
      if (head.x > W - padX) desiredX -= ((head.x - (W - padX)) / padX) * 1.8;
      if (head.y < padY) desiredY += ((padY - head.y) / padY) * 1.8;
      if (head.y > H - padY) desiredY -= ((head.y - (H - padY)) / padY) * 1.8;

      const targetHeading = Math.atan2(desiredY, desiredX);
      const angleErr = wrapAngle(targetHeading - m.heading);

      const maxTurn = 0.98 + m.evadeIntensity * 1.65;
      const turnGain = 1.45 + m.evadeIntensity * 1.4;
      const desiredTurnRate = Math.max(
        -maxTurn,
        Math.min(maxTurn, angleErr * turnGain)
      );
      const turnLerp = 2.2 + m.evadeIntensity * 3.2;
      m.turnRate += (desiredTurnRate - m.turnRate) * Math.min(1, dt * turnLerp);
      m.heading = wrapAngle(m.heading + m.turnRate * dt);

      const { flap, jetPulse } = strokeKinematics(m, t);
      const flapBoost = 1 + m.evadeIntensity * 0.65;
      const jetAccel =
        m.cruiseSpeed * 1.55 * (0.34 + 1.22 * jetPulse * flapBoost) +
        boost * 2.1;
      const waterDrag = 1.32;
      m.speed = m.speed * Math.exp(-waterDrag * dt) + jetAccel * dt;
      m.speed = Math.max(
        m.cruiseSpeed * 0.45,
        Math.min(m.cruiseSpeed * 2.35 + boost, m.speed)
      );

      const curHead = sampleCurrent(head.x, head.y, t);
      head.x += (Math.cos(m.heading) * m.speed + curHead.x) * dt;
      head.y += (Math.sin(m.heading) * m.speed + curHead.y) * dt;

      // Subtle roll bank so the silhouette never skews
      const targetBank = Math.max(-0.24, Math.min(0.24, m.turnRate * 0.22));
      m.bank += (targetBank - m.bank) * Math.min(1, dt * 2.6);

      const segLen = (scalePx * SPINE_SPAN) / (NUM_BONES - 1);
      for (let i = 1; i < NUM_BONES; i++) {
        const prev = m.spine[i - 1];
        const curr = m.spine[i];
        const u = i / (NUM_BONES - 1);

        if (u > 0.35) {
          const curSeg = sampleCurrent(curr.x, curr.y, t);
          const driftWeight = (u - 0.35) * 0.45;
          curr.x += curSeg.x * driftWeight * dt;
          curr.y += curSeg.y * driftWeight * dt;
        }

        let dx = curr.x - prev.x;
        let dy = curr.y - prev.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        dx /= dist;
        dy /= dist;

        if (i >= 2) {
          const pprev = m.spine[i - 2];
          const pAng = Math.atan2(prev.y - pprev.y, prev.x - pprev.x);
          let cAng = Math.atan2(dy, dx);
          // Gently relax tail toward straight spine direction to avoid looping into a circle
          const relax = u < 0.48 ? 0.0 : (u - 0.48) * 1.4;
          if (relax > 0) {
            cAng = wrapAngle(
              cAng - wrapAngle(cAng - pAng) * Math.min(0.35, relax * dt)
            );
          }
          // Rigid body disc, graceful flexible tail
          const maxBend = u < 0.48 ? 0.024 : 0.068;
          const diff = wrapAngle(cAng - pAng);
          if (Math.abs(diff) > maxBend) {
            cAng = pAng + Math.sign(diff) * maxBend;
          }
          dx = Math.cos(cAng);
          dy = Math.sin(cAng);
        }

        if (u > 0.5) {
          const tf = (u - 0.5) / 0.5;
          const wave = Math.sin(flap - tf * 3.8) * tf * 0.018;
          dx += -dy * wave;
          dy += dx * wave;
          const wLen = Math.hypot(dx, dy) || 1;
          dx /= wLen;
          dy /= wLen;
        }

        curr.x = prev.x + dx * segLen;
        curr.y = prev.y + dy * segLen;
      }

      for (let i = 0; i < NUM_BONES; i++) {
        const a = m.spine[Math.max(0, i - 1)];
        const b = m.spine[Math.min(NUM_BONES - 1, i + 1)];
        let fx = a.x - b.x;
        let fy = a.y - b.y;
        const fl = Math.hypot(fx, fy) || 1;
        fx /= fl;
        fy /= fl;
        m.spine[i].tx = fx;
        m.spine[i].ty = fy;
        m.spine[i].rx = -fy;
        m.spine[i].ry = fx;
      }
    };

    const drawRay = (
      m: MantaRay,
      t: number,
      scalePx: number,
      isDark: boolean
    ) => {
      const { flap } = strokeKinematics(m, t);
      const STEPS = 44;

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
          (1 - frac * 0.78) * (isDark ? 0.68 : 0.42) * m.depthTone;
        ctx.strokeStyle = isDark
          ? `rgba(148, 226, 255, ${tailAlpha.toFixed(3)})`
          : `rgba(18, 92, 146, ${tailAlpha.toFixed(3)})`;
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
        ctx.strokeStyle = isDark
          ? `rgba(190, 241, 255, ${(0.34 * (1 - frac * 0.65) * m.depthTone).toFixed(3)})`
          : `rgba(106, 194, 230, ${(0.3 * (1 - frac * 0.65) * m.depthTone).toFixed(3)})`;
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
        grad.addColorStop(0, `rgba(4, 14, 24, ${(0.36 * m.depthTone).toFixed(3)})`);
        grad.addColorStop(
          0.58,
          `rgba(10, 32, 52, ${(0.32 * m.depthTone).toFixed(3)})`
        );
        grad.addColorStop(
          0.88,
          `rgba(34, 114, 166, ${(0.28 * m.depthTone).toFixed(3)})`
        );
        grad.addColorStop(
          1,
          `rgba(155, 228, 255, ${(0.44 * m.depthTone).toFixed(3)})`
        );
      } else {
        grad.addColorStop(
          0,
          `rgba(62, 144, 194, ${(0.2 * m.depthTone).toFixed(3)})`
        );
        grad.addColorStop(
          0.6,
          `rgba(92, 182, 224, ${(0.18 * m.depthTone).toFixed(3)})`
        );
        grad.addColorStop(
          0.9,
          `rgba(142, 214, 245, ${(0.18 * m.depthTone).toFixed(3)})`
        );
        grad.addColorStop(
          1,
          `rgba(235, 252, 255, ${(0.46 * m.depthTone).toFixed(3)})`
        );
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
        sheenGrad.addColorStop(
          0,
          `rgba(155, 232, 255, ${(leftGlow * 1.4).toFixed(3)})`
        );
        sheenGrad.addColorStop(0.5, 'rgba(10, 26, 44, 0)');
        sheenGrad.addColorStop(
          1,
          `rgba(155, 232, 255, ${(rightGlow * 1.4).toFixed(3)})`
        );
      } else {
        sheenGrad.addColorStop(
          0,
          `rgba(255, 255, 255, ${(leftGlow * 1.5).toFixed(3)})`
        );
        sheenGrad.addColorStop(0.5, 'rgba(14, 116, 178, 0)');
        sheenGrad.addColorStop(
          1,
          `rgba(255, 255, 255, ${(rightGlow * 1.5).toFixed(3)})`
        );
      }
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(0, 0, W, H);

      // Fine moving caustic threads
      ctx.save();
      ctx.globalCompositeOperation = isDark ? 'screen' : 'lighter';
      ctx.lineCap = 'round';
      for (let side = -1; side <= 1; side += 2) {
        for (let strand = 0; strand < 7; strand++) {
          const start = 0.12 + strand * 0.105;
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
            ? 'rgba(175, 234, 255, 0.09)'
            : 'rgba(255, 255, 255, 0.28)';
          ctx.lineWidth = 0.65 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.8 + strand));
          ctx.shadowColor = isDark
            ? 'rgba(90, 203, 255, 0.26)'
            : 'rgba(91, 196, 241, 0.38)';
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
          ctx.strokeStyle = isDark
            ? `rgba(186, 240, 255, ${(a * 0.85).toFixed(3)})`
            : `rgba(235, 250, 255, ${(a * 1.15).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.75, rad * 0.3);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
          ctx.fillStyle = isDark
            ? `rgba(176, 236, 255, ${a.toFixed(3)})`
            : `rgba(240, 251, 255, ${(a * 1.2).toFixed(3)})`;
          ctx.fill();
        }
      }

      // Fine micro-sparkles
      for (let i = 0; i < microSpeckles.length; i++) {
        const sp = microSpeckles[i];
        const p = projectSurface(m, sp.x, sp.y, flap, scalePx);
        const a = sp.alpha * (isDark ? 0.55 : 0.38) * m.depthTone;
        ctx.fillStyle = isDark
          ? `rgba(218, 247, 255, ${a.toFixed(3)})`
          : `rgba(235, 251, 255, ${(a * 1.1).toFixed(3)})`;
        const s = sp.size * p.persp;
        ctx.fillRect(p.sx - s * 0.5, p.sy - s * 0.5, s, s);
      }

      // Paired cephalic lobes & ice-cyan mouth glow (no eyes)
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
        ctx.strokeStyle = isDark
          ? 'rgba(142, 222, 255, 0.42)'
          : 'rgba(91, 190, 231, 0.38)';
        ctx.lineWidth = Math.max(1, scalePx * 0.009);
        ctx.stroke();
      }
      const mouthL = projectSurface(m, -0.035, -0.585, flap, scalePx);
      const mouthC = projectSurface(m, 0, -0.6, flap, scalePx);
      const mouthR = projectSurface(m, 0.035, -0.585, flap, scalePx);
      ctx.beginPath();
      ctx.moveTo(mouthL.sx, mouthL.sy);
      ctx.quadraticCurveTo(mouthC.sx, mouthC.sy + 1, mouthR.sx, mouthR.sy);
      ctx.strokeStyle = isDark
        ? 'rgba(184, 244, 255, 0.98)'
        : 'rgba(230, 252, 255, 0.98)';
      ctx.lineWidth = Math.max(1.5, scalePx * 0.016);
      ctx.shadowColor = isDark
        ? 'rgba(88, 215, 255, 0.95)'
        : 'rgba(82, 197, 244, 0.78)';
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
      ctx.strokeStyle = isDark
        ? `rgba(186, 242, 255, ${(0.88 * m.depthTone).toFixed(3)})`
        : `rgba(14, 132, 202, ${(0.55 * m.depthTone).toFixed(3)})`;
      ctx.lineWidth = isDark ? 1.85 : 1.5;
      ctx.shadowColor = isDark
        ? 'rgba(56, 189, 248, 0.85)'
        : 'rgba(56, 189, 248, 0.42)';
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
      trailCtx.strokeStyle = isDark
        ? `rgba(92, 206, 255, ${(0.18 * m.depthTone).toFixed(3)})`
        : `rgba(56, 172, 232, ${(0.11 * m.depthTone).toFixed(3)})`;
      trailCtx.lineWidth = 2.0;
      trailCtx.shadowColor = isDark
        ? 'rgba(56, 189, 248, 0.6)'
        : 'rgba(56, 189, 248, 0.25)';
      trailCtx.shadowBlur = isDark ? 10 : 5;
      trailCtx.stroke();

      for (const tip of [leftTip, rightTip]) {
        trailCtx.beginPath();
        trailCtx.arc(tip.sx, tip.sy, 2.6 * m.depthTone, 0, Math.PI * 2);
        trailCtx.fillStyle = isDark
          ? `rgba(168, 236, 255, ${(0.28 * m.depthTone).toFixed(3)})`
          : `rgba(56, 182, 242, ${(0.16 * m.depthTone).toFixed(3)})`;
        trailCtx.fill();
      }

      trailCtx.beginPath();
      for (let i = tailStartBone; i < NUM_BONES; i++) {
        const b = m.spine[i];
        if (i === tailStartBone) trailCtx.moveTo(b.x, b.y);
        else trailCtx.lineTo(b.x, b.y);
      }
      trailCtx.strokeStyle = isDark
        ? `rgba(125, 211, 252, ${(0.14 * m.depthTone).toFixed(3)})`
        : `rgba(32, 138, 198, ${(0.09 * m.depthTone).toFixed(3)})`;
      trailCtx.lineWidth = 1.4;
      trailCtx.stroke();
      trailCtx.restore();

      ctx.beginPath();
      for (let i = 0; i <= STEPS; i++) {
        const p = trailPts[i];
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = isDark
        ? `rgba(125, 211, 252, ${(0.42 * m.depthTone).toFixed(3)})`
        : `rgba(18, 118, 178, ${(0.28 * m.depthTone).toFixed(3)})`;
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
        const scalePx = m.baseRadius * sizeMult * 0.88;
        const bodyCenter = sampleSpine(m.spine, 0.235);
        const bodyAngle =
          Math.atan2(bodyCenter.ty, bodyCenter.tx) + Math.PI * 0.5;
        const tx = rect.left + bodyCenter.x - lensW * 0.5;
        const ty = rect.top - layerTop + bodyCenter.y - lensH * 0.5;
        // Exact match to buildRayGlassAssets() s = min(280,250)*0.45 = 112.5 scaled to 520x460
        const glassScaleX = scalePx / (112.5 * (lensW / MAP_W));
        const glassScaleY = scalePx / (112.5 * (lensH / MAP_H));
        const bankScaleX = Math.max(0.82, Math.cos(m.bank));
        lensEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${bodyAngle.toFixed(4)}rad) scale(${(glassScaleX * bankScaleX).toFixed(3)}, ${glassScaleY.toFixed(3)})`;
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
