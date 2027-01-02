"use client";

import * as React from "react";
import { SKY_GUST_EVENT, type SkyGustDetail } from "@/lib/vfx-bus";

/* -------------------------------------------------------------------------- */
/* Meghdoot Sky — a volumetric sea of clouds, raymarched in a fragment shader  */
/*                                                                            */
/* Meghdoot means "cloud messenger", so the workspace flies above the clouds:  */
/*  - dark theme is a moonlit night, light theme is morning; the switch is a   */
/*    real sunrise / sunset, not a palette swap                                */
/*  - the cloud deck parts softly under the cursor                             */
/*  - changing page sends a gust through the sky (see lib/vfx-bus)             */
/*                                                                            */
/* It renders at a fraction of the viewport, paces itself to ~30fps when       */
/* nothing is happening, lowers its own resolution on slow GPUs and stops      */
/* completely when the tab is hidden. Without WebGL2 the wallpaper's static    */
/* gradient underneath simply stays visible.                                   */
/* -------------------------------------------------------------------------- */

const VERTEX_SHADER = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D uNoise;
uniform vec2  uRes;
uniform float uTime;
uniform vec3  uCam;     // world position of the camera
uniform vec2  uLook;    // yaw / pitch offset from the pointer
uniform float uFocal;   // focal length, shortens while a gust is blowing
uniform float uDay;     // 0 = night, 1 = day
uniform vec3  uLight;   // direction towards the moon / sun
uniform vec3  uPart;    // xz of the cursor on the cloud deck, strength
uniform vec3  uFlash;   // xz of a lightning cell, intensity
out vec4 outColor;

float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 uv = i.xy + vec2(59.0, 113.0) * i.z + f.xy + 0.5;
  vec2 s = textureLod(uNoise, uv / 256.0, 0.0).rg;
  return mix(s.r, s.g, f.z);
}

// Signed "how deep inside a cloud am I": above 0 is vapour, below 0 is open air.
// Billowed octaves (folded noise) give the round cauliflower tops of real cumulus.
float cloudTop(vec2 p) {
  float swell = vnoise(vec3(p.x * 0.21, 0.5, p.y * 0.21));
  float tower = smoothstep(0.56, 0.94, vnoise(vec3(p.x * 0.10 + 7.0, 4.5, p.y * 0.10)));
  float top = mix(-1.25, -0.25, swell) + tower * 1.25;

  vec2 d = p - uPart.xy;
  return top - uPart.z * exp(-dot(d, d) * 1.1);
}

float cloud(vec3 p, float top, int octaves) {
  vec3 q = p * vec3(0.80, 0.95, 0.80) - vec3(0.0, uTime * 0.03, 0.0);
  float shape = 1.15 * vnoise(q);
  float amp = 0.62;
  q = q * 1.9 + vec3(1.7, 9.2, 3.1);
  for (int i = 1; i < 5; i++) {
    if (i >= octaves) break;
    shape += amp * abs(2.0 * vnoise(q) - 1.0);
    q = q * 2.07 + vec3(4.3, 1.9, 7.7);
    amp *= 0.5;
  }
  return (top - p.y) + shape - 0.78;
}
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 skyColor(vec3 rd) {
  float h = clamp(rd.y * 2.7, 0.0, 1.0);
  vec3 night = mix(vec3(0.050, 0.108, 0.196), vec3(0.010, 0.018, 0.045), pow(h, 0.55));
  vec3 day   = mix(vec3(0.900, 0.950, 0.990), vec3(0.560, 0.755, 0.955), pow(h, 0.70));
  vec3 col = mix(night, day, uDay);

  float toLight = max(dot(rd, uLight), 0.0);
  float aura = 0.26 * pow(toLight, 24.0) + 0.42 * pow(toLight, 340.0);
  vec3 moonlit = col + vec3(0.30, 0.46, 0.78) * aura;
  vec3 sunlit = mix(col, vec3(1.0, 0.985, 0.945), clamp(aura * 1.45, 0.0, 0.97));
  return mix(moonlit, sunlit, uDay);
}

