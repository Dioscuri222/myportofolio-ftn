// Procedural WebGL2 2D Sky Blue & Cloud White Cursor-Glow & Contour Field
export function initHeroCanvas(canvas: HTMLCanvasElement | null): () => void {
  if (!canvas) return () => {};
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'low-power',
  });
  if (!gl) return () => {};

  const vsSource = `#version 300 es
  in vec2 a_pos;
  out vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }`;

  const fsSource = `#version 300 es
  precision highp float;
  in vec2 v_uv;
  out vec4 outColor;

  uniform float u_time;
  uniform vec2 u_mouse;
  uniform vec2 u_vel;
  uniform vec2 u_res;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec2 uv = v_uv;
    float aspect = u_res.x / max(u_res.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 mPos = (u_mouse - 0.5) * vec2(aspect, 1.0);

    // Subtle pointer attraction warps the 2D topographic field locally
    float dist = length(p - mPos);
    float warp = exp(-dist * dist * 3.0) * 0.22;
    vec2 warpedP = p + normalize(p - mPos + 0.0001) * warp;

    float n1 = noise(warpedP * 2.3 + vec2(u_time * 0.045, -u_time * 0.03));
    float n2 = noise(warpedP * 4.8 - vec2(u_time * 0.035, u_time * 0.025));
    float elev = n1 * 0.65 + n2 * 0.35;

    float contour = abs(fract(elev * 8.5) - 0.5);
    float line = smoothstep(0.468, 0.494, contour);

    // Dual-layer Sky Blue cursor spotlight
    float outerGlow = exp(-dist * dist * 1.75);
    float coreGlow = exp(-dist * dist * 7.5);
    float speedBoost = clamp(length(u_vel) * 14.0, 0.0, 0.25);

    // Cloud White canvas (#f7fbff) + Soft Mist (#e5f2fe) + Sky Blue (#38bdf8 / #0284c7)
    vec3 cloudBase = vec3(0.969, 0.984, 1.000);
    vec3 skyMist = vec3(0.878, 0.949, 0.996);
    vec3 skyBright = vec3(0.220, 0.741, 0.973);
    vec3 skyDeep = vec3(0.008, 0.518, 0.780);

    // Gentle atmospheric top-to-bottom sky gradient
    vec3 col = mix(skyMist, cloudBase, smoothstep(0.15, 0.95, uv.y));

    // Ambient cursor glow in Sky Blue
    col = mix(col, skyBright, outerGlow * (0.20 + speedBoost * 0.4));
    col = mix(col, mix(skyBright, skyDeep, 0.35), coreGlow * 0.18);

    // Crisp topographic contour lines intensified near the cursor
    float lineAlpha = (0.045 + outerGlow * 0.14) * line;
    col = mix(col, skyDeep, lineAlpha);

    outColor = vec4(col, 1.0);
  }`;

  const compile = (type: number, src: string): WebGLShader | null => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };

  const prog = gl.createProgram();
  if (!prog) return () => {};
  const vs = compile(gl.VERTEX_SHADER, vsSource);
  const fs = compile(gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    gl.deleteProgram(prog);
    return () => {};
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteProgram(prog);
    return () => {};
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );

  const aPos = gl.getAttribLocation(prog, 'a_pos');
  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uMouse = gl.getUniformLocation(prog, 'u_mouse');
  const uVel = gl.getUniformLocation(prog, 'u_vel');
  const uRes = gl.getUniformLocation(prog, 'u_res');

  let mouseX = 0.5;
  let mouseY = 0.5;
  let targetX = 0.5;
  let targetY = 0.5;
  let prevX = 0.5;
  let prevY = 0.5;
  let rafId = 0;

  const resize = () => {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    targetY = Math.max(
      0,
      Math.min(1, 1.0 - (e.clientY - rect.top) / rect.height)
    );
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  resize();

  const prefersReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  const start = performance.now();

  const render = (now: number) => {
    resize();
    prevX = mouseX;
    prevY = mouseY;
    mouseX += (targetX - mouseX) * 0.085;
    mouseY += (targetY - mouseY) * 0.085;

    const velX = mouseX - prevX;
    const velY = mouseY - prevY;
    const t = prefersReduced ? 0.0 : (now - start) * 0.001;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(prog);
    gl.enableVertexAttribArray(aPos);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.uniform1f(uTime, t);
    gl.uniform2f(uMouse, mouseX, mouseY);
    gl.uniform2f(uVel, velX, velY);
    gl.uniform2f(uRes, canvas.width, canvas.height);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (!prefersReduced) {
      rafId = requestAnimationFrame(render);
    }
  };

  rafId = requestAnimationFrame(render);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', resize);
    gl.deleteBuffer(buf);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteProgram(prog);
  };
}
