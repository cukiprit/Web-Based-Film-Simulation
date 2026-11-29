import type { FilmStock } from "./film-stocks";
import {
  applyOpticalImperfections,
  type OpticalParams,
} from "./film-optics";
import {
  applyStyleAndWhiteBalance,
  DEFAULT_STYLE,
  DEFAULT_WB,
  type FilmStyleParams,
  type WhiteBalanceParams,
} from "./film-style";

export interface RenderParams {
  stock: FilmStock;
  exposure: number; // -1.0 to +1.0
  grain: number; // 0.0 to 1.0
  halation: number; // 0.0 to 1.0
  fade: number; // 0.0 to 0.2
  dateStamp: string | null; // e.g., "'98 11 28"
}

export interface RenderParams {
  stock: FilmStock;
  exposure: number;
  grain: number;
  halation: number;
  fade: number;
  dateStamp: string | null;
  optics?: OpticalParams;
}

export interface RenderParams {
  stock: FilmStock;
  exposure: number;
  grain: number;
  halation: number;
  fade: number;
  dateStamp: string | null;
  style?: FilmStyleParams;
  wb?: WhiteBalanceParams;
  optics?: OpticalParams;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  attribute vec2 a_texCoord;
  varying vec2 v_texCoord;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
    v_texCoord = a_texCoord;
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  uniform sampler2D u_image;
  uniform vec2 u_resolution;

  uniform float u_exposure;
  uniform float u_contrast;
  uniform float u_saturation;
  uniform float u_warmth;
  uniform float u_tint;
  uniform vec3 u_shadowTint;
  uniform vec3 u_highlightTint;
  uniform float u_fade;
  uniform float u_grain;
  uniform float u_halation;
  uniform bool u_monochrome;

  varying vec2 v_texCoord;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float luminance(vec3 c) {
    return dot(c, vec3(0.2126, 0.7152, 0.0722));
  }