vec3 heavens(vec3 rd, vec2 uv) {
  vec3 col = skyColor(rd);

  // Stars: one candidate per cell, soft edged so they survive the upscale
  vec2 sp = rd.xy / rd.z * 46.0;
  vec2 cell = floor(sp);
  float rnd = hash21(cell);
  if (rnd > 0.86) {
    vec2 centre = vec2(hash21(cell + 3.1), hash21(cell + 8.7)) * 0.6 + 0.2;
    float r = length(fract(sp) - centre);
    float twinkle = 0.65 + 0.35 * sin(uTime * (0.8 + rnd * 2.0) + rnd * 60.0);
    float star = smoothstep(0.13, 0.0, r) * (rnd - 0.84) * 6.0 * twinkle;
    col += vec3(0.78, 0.88, 1.0) * star * (1.0 - uDay) * smoothstep(0.0, 0.14, rd.y);
  }

  // Moon / sun, measured on screen so perspective cannot stretch it
  vec2 centreUv = vec2(uLight.x, uLight.y) / uLight.z * uFocal - uLook;
  centreUv.y = (centreUv.y + 0.22) / 0.62;
  vec2 m = (uv - centreUv) / 0.088;
  float r2 = dot(m, m);
  float aa = 3.0 / (uRes.y * 0.088);
  float disc = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, sqrt(r2));
  if (disc > 0.0) {
    vec3 n = vec3(m, sqrt(max(1.0 - r2, 0.0)));
    float relief = vnoise(n * 2.1 + 4.0) * 0.62 + vnoise(n * 5.3 + 9.0) * 0.38;
    float shade = smoothstep(-0.25, 0.75, dot(n, normalize(vec3(-0.45, 0.35, 0.8))));
    vec3 moon = vec3(0.93, 0.96, 1.0) * mix(0.60, 1.0, smoothstep(0.28, 0.62, relief)) * mix(0.35, 1.0, shade);
    vec3 sun = vec3(1.0, 0.998, 0.985);
    col = mix(col, mix(moon, sun, uDay), disc * mix(0.96, 0.9, uDay));
  }  return col;
}

