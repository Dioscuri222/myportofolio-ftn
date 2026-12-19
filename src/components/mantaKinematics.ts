// Biologically grounded 2.5D/3D manta ray kinematics & procedural animation math:
// - Fish et al. (2016) mobuliform traveling wave + arc-length-preserving spanwise bend
// - Fish et al. (2018 JEB) differential outboard/inboard pectoral fin amplitude during turns
// - Hanson & Ma parallel-transport (Bishop) 3D orientation frame + curvature banking + swoop/dive
// - Second-order spring-damper dynamics for heading, bank, pitch, and whip-tail follow-through
// - Yuksel et al. centripetal Catmull-Rom patrol splines + Bridson divergence-free curl noise

export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SpringState {
  value: number;
  velocity: number;
}

export interface BishopFrame {
  // Forward tangent, local right, and local dorsal up (orthonormal 3D basis)
  fx: number;
  fy: number;
  fz: number;
  rx: number;
  ry: number;
  rz: number;
  ux: number;
  uy: number;
  uz: number;
}

export interface SpineBone {
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  rx: number;
  ry: number;
  angle: number;
  angVel: number;
}

export const Y_HEAD = -0.64;
export const Y_TAIL_BASE = 0.68;
export const Y_TAIL_END = 2.08;
export const SPINE_SPAN = Y_TAIL_END - Y_HEAD;
export const NUM_BONES = 40;

export function wrapAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/** Frame-rate independent exponential approach (mirrors THREE.MathUtils.damp) */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/**
 * Second-order spring-damper solver: x'' + 2*zeta*omega*x' + omega^2*(x - target) = 0
 * Semi-implicit Euler with sub-step safety for smooth, non-exploding motion.
 */
export function stepSpring(
  state: SpringState,
  target: number,
  omega: number,
  zeta: number,
  dt: number
): number {
  const safeDt = Math.min(dt, 0.04);
  const acc = omega * omega * (target - state.value) - 2 * zeta * omega * state.velocity;
  state.velocity += acc * safeDt;
  state.value += state.velocity * safeDt;
  return state.value;
}

/** Angular spring-damper with shortest-arc wrapping */
export function stepAngularSpring(
  angle: number,
  angVel: number,
  targetAngle: number,
  omega: number,
  zeta: number,
  dt: number
): { angle: number; angVel: number } {
  const safeDt = Math.min(dt, 0.04);
  const err = wrapAngle(targetAngle - angle);
  const acc = omega * omega * err - 2 * zeta * omega * angVel;
  const nextVel = angVel + acc * safeDt;
  const nextAngle = wrapAngle(angle + nextVel * safeDt);
  return { angle: nextAngle, angVel: nextVel };
}

