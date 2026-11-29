import { LayoutGrid, Plus, Trash2 } from "lucide-react";

interface ModeSwitcherBarProps {
  mode: "single" | "sheet";
  onModeChange: (mode: "single" | "sheet") => void;
  frameCount: number;
  onBatchUpload: (files: FileList | null) => void;
  onClearRoll: () => void;
}

export function ModeSwitcherBar({
  mode,
  onModeChange,
  frameCount,
  onBatchUpload,
  onClearRoll,
}: ModeSwitcherBarProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/70 p-1.5">
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => onModeChange("single")}
          className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold transition ${mode === "single"
              ? "bg-amber-400 text-zinc-950"
              : "text-zinc-400 hover:text-zinc-200"
            }`}
        >
          SINGLE EXPOSURE
        </button>
        <button
          type="button"
          onClick={() => onModeChange("sheet")}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs font-bold transition ${mode === "sheet"
              ? "bg-amber-400 text-zinc-950"
              : "text-zinc-400 hover:text-zinc-200"
            }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          CONTACT SHEET ({frameCount}/12)
        </button>
      </div>

      {mode === "sheet" && frameCount > 0 && (
        <div className="flex items-center gap-2 pr-1">
          {frameCount < 12 && (
            <label className="flex cursor-pointer items-center gap-1 rounded bg-zinc-800 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300 hover:bg-zinc-700">
              <Plus className="h-3 w-3" /> ADD SHOTS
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
          )}
          <button
            type="button"
            onClick={onClearRoll}
            title="Clear roll"
            className="rounded bg-zinc-800 p-1 text-zinc-400 hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