void main() {
  vec2 uv = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;
  vec3 rd = normalize(vec3(uv.x + uLook.x, uv.y * 0.62 - 0.22 + uLook.y, uFocal));
  vec3 ro = uCam;

  vec3 background = heavens(rd, uv);
  vec3 haze = skyColor(normalize(vec3(rd.x, max(rd.y, 0.015), rd.z)));

  vec3 shadow = mix(vec3(0.016, 0.030, 0.068), vec3(0.640, 0.735, 0.860), uDay);
  vec3 body   = mix(vec3(0.078, 0.128, 0.225), vec3(0.880, 0.925, 0.980), uDay);
  vec3 rim    = mix(vec3(0.440, 0.580, 0.820), vec3(1.000, 0.985, 0.950), uDay);

  // Clouds scatter light forward, so their edges glow towards the moon / sun
  float forward = pow(max(dot(rd, uLight), 0.0), 6.0);

  // Start at the top of the cloud slab; rays above it only meet far towers
  const float SLAB_TOP = 1.0;
  float t = rd.y < -0.001 ? max((ro.y - SLAB_TOP) / -rd.y, 0.0) : 2.0;
  // Interleaved gradient noise hides the step edges; it does not change over time
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  t += 0.05 * dither * (1.0 + t * 0.3);

  vec3 acc = vec3(0.0);
  float alpha = 0.0;

  for (int i = 0; i < 52; i++) {
    vec3 p = ro + rd * t;
    if (alpha > 0.98 || t > 30.0 || p.y < -2.6 || (rd.y > 0.0 && p.y > 1.9)) break;

    int octaves = t < 4.0 ? 5 : (t < 9.0 ? 4 : 3);
    float top = cloudTop(p.xz);
    // Nothing billows more than ~1.4 above the deck, so skip the detail up there
    if (p.y > top + 1.4) { t += max(0.12, (p.y - top - 1.4) * 0.6); continue; }
    float inside = cloud(p, top, octaves);
    float fine = 0.075 + 0.026 * t;

    if (inside > 0.0) {
      // Light reaching this point, from how fast the vapour thins out towards the source
      float ahead = cloud(p + uLight * 0.34, top, 2);
      float above = cloud(p + vec3(0.0, 0.30, 0.0), top, 2);
      float facing = smoothstep(-0.18, 0.42, inside - ahead);
      float crown = smoothstep(-0.05, 0.42, inside - above);

      vec3 c = mix(shadow, body, crown * smoothstep(-1.7, 0.3, p.y));
      c += rim * facing * (0.20 + 1.15 * forward) * mix(0.62, 0.16, uDay);

      vec2 fd = p.xz - uFlash.xy;
      c += vec3(0.50, 0.66, 1.0) * uFlash.z * exp(-dot(fd, fd) * 0.22) * (1.1 - crown * 0.55);

      c = mix(c, haze, 1.0 - exp(-t * t * 0.0040));

      float a = 1.0 - exp(-smoothstep(0.0, 0.42, inside) * 7.5 * fine);
      acc += (1.0 - alpha) * a * c;
      alpha += (1.0 - alpha) * a;
      t += fine;
    } else {
      // Open air: stride towards the surface instead of sampling emptiness
      t += max(fine, -inside * 0.55);
    }
  }
  vec3 col = acc + (1.0 - alpha) * background;
  col += (dither - 0.5) / 190.0;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

/** R channel is the G channel shifted by one z-slice, so a single fetch yields both slices. */
function createNoiseTexture(gl: WebGL2RenderingContext): WebGLTexture | null {
  const size = 256;
  let seed = 20260815;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) | 0;
    return (seed >>> 24) & 255;
  };
  const base = new Uint8Array(size * size);
  for (let i = 0; i < base.length; i++) base[i] = random();

  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const o = (y * size + x) * 4;
      data[o] = base[y * size + x]!;
      data[o + 1] = base[((y + 113) & 255) * size + ((x + 59) & 255)]!;
      data[o + 3] = 255;
    }
  }

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  return texture;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("[LivingSky] shader compile failed:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

interface SkyResources {
  program: WebGLProgram;
  texture: WebGLTexture | null;
  buffer: WebGLBuffer | null;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

const UNIFORMS = [
  "uNoise", "uRes", "uTime", "uCam", "uLook", "uFocal", "uDay", "uLight", "uPart", "uFlash",
] as const;

function createResources(gl: WebGL2RenderingContext): SkyResources | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("[LivingSky] program link failed:", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  // One oversized triangle covers the viewport
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const texture = createNoiseTexture(gl);
  const uniforms: SkyResources["uniforms"] = {};
  for (const name of UNIFORMS) uniforms[name] = gl.getUniformLocation(program, name);

  return { program, texture, buffer, uniforms };
}

/** Once a slow GPU has made us lower the resolution, keep it low for the session. */
let sessionQuality = 1;
const PIXEL_BUDGET = 260_000;

const FOCAL = 1.35;
const CAMERA_HEIGHT = 1.28;
const DECK_HEIGHT = -0.15;

export type LivingSkySpeed = "adaptive" | "ultra" | "normal" | "slow" | "paused";

export const LivingSky = React.memo(function LivingSky({
  isDark,
  speed,
  calm,
}: {
  isDark: boolean;
  speed: LivingSkySpeed;
  /** Render a single still frame (reduced motion). */
  calm: boolean;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = React.useState(false);
  // Theme changes ease the running sky instead of rebuilding it
  const dayTargetRef = React.useRef(isDark ? 0 : 1);
  const requestStillRef = React.useRef<(() => void) | null>(null);

  React.useEffect(() => {
    dayTargetRef.current = isDark ? 0 : 1;
    requestStillRef.current?.();
  }, [isDark]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    let resources = createResources(gl);
    if (!resources) return;

    const still = calm || speed === "paused";
    const windSpeed = speed === "slow" ? 0.06 : speed === "ultra" ? 0.24 : 0.13;
    let quality = sessionQuality;

    let frameId: number | null = null;
    let disposed = false;
    let shown = false;
    let lastFrame = 0;
    let lastDraw = 0;

    const sky = {
      time: 40,
      camX: 3.4,
      camZ: 0,
      day: dayTargetRef.current,
      gust: 0,
      drift: 0,
      lookX: 0,
      lookY: 0,
      partX: 0,
      partZ: 3,
      part: 0,
      partTarget: 0,
      flash: 0,
      flashX: 0,
      flashZ: 8,
      flashAt: 49 + Math.random() * 10,
      flashPhase: -1,
    };
    const pointer = { nx: 0, ny: 0, seen: false, movedAt: -10_000 };

    const resize = () => {
      // Cost is set by a pixel budget, so a 4K monitor costs no more than a laptop
      const area = Math.max(1, window.innerWidth * window.innerHeight);
      const scale = Math.min(0.5, Math.sqrt((PIXEL_BUDGET * quality) / area));
      const w = Math.max(1, Math.round(window.innerWidth * scale));
      const h = Math.max(1, Math.round(window.innerHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    const draw = () => {
      if (!resources) return;
      const u = resources.uniforms;
      const aspect = canvas.width / canvas.height;

      // Keep the moon / sun in the open gutter at the top right at any aspect ratio
      const lx = Math.min(aspect * 0.86, 1.9);
      const ly = 0.68 * 0.62 - 0.22;
      const len = Math.hypot(lx, ly, FOCAL);

      gl.useProgram(resources.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, resources.texture);
      gl.uniform1i(u.uNoise!, 0);
      gl.uniform2f(u.uRes!, canvas.width, canvas.height);
      gl.uniform1f(u.uTime!, sky.time);
      gl.uniform3f(u.uCam!, sky.camX, CAMERA_HEIGHT + Math.sin(sky.time * 0.31) * 0.035, sky.camZ);
      gl.uniform2f(u.uLook!, sky.lookX, sky.lookY);
      gl.uniform1f(u.uFocal!, FOCAL - Math.min(Math.abs(sky.gust) * 0.035, 0.16));
      gl.uniform1f(u.uDay!, sky.day);
      gl.uniform3f(u.uLight!, lx / len, ly / len, FOCAL / len);
      gl.uniform3f(u.uPart!, sky.camX + sky.partX, sky.camZ + sky.partZ, sky.part);
      gl.uniform3f(u.uFlash!, sky.camX + sky.flashX, sky.camZ + sky.flashZ, sky.flash);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!shown) {
        shown = true;
        setReady(true);
      }
    };

    const step = (dt: number, now: number) => {
      sky.time += dt;

      // Wind: steady drift plus a gust that spends itself
      sky.camZ += (windSpeed + sky.gust) * dt;
      sky.camX += sky.drift * dt;
      sky.gust *= Math.exp(-dt / 0.42);
      sky.drift *= Math.exp(-dt / 0.5);

      // Sunrise / sunset. While the page is still waking up the saved theme arrives late, so take it as is
      sky.day = sky.time < 41.5
        ? dayTargetRef.current
        : sky.day + (dayTargetRef.current - sky.day) * (1 - Math.exp(-dt / 0.55));

      // The camera leans a little towards the pointer, which gives the deck real parallax
      const settle = 1 - Math.exp(-dt / 0.5);
      sky.lookX += (pointer.nx * 0.045 - sky.lookX) * settle;
      sky.lookY += (pointer.ny * 0.022 - sky.lookY) * settle;

      // Where the cursor's ray meets the cloud deck
      if (pointer.seen) {
        const aspect = canvas.width / canvas.height;
        const rx = pointer.nx * aspect + sky.lookX;
        const ry = pointer.ny * 0.62 - 0.22 + sky.lookY;
        if (ry < -0.05) {
          const dist = Math.min((CAMERA_HEIGHT - DECK_HEIGHT) / -ry, 9);
          const follow = 1 - Math.exp(-dt / 0.16);
          sky.partX += (rx * dist - sky.partX) * follow;
          sky.partZ += (FOCAL * dist - sky.partZ) * follow;
          sky.partTarget = now - pointer.movedAt < 900 ? 0.95 : 0;
        } else {
          sky.partTarget = 0;
        }
      }
      // Clouds open quickly and close slowly, like displaced vapour
      const partTau = sky.partTarget > sky.part ? 0.28 : 1.5;
      sky.part += (sky.partTarget - sky.part) * (1 - Math.exp(-dt / partTau));

      // Distant lightning, night only: two soft swells, far under the 3-per-second flash limit
      if (sky.flashPhase >= 0) {
        sky.flashPhase += dt;
        const p = sky.flashPhase;
        const first = Math.exp(-Math.pow((p - 0.12) / 0.09, 2)) * 0.5;
        const second = p > 0.35 ? Math.exp(-(p - 0.55) / 0.38) * Math.min((p - 0.35) / 0.2, 1) * 0.85 : 0;
        sky.flash = (first + second) * (1 - sky.day);
        if (p > 2.6) {
          sky.flashPhase = -1;
          sky.flash = 0;
          sky.flashAt = sky.time + 16 + Math.random() * 18;
        }
      } else if (sky.time > sky.flashAt && sky.day < 0.2) {
        sky.flashPhase = 0;
        sky.flashX = (Math.random() - 0.5) * 13;
        sky.flashZ = 6 + Math.random() * 7;
      }
    };

    // ── Adaptive quality: if frames keep arriving late, draw fewer pixels ──
    let lateFrames = 0;
    let sampledFrames = 0;
    const watchBudget = (interval: number, target: number) => {
      if (interval > 250) return; // tab switch or debugger, not a slow GPU
      sampledFrames++;
      if (interval > target * 1.75) lateFrames++;
      if (sampledFrames < 45) return;
      if (lateFrames > 18 && quality > 0.3) {
        quality = Math.max(0.3, quality * 0.68);
        sessionQuality = quality;
        resize();
      }
      lateFrames = 0;
      sampledFrames = 0;
    };

    const loop = (now: number) => {
      if (disposed) return;
      frameId = requestAnimationFrame(loop);

      const lively =
        speed === "ultra" ||
        Math.abs(sky.gust) > 0.25 ||
        sky.flashPhase >= 0 ||
        Math.abs(dayTargetRef.current - sky.day) > 0.01 ||
        now - pointer.movedAt < 700;
      const target = lively ? 1000 / 60 : 1000 / 30;
      const sinceDraw = now - lastDraw;
      if (sinceDraw < target - 2) return;

      const dt = Math.min((now - (lastFrame || now)) / 1000, 0.05);
      if (lastDraw) watchBudget(sinceDraw, target);
      lastFrame = now;
      lastDraw = now;
      step(dt, now);
      draw();
    };

    const start = () => {
      if (disposed || still || document.hidden || frameId !== null) return;
      lastFrame = 0;
      lastDraw = 0;
      frameId = requestAnimationFrame(loop);
    };
    const stop = () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = null;
    };
    const drawStill = () => {
      if (!still || disposed) return;
      sky.day = dayTargetRef.current;
      draw();
    };
    requestStillRef.current = drawStill;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer.nx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ny = 1 - (e.clientY / window.innerHeight) * 2;
      pointer.seen = true;
      pointer.movedAt = performance.now();
    };
    const onGust = (e: Event) => {
      const { direction, strength } = (e as CustomEvent<SkyGustDetail>).detail;
      sky.gust = Math.min(sky.gust + 4.2 * strength, 5.5);
      sky.drift = Math.max(-3, Math.min(3, sky.drift + direction * 1.5 * strength));
    };
    const onResize = () => {
      resize();
      if (still) drawStill();
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onContextLost = (e: Event) => {
      e.preventDefault();
      stop();
      resources = null;
      shown = false;
      setReady(false);
    };
    const onContextRestored = () => {
      resources = createResources(gl);
      resize();
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (still) drawStill();
      else start();
    };

    resize();
    gl.viewport(0, 0, canvas.width, canvas.height);

    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);
    if (!still) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener(SKY_GUST_EVENT, onGust);
    }

    if (still) drawStill();
    else start();

    return () => {
      disposed = true;
      stop();
      requestStillRef.current = null;
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener(SKY_GUST_EVENT, onGust);
      if (resources) {
        gl.deleteProgram(resources.program);
        gl.deleteTexture(resources.texture);
        gl.deleteBuffer(resources.buffer);
      }
    };
  }, [speed, calm]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-living-sky=""
      className="absolute inset-0 h-full w-full transition-opacity duration-700 ease-out"
      style={{ opacity: ready ? 1 : 0 }}
    />
  );
});
