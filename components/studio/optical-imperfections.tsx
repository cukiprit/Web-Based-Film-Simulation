import { Aperture } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import {
  LIGHT_LEAK_STYLES,
  type OpticalParams,
} from "@/lib/film-optics";

interface OpticalImperfectionsProps {
  optics: OpticalParams;
  onChange: (patch: Partial<OpticalParams>) => void;
}

export function OpticalImperfections({
  optics,
  onChange,
}: OpticalImperfectionsProps) {
  return (
    <div className="space-y-4 border-t border-zinc-800 pt-4">
      <div className="flex items-center gap-1.5 font-mono text-xs font-bold tracking-wider text-amber-400">
        <Aperture className="h-3.5 w-3.5" />
        OPTICAL IMPERFECTIONS
      </div>

      {/* Lens Vignette */}
      <div className="space-y-2">
        <div className="flex justify-between font-mono text-xs">
          <span>LENS VIGNETTE</span>
          <span className="text-amber-400">
            {Math.round(optics.vignette * 100)}%
          </span>
        </div>
        <Slider
          value={[optics.vignette]}
          min={0}
          max={1}
          step={0.02}
          onValueChange={(v) =>
            onChange({ vignette: Array.isArray(v) ? v[0] : v })
          }
        />
      </div>

      {/* Chromatic Aberration */}
      <div className="space-y-2">
        <div className="flex justify-between font-mono text-xs">
          <span>CHROMATIC SHIFT</span>
          <span className="text-amber-400">
            {Math.round(optics.chromaticAberration * 100)}%
          </span>
        </div>
        <Slider
          value={[optics.chromaticAberration]}
          min={0}
          max={1}
          step={0.02}
          onValueChange={(v) =>
            onChange({ chromaticAberration: Array.isArray(v) ? v[0] : v })
          }
        />
      </div>

      {/* Light Leaks */}
      <div className="space-y-2">
        <div className="flex justify-between font-mono text-xs">
          <span>LIGHT LEAKS</span>
          <span className="text-amber-400">
            {Math.round(optics.lightLeak * 100)}%
          </span>
        </div>
        <Slider
          value={[optics.lightLeak]}
          min={0}
          max={1}
          step={0.02}
          onValueChange={(v) =>
            onChange({ lightLeak: Array.isArray(v) ? v[0] : v })
          }
        />

        {optics.lightLeak > 0 && (
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {LIGHT_LEAK_STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => onChange({ lightLeakStyle: style.id })}
                className={`rounded border py-1 font-mono text-[10px] font-bold transition ${optics.lightLeakStyle === style.id
                  ? "border-amber-400 bg-amber-400 text-zinc-950"
                  : "border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-600"
                  }`}
              >
                {style.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
