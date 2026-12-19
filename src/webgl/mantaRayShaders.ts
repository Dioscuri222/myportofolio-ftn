// Pure WebGL2 GLSL ES 3.00 shaders for the animated ocean backdrop,
// ambient fish/marine snow, and undulating stippled 2.5D Manta Rays.

export const BACKDROP_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_position;
out vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

export const BACKDROP_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_time;
uniform float u_dark;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0)), f.x),
    f.y
  );
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = v_uv;
  float t = u_time * 0.24;

  // Dual-theme ocean depth gradient (Shallows Light <-> Deep Dark)
  vec3 shallow = mix(vec3(0.949, 0.976, 1.0), vec3(0.808, 0.916, 0.992), smoothstep(0.03, 0.68, uv.y));
  shallow = mix(shallow, vec3(0.460, 0.810, 0.985), smoothstep(0.56, 1.0, uv.y));
  vec3 deep = mix(vec3(0.032, 0.125, 0.228), vec3(0.058, 0.222, 0.378), smoothstep(0.0, 0.76, uv.y));
  deep = mix(deep, vec3(0.020, 0.105, 0.205), smoothstep(0.7, 1.0, uv.y));
  vec3 color = mix(shallow, deep, u_dark);

  // Aspect-corrected caustics & gentle pointer wake
  vec2 auv = vec2(uv.x * u_res.x / max(u_res.y, 1.0), uv.y);
  vec2 mouse = vec2(u_mouse.x * u_res.x / max(u_res.y, 1.0), u_mouse.y);
  vec2 ripple = auv - mouse;
  float wake = exp(-length(ripple) * 3.0) * sin(length(ripple) * 42.0 - u_time * 2.8);

  vec2 cuv = auv * vec2(5.0, 6.4) + vec2(t * 1.15, -t * 0.88 + wake * 0.03);
  float c1 = sin(cuv.x + sin(cuv.y * 1.28 + t * 1.2) * 1.75);
  float c2 = sin(cuv.y * 1.12 + cos(cuv.x * 0.86 - t * 1.05) * 1.65);
  float caustics = pow(max(0.0, 1.0 - abs(c1 * c2)), 5.4) * smoothstep(0.36, 0.94, uv.y);
  float surface = exp(-(1.0 - uv.y) * 12.5) * (0.55 + 0.45 * sin(uv.x * 19.0 + t * 4.6));

  float calm = smoothstep(0.12, 0.48, length((uv - vec2(0.5, 0.52)) * vec2(u_res.x / max(u_res.y, 1.0), 1.0)));
  float rays = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float rx = 0.14 + fi * 0.18 + 0.09 * sin(t * 0.95 + fi * 2.1);
    float ray = exp(-abs(uv.x - rx - (1.0 - uv.y) * (0.12 + fi * 0.015)) / (0.02 + 0.024 * (1.0 - uv.y)));
    rays += ray * (0.18 + 0.09 * sin(t * 1.35 + fi));
  }
  rays *= smoothstep(0.10, 0.95, uv.y) * (1.0 - smoothstep(0.95, 1.0, uv.y)) * mix(0.36, 1.0, calm);

  color += mix(vec3(0.24, 0.62, 0.80), vec3(0.12, 0.46, 0.74), u_dark) * caustics * (0.20 + 0.28 * (1.0 - u_dark));
  color += mix(vec3(0.34, 0.72, 0.88), vec3(0.18, 0.50, 0.74), u_dark) * rays;
  color += mix(vec3(0.95, 0.99, 1.0), vec3(0.34, 0.72, 0.94), u_dark) * surface * (0.18 + 0.14 * (1.0 - u_dark));
  color += vec3(0.06, 0.30, 0.50) * wake * 0.024;

  // Low stylized reef floor silhouette strictly below hero status bar
  float n = fbm(vec2(uv.x * 7.5, 0.0) + vec2(t * 0.08, 1.7));
  float ra = 0.056 + 0.014 * sin(uv.x * 16.0 + 0.4 + t * 0.25) + 0.01 * sin(uv.x * 32.0) + (n - 0.5) * 0.028;
  float rb = 0.025 + 0.008 * sin(uv.x * 22.0 + 1.1 - t * 0.2) + (n - 0.5) * 0.018;
  float reefA = 1.0 - smoothstep(ra - 0.006, ra + 0.009, uv.y);
  float reefB = 1.0 - smoothstep(rb - 0.005, rb + 0.007, uv.y);
  vec3 reef = mix(vec3(0.26, 0.52, 0.64), vec3(0.014, 0.072, 0.132), u_dark);
  color = mix(color, reef * 0.84, reefA * 0.26);
  color = mix(color, reef * 0.66, reefB * 0.40);

  outColor = vec4(color, 1.0);
}`;

export const MANTA_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 a_position;
layout(location = 1) in float a_role;
layout(location = 2) in float a_shade;
layout(location = 3) in float a_size;
layout(location = 4) in float a_colorMix;

uniform vec2 u_pos;
uniform float u_heading;
uniform float u_bank;
uniform float u_pitch;
uniform float u_scale;
uniform float u_flapPhase;
uniform float u_aspect;
uniform float u_time;
uniform vec2 u_res;

out float v_shade;
out float v_colorMix;
out float v_role;
out float v_alpha;

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  vec3 p = a_position;
  float absY = abs(p.y);

  // Graceful traveling sinusoidal wing flap (manta swimming wave)
  float wingWave = sin(u_flapPhase - absY * 2.25 + p.x * 1.15);
  float wingAmp = pow(min(1.0, absY / 1.3), 1.35) * 0.34;
  p.z += wingWave * wingAmp;

  // Whip tail trailing sinusoidal undulation
  if (a_role > 1.5 && a_role < 2.5) {
    float tailT = clamp((-p.x - 0.68) / 1.38, 0.0, 1.0);
    p.y += sin(u_flapPhase * 1.1 - tailT * 5.6) * tailT * 0.22;
    p.z += cos(u_flapPhase * 0.85 - tailT * 4.2) * tailT * 0.14;
  }

  // Slight organic breathing twist on cephalic horns
  if (a_role > 0.5 && a_role < 1.5) {
    p.z += sin(u_flapPhase + u_time * 0.8) * 0.03;
  }

  // 2.5D bank (roll around heading axis) and subtle pitch
  p.yz = rot2(u_bank) * p.yz;
  p.xz = rot2(u_pitch) * p.xz;

  // Rotate to face swimming direction
  p.xy = rot2(u_heading) * p.xy;

  // Perspective depth projection for natural 3D wing crossover
  float persp = 1.0 / max(1.65, 2.75 - p.z);
  vec2 local = p.xy * persp * u_scale;
  local.x /= max(u_aspect, 0.15);

  vec2 clip = u_pos * 2.0 - 1.0 + local;
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = clamp(a_size * u_res.y * u_scale * persp * 0.012, 1.2, 7.5);

  // Subtle transparency when gliding behind hero center text so text stays crisp
  vec2 screenUv = u_pos + local * 0.5;
  float centerDist = length((screenUv - vec2(0.5, 0.52)) * vec2(max(u_aspect, 0.2), 1.0));
  float centerDim = smoothstep(0.11, 0.34, centerDist);

  v_shade = a_shade;
  v_colorMix = a_colorMix;
  v_role = a_role;
  v_alpha = mix(0.42, 0.92, centerDim);
}`;

