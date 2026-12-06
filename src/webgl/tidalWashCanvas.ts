// Procedural WebGL2 Scroll-Driven Tidal Wash Transition Shader
// Renders a turbulent, painterly ocean-foam & pelagic wash curtain that sweeps
// upward across the viewport as the user scrolls between portfolio chapters.
import type { OceanTheme } from './heroCanvas';

export type TidalWashVariant = 'pelagic' | 'seafoam';

export interface TidalWashState {
  progress: number; // 0 = hidden below, 0.5 = full screen wash, 1 = exited above
  variant: TidalWashVariant;
  theme: OceanTheme;
}

export interface TidalWashController {
  update: (state: TidalWashState) => void;
  destroy: () => void;
}

export function initTidalWashCanvas(
  canvas: HTMLCanvasElement | null
): TidalWashController {
  const noop: TidalWashController = {
    update: () => {},
    destroy: () => {},
  };
  if (!canvas) return noop;

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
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

  uniform float u_progress; // 0..1
  uniform float u_time;
  uniform vec2 u_res;
  uniform float u_isSeafoam; // 0 = pelagic dark wash, 1 = seafoam light wash
  uniform float u_isDarkTheme;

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

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.08 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    if (u_progress <= 0.002 || u_progress >= 0.998) {
      outColor = vec4(0.0);
      return;
    }

    vec2 uv = v_uv;
    float aspect = u_res.x / max(u_res.y, 1.0);

    // Organic jagged wave front (Silver Palace ink-wash energy adapted to seafoam tide)
    float swell = sin(uv.x * 5.2 + u_progress * 3.8 + u_time * 0.6) * 0.048
                + cos(uv.x * 11.5 - u_progress * 5.4) * 0.022;
    float coarse = fbm(vec2(uv.x * aspect * 3.2, uv.y * 2.4 - u_progress * 2.1));
    float fine   = fbm(vec2(uv.x * aspect * 11.0 + 4.3, uv.y * 9.5 - u_progress * 4.5));
    float spray  = noise(vec2(uv.x * aspect * 28.0, uv.y * 24.0 - u_progress * 6.0));

    float edgeDisp = swell + (coarse - 0.5) * 0.24 + (fine - 0.5) * 0.11;

    // Leading crest sweeps UP from y=0 -> y=1.35 during progress 0..0.52
    float leadT = clamp(u_progress / 0.52, 0.0, 1.0);
    float leadSmooth = leadT * leadT * (3.0 - 2.0 * leadT);
    float leadY = mix(-0.22, 1.28, leadSmooth);

    // Trailing retreat sweeps UP from y=0 -> y=1.35 during progress 0.48..1.0
    float trailT = clamp((u_progress - 0.48) / 0.52, 0.0, 1.0);
    float trailSmooth = trailT * trailT * (3.0 - 2.0 * trailT);
    float trailY = mix(-0.26, 1.28, trailSmooth);

    float yPerturbed = uv.y + edgeDisp;
    float leadMask  = 1.0 - smoothstep(leadY - 0.045, leadY + 0.015, yPerturbed);
    float trailMask = smoothstep(trailY - 0.02, trailY + 0.045, yPerturbed);
    float bodyAlpha = clamp(leadMask * trailMask, 0.0, 1.0);

    // Frothy turbulent crest bands along both leading & trailing edges
    float leadCrest  = exp(-abs(yPerturbed - leadY) * 24.0) * leadMask;
    float trailCrest = exp(-abs(yPerturbed - trailY) * 22.0) * trailMask;
    float foamBand   = clamp((leadCrest + trailCrest) * (0.55 + fine * 0.85), 0.0, 1.0);

    // Sea-spray droplets slightly ahead of the wave crest
    float aheadLead = smoothstep(leadY - 0.02, leadY + 0.09, yPerturbed)
                    * (1.0 - smoothstep(leadY + 0.06, leadY + 0.16, yPerturbed));
    float droplet = smoothstep(0.76, 0.90, spray * fine * 1.45) * aheadLead;

    // Internal bathymetric current texture inside the wash body
    float contour = abs(fract((coarse * 0.7 + uv.y * 0.5) * 6.0) - 0.5);
    float bathyLine = smoothstep(0.455, 0.492, contour) * 0.16;

    // Bright Sky-Horizon Wash Palette (#0C4A6E -> #0284C7 + frothy #E0F2FE crest)
    vec3 pelagicBase  = mix(vec3(0.047, 0.290, 0.431), vec3(0.008, 0.518, 0.780), coarse * 0.85);
    vec3 pelagicLine  = vec3(0.490, 0.827, 0.988); // #7DD3FC bright sky line
    vec3 pelagicFoam  = vec3(0.902, 0.965, 1.000); // #E6F6FF frothy sky-white foam
    vec3 pelagicCol   = mix(pelagicBase, pelagicLine, bathyLine * 1.15);
    pelagicCol        = mix(pelagicCol, pelagicLine, foamBand * 0.5);
    pelagicCol        = mix(pelagicCol, pelagicFoam, pow(foamBand, 1.55) * 0.92);

    // Airy Sky-Foam Wash Palette (#F2F9FF -> #D6ECFD + #0277BD sky contour edge)
    vec3 seafoamBase  = mix(vec3(0.949, 0.976, 1.000), vec3(0.839, 0.925, 0.992), coarse);
    vec3 seafoamLine  = vec3(0.008, 0.467, 0.741); // #0277BD
    vec3 seafoamEdge  = mix(vec3(0.008, 0.467, 0.741), vec3(0.220, 0.741, 0.973), u_isDarkTheme * 0.6);
    vec3 seafoamCol   = mix(seafoamBase, seafoamLine, bathyLine * 0.8);
    seafoamCol        = mix(seafoamCol, seafoamEdge, pow(foamBand, 1.35) * 0.65);

    vec3 col = mix(pelagicCol, seafoamCol, u_isSeafoam);
    float alpha = clamp(bodyAlpha + droplet * 0.65, 0.0, 1.0);

    // Premultiplied alpha output
    outColor = vec4(col * alpha, alpha);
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
  const uProgress = gl.getUniformLocation(prog, 'u_progress');
  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uRes = gl.getUniformLocation(prog, 'u_res');
  const uIsSeafoam = gl.getUniformLocation(prog, 'u_isSeafoam');
  const uIsDarkTheme = gl.getUniformLocation(prog, 'u_isDarkTheme');

  const start = performance.now();
  let lastWasCleared = false;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });

  const renderState = (state: TidalWashState) => {
    if (state.progress <= 0.002 || state.progress >= 0.998) {
      if (!lastWasCleared) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        lastWasCleared = true;
      }
      return;
    }

    lastWasCleared = false;
    resize();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(prog);
    gl.enableVertexAttribArray(aPos);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.uniform1f(uProgress, state.progress);
    gl.uniform1f(uTime, (performance.now() - start) * 0.001);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uIsSeafoam, state.variant === 'seafoam' ? 1.0 : 0.0);
    gl.uniform1f(uIsDarkTheme, state.theme === 'dark' ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  return {
    update: renderState,
    destroy() {
      window.removeEventListener('resize', resize);
      gl.deleteBuffer(buf);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(prog);
    },
  };
}