// ---------------------------------------------------------------------------
// 1. Smooth 2D Value Noise & Divergence-Free Curl Noise (Bridson et al.)
// ---------------------------------------------------------------------------
function hash2(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  // Quintic Hermite fade for C2 smoothness (clean finite-difference curl)
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbmPotential(x: number, y: number, t: number): number {
  return (
    smoothNoise2D(x + t * 0.16, y - t * 0.11) * 0.65 +
    smoothNoise2D(x * 2.03 - t * 0.21, y * 2.03 + t * 0.17) * 0.35
  );
}

/** Divergence-free 2D curl noise: (dPsi/dy, -dPsi/dx) */
export function curlNoise2D(x: number, y: number, t: number): Vec2 {
  const eps = 0.025;
  const dPsiDy = (fbmPotential(x, y + eps, t) - fbmPotential(x, y - eps, t)) / (2 * eps);
  const dPsiDx = (fbmPotential(x + eps, y, t) - fbmPotential(x - eps, y, t)) / (2 * eps);
  return { x: dPsiDy, y: -dPsiDx };
}

// ---------------------------------------------------------------------------
// 2. Centripetal Catmull-Rom Spline (Yuksel, Schaefer & Keyser, alpha = 0.5)
// ---------------------------------------------------------------------------
function knotStep(a: Vec3, b: Vec3): number {
  const dist = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  return Math.max(1e-4, Math.sqrt(dist)); // alpha = 0.5 (centripetal)
}

function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

/**
 * Sample a closed centripetal Catmull-Rom spline at normalized parameter u in [0, 1).
 * Guaranteed cusp-free and free of local self-intersections.
 */
export function sampleCentripetalCatmullRom(points: Vec3[], u: number): Vec3 {
  const n = points.length;
  const wrapped = ((u % 1) + 1) % 1;
  const scaled = wrapped * n;
  const seg = Math.floor(scaled) % n;
  const localT = scaled - Math.floor(scaled);

  const p0 = points[(seg - 1 + n) % n];
  const p1 = points[seg];
  const p2 = points[(seg + 1) % n];
  const p3 = points[(seg + 2) % n];

  const t0 = 0;
  const t1 = t0 + knotStep(p0, p1);
  const t2 = t1 + knotStep(p1, p2);
  const t3 = t2 + knotStep(p2, p3);

  const t = t1 + localT * (t2 - t1);

  const a1 = lerpVec3(p0, p1, (t - t0) / (t1 - t0));
  const a2 = lerpVec3(p1, p2, (t - t1) / (t2 - t1));
  const a3 = lerpVec3(p2, p3, (t - t2) / (t3 - t2));

  const b1 = lerpVec3(a1, a2, (t - t0) / (t2 - t0));
  const b2 = lerpVec3(a2, a3, (t - t1) / (t3 - t1));

  return lerpVec3(b1, b2, (t - t1) / (t2 - t1));
}

// ---------------------------------------------------------------------------
// 3. 3D Parallel-Transport (Bishop) Frame + Curvature Bank & Swoop Pitch
// ---------------------------------------------------------------------------
export function createBishopFrame(heading: number): BishopFrame {
  const fx = Math.cos(heading);
  const fy = Math.sin(heading);
  return {
    fx,
    fy,
    fz: 0,
    rx: -fy,
    ry: fx,
    rz: 0,
    ux: 0,
    uy: 0,
    uz: 1,
  };
}

/**
 * Rotate a 3D Bishop frame by the minimal rotation aligning old forward T0 to new T1,
 * then gently anchor dorsal-up toward world +Z so rays never accidentally stay upside down.
 */
export function transportBishopFrame(
  prev: BishopFrame,
  newTx: number,
  newTy: number,
  newTz: number,
  dt: number
): BishopFrame {
  const len = Math.hypot(newTx, newTy, newTz) || 1;
  const fx = newTx / len;
  const fy = newTy / len;
  const fz = newTz / len;

  // Axis of minimal rotation: cross(prevF, F)
  const bx = prev.fy * fz - prev.fz * fy;
  const by = prev.fz * fx - prev.fx * fz;
  const bz = prev.fx * fy - prev.fy * fx;
  const sinA = Math.hypot(bx, by, bz);
  const cosA = clamp(prev.fx * fx + prev.fy * fy + prev.fz * fz, -1, 1);

  let ux = prev.ux;
  let uy = prev.uy;
  let uz = prev.uz;

  if (sinA > 1e-5) {
    const ax = bx / sinA;
    const ay = by / sinA;
    const az = bz / sinA;
    const dotAU = ax * ux + ay * uy + az * uz;
    const cx = ay * uz - az * uy;
    const cy = az * ux - ax * uz;
    const cz = ax * uy - ay * ux;
    // Rodrigues rotation formula
    ux = ux * cosA + cx * sinA + ax * dotAU * (1 - cosA);
    uy = uy * cosA + cy * sinA + ay * dotAU * (1 - cosA);
    uz = uz * cosA + cz * sinA + az * dotAU * (1 - cosA);
  }

  // Gentle upright relaxation toward world +Z (keeps top-down silhouette readable after swoops)
  const relax = Math.min(1, dt * 1.4);
  ux = ux * (1 - relax);
  uy = uy * (1 - relax);
  uz = uz + (1 - uz) * relax;

  // Gram-Schmidt re-orthogonalize U against F, then R = F x U
  const dotFU = fx * ux + fy * uy + fz * uz;
  ux -= fx * dotFU;
  uy -= fy * dotFU;
  uz -= fz * dotFU;
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen;
  uy /= uLen;
  uz /= uLen;

  // Right vector in screen-down Y coordinates: right = (-fy, fx, 0) when F=(fx,fy,0), U=(0,0,1)
  // That corresponds to U x F:
  let rx = uy * fz - uz * fy;
  let ry = uz * fx - ux * fz;
  let rz = ux * fy - uy * fx;
  const rLen = Math.hypot(rx, ry, rz) || 1;
  rx /= rLen;
  ry /= rLen;
  rz /= rLen;

  return { fx, fy, fz, rx, ry, rz, ux, uy, uz };
}

// ---------------------------------------------------------------------------
// 4. Mobuliform Pectoral Fin Wave (Fish et al. 2016 + 2018 JEB Differential)
// ---------------------------------------------------------------------------
export interface StrokeKinematics {
  flap: number;
  jetPulse: number;
}

/**
 * Asymmetric mobuliform stroke cycle:
 * - Longer smooth power downstroke (0..0.46) with strong thrust pulse
 * - Brief relaxed glide crest near the top of the upstroke
 */
export function computeMobuliformStroke(
  t: number,
  pulsePeriod: number,
  flapSpeed: number,
  flapPhase: number
): StrokeKinematics {
  const raw = ((t / pulsePeriod) * (flapSpeed / 1.28) + flapPhase / (Math.PI * 2)) % 1;
  const c = raw < 0 ? raw + 1 : raw;

  // Power downstroke thrust impulse
  const jetPulse = c < 0.4 ? Math.pow(Math.sin((c / 0.4) * Math.PI), 1.55) : 0;

  // Warped phase: brisk downstroke, lingering glide near crest
  let flap: number;
  if (c < 0.44) {
    flap = (c / 0.44) * Math.PI;
  } else {
    const u = (c - 0.44) / 0.56;
    // Ease-in-out glide near upstroke peak
    const eased = u - 0.08 * Math.sin(u * Math.PI * 2);
    flap = Math.PI + eased * Math.PI;
  }

  return { flap, jetPulse };
}

export interface ProjectedFinPoint {
  sx: number;
  sy: number;
  z: number;
  persp: number;
  slope: number;
}

export function sampleSpine(spine: SpineBone[], u: number) {
  const clamped = clamp(u, 0, 1);
  const f = clamped * (spine.length - 1);
  const i0 = Math.min(spine.length - 2, Math.max(0, Math.floor(f)));
  const frac = f - i0;
  const b0 = spine[i0];
  const b1 = spine[i0 + 1];
  const rx = b0.rx + (b1.rx - b0.rx) * frac;
  const ry = b0.ry + (b1.ry - b0.ry) * frac;
  const rl = Math.hypot(rx, ry) || 1;
  const tx = b0.tx + (b1.tx - b0.tx) * frac;
  const ty = b0.ty + (b1.ty - b0.ty) * frac;
  const tl = Math.hypot(tx, ty) || 1;
  return {
    x: b0.x + (b1.x - b0.x) * frac,
    y: b0.y + (b1.y - b0.y) * frac,
    z: b0.z + (b1.z - b0.z) * frac,
    rx: rx / rl,
    ry: ry / rl,
    tx: tx / tl,
    ty: ty / tl,
  };
}

/**
 * Evaluate a manta surface point (x in [-1..1], y in [Y_HEAD..Y_TAIL_BASE]) using:
 * - Fish et al. (2016) chordwise traveling wave (K = 2.23) + arc-length-preserving spanwise bend (m = 0.48)
 * - Fish et al. (2018 JEB) independent left/right amplitude (outboard wing sweeps deeper during turns)
 * - 3D banked roll + swoop/dive pitch foreshortening cleanly in the manta's body frame
 */
export function evaluateMobuliformFin(
  spine: SpineBone[],
  x: number,
  y: number,
  flap: number,
  leftAmp: number,
  rightAmp: number,
  bank: number,
  pitch: number,
  depthScale: number,
  scalePx: number
): ProjectedFinPoint {
  const ax = Math.abs(x);
  const signX = x < 0 ? -1 : 1;
  const u = (y - Y_HEAD) / SPINE_SPAN;
  const bone = sampleSpine(spine, u);

  // Independent left/right amplitude blended smoothly across the midline
  const sideBlend = 0.5 + 0.5 * Math.tanh(x * 4.5);
  const sideAmp = leftAmp + (rightAmp - leftAmp) * sideBlend;

  // Fish et al. (2016) chordwise traveling wave (K = 2.23) + gentle spanwise lag
  const chordNorm = clamp((y - Y_HEAD) / (Y_TAIL_BASE - Y_HEAD), 0, 1);
  const phase = flap - chordNorm * 2.23 - ax * 1.45;
  const fWave = Math.sin(phase) * sideAmp;

  // Arc-length-preserving spanwise curvature (m = 0.4807 baseline)
  const mCurv = 0.4807;
  const nShrink = 0.14;
  const decay = Math.exp(-nShrink * ax * Math.abs(fWave));
  const bendAngle = mCurv * Math.pow(ax, 1.32) * fWave;
  const latX = signX * ax * decay * Math.cos(bendAngle);
  const lz = ax * decay * Math.sin(bendAngle) * 1.15;

  // Subtle chordwise sweep pullback at peak flap
  const sweepShift = Math.abs(lz) * 0.055 * ax;

  // 3D bank roll in local body frame (no global Y shear)
  const cosB = Math.cos(bank);
  const sinB = Math.sin(bank);
  const rolledLat = latX * cosB + lz * sinB;
  const rolledZ = -latX * sinB + lz * cosB;

  // Swoop/dive pitch foreshortening along the body axis
  const pitchForeshorten = Math.cos(pitch);
  const pitchZ = -Math.sin(pitch) * (y * 0.35);

  const totalZ = rolledZ + pitchZ;
  const persp = (4.4 / (4.4 - totalZ)) * depthScale;

  const sx =
    bone.x +
    bone.rx * (rolledLat * scalePx * persp) -
    bone.tx * (sweepShift * scalePx * pitchForeshorten * depthScale);
  const sy =
    bone.y +
    bone.ry * (rolledLat * scalePx * persp) -
    bone.ty * (sweepShift * scalePx * pitchForeshorten * depthScale);

  const slope = Math.cos(phase) * ax * sideAmp;
  return { sx, sy, z: totalZ, persp, slope };
}

/**
 * Update articulated spine & whip tail with second-order angular spring-damper dynamics:
 * - Body disc bones (u < 0.46) stay cohesive and crisp
 * - Tail bones (u >= 0.46) lag behind turns and settle smoothly without looping
 */
export function stepMantaSpine(
  spine: SpineBone[],
  headX: number,
  headY: number,
  headZ: number,
  heading: number,
  flap: number,
  scalePx: number,
  currentFn: (x: number, y: number) => Vec2,
  dt: number
) {
  const segLen = (scalePx * SPINE_SPAN) / (spine.length - 1);
  const head = spine[0];
  head.x = headX;
  head.y = headY;
  head.z = headZ;
  head.angle = wrapAngle(heading + Math.PI); // backward direction from head to tail

  for (let i = 1; i < spine.length; i++) {
    const prev = spine[i - 1];
    const curr = spine[i];
    const u = i / (spine.length - 1);

    // Subtle ocean current drift on posterior tail
    const cur = u > 0.42 ? currentFn(curr.x, curr.y) : { x: 0, y: 0 };
    const driftAngle = u > 0.42 ? ((cur.x * -Math.sin(prev.angle) + cur.y * Math.cos(prev.angle)) * 0.0022 * (u - 0.42)) : 0;

    // Travelling gentle whip-tail undulation synced to fin stroke
    const tailWave =
      u > 0.48
        ? Math.sin(flap - ((u - 0.48) / 0.52) * 3.9) * ((u - 0.48) / 0.52) * 0.048
        : 0;

    // Target direction follows parent segment angle + organic tail wave + gentle current
    const targetAng = wrapAngle(prev.angle + tailWave + driftAngle);

    // Body disc is stiff & critically damped; whip tail tapers softer for fluid lag & settle
    const isBody = u < 0.46;
    const omega = isBody ? 19.0 : 12.5 - (u - 0.46) * 8.5;
    const zeta = isBody ? 0.98 : 0.84;

    const solved = stepAngularSpring(curr.angle, curr.angVel, targetAng, omega, zeta, dt);

    // Enforce anatomical bend ceiling so body never kinks and tail never curls into a circle
    const maxBend = isBody ? 0.022 : 0.062;
    const bendDiff = wrapAngle(solved.angle - prev.angle);
    if (Math.abs(bendDiff) > maxBend) {
      curr.angle = wrapAngle(prev.angle + Math.sign(bendDiff) * maxBend);
      curr.angVel = solved.angVel * 0.5;
    } else {
      curr.angle = solved.angle;
      curr.angVel = solved.angVel;
    }

    curr.x = prev.x + Math.cos(curr.angle) * segLen;
    curr.y = prev.y + Math.sin(curr.angle) * segLen;
    curr.z = damp(curr.z, prev.z, isBody ? 14 : 6, dt);
  }

  // Recompute smooth orthonormal 2D tangents & right vectors per bone
  for (let i = 0; i < spine.length; i++) {
    const a = spine[Math.max(0, i - 1)];
    const b = spine[Math.min(spine.length - 1, i + 1)];
    let fx = a.x - b.x;
    let fy = a.y - b.y;
    const fl = Math.hypot(fx, fy) || 1;
    fx /= fl;
    fy /= fl;
    spine[i].tx = fx;
    spine[i].ty = fy;
    spine[i].rx = -fy;
    spine[i].ry = fx;
  }
}
