export type ToneMode = "lift" | "flat" | "deep";
export type ColorCast = "neutral" | "cool" | "warm";

export interface FilmStyleParams {
  tone: ToneMode;
  color: ColorCast;
  intensity: number; // 0 to 1 (master film + style blend)
}

export interface WhiteBalanceParams {
  temp: number; // -100 (cool) to +100 (warm)
  tint: number; // -100 (green) to +100 (magenta)
}

export const DEFAULT_STYLE: FilmStyleParams = {
  tone: "flat",
  color: "neutral",
  intensity: 1,
};

export const DEFAULT_WB: WhiteBalanceParams = {
  temp: 0,
  tint: 0,
};

/**
 * Applies White Balance (Temp/Tint) + NeoFilm Style (Tone/Color) onto the 2D canvas
 * and blends against the raw source image using `style.intensity`.
 */
export function applyStyleAndWhiteBalance(
  ctx: CanvasRenderingContext2D,
  rawSource: HTMLImageElement,
  width: number,
  height: number,
  style: FilmStyleParams,
  wb: WhiteBalanceParams
) {
  const { tone, color, intensity } = style;
  const { temp, tint } = wb;

  const hasGrade =
    tone !== "flat" ||
    color !== "neutral" ||
    temp !== 0 ||
    tint !== 0 ||
    intensity < 0.999;

  if (!hasGrade) return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // Precompute WB & Color cast multipliers
  const tNorm = temp / 100; // -1..1
  const tintNorm = tint / 100; // -1..1

  const colorR = color === "warm" ? 0.05 : color === "cool" ? -0.04 : 0;
  const colorB = color === "cool" ? 0.06 : color === "warm" ? -0.05 : 0;
  const colorG = color === "cool" ? 0.015 : 0;

  const rShift = tNorm * 0.14 + colorR;
  const bShift = -tNorm * 0.14 + colorB;
  const gShift = -tintNorm * 0.1 + colorG;

  // Raw pixel buffer needed only when Intensity < 100%
  let rawData: Uint8ClampedArray | null = null;
  if (intensity < 0.999) {
    const rawCanvas = document.createElement("canvas");
    rawCanvas.width = width;
    rawCanvas.height = height;
    const rawCtx = rawCanvas.getContext("2d");
    if (rawCtx) {
      rawCtx.drawImage(rawSource, 0, 0, width, height);
      rawData = rawCtx.getImageData(0, 0, width, height).data;
    }
  }

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i] / 255;
    let g = data[i + 1] / 255;
    let b = data[i + 2] / 255;

    // 1. White Balance & Color Cast
    r = r * (1 + rShift);
    g = g * (1 + gShift);
    b = b * (1 + bShift);

    // 2. Tone Curve (Lift = raised shadows / airy, Deep = rich contrast / crushed blacks)
    if (tone === "lift") {
      r = 0.05 + r * 0.92;
      g = 0.05 + g * 0.92;
      b = 0.055 + b * 0.91;
    } else if (tone === "deep") {
      // S-curve contrast boost
      r = r < 0.5 ? 2 * r * r : 1 - Math.pow(-2 * r + 2, 2) / 2;
      g = g < 0.5 ? 2 * g * g : 1 - Math.pow(-2 * g + 2, 2) / 2;
      b = b < 0.5 ? 2 * b * b : 1 - Math.pow(-2 * b + 2, 2) / 2;
    }

    r = Math.min(1, Math.max(0, r)) * 255;
    g = Math.min(1, Math.max(0, g)) * 255;
    b = Math.min(1, Math.max(0, b)) * 255;

    // 3. Master Intensity Blend (0% = Raw Digital, 100% = Full Film + Style)
    if (rawData) {
      data[i] = rawData[i] + (r - rawData[i]) * intensity;
      data[i + 1] = rawData[i + 1] + (g - rawData[i + 1]) * intensity;
      data[i + 2] = rawData[i + 2] + (b - rawData[i + 2]) * intensity;
    } else {
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
    }
  }

  ctx.putImageData(imgData, 0, 0);
}