  void main() {
    vec4 tex = texture2D(u_image, v_texCoord);
    vec3 col = tex.rgb;

    // 1. Exposure (EV stops)
    col *= pow(2.0, u_exposure);

    // 2. White Balance (Warmth & Tint)
    col.r += u_warmth * 0.12;
    col.b -= u_warmth * 0.12;
    col.g -= u_tint * 0.08;

    // 3. Soft S-Curve Contrast & Lifted Film Blacks (Fade)
    col = (col - 0.5) * u_contrast + 0.5;
    col = clamp(col, 0.0, 1.0);
    col = mix(vec3(u_fade), vec3(1.0), col);

    // 4. Split-Toning (Shadow Lift & Highlight Gain)
    float lum = luminance(col);
    float shadowMask = pow(1.0 - lum, 2.0);
    float highMask = pow(lum, 1.6);
    col += u_shadowTint * shadowMask;
    col *= mix(vec3(1.0), u_highlightTint, highMask);

    // 5. Saturation or Silver-Gelatin Monochrome
    if (u_monochrome) {
      float bw = dot(col, vec3(0.299, 0.587, 0.114));
      col = vec3(bw);
    } else {
      float gray = luminance(col);
      col = mix(vec3(gray), col, u_saturation);
    }

    // 6. Red-Orange Halation Bloom around specular highlights
    if (u_halation > 0.001) {
      vec2 texel = 1.0 / u_resolution;
      float bloom = 0.0;
      float totalWeight = 0.0;

      // Scale halation radius proportionally to image height so 4K & preview match
      float radiusScale = max(1.0, u_resolution.y / 1000.0);

      for (int i = 0; i < 12; i++) {
        float angle = float(i) * 0.523599;
        vec2 dir = vec2(cos(angle), sin(angle));
        for (int r = 1; r <= 3; r++) {
          float dist = float(r) * 3.5 * radiusScale;
          vec3 sampleCol = texture2D(u_image, v_texCoord + dir * texel * dist).rgb;
          float sampleLum = luminance(sampleCol);
          float bright = smoothstep(0.72, 1.0, sampleLum);
          float w = 1.0 / float(r);
          bloom += bright * w;
          totalWeight += w;
        }
      }
      bloom /= totalWeight;
      vec3 halationColor = vec3(1.0, 0.22, 0.05) * bloom * u_halation * 1.4;
      col += halationColor;
    }

    // 7. Resolution-Normalized Analog Film Grain (Consistent across preview & export)
    if (u_grain > 0.001) {
      float aspect = u_resolution.x / max(1.0, u_resolution.y);
      // Normalize grain grid to ~900 vertical film grains so preview doesn't alias
      vec2 grainCoord = floor(vec2(v_texCoord.x * 900.0 * aspect, v_texCoord.y * 900.0));
      float n1 = hash12(grainCoord);
      float n2 = hash12(grainCoord + 17.3);
      float grainNoise = (n1 + n2 - 1.0) * 0.5;
      float midtoneWeight = 1.0 - abs(luminance(col) - 0.5) * 1.2;
      col += grainNoise * u_grain * 0.18 * max(0.25, midtoneWeight);
    }

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
  }
`;

// Singleton WebGL pipeline so slider adjustments run at 60fps without context leaks
let sharedGlCanvas: HTMLCanvasElement | null = null;
let sharedGl: WebGLRenderingContext | null = null;
let sharedProgram: WebGLProgram | null = null;
let sharedTexture: WebGLTexture | null = null;
let cachedSourceImage: HTMLImageElement | null = null;

function getWebGLPipeline() {
  if (sharedGl && sharedProgram && sharedGlCanvas && sharedTexture) {
    return { gl: sharedGl, program: sharedProgram, canvas: sharedGlCanvas, texture: sharedTexture };
  }

  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true });
  if (!gl) return null;

  const compile = (type: number, src: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    return shader;
  };

  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
  gl.linkProgram(program);
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([
      -1, -1, 0, 1,
      1, -1, 1, 1,
      -1, 1, 0, 0,
      1, 1, 1, 0,
    ]),
    gl.STATIC_DRAW
  );

  const posLoc = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);

  const texLoc = gl.getAttribLocation(program, "a_texCoord");
  gl.enableVertexAttribArray(texLoc);
  gl.vertexAttribPointer(texLoc, 2, gl.FLOAT, false, 16, 8);

  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  sharedGlCanvas = canvas;
  sharedGl = gl;
  sharedProgram = program;
  sharedTexture = texture;

  return { gl, program, canvas, texture };
}

export function renderFilmToCanvas(
  sourceImage: HTMLImageElement,
  outputCanvas: HTMLCanvasElement,
  params: RenderParams
) {
  const w = sourceImage.naturalWidth || sourceImage.width;
  const h = sourceImage.naturalHeight || sourceImage.height;
  if (!w || !h) return;

  const pipeline = getWebGLPipeline();
  if (!pipeline) return;
  const { gl, program, canvas: glCanvas, texture } = pipeline;

  if (glCanvas.width !== w || glCanvas.height !== h) {
    glCanvas.width = w;
    glCanvas.height = h;
  }

  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, texture);

  // Only re-upload texture to GPU when a new photo is loaded
  if (cachedSourceImage !== sourceImage) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceImage);
    cachedSourceImage = sourceImage;
  }

  const { stock } = params;
  gl.uniform2f(gl.getUniformLocation(program, "u_resolution"), w, h);
  gl.uniform1f(gl.getUniformLocation(program, "u_exposure"), params.exposure);
  gl.uniform1f(gl.getUniformLocation(program, "u_contrast"), stock.contrast);
  gl.uniform1f(gl.getUniformLocation(program, "u_saturation"), stock.saturation);
  gl.uniform1f(gl.getUniformLocation(program, "u_warmth"), stock.warmth);
  gl.uniform1f(gl.getUniformLocation(program, "u_tint"), stock.tint);
  gl.uniform3fv(gl.getUniformLocation(program, "u_shadowTint"), stock.shadowTint);
  gl.uniform3fv(gl.getUniformLocation(program, "u_highlightTint"), stock.highlightTint);
  gl.uniform1f(gl.getUniformLocation(program, "u_fade"), params.fade);
  gl.uniform1f(gl.getUniformLocation(program, "u_grain"), params.grain);
  gl.uniform1f(gl.getUniformLocation(program, "u_halation"), params.halation);
  gl.uniform1i(gl.getUniformLocation(program, "u_monochrome"), stock.monochrome ? 1 : 0);

  gl.viewport(0, 0, w, h);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  // Composite onto output 2D canvas with high-quality smoothing
  outputCanvas.width = w;
  outputCanvas.height = h;
  const ctx = outputCanvas.getContext("2d");
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(glCanvas, 0, 0);

  if (params.dateStamp) {
    const fontSize = Math.max(18, Math.round(h * 0.032));
    ctx.save();
    ctx.font = `bold ${fontSize}px monospace`;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.shadowColor = "rgba(255, 90, 0, 0.85)";
    ctx.shadowBlur = Math.round(fontSize * 0.45);
    ctx.fillStyle = "#ff7b1c";
    ctx.fillText(params.dateStamp, w - fontSize * 1.4, h - fontSize * 1.1);
    ctx.restore();
  }
}

// Add these two functions at the bottom of src/lib/film-renderer.ts
// (Keep the VERTEX_SHADER, FRAGMENT_SHADER, and getWebGLPipeline() from before)

export function renderFilm(
  sourceImage: HTMLImageElement,
  params: RenderParams,
  maxDimension?: number // Pass ~1400 for ultra-crisp instant preview; omit for full 4K export
): string | null {
  const origW = sourceImage.naturalWidth || sourceImage.width;
  const origH = sourceImage.naturalHeight || sourceImage.height;
  if (!origW || !origH) return null;

  // Compute target dimensions (retina-sharp ~1400px for preview, full native res for export)
  let w = origW;
  let h = origH;
  if (maxDimension && Math.max(origW, origH) > maxDimension) {
    const scale = maxDimension / Math.max(origW, origH);
    w = Math.round(origW * scale);
    h = Math.round(origH * scale);
  }

  const pipeline = getWebGLPipeline();
  if (!pipeline) return null;
  const { gl, program, canvas: glCanvas, texture } = pipeline;

  if (glCanvas.width !== w || glCanvas.height !== h) {
    glCanvas.width = w;
    glCanvas.height = h;
  }

  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, texture);

  // Re-upload texture only when source photo changes
  if (cachedSourceImage !== sourceImage) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceImage);
    cachedSourceImage = sourceImage;
  }

  const { stock } = params;
  gl.uniform2f(gl.getUniformLocation(program, "u_resolution"), w, h);
  gl.uniform1f(gl.getUniformLocation(program, "u_exposure"), params.exposure);
  gl.uniform1f(gl.getUniformLocation(program, "u_contrast"), stock.contrast);
  gl.uniform1f(gl.getUniformLocation(program, "u_saturation"), stock.saturation);
  gl.uniform1f(gl.getUniformLocation(program, "u_warmth"), stock.warmth);
  gl.uniform1f(gl.getUniformLocation(program, "u_tint"), stock.tint);
  gl.uniform3fv(gl.getUniformLocation(program, "u_shadowTint"), stock.shadowTint);
  gl.uniform3fv(gl.getUniformLocation(program, "u_highlightTint"), stock.highlightTint);
  gl.uniform1f(gl.getUniformLocation(program, "u_fade"), params.fade);
  gl.uniform1f(gl.getUniformLocation(program, "u_grain"), params.grain);
  gl.uniform1f(gl.getUniformLocation(program, "u_halation"), params.halation);
  gl.uniform1i(gl.getUniformLocation(program, "u_monochrome"), stock.monochrome ? 1 : 0);

  gl.viewport(0, 0, w, h);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  // Composite onto an offscreen 2D canvas so we can draw the date stamp
  const outCanvas = document.createElement("canvas");
  outCanvas.width = w;
  outCanvas.height = h;
  const ctx = outCanvas.getContext("2d");
  if (!ctx) return null;

  ctx.drawImage(glCanvas, 0, 0);

  if (params.style || params.wb) {
    applyStyleAndWhiteBalance(
      ctx,
      sourceImage,
      outCanvas.width,
      outCanvas.height,
      params.style ?? DEFAULT_STYLE,
      params.wb ?? DEFAULT_WB
    );
  }

  if (params.optics) {
    applyOpticalImperfections(ctx, outCanvas.width, outCanvas.height, params.optics);
  }

  if (params.dateStamp) {
    const fontSize = Math.max(18, Math.round(h * 0.032));
    ctx.save();
    ctx.font = `bold ${fontSize}px monospace`;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.shadowColor = "rgba(255, 90, 0, 0.85)";
    ctx.shadowBlur = Math.round(fontSize * 0.45);
    ctx.fillStyle = "#ff7b1c";
    ctx.fillText(params.dateStamp, w - fontSize * 1.4, h - fontSize * 1.1);
    ctx.restore();
  }

  return outCanvas.toDataURL("image/jpeg", 0.95);
}
