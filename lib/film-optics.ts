export type LightLeakStyle = "warm-edge" | "prism-flare" | "amber-burn";

export interface OpticalParams {
  vignette: number;           // 0 to 1 (radial corner falloff)
  lightLeak: number;          // 0 to 1 (organic edge flare intensity)
  lightLeakStyle: LightLeakStyle;
  chromaticAberration: number; // 0 to 1 (radial R/B channel shift near frame edges)
}

export const DEFAULT_OPTICS: OpticalParams = {
  vignette: 0.25,
  lightLeak: 0,
  lightLeakStyle: "warm-edge",
  chromaticAberration: 0.15,
};

export const LIGHT_LEAK_STYLES: { id: LightLeakStyle; label: string }[] = [
  { id: "warm-edge", label: "AMBER EDGE" },
  { id: "prism-flare", label: "PRISM" },
  { id: "amber-burn", label: "SPROCKET BURN" },
];

/**
 * Applies Lens Vignette, Chromatic Aberration, and Light Leaks onto a 2D canvas
 * right after WebGL film stock grading so both Single Exposure and Contact Sheets inherit it.
 */
export function applyOpticalImperfections(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  optics: OpticalParams
) {
  const { vignette, lightLeak, lightLeakStyle, chromaticAberration } = optics;

  // 1. Radial Chromatic Aberration (R/B lateral dispersion toward corners)
  if (chromaticAberration > 0.01) {
    const maxShift = Math.max(1, Math.round(chromaticAberration * (width * 0.008)));
    const imgData = ctx.getImageData(0, 0, width, height);
    const src = new Uint8ClampedArray(imgData.data);
    const dst = imgData.data;
    const cx = width / 2;
    const cy = height / 2;
    const maxDist = Math.hypot(cx, cy) || 1;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const factor = Math.pow(Math.hypot(dx, dy) / maxDist, 1.6);
        const shiftX = Math.round((dx / maxDist) * maxShift * factor * 2);
        const shiftY = Math.round((dy / maxDist) * maxShift * factor * 2);

        const rx = Math.min(width - 1, Math.max(0, x + shiftX));
        const ry = Math.min(height - 1, Math.max(0, y + shiftY));
        const bx = Math.min(width - 1, Math.max(0, x - shiftX));
        const by = Math.min(height - 1, Math.max(0, y - shiftY));

        const idx = (y * width + x) * 4;
        dst[idx] = src[(ry * width + rx) * 4];         // Red pushed outward
        dst[idx + 2] = src[(by * width + bx) * 4 + 2]; // Blue pulled inward
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  // 2. Optical Lens Vignette (natural cos^4 falloff)
  if (vignette > 0.01) {
    ctx.save();
    const radius = Math.hypot(width / 2, height / 2);
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      radius * (0.55 - vignette * 0.25),
      width / 2,
      height / 2,
      radius
    );
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, `rgba(5, 5, 8, ${Math.min(0.88, vignette * 0.85)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 3. Organic Light Leaks (screen-blended film door seal leak)
  if (lightLeak > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";

    if (lightLeakStyle === "warm-edge") {
      const grad = ctx.createLinearGradient(0, 0, width * 0.55, height * 0.35);
      grad.addColorStop(0, `rgba(255, 72, 20, ${lightLeak * 0.85})`);
      grad.addColorStop(0.45, `rgba(255, 165, 45, ${lightLeak * 0.45})`);
      grad.addColorStop(1, "rgba(255, 165, 45, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    } else if (lightLeakStyle === "prism-flare") {
      const grad = ctx.createRadialGradient(
        width * 0.88,
        height * 0.18,
        width * 0.02,
        width * 0.78,
        height * 0.28,
        width * 0.65
      );
      grad.addColorStop(0, `rgba(255, 240, 210, ${lightLeak * 0.8})`);
      grad.addColorStop(0.35, `rgba(255, 65, 110, ${lightLeak * 0.5})`);
      grad.addColorStop(0.7, `rgba(80, 140, 255, ${lightLeak * 0.28})`);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    } else {
      // amber-burn: vertical film-gate light streak
      const grad = ctx.createLinearGradient(width * 0.72, 0, width, 0);
      grad.addColorStop(0, "rgba(255, 90, 0, 0)");
      grad.addColorStop(0.55, `rgba(255, 110, 15, ${lightLeak * 0.75})`);
      grad.addColorStop(1, `rgba(255, 210, 120, ${lightLeak * 0.9})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.restore();
  }
}
