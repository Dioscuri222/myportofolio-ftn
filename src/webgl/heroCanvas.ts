// Pure WebGL2 Interactive Ocean Backdrop Hero Scene
// Animated ocean caustics/god-rays backdrop + drifting fish/marine snow.
// Live scroll-safe pointer wake, DPR cap 1.5, IntersectionObserver + visibilitychange auto-pause.
import { buildAmbientParticles } from './mantaRayGeometry';
import {
  AMBIENT_FS,
  AMBIENT_VS,
  BACKDROP_FS,
  BACKDROP_VS,
} from './mantaRayShaders';

export type OceanTheme = 'light' | 'dark';

export interface HeroCanvasController {
  setTheme: (theme: OceanTheme) => void;
  destroy: () => void;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(
  gl: WebGL2RenderingContext,
  vsSource: string,
  fsSource: string
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function bindBufferAttrib(
  gl: WebGL2RenderingContext,
  location: number,
  data: Float32Array,
  size: number
): WebGLBuffer | null {
  const buf = gl.createBuffer();
  if (!buf) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  return buf;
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

  const backdropProg = createProgram(gl, BACKDROP_VS, BACKDROP_FS);
  const ambientProg = createProgram(gl, AMBIENT_VS, AMBIENT_FS);
  if (!backdropProg || !ambientProg) {
    if (backdropProg) gl.deleteProgram(backdropProg);
    if (ambientProg) gl.deleteProgram(ambientProg);
    return noop;
  }

  const buffers: WebGLBuffer[] = [];
  const vaos: WebGLVertexArrayObject[] = [];
  const trackBuf = (b: WebGLBuffer | null) => {
    if (b) buffers.push(b);
  };

  // Layer 1: Full-screen underwater backdrop quad
  const backdropVao = gl.createVertexArray();
  if (backdropVao) vaos.push(backdropVao);
  gl.bindVertexArray(backdropVao);
  trackBuf(
    bindBufferAttrib(gl, 0, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2)
  );

  // Layer 2: Ambient marine snow & distant fish silhouettes
  const ambientCount = 175;
  const ambientData = buildAmbientParticles(ambientCount);
  const ambientVao = gl.createVertexArray();
  if (ambientVao) vaos.push(ambientVao);
  gl.bindVertexArray(ambientVao);
  trackBuf(bindBufferAttrib(gl, 0, ambientData.positions, 3));
  trackBuf(bindBufferAttrib(gl, 1, ambientData.seeds, 4));
  gl.bindVertexArray(null);

  // Uniform locations
  const uBackdropRes = gl.getUniformLocation(backdropProg, 'u_res');
  const uBackdropMouse = gl.getUniformLocation(backdropProg, 'u_mouse');
  const uBackdropTime = gl.getUniformLocation(backdropProg, 'u_time');
  const uBackdropDark = gl.getUniformLocation(backdropProg, 'u_dark');

  const uAmbientTime = gl.getUniformLocation(ambientProg, 'u_time');
  const uAmbientAspect = gl.getUniformLocation(ambientProg, 'u_aspect');
  const uAmbientRes = gl.getUniformLocation(ambientProg, 'u_res');
  const uAmbientMouse = gl.getUniformLocation(ambientProg, 'u_mouse');
  const uAmbientDark = gl.getUniformLocation(ambientProg, 'u_dark');

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let mouseX = 0.5;
  let mouseY = 0.5;
  let targetMouseX = 0.5;
  let targetMouseY = 0.5;

  let currentDark = initialTheme === 'dark' ? 1 : 0;
  let targetDark = currentDark;
  let rafId = 0;
  let isInViewport = true;
  let isTabVisible = !document.hidden;

  const prefersReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  const startMs = performance.now();
  let lastFrameMs = startMs;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };

  const drawFrame = (nowMs: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) * 0.001));
    lastFrameMs = nowMs;
    const t = prefersReduced ? 1.4 : (nowMs - startMs) * 0.001;

    if (prefersReduced) {
      currentDark = targetDark;
    } else {
      currentDark += (targetDark - currentDark) * 0.1;
      if (Math.abs(targetDark - currentDark) < 0.002) {
        currentDark = targetDark;
      }
      mouseX += (targetMouseX - mouseX) * Math.min(1, dt * 6);
      mouseY += (targetMouseY - mouseY) * Math.min(1, dt * 6);
    }

    const aspect = canvas.width / Math.max(1, canvas.height);

    // 1. Animated underwater backdrop pass
    gl.disable(gl.BLEND);
    gl.useProgram(backdropProg);
    gl.bindVertexArray(backdropVao);
    gl.uniform2f(uBackdropRes, canvas.width, canvas.height);
    gl.uniform2f(uBackdropMouse, mouseX, mouseY);
    gl.uniform1f(uBackdropTime, t);
    gl.uniform1f(uBackdropDark, currentDark);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // 2. Ambient particles & distant fish pass
    gl.enable(gl.BLEND);
    gl.useProgram(ambientProg);
    gl.bindVertexArray(ambientVao);
    gl.uniform1f(uAmbientTime, t);
    gl.uniform1f(uAmbientAspect, aspect);
    gl.uniform2f(uAmbientRes, canvas.width, canvas.height);
    gl.uniform2f(uAmbientMouse, mouseX, mouseY);
    gl.uniform1f(uAmbientDark, currentDark);
    gl.drawArrays(gl.POINTS, 0, ambientCount);

    gl.bindVertexArray(null);
  };

  const render = (nowMs: number) => {
    rafId = 0;
    if (!isInViewport || !isTabVisible) return;
    drawFrame(nowMs);
    if (!prefersReduced) {
      rafId = requestAnimationFrame(render);
    }
  };

  const startLoop = () => {
    if (prefersReduced || rafId !== 0 || !isInViewport || !isTabVisible) return;
    lastFrameMs = performance.now();
    rafId = requestAnimationFrame(render);
  };

  const stopLoop = () => {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!isInViewport) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const insideY = e.clientY >= rect.top - 40 && e.clientY <= rect.bottom + 40;
    if (!insideY) return;
    targetMouseX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    targetMouseY = Math.max(
      0,
      Math.min(1, 1.0 - (e.clientY - rect.top) / rect.height)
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
      buffers.forEach((b) => gl.deleteBuffer(b));
      vaos.forEach((v) => gl.deleteVertexArray(v));
      gl.deleteProgram(backdropProg);
      gl.deleteProgram(ambientProg);
    },
  };
}
