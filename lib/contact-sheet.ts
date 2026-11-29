import { renderFilm, type RenderParams } from "./film-renderer";

export interface ContactSheetOptions {
  images: HTMLImageElement[];
  renderParams: Omit<RenderParams, "dateStamp">;
  rollTitle: string;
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
  const { images, renderParams, rollTitle, columns = 4 } = options;
  if (images.length === 0) return null;

  const cols = Math.min(columns, Math.max(1, images.length));
  const rows = Math.ceil(images.length / cols);

  // Cell & film strip geometry (3:2 classic 35mm aspect ratio)
  const frameW = 540;
  const frameH = 360;
  const stripHeaderH = 54; // Top sprocket + DX code rebate
  const stripFooterH = 54; // Bottom sprocket + frame number rebate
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

  // 1. Deep Darkroom Contact Paper Background
  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, sheetW, sheetH);

  // Subtle top lab header stamp
  ctx.fillStyle = "#a1a1aa";
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "left";
  ctx.fillText(
    `35MM.LAB // ${renderParams.stock.code} (ISO ${renderParams.stock.iso})`,
    outerPadX,
    46
  );
  ctx.textAlign = "right";
  ctx.fillText(
    `${images.length} EXP • ${new Date().toLocaleDateString()}`,
    sheetW - outerPadX,
    46
  );

  // 2. Process & Draw Each Film Strip Row
  for (let r = 0; r < rows; r++) {
    const stripY = outerPadY + r * (stripTotalH + rowGap);
    const stripX = outerPadX - 20;
    const stripW = cols * frameW + (cols - 1) * colGap + 40;

    // Celluloid acetate base slightly lighter than pitch black
    ctx.fillStyle = "#141417";
    ctx.fillRect(stripX, stripY, stripW, stripTotalH);

    // Top & Bottom 35mm Sprocket Holes across the strip width
    ctx.fillStyle = "#050506";
    const sprocketW = 22;
    const sprocketH = 15;
    const sprocketPitch = 46;
    for (let sx = stripX + 18; sx < stripX + stripW - 28; sx += sprocketPitch) {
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

    // Draw each frame in this row
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      if (idx >= images.length) break;

      const fx = outerPadX + c * (frameW + colGap);
      const fy = stripY + stripHeaderH;

      // Develop the individual photo through the WebGL film shader
      const developedUrl = renderFilm(
        images[idx],
        { ...renderParams, dateStamp: null },
        900
      );

      if (developedUrl) {
        const devImg = await loadImage(developedUrl);

        // Cover-crop into 3:2 35mm gate
        const srcAspect = devImg.width / devImg.height;
        const dstAspect = frameW / frameH;
        let sx = 0;
        let sy = 0;
        let sw = devImg.width;
        let sh = devImg.height;

        if (srcAspect > dstAspect) {
          sw = devImg.height * dstAspect;
          sx = (devImg.width - sw) / 2;
        } else {
          sh = devImg.width / dstAspect;
          sy = (devImg.height - sh) / 2;
        }

        ctx.drawImage(devImg, sx, sy, sw, sh, fx, fy, frameW, frameH);
      }

      // Film rebate amber edge markings (stock code above, frame # below)
      ctx.fillStyle = "#f59e0b";
      ctx.font = "bold 13px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`▸ ${renderParams.stock.code}`, fx + 4, stripY + 42);

      ctx.textAlign = "center";
      ctx.fillText(
        `${idx + 1}          ${idx + 1}A`,
        fx + frameW / 2,
        stripY + stripTotalH - 31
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
