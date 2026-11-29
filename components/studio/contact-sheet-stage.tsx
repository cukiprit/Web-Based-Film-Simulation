import { LayoutGrid, ChevronLeft, ChevronRight, X, Crop } from "lucide-react";
import type { RollFrameItem, CropAlign } from "@/lib/contact-sheet";

const CROP_LABELS: Record<CropAlign, string> = {
  center: "CTR",
  start: "TOP/L",
  end: "BTM/R",
};

interface ContactSheetStageProps {
  rollFrames: RollFrameItem[];
  sheetPreviewUrl: string | null;
  isBuildingSheet: boolean;
  onBatchUpload: (files: FileList | null) => void;
  onMoveFrame: (index: number, direction: -1 | 1) => void;
  onRemoveFrame: (id: string) => void;
  onCycleCrop: (id: string) => void;
}

export function ContactSheetStage({
  rollFrames,
  sheetPreviewUrl,
  isBuildingSheet,
  onBatchUpload,
  onMoveFrame,
  onRemoveFrame,
  onCycleCrop,
}: ContactSheetStageProps) {
  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onBatchUpload(e.dataTransfer.files);
      }}
      className="relative flex min-h-[460px] flex-col items-center justify-center overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-4"
    >
      {rollFrames.length === 0 ? (
        <label className="flex cursor-pointer flex-col items-center gap-3 p-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-amber-400">
            <LayoutGrid className="h-6 w-6" />
          </div>
          <div>
            <p className="font-mono text-sm font-semibold text-zinc-100">
              DROP OR SELECT UP TO 12 PHOTOS FOR A CONTACT SHEET
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Supports 35mm perforated strips &amp; 120 Medium Format borders
            </p>
          </div>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              onBatchUpload(e.target.files);
              e.target.value = "";
            }}
            className="hidden"
          />
        </label>
      ) : (
        <div className="w-full space-y-4">
          {sheetPreviewUrl && (
            <img
              src={sheetPreviewUrl}
              alt="Film Contact Sheet"
              className="mx-auto max-h-[460px] w-auto rounded border border-zinc-800 object-contain"
            />
          )}
          {isBuildingSheet && (
            <p className="text-center font-mono text-xs text-amber-400">
              DEVELOPING CONTACT SHEET...
            </p>
          )}

          <div className="rounded-lg border border-zinc-800 bg-zinc-900/90 p-3">
            <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-zinc-400">
              <span>FRAME SEQUENCE (REORDER • CROP • REMOVE)</span>
              <span className="text-amber-400">
                {rollFrames.length} / 12 EXPOSURES
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {rollFrames.map((frame, idx) => (
                <div
                  key={frame.id}
                  className="group relative overflow-hidden rounded border border-zinc-700 bg-zinc-950"
                >
                  <div className="relative aspect-[3/2] w-full overflow-hidden">
                    <img
                      src={frame.url}
                      alt={`Frame ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-1 left-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-400">
                      #{idx + 1}A
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveFrame(frame.id)}
                      title="Remove frame"
                      className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded bg-red-600/90 text-white hover:bg-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-900 px-1 py-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveFrame(idx, -1)}
                      title="Move earlier"
                      className="rounded p-0.5 text-zinc-300 hover:bg-zinc-800 disabled:opacity-25"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onCycleCrop(frame.id)}
                      title="Cycle frame crop alignment"
                      className="flex items-center gap-0.5 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-300 hover:bg-zinc-700"
                    >
                      <Crop className="h-2.5 w-2.5" />
                      {CROP_LABELS[frame.cropAlign]}
                    </button>

                    <button
                      type="button"
                      disabled={idx === rollFrames.length - 1}
                      onClick={() => onMoveFrame(idx, 1)}
                      title="Move later"
                      className="rounded p-0.5 text-zinc-300 hover:bg-zinc-800 disabled:opacity-25"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
