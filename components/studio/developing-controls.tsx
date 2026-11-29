import {
  Download,
  Film,
  Sparkles,
  Calendar,
  SplitSquareHorizontal,
} from "lucide-react";
import { Slider } from "@/components/ui/slider";
import type { FilmStock } from "@/lib/film-stocks";
import type { FilmFormat } from "@/lib/contact-sheet";
import type { OpticalParams } from "@/lib/film-optics";
import type { FilmStyleParams, WhiteBalanceParams } from "@/lib/film-style";
import type { FilmRecipe } from "@/lib/film-recipes";
import { StyleWbControls } from "./style-wb-controls";
import { OpticalImperfections } from "./optical-imperfections";
import { RecipePresets } from "./recipe-presets";

const FILM_FORMATS: { id: FilmFormat; label: string }[] = [
  { id: "35mm", label: "35MM 3:2" },
  { id: "120-6x7", label: "120 6×7" },
  { id: "120-1x1", label: "120 1:1" },
];

interface DevelopingControlsProps {
  mode: "single" | "sheet";
  hasSourceImage: boolean;
  canExport: boolean;
  selectedStock: FilmStock;
  splitPercent: number;
  onToggleSplit: () => void;
  onFileChange: (file?: File) => void;
  exposure: number;
  onExposureChange: (v: number) => void;
  halation: number;
  onHalationChange: (v: number) => void;
  grain: number;
  onGrainChange: (v: number) => void;
  fade: number;
  onFadeChange: (v: number) => void;
  style: FilmStyleParams;
  onStyleChange: (patch: Partial<FilmStyleParams>) => void;
  wb: WhiteBalanceParams;
  onWbChange: (patch: Partial<WhiteBalanceParams>) => void;
  optics: OpticalParams;
  onOpticsChange: (patch: Partial<OpticalParams>) => void;
  savedRecipes: FilmRecipe[];
  activeRecipeName: string | null;
  onSaveRecipe: (name: string) => void;
  onApplyRecipe: (recipe: FilmRecipe) => void;
  onDeleteRecipe: (id: string) => void;
  onCopyShareLink: (name?: string) => Promise<void>;
  filmFormat: FilmFormat;
  onFilmFormatChange: (fmt: FilmFormat) => void;
  rollTitle: string;
  onRollTitleChange: (val: string) => void;
  showDateStamp: boolean;
  onToggleDateStamp: () => void;
  dateStampText: string;
  onDateStampTextChange: (val: string) => void;
  onExport: () => void;
}

export function DevelopingControls({
  mode,
  hasSourceImage,
  canExport,
  selectedStock,
  splitPercent,
  onToggleSplit,
  onFileChange,
  exposure,
  onExposureChange,
  halation,
  onHalationChange,
  grain,
  onGrainChange,
  fade,
  onFadeChange,
  style,
  onStyleChange,
  wb,
  onWbChange,
  optics,
  onOpticsChange,
  savedRecipes,
  activeRecipeName,
  onSaveRecipe,
  onApplyRecipe,
  onDeleteRecipe,
  onCopyShareLink,
  filmFormat,
  onFilmFormatChange,
  rollTitle,
  onRollTitleChange,
  showDateStamp,
  onToggleDateStamp,
  dateStampText,
  onDateStampTextChange,
  onExport,
}: DevelopingControlsProps) {
  return (
    <aside className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/80 p-5 text-zinc-100">
      <div className="space-y-5">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-amber-400">
            <Film className="h-4 w-4" />
            DEVELOPING LAB
          </div>

          {mode === "single" && hasSourceImage && (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onToggleSplit}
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
                  onChange={(e) => onFileChange(e.target.files?.[0])}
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
            onValueChange={(v) => onExposureChange(Array.isArray(v) ? v[0] : v)}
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
            onValueChange={(v) => onHalationChange(Array.isArray(v) ? v[0] : v)}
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
            onValueChange={(v) => onGrainChange(Array.isArray(v) ? v[0] : v)}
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
            onValueChange={(v) => onFadeChange(Array.isArray(v) ? v[0] : v)}
          />
        </div>

        {/* NeoFilm Style (Tone, Color, Intensity) & White Balance */}
        <StyleWbControls
          style={style}
          onStyleChange={onStyleChange}
          wb={wb}
          onWbChange={onWbChange}
        />

        {/* Analog Optical Imperfections */}
        <OpticalImperfections optics={optics} onChange={onOpticsChange} />

        {/* Mode-Specific Controls */}
        {mode === "sheet" ? (
          <div className="space-y-4 border-t border-zinc-800 pt-4">
            <div className="space-y-1.5">
              <span className="block font-mono text-xs">FILM GATE FORMAT</span>
              <div className="grid grid-cols-3 gap-1.5">
                {FILM_FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => onFilmFormatChange(fmt.id)}
                    className={`rounded border py-1.5 font-mono text-[11px] font-bold transition ${filmFormat === fmt.id
                        ? "border-amber-400 bg-amber-400 text-zinc-950"
                        : "border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-600"
                      }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block font-mono text-xs">CONTACT SHEET LABEL</span>
              <input
                type="text"
                maxLength={32}
                value={rollTitle}
                onChange={(e) => onRollTitleChange(e.target.value)}
                placeholder="ROLL #01 // 35MM ARCHIVE"
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-amber-400 uppercase focus:border-amber-400 focus:outline-none"
              />
            </div>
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
                onClick={onToggleDateStamp}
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
                onChange={(e) => onDateStampTextChange(e.target.value)}
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-orange-400 focus:border-amber-400 focus:outline-none"
              />
            )}
          </div>
        )}

        {/* Save & Share Custom Film Recipes */}
        <RecipePresets
          savedRecipes={savedRecipes}
          activeRecipeName={activeRecipeName}
          onSaveRecipe={onSaveRecipe}
          onApplyRecipe={onApplyRecipe}
          onDeleteRecipe={onDeleteRecipe}
          onCopyShareLink={onCopyShareLink}
        />
      </div>

      <button
        type="button"
        disabled={!canExport}
        onClick={onExport}
        className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-amber-400 font-mono text-xs font-bold tracking-wider text-zinc-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Download className="h-4 w-4" />
        {mode === "sheet" ? "EXPORT CONTACT SHEET" : "EXPORT DEVELOPED JPEG"}
      </button>
    </aside>
  );
}
