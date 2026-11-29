import { Sliders, SunSnow } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import type {
  ToneMode,
  ColorCast,
  FilmStyleParams,
  WhiteBalanceParams,
} from "@/lib/film-style";

const TONES: { id: ToneMode; label: string }[] = [
  { id: "lift", label: "LIFT" },
  { id: "flat", label: "FLAT" },
  { id: "deep", label: "DEEP" },
];

const COLORS: { id: ColorCast; label: string }[] = [
  { id: "neutral", label: "NEUTRAL" },
  { id: "cool", label: "COOL" },
  { id: "warm", label: "WARM" },
];

interface StyleWbControlsProps {
  style: FilmStyleParams;
  onStyleChange: (patch: Partial<FilmStyleParams>) => void;
  wb: WhiteBalanceParams;
  onWbChange: (patch: Partial<WhiteBalanceParams>) => void;
}

export function StyleWbControls({
  style,
  onStyleChange,
  wb,
  onWbChange,
}: StyleWbControlsProps) {
  return (
    <div className="space-y-4 border-t border-zinc-800 pt-4">
      {/* NeoFilm Style Section */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 font-mono text-xs font-bold tracking-wider text-amber-400">
          <Sliders className="h-3.5 w-3.5" />
          FILM STYLE
        </div>

        {/* Tone: Lift / Flat / Deep */}
        <div className="space-y-1.5">
          <span className="block font-mono text-[11px] text-zinc-400">TONE</span>
          <div className="grid grid-cols-3 gap-1.5">
            {TONES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onStyleChange({ tone: t.id })}
                className={`rounded border py-1 font-mono text-[11px] font-bold transition ${style.tone === t.id
                    ? "border-amber-400 bg-amber-400 text-zinc-950"
                    : "border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-600"
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Color: Neutral / Cool / Warm */}
        <div className="space-y-1.5">
          <span className="block font-mono text-[11px] text-zinc-400">COLOR</span>
          <div className="grid grid-cols-3 gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onStyleChange({ color: c.id })}
                className={`rounded border py-1 font-mono text-[11px] font-bold transition ${style.color === c.id
                    ? "border-amber-400 bg-amber-400 text-zinc-950"
                    : "border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-600"
                  }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Style Intensity */}
        <div className="space-y-2">
          <div className="flex justify-between font-mono text-xs">
            <span>INTENSITY</span>
            <span className="text-amber-400">
              {Math.round(style.intensity * 100)}%
            </span>
          </div>
          <Slider
            value={[style.intensity]}
            min={0}
            max={1}
            step={0.02}
            onValueChange={(v) =>
              onStyleChange({ intensity: Array.isArray(v) ? v[0] : v })
            }
          />
        </div>
      </div>

      {/* White Balance (WB) Section */}
      <div className="space-y-3 border-t border-zinc-800 pt-4">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-mono text-xs font-bold tracking-wider text-amber-400">
            <SunSnow className="h-3.5 w-3.5" />
            WHITE BALANCE
          </span>
          {(wb.temp !== 0 || wb.tint !== 0) && (
            <button
              type="button"
              onClick={() => onWbChange({ temp: 0, tint: 0 })}
              className="font-mono text-[10px] text-zinc-400 underline hover:text-zinc-200"
            >
              RESET WB
            </button>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex justify-between font-mono text-xs">
            <span>TEMP (COOL / WARM)</span>
            <span className="text-amber-400">
              {wb.temp > 0 ? `+${wb.temp}` : wb.temp}
            </span>
          </div>
          <Slider
            value={[wb.temp]}
            min={-100}
            max={100}
            step={2}
            onValueChange={(v) =>
              onWbChange({ temp: Array.isArray(v) ? v[0] : v })
            }
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between font-mono text-xs">
            <span>TINT (GREEN / MAGENTA)</span>
            <span className="text-amber-400">
              {wb.tint > 0 ? `+${wb.tint}` : wb.tint}
            </span>
          </div>
          <Slider
            value={[wb.tint]}
            min={-100}
            max={100}
            step={2}
            onValueChange={(v) =>
              onWbChange({ tint: Array.isArray(v) ? v[0] : v })
            }
          />
        </div>
      </div>
    </div>
  );
}
