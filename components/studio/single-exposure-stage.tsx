import { Upload, Eye } from "lucide-react";

interface SingleExposureStageProps {
  sourceUrl: string | null;
  previewUrl: string | null;
  stockCode: string;
  splitPercent: number;
  isDraggingSplit: boolean;
  stageRef: React.RefObject<HTMLDivElement | null>;
  onFileChange: (file?: File) => void;
  onDragSplitChange: (dragging: boolean) => void;
  onUpdateSplit: (clientX: number) => void;
}

export function SingleExposureStage({
  sourceUrl,
  previewUrl,
  stockCode,
  splitPercent,
  isDraggingSplit,
  stageRef,
  onFileChange,
  onDragSplitChange,
  onUpdateSplit,
}: SingleExposureStageProps) {
  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onFileChange(e.dataTransfer.files?.[0]);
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
            onChange={(e) => onFileChange(e.target.files?.[0])}
            className="hidden"
          />
        </label>
      ) : (
        <div
          ref={stageRef}
          onPointerDown={(e) => {
            onDragSplitChange(true);
            onUpdateSplit(e.clientX);
          }}
          onPointerMove={(e) => {
            if (isDraggingSplit) onUpdateSplit(e.clientX);
          }}
          onPointerUp={() => onDragSplitChange(false)}
          onPointerLeave={() => onDragSplitChange(false)}
          className="relative inline-block max-h-[620px] cursor-ew-resize touch-none"
        >
          <img
            src={previewUrl ?? sourceUrl}
            alt="Developed Film Preview"
            draggable={false}
            className="block max-h-[620px] w-auto max-w-full object-contain"
          />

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
              {stockCode}
            </span>
          )}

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
  );
}