export const MANTA_FS = `#version 300 es
precision highp float;
in float v_shade;
in float v_colorMix;
in float v_role;
in float v_alpha;
uniform float u_dark;
out vec4 outColor;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = length(p);
  float aa = max(fwidth(r), 0.04);
  float mask = 1.0 - smoothstep(0.68 - aa, 0.98 + aa, r);
  if (mask < 0.015) discard;

  // Cool blue-and-white glowing stipple palette (inspired by manta rays video)
  vec3 bodyCol = mix(vec3(0.012, 0.412, 0.631), vec3(0.145, 0.640, 0.935), u_dark);
  vec3 edgeCol = mix(vec3(0.145, 0.690, 0.965), vec3(0.860, 0.955, 1.000), u_dark);
  vec3 base = mix(bodyCol, edgeCol, smoothstep(0.32, 0.96, v_colorMix));

  float light = 0.72 + 0.34 * clamp(v_shade, 0.0, 1.0);
  float rimGlow = exp(-r * r * 2.8) * (0.20 + 0.35 * v_colorMix);
  vec3 color = base * light + edgeCol * rimGlow;
  float roleGain = (v_role > 2.5) ? 1.0 : (v_role > 1.5 ? 0.78 : 0.86);
  float alpha = mask * v_alpha * roleGain;

  outColor = vec4(color * alpha, alpha);
}`;

export const AMBIENT_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 a_position;
layout(location = 1) in vec4 a_seeds;
uniform float u_time;
uniform float u_aspect;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_dark;
out float v_type;
out float v_alpha;
void main() {
  float phase = a_seeds.x + u_time * a_seeds.y;
  float fish = step(0.76, a_seeds.w);
  float x = fract(a_position.x + phase * (0.08 + 0.16 * fish));
  float y = a_position.y + (1.0 - fish) * 0.032 * sin(phase * 1.1 + a_position.x * 8.0) + fish * 0.012 * sin(phase * 2.2);
  vec2 uv = vec2(x, y) + (u_mouse - 0.5) * (0.018 * a_position.z);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.2 + a_position.z * 0.5, 1.0);
  gl_PointSize = clamp(a_seeds.z * (0.9 + a_position.z) * (u_res.y / 620.0), 1.2, fish > 0.5 ? 4.6 : 2.8);
  v_type = fish;
  v_alpha = (0.14 + 0.24 * a_position.z) * (0.65 + 0.35 * sin(phase * 1.7));
}`;

export const AMBIENT_FS = `#version 300 es
precision highp float;
in float v_type;
in float v_alpha;
uniform float u_dark;
out vec4 outColor;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float shape;
  if (v_type > 0.5) {
    float body = 1.0 - smoothstep(0.28, 0.72, abs(p.y) + abs(p.x) * 0.22);
    float tail = 1.0 - smoothstep(0.0, 0.38, abs(p.x + 0.66) + abs(p.y) * 1.5);
    shape = max(body * (1.0 - smoothstep(0.38, 0.9, abs(p.x))), tail * 0.58);
  } else {
    shape = 1.0 - smoothstep(0.52, 1.0, length(p));
  }
  if (shape < 0.02) discard;
  vec3 plankton = mix(vec3(0.18, 0.49, 0.61), vec3(0.36, 0.72, 0.88), u_dark);
  vec3 fish = mix(vec3(0.16, 0.35, 0.41), vec3(0.20, 0.53, 0.70), u_dark);
  vec3 color = mix(plankton, fish, v_type);
  float alpha = shape * v_alpha * (v_type > 0.5 ? 0.5 : 0.7);
  outColor = vec4(color * alpha, alpha);
}`;
