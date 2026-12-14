// Procedural WebGL2 2D Ocean Surface, Caustics & Bathymetric Contour Field
// Supports real-time theme crossfade between Sunlit Shallows (light) & Deep Pelagic (dark).
export type OceanTheme = 'light' | 'dark';

export interface HeroCanvasController {
  setTheme: (theme: OceanTheme) => void;
  destroy: () => void;
}

export function initHeroCanvas(
  canvas: HTMLCanvasElement | null,
  initialTheme: OceanTheme = 'light'
): HeroCanvasController {
  const noop: HeroCanvasController = {
    setTheme: () => {},
    destroy: () => {},
  };
  if (!canvas) return noop;

  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'low-power',
  });
  if (!gl) return noop;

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
  uniform float u_dark;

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

  // Layered wave interference for organic ocean swells and refracted caustics
  float oceanHeight(vec2 p, float t) {
    float w1 = sin(p.x * 2.4 + p.y * 1.1 + t * 0.42) * 0.35;
    float w2 = cos(p.x * 1.6 - p.y * 2.7 - t * 0.31) * 0.30;
    float w3 = sin((p.x + p.y) * 3.8 - t * 0.55) * 0.16;
    float n  = noise(p * 2.2 + vec2(t * 0.08, -t * 0.06)) * 0.65;
    return w1 + w2 + w3 + n;
  }

  float causticPattern(vec2 p, float t) {
    vec2 q = p * 2.6;
    float a = sin(q.x + sin(q.y * 1.15 + t * 0.38)) * cos(q.y + cos(q.x * 1.1 - t * 0.32));
    float b = sin(q.x * 1.45 - q.y * 0.9 + t * 0.27) * cos(q.x * 0.85 + q.y * 1.35 - t * 0.41);
    float c = abs(a + b * 0.65);
    return pow(clamp(1.0 - c * 0.85, 0.0, 1.0), 3.4);
  }

  void main() {
    vec2 uv = v_uv;
    float aspect = u_res.x / max(u_res.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 mPos = (u_mouse - 0.5) * vec2(aspect, 1.0);

    // Pointer-driven water wake & concentric swell ripple
    float dist = length(p - mPos);
    float speedBoost = clamp(length(u_vel) * 16.0, 0.0, 0.35);
    float ripple = sin(dist * 18.0 - u_time * 3.2) * exp(-dist * 3.8) * (0.045 + speedBoost * 0.08);
    vec2 flowP = p + normalize(p - mPos + 0.0001) * (ripple + exp(-dist * dist * 3.2) * 0.12);

    float h1 = oceanHeight(flowP, u_time);
    float h2 = noise(flowP * 4.4 - vec2(u_time * 0.05, u_time * 0.04));
    float depthField = h1 * 0.55 + h2 * 0.45;

    // Bathymetric nautical contour rings
    float contour = abs(fract(depthField * 4.5) - 0.5);
    float bathyLine = smoothstep(0.468, 0.494, contour);

    // Refracted sunlight caustics
    float caustics = causticPattern(flowP, u_time);

    // Soft downward sun-shaft gradient from the water surface
    float rays = pow(max(0.0, sin(flowP.x * 3.4 + flowP.y * 1.35 + u_time * 0.16) * 0.5 + 0.5), 3.0);
    float surfaceRay = rays * smoothstep(0.12, 0.96, uv.y);

    // Cursor wake illumination
    float wakeOuter = exp(-dist * dist * 2.1);
    float wakeCore  = exp(-dist * dist * 7.0);

    // ── LIGHT PALETTE: Bright Sky-Ocean (keeps center bright for >= 10:1 dark ink) ──
    vec3 lightSurface = vec3(0.949, 0.976, 1.000); // #F2F9FF airy sky mist
    vec3 lightLagoon  = vec3(0.812, 0.918, 0.996); // #CFEAFE sunlit sky blue
    vec3 lightReef    = vec3(0.490, 0.827, 0.988); // #7DD3FC bright sky ripple
    vec3 lightLineCol = vec3(0.008, 0.467, 0.741); // #0277BD sky-ocean contour

    vec3 lightCol = mix(lightLagoon, lightSurface, smoothstep(0.06, 0.88, uv.y));
    lightCol = mix(lightCol, vec3(0.985, 0.996, 1.0), caustics * 0.36);
    lightCol = mix(lightCol, lightReef, wakeOuter * (0.22 + speedBoost * 0.28));
    lightCol = mix(lightCol, lightSurface, surfaceRay * 0.20);
    lightCol = mix(lightCol, lightLineCol, (0.05 + wakeOuter * 0.12) * bathyLine);

    // ── DARK PALETTE: Twilight Sky-Ocean (keeps center rich for >= 10:1 light text) ──
    vec3 darkAbyss    = vec3(0.039, 0.145, 0.251); // #0A2540 twilight sky blue
    vec3 darkPelagic  = vec3(0.063, 0.231, 0.388); // #103B63 horizon azure
    vec3 darkCurrent  = vec3(0.008, 0.518, 0.780); // #0284C7 vivid sky current
    vec3 darkBio      = vec3(0.220, 0.741, 0.973); // #38BDF8 luminous sky blue

    vec3 darkCol = mix(darkAbyss, darkPelagic, smoothstep(0.08, 0.96, uv.y));
    darkCol = mix(darkCol, darkCurrent, surfaceRay * 0.28 + caustics * 0.24);
    darkCol = mix(darkCol, darkCurrent, wakeOuter * (0.26 + speedBoost * 0.32));
    darkCol = mix(darkCol, darkBio, wakeCore * 0.14 + caustics * wakeOuter * 0.12);
    darkCol = mix(darkCol, darkBio, (0.055 + wakeOuter * 0.14) * bathyLine);

    vec3 finalCol = mix(lightCol, darkCol, u_dark);
    outColor = vec4(finalCol, 1.0);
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
  if (!prog) return noop;
  const vs = compile(gl.VERTEX_SHADER, vsSource);
  const fs = compile(gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    gl.deleteProgram(prog);
    return noop;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteProgram(prog);
    return noop;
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
  const uDark = gl.getUniformLocation(prog, 'u_dark');

  // Bind static geometry & program once instead of every frame
  gl.useProgram(prog);
  gl.enableVertexAttribArray(aPos);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  let mouseX = 0.5;
  let mouseY = 0.5;
  let targetX = 0.5;
  let targetY = 0.5;
  let prevX = 0.5;
  let prevY = 0.5;
  let currentDark = initialTheme === 'dark' ? 1 : 0;
  let targetDark = currentDark;
  let rafId = 0;
  let isInViewport = true;
  let isTabVisible = !document.hidden;
  let cachedRect = canvas.getBoundingClientRect();

  const prefersReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  const start = performance.now();

  const resize = () => {
    if (!canvas) return;
    cachedRect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(cachedRect.width * dpr));
    const h = Math.max(1, Math.floor(cachedRect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };

  const drawFrame = (now: number) => {
    prevX = mouseX;
    prevY = mouseY;
    mouseX += (targetX - mouseX) * 0.085;
    mouseY += (targetY - mouseY) * 0.085;

    if (prefersReduced) {
      currentDark = targetDark;
    } else {
      currentDark += (targetDark - currentDark) * 0.1;
      if (Math.abs(targetDark - currentDark) < 0.002) {
        currentDark = targetDark;
      }
    }

    const velX = mouseX - prevX;
    const velY = mouseY - prevY;
    const t = prefersReduced ? 1.4 : (now - start) * 0.001;

    gl.uniform1f(uTime, t);
    gl.uniform2f(uMouse, mouseX, mouseY);
    gl.uniform2f(uVel, velX, velY);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uDark, currentDark);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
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
    rafId = requestAnimationFrame(render);
  };

  const stopLoop = () => {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!isInViewport || !cachedRect.width || !cachedRect.height) return;
    targetX = Math.max(0, Math.min(1, (e.clientX - cachedRect.left) / cachedRect.width));
    targetY = Math.max(
      0,
      Math.min(1, 1.0 - (e.clientY - cachedRect.top) / cachedRect.height)
    );
  };

  const onResize = () => {
    resize();
    if (prefersReduced) {
      drawFrame(performance.now());
    }
  };

  const onVisibilityChange = () => {
    isTabVisible = !document.hidden;
    if (isTabVisible && isInViewport) {
      startLoop();
    } else {
      stopLoop();
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      const visible = entries.some((entry) => entry.isIntersecting);
      isInViewport = visible;
      if (visible && isTabVisible) {
        cachedRect = canvas.getBoundingClientRect();
        if (prefersReduced) {
          drawFrame(performance.now());
        } else {
          startLoop();
        }
      } else {
        stopLoop();
      }
    },
    { rootMargin: '120px 0px' }
  );
  io.observe(canvas);

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  resize();
  if (prefersReduced) {
    drawFrame(performance.now());
  } else {
    startLoop();
  }

  return {
    setTheme(theme: OceanTheme) {
      targetDark = theme === 'dark' ? 1 : 0;
      if (prefersReduced) {
        drawFrame(performance.now());
      } else if (isInViewport && isTabVisible) {
        startLoop();
      }
    },
    destroy() {
      stopLoop();
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      gl.deleteBuffer(buf);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(prog);
    },
  };
}
