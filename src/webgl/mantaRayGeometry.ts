// Deterministic procedural 2.5D stippled Manta Ray point-cloud generator.
// Wide swept pectoral wings, cephalic fins, dorsal gill/spine contours, and long trailing tail.
// Pure TypeScript + Float32Array (zero Three.js overhead).

export interface MantaRayBufferData {
  positions: Float32Array;
  roles: Float32Array; // 0 = wing/body, 1 = cephalic fin, 2 = tail, 3 = ridge/edge contour
  shades: Float32Array;
  sizes: Float32Array;
  colorMix: Float32Array;
  count: number;
}

export interface AmbientParticleData {
  positions: Float32Array;
  seeds: Float32Array;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface MantaPoint {
  x: number;
  y: number;
  z: number;
  role: number;
  shade: number;
  size: number;
  color: number;
}

// Wing envelope returning normalized half-width (0..1.35) along longitudinal axis u (-0.52..0.48)
// Forward head is +x, trailing tail is -x. Wing span runs along y (-wingSpan..+wingSpan).
function wingSpanAt(xNorm: number): number {
  // xNorm: 0 at snout, 1 at base of tail
  if (xNorm < 0 || xNorm > 1) return 0;
  if (xNorm < 0.36) {
    const t = xNorm / 0.36;
    return 0.18 + Math.pow(t, 0.72) * 1.18;
  }
  const t = (xNorm - 0.36) / 0.64;
  return 1.36 * Math.pow(1 - t, 0.92) * (1 + 0.1 * Math.sin(t * Math.PI));
}

export function buildMantaRayGeometry(): MantaRayBufferData {
  const rand = seededRandom(0x4d414e54); // "MANT"
  const pts: MantaPoint[] = [];

  const bodyLen = 1.25;
  const push = (
    x: number,
    y: number,
    z: number,
    role: number,
    shade: number,
    size: number,
    color: number
  ) => {
    pts.push({ x, y, z, role, shade, size, color });
  };

  // 1. Stippled body & swept diamond wings (dense dot-matrix grid with organic jitter)
  const rows = 36;
  for (let i = 0; i < rows; i += 1) {
    const xNorm = (i + 0.5) / rows;
    const x = 0.52 - xNorm * bodyLen;
    const span = wingSpanAt(xNorm);
    const cols = Math.max(4, Math.round(span * 36));
    for (let j = 0; j <= cols; j += 1) {
      const v = (j / cols) * 2 - 1; // -1..1 across wing span
      const absV = Math.abs(v);
      const y = v * span + (rand() - 0.5) * 0.018;
      const xJit = x + (rand() - 0.5) * 0.018 - absV * absV * 0.22;

      // Smooth domed body ridge tapering toward razor wing tips
      const bodyThickness = Math.exp(-absV * absV * 7.5) * Math.sin(xNorm * Math.PI) * 0.22;
      const z = bodyThickness + (rand() - 0.5) * 0.014;

      // Highlight wing edges, leading edge, and central spine
      const edgeWeight = Math.pow(absV, 2.2);
      const leadWeight = Math.pow(1 - Math.min(1, xNorm * 2.2), 2.0);
      const spineWeight = Math.exp(-absV * absV * 24.0) * 0.85;
      const isEdge = absV > 0.9 || xNorm < 0.07 || xNorm > 0.92;

      const color = Math.min(1, Math.max(0, edgeWeight * 0.8 + leadWeight * 0.45 + spineWeight * 0.5));
      const shade = Math.min(1, 0.35 + (1 - absV) * 0.38 + (z + 0.04) * 1.4 + (isEdge ? 0.25 : 0));
      const size = isEdge ? 1.5 + rand() * 0.65 : 0.72 + rand() * 0.85;

      push(xJit, y, z, isEdge ? 3 : 0, shade, size, color);
    }
  }

  // 2. Crisp glowing wireframe-dot leading & trailing wing edge contours
  const contourSteps = 120;
  for (let i = 0; i <= contourSteps; i += 1) {
    const xNorm = i / contourSteps;
    const x = 0.52 - xNorm * bodyLen;
    const span = wingSpanAt(xNorm);
    const sweepBack = 0.22;
    for (const side of [-1, 1]) {
      const y = side * span;
      const cx = x - sweepBack;
      push(cx, y, 0.015, 3, 0.96, 1.55 + rand() * 0.45, 0.95);
      // Secondary inner contour line for stippled depth
      push(cx + 0.03, y * 0.86, 0.03, 3, 0.72, 1.1 + rand() * 0.35, 0.68);
    }
  }

  // 3. Pair of forward cephalic horn fins (iconic manta silhouette)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 48; i += 1) {
      const t = i / 47;
      const x = 0.46 + t * 0.28;
      const y = side * (0.14 + Math.sin(t * Math.PI * 0.85) * 0.06 - t * 0.03);
      const z = -0.02 + Math.sin(t * Math.PI) * 0.04 + (rand() - 0.5) * 0.02;
      push(x, y, z, 1, 0.85 + t * 0.15, 1.15 + rand() * 0.55, 0.78 + t * 0.22);
    }
  }

  // 4. Long, graceful trailing whip tail (190 stippled points)
  const tailSteps = 190;
  for (let i = 0; i < tailSteps; i += 1) {
    const t = i / (tailSteps - 1);
    const x = -0.68 - t * 1.38;
    const y = (rand() - 0.5) * (0.028 * (1 - t * 0.78));
    const z = -t * 0.08 + (rand() - 0.5) * 0.012;
    const shade = Math.max(0.28, 0.92 - t * 0.52);
    const size = Math.max(0.65, (1.45 - t * 0.75) + rand() * 0.25);
    push(x, y, z, 2, shade, size, 0.55 + (1 - t) * 0.38);
  }

  // 5. Subtle gill / dorsal rib striations for generative p5.js richness
  for (const side of [-1, 1]) {
    for (let r = 0; r < 5; r += 1) {
      const xBase = 0.14 - r * 0.11;
      for (let k = 0; k < 20; k += 1) {
        const s = k / 19;
        const y = side * (0.08 + s * 0.72);
        const x = xBase - s * 0.18;
        const z = 0.06 * (1 - s * 0.85);
        push(x, y, z, 0, 0.82, 0.95 + rand() * 0.3, 0.62 + s * 0.28);
      }
    }
  }

  const count = pts.length;
  const positions = new Float32Array(count * 3);
  const roles = new Float32Array(count);
  const shades = new Float32Array(count);
  const sizes = new Float32Array(count);
  const colorMix = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const p = pts[i];
    const o = i * 3;
    positions[o] = p.x;
    positions[o + 1] = p.y;
    positions[o + 2] = p.z;
    roles[i] = p.role;
    shades[i] = p.shade;
    sizes[i] = p.size;
    colorMix[i] = p.color;
  }

  return { positions, roles, shades, sizes, colorMix, count };
}

export function buildAmbientParticles(count = 175): AmbientParticleData {
  const random = seededRandom(0xa6b1e17);
  const safeCount = Math.max(0, Math.floor(count));
  const positions = new Float32Array(safeCount * 3);
  const seeds = new Float32Array(safeCount * 4);
  for (let i = 0; i < safeCount; i += 1) {
    const p = i * 3;
    const s = i * 4;
    positions[p] = random();
    positions[p + 1] = random();
    positions[p + 2] = 0.2 + random() * 0.8;
    seeds[s] = random() * Math.PI * 2;
    seeds[s + 1] = 0.14 + random() * 0.45;
    seeds[s + 2] = 0.6 + random() * 1.25;
    seeds[s + 3] = random();
  }
  return { positions, seeds };
}
