import { renderFilm, type RenderParams } from "./film-renderer";

export type FilmFormat = "35mm" | "120-6x7" | "120-1x1";
export type CropAlign = "center" | "start" | "end";

export interface RollFrameItem {
  id: string;
  url: string;
  img: HTMLImageElement;
  cropAlign: CropAlign;
}

export interface ContactSheetOptions {
  frames: RollFrameItem[];
  renderParams: Omit<RenderParams, "dateStamp">;
  rollTitle: string;
  filmFormat: FilmFormat;
  columns?: 3 | 4;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export async function generateContactSheet(
  options: ContactSheetOptions
): Promise<string | null> {
  const { frames, renderParams, rollTitle, filmFormat, columns = 4 } = options;
  if (frames.length === 0) return null;

  const cols = Math.min(columns, Math.max(1, frames.length));
  const rows = Math.ceil(frames.length / cols);

  // Gate dimensions based on selected film format
  const frameW = filmFormat === "120-1x1" ? 440 : 540;
  const frameH =
    filmFormat === "120-1x1" ? 440 : filmFormat === "120-6x7" ? 462 : 360;

  const is35mm = filmFormat === "35mm";
  const stripHeaderH = is35mm ? 54 : 38;
  const stripFooterH = is35mm ? 54 : 38;
  const stripTotalH = stripHeaderH + frameH + stripFooterH;

  const outerPadX = 64;
  const outerPadY = 76;
  const colGap = 24;
  const rowGap = 36;
  const footerBannerH = 72;

  const sheetW = outerPadX * 2 + cols * frameW + (cols - 1) * colGap;
  const sheetH =
    outerPadY * 2 + rows * stripTotalH + (rows - 1) * rowGap + footerBannerH;

  const canvas = document.createElement("canvas");
  canvas.width = sheetW;
  canvas.height = sheetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // 1. Darkroom Contact Paper Background
  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, sheetW, sheetH);

  ctx.fillStyle = "#e4e4e7"; // zinc-200
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const dateStr = new Date().toLocaleDateString("en-US");
  const cleanStockName = renderParams.stock.name.toUpperCase();
  const headerText = `${filmFormat.toUpperCase()} LAB // ${cleanStockName} (ISO ${renderParams.stock.iso}) • ${frames.length} EXP • ${dateStr}`;

  ctx.fillText(headerText, sheetW / 2, outerPadY / 2);

  // 2. Process & Draw Each Film Strip Row
  for (let r = 0; r < rows; r++) {
    const stripY = outerPadY + r * (stripTotalH + rowGap);
    const stripX = outerPadX - 20;
    const stripW = cols * frameW + (cols - 1) * colGap + 40;

    ctx.fillStyle = "#141417";
    ctx.fillRect(stripX, stripY, stripW, stripTotalH);

    // Draw sprocket perforations ONLY for 35mm (120 Medium Format uses solid edges)
    if (is35mm) {
      ctx.fillStyle = "#050506";
      const sprocketW = 22;
      const sprocketH = 15;
      const sprocketPitch = 46;
      for (
        let sx = stripX + 18;
        sx < stripX + stripW - 28;
        sx += sprocketPitch
      ) {
        drawRoundedRect(ctx, sx, stripY + 10, sprocketW, sprocketH, 3);
        drawRoundedRect(
          ctx,
          sx,
          stripY + stripTotalH - 10 - sprocketH,
          sprocketW,
          sprocketH,
          3
        );
      }
    }

    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      if (idx >= frames.length) break;

      const item = frames[idx];
      const fx = outerPadX + c * (frameW + colGap);
      const fy = stripY + stripHeaderH;

      const developedUrl = renderFilm(
        item.img,
        { ...renderParams, dateStamp: null },
        900
      );

      if (developedUrl) {
        const devImg = await loadImage(developedUrl);

        // Per-frame directional crop inside the chosen film gate
        const srcAspect = devImg.width / devImg.height;
        const dstAspect = frameW / frameH;
        let sx = 0;
        let sy = 0;
        let sw = devImg.width;
        let sh = devImg.height;

        if (srcAspect > dstAspect) {
          sw = devImg.height * dstAspect;
          const maxOffsetX = devImg.width - sw;
          sx =
            item.cropAlign === "start"
              ? 0
              : item.cropAlign === "end"
                ? maxOffsetX
                : maxOffsetX / 2;
        } else {
          sh = devImg.width / dstAspect;
          const maxOffsetY = devImg.height - sh;
          sy =
            item.cropAlign === "start"
              ? 0
              : item.cropAlign === "end"
                ? maxOffsetY
                : maxOffsetY / 2;
        }

        ctx.drawImage(devImg, sx, sy, sw, sh, fx, fy, frameW, frameH);
      }

      // Film rebate edge markings
      ctx.fillStyle = is35mm ? "#f59e0b" : "#e4e4e7";
      ctx.font = "bold 13px monospace";
      ctx.textAlign = "left";
      ctx.fillText(
        `▸ ${renderParams.stock.code}`,
        fx + 4,
        stripY + (is35mm ? 42 : 25)
      );

      ctx.textAlign = "center";
      ctx.fillText(
        is35mm ? `${idx + 1}          ${idx + 1}A` : `EXP ${idx + 1}`,
        fx + frameW / 2,
        stripY + stripTotalH - (is35mm ? 31 : 14)
      );
    }
  }

  // 3. Bottom Grease-Pencil / Lab Roll Title
  ctx.fillStyle = "#fbbf24";
  ctx.font = "bold 24px monospace";
  ctx.textAlign = "center";
  ctx.fillText(
    rollTitle.trim().toUpperCase() || "35MM CONTACT SHEET",
    sheetW / 2,
    sheetH - 30
  );

  return canvas.toDataURL("image/jpeg", 0.94);
}
