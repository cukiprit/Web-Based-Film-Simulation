"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Upload,
  Download,
  Film,
  Sparkles,
  Eye,
  Calendar,
  SplitSquareHorizontal,
  LayoutGrid,
  Plus,
  Trash2
} from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { FILM_STOCKS, type FilmStock } from "@/lib/film-stocks";
import { renderFilm, renderFilmToCanvas } from "@/lib/film-renderer";
import { generateContactSheet } from "@/lib/contact-sheet";

export function FilmStudio() {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);

  const [selectedStock, setSelectedStock] = useState<FilmStock>(FILM_STOCKS[0]); // Default Portra 400
  const [exposure, setExposure] = useState(0);
  const [grain, setGrain] = useState(FILM_STOCKS[0].defaultGrain);
  const [halation, setHalation] = useState(FILM_STOCKS[0].defaultHalation);
  const [fade, setFade] = useState(FILM_STOCKS[0].fade);

  const [showDateStamp, setShowDateStamp] = useState(true);
  const [dateStampText, setDateStampText] = useState("'98 11 28");
  const [splitPercent, setSplitPercent] = useState(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);

  // const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [mode, setMode] = useState<"single" | "sheet">("single");
  const [rollFiles, setRollFiles] = useState<{ url: string; img: HTMLImageElement }[]>([]);
  const [rollTitle, setRollTitle] = useState("ROLL #01 // 35MM ARCHIVE");
  const [sheetPreviewUrl, setSheetPreviewUrl] = useState<string | null>(null);
  const [isBuildingSheet, setIsBuildingSheet] = useState(false);

  // Load image element whenever file URL changes
  useEffect(() => {
    if (!sourceUrl) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setLoadedImage(img);
    img.src = sourceUrl;
  }, [sourceUrl]);

  // Select stock & load its signature defaults
  const handleSelectStock = (stock: FilmStock) => {
    setSelectedStock(stock);
    setGrain(stock.defaultGrain);
    setHalation(stock.defaultHalation);
    setFade(stock.fade);
  };

  // Re-render WebGL film shader whenever controls change
  useEffect(() => {
    if (!loadedImage) return;
    const url = renderFilm(
      loadedImage,
      {
        stock: selectedStock,
        exposure,
        grain,
        halation,
        fade,
        dateStamp: showDateStamp ? dateStampText : null,
      },
      1400 // Retina-sharp preview resolution (zero canvas downscale aliasing)
    );
    if (url) setPreviewUrl(url);
  }, [loadedImage, selectedStock, exposure, grain, halation, fade, showDateStamp, dateStampText]);

  const handleFileChange = (file?: File) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setSourceUrl(url);
  };

  // Update split line strictly relative to the inner photo bounds
  const updateSplitFromClientX = useCallback((clientX: number) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.min(100, Math.max(0, pct)));
  }, []);

  const handleExport = () => {
    if (mode === "sheet") {
      if (!sheetPreviewUrl) return;
      const link = document.createElement("a");
      link.download = `35mm-contact-sheet-${selectedStock.id}-${Date.now()}.jpg`;
      link.href = sheetPreviewUrl;
      link.click();
      return;
    }

    if (!loadedImage) return;
    const fullResUrl = renderFilm(loadedImage, {
      stock: selectedStock,
      exposure,
      grain,
      halation,
      fade,
      dateStamp: showDateStamp ? dateStampText : null,
    });
    if (!fullResUrl) return;

    const link = document.createElement("a");
    link.download = `35mm-${selectedStock.id}-${Date.now()}.jpg`;
    link.href = fullResUrl;
    link.click();
  };

  const handleBatchUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).slice(0, 12); // Cap at 12 exposures per sheet

    const loaded = await Promise.all(
      files.map(
        (file) =>
          new Promise<{ url: string; img: HTMLImageElement }>((resolve) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => resolve({ url, img });
            img.src = url;
          })
      )
    );

    setRollFiles((prev) => [...prev, ...loaded].slice(0, 12));
  };

  // Re-render contact sheet whenever roll photos, film stock, sliders, or rollTitle change
  useEffect(() => {
    if (mode !== "sheet" || rollFiles.length === 0) {
      setSheetPreviewUrl(null);
      return;
    }

    let cancelled = false;
    setIsBuildingSheet(true);

    const timer = setTimeout(async () => {
      const url = await generateContactSheet({
        images: rollFiles.map((r) => r.img),
        renderParams: {
          stock: selectedStock,
          exposure,
          grain,
          halation,
          fade,
        },
        rollTitle,
        columns: rollFiles.length <= 6 ? 3 : 4,
      });
      if (!cancelled) {
        setSheetPreviewUrl(url);
        setIsBuildingSheet(false);
      }
    }, 120); // Light debounce while dragging sliders

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [mode, rollFiles, selectedStock, exposure, grain, halation, fade, rollTitle]);

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[1fr_340px]">
      {/* Left: Darkroom Light Table & Split Before/After Comparison */}
      <div className="space-y-4">
        {/* Mode Switcher Bar */}
        <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/70 p-1.5">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setMode("single")}
              className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold transition ${mode === "single"
                ? "bg-amber-400 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-200"
                }`}
            >
              SINGLE EXPOSURE
            </button>
            <button
              type="button"
              onClick={() => setMode("sheet")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs font-bold transition ${mode === "sheet"
                ? "bg-amber-400 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-200"
                }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              CONTACT SHEET ({rollFiles.length}/12)
            </button>
          </div>

          {mode === "sheet" && rollFiles.length > 0 && (
            <div className="flex items-center gap-2 pr-1">
              <label className="flex cursor-pointer items-center gap-1 rounded bg-zinc-800 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300 hover:bg-zinc-700">
                <Plus className="h-3 w-3" /> ADD SHOTS
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleBatchUpload(e.target.files)}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={() => setRollFiles([])}
                title="Clear roll"
                className="rounded bg-zinc-800 p-1 text-zinc-400 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {mode === "sheet" ? (
          <div className="relative flex min-h-[460px] flex-col items-center justify-center overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            {rollFiles.length === 0 ? (
              <label className="flex cursor-pointer flex-col items-center gap-3 p-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-amber-400">
                  <LayoutGrid className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-mono text-sm font-semibold text-zinc-100">
                    SELECT UP TO 12 PHOTOS FOR A 35MM CONTACT SHEET
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Generates perforated 35mm film strips with DX frame numbers
                  </p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleBatchUpload(e.target.files)}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="w-full space-y-3">
                {sheetPreviewUrl && (
                  <img
                    src={sheetPreviewUrl}
                    alt="35mm Contact Sheet"
                    className="mx-auto max-h-[580px] w-auto rounded border border-zinc-800 object-contain"
                  />
                )}
                {isBuildingSheet && (
                  <p className="text-center font-mono text-xs text-amber-400">
                    DEVELOPING CONTACT SHEET...
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Your existing Single Exposure stageRef block stays right here */
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileChange(e.dataTransfer.files?.[0]);
            }}
            className="relative flex min-h-[460px] items-center justify-center overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-2 select-none"
          >
            {!sourceUrl ? (
              <label className="flex cursor-pointer flex-col items-center gap-3 p-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-amber-400">
                  <Upload className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-mono text-sm font-semibold text-zinc-100">
                    DROP A PHOTO INTO THE DARKROOM
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    JPEG, PNG, or WebP • Processed 100% locally on your GPU
                  </p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                  className="hidden"
                />
              </label>
            ) : (
              /* Tweak 1: stageRef attached directly to the inner image wrapper */
              <div
                ref={stageRef}
                onPointerDown={(e) => {
                  setIsDraggingSplit(true);
                  updateSplitFromClientX(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (isDraggingSplit) updateSplitFromClientX(e.clientX);
                }}
                onPointerUp={() => setIsDraggingSplit(false)}
                onPointerLeave={() => setIsDraggingSplit(false)}
                className="relative inline-block max-h-[620px] cursor-ew-resize touch-none"
              >
                {/* Base Layer (Right Side): Developed Film Preview */}
                <img
                  src={previewUrl ?? sourceUrl}
                  alt="Developed Film Preview"
                  draggable={false}
                  className="block max-h-[620px] w-auto max-w-full object-contain"
                />

                {/* Clipped Overlay (Left Side): Unprocessed Raw Digital */}
                {splitPercent > 0 && (
                  <div
                    style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                    className="pointer-events-none absolute inset-0"
                  >
                    <img
                      src={sourceUrl}
                      alt="Original"
                      draggable={false}
                      className="h-full w-full object-contain"
                    />
                    {splitPercent > 12 && (
                      <span className="absolute top-3 left-3 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-zinc-300">
                        RAW DIGITAL
                      </span>
                    )}
                  </div>
                )}

                {splitPercent < 88 && (
                  <span className="pointer-events-none absolute top-3 right-3 rounded bg-amber-500/90 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-zinc-950">
                    {selectedStock.code}
                  </span>
                )}

                {/* Draggable Split Divider */}
                <div
                  style={{ left: `${splitPercent}%` }}
                  className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.8)]"
                >
                  <div className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-zinc-950 bg-amber-400 text-zinc-950 shadow-md">
                    <Eye className="h-4 w-4" />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Film Roll Selector Strip */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {FILM_STOCKS.map((stock) => {
            const active = selectedStock.id === stock.id;
            return (
              <button
                key={stock.id}
                type="button"
                onClick={() => handleSelectStock(stock)}
                className={`flex flex-col items-start rounded-lg border p-3 text-left transition ${active
                  ? "border-amber-400 bg-amber-500/10 text-amber-300"
                  : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700"
                  }`}
              >
                <span className="font-mono text-[10px] text-zinc-400">
                  ISO {stock.iso}
                </span>
                <span className="mt-0.5 font-mono text-xs font-bold">
                  {stock.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Analog Developing Controls */}
      <aside className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/80 p-5 text-zinc-100">
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-amber-400">
              <Film className="h-4 w-4" />
              DEVELOPING LAB
            </div>

            {mode === "single" && sourceUrl && (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSplitPercent((p) => (p === 0 ? 50 : 0))}
                  title="Toggle 50/50 Raw vs Film split"
                  className={`flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-semibold transition ${splitPercent > 0
                      ? "bg-amber-400/20 text-amber-300"
                      : "bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                    }`}
                >
                  <SplitSquareHorizontal className="h-3 w-3" />
                  {splitPercent > 0 ? "SPLIT" : "FULL"}
                </button>

                <label className="cursor-pointer font-mono text-xs text-zinc-400 underline hover:text-white">
                  NEW
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </div>

          <p className="text-xs leading-relaxed text-zinc-400">
            {selectedStock.description}
          </p>

          {/* Exposure Slider */}
          <div className="space-y-2">
            <div className="flex justify-between font-mono text-xs">
              <span>EXPOSURE</span>
              <span className="text-amber-400">
                {exposure > 0 ? `+${exposure.toFixed(1)}` : exposure.toFixed(1)} EV
              </span>
            </div>
            <Slider
              value={[exposure]}
              min={-1}
              max={1}
              step={0.1}
              onValueChange={(v) => setExposure(Array.isArray(v) ? v[0] : v)}
            />
          </div>

          {/* Halation Bloom Slider */}
          <div className="space-y-2">
            <div className="flex justify-between font-mono text-xs">
              <span className="flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-orange-400" />
                RED HALATION
              </span>
              <span className="text-amber-400">{Math.round(halation * 100)}%</span>
            </div>
            <Slider
              value={[halation]}
              min={0}
              max={1}
              step={0.02}
              onValueChange={(v) => setHalation(Array.isArray(v) ? v[0] : v)}
            />
          </div>

          {/* Film Grain Slider */}
          <div className="space-y-2">
            <div className="flex justify-between font-mono text-xs">
              <span>SILVER GRAIN</span>
              <span className="text-amber-400">{Math.round(grain * 100)}%</span>
            </div>
            <Slider
              value={[grain]}
              min={0}
              max={1}
              step={0.02}
              onValueChange={(v) => setGrain(Array.isArray(v) ? v[0] : v)}
            />
          </div>

          {/* Black Point Fade Slider */}
          <div className="space-y-2">
            <div className="flex justify-between font-mono text-xs">
              <span>MATTE FADE</span>
              <span className="text-amber-400">{Math.round(fade * 500)}%</span>
            </div>
            <Slider
              value={[fade]}
              min={0}
              max={0.14}
              step={0.005}
              onValueChange={(v) => setFade(Array.isArray(v) ? v[0] : v)}
            />
          </div>

          {/* Mode-Specific Stamp / Title Control */}
          {mode === "sheet" ? (
            <div className="space-y-2 border-t border-zinc-800 pt-4">
              <span className="block font-mono text-xs">CONTACT SHEET LABEL</span>
              <input
                type="text"
                maxLength={32}
                value={rollTitle}
                onChange={(e) => setRollTitle(e.target.value)}
                placeholder="ROLL #01 // 35MM ARCHIVE"
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-amber-400 uppercase focus:border-amber-400 focus:outline-none"
              />
            </div>
          ) : (
            <div className="space-y-2 border-t border-zinc-800 pt-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-xs">
                  <Calendar className="h-3.5 w-3.5 text-orange-400" />
                  QUARTZ DATE STAMP
                </span>
                <button
                  type="button"
                  onClick={() => setShowDateStamp((s) => !s)}
                  className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold ${showDateStamp
                      ? "bg-amber-400 text-zinc-950"
                      : "bg-zinc-800 text-zinc-400"
                    }`}
                >
                  {showDateStamp ? "ON" : "OFF"}
                </button>
              </div>
              {showDateStamp && (
                <input
                  type="text"
                  maxLength={14}
                  value={dateStampText}
                  onChange={(e) => setDateStampText(e.target.value)}
                  className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-orange-400 focus:border-amber-400 focus:outline-none"
                />
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={mode === "single" ? !loadedImage : !sheetPreviewUrl}
          onClick={handleExport}
          className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-amber-400 font-mono text-xs font-bold tracking-wider text-zinc-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          {mode === "sheet"
            ? "EXPORT CONTACT SHEET"
            : "EXPORT DEVELOPED JPEG"}
        </button>
      </aside>
    </div>
  );
}
