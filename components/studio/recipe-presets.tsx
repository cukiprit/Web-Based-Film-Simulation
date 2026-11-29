"use client";

import { useState } from "react";
import { BookmarkPlus, Share2, Check, Trash2 } from "lucide-react";
import type { FilmRecipe } from "@/lib/film-recipes";

interface RecipePresetsProps {
  savedRecipes: FilmRecipe[];
  activeRecipeName: string | null;
  onSaveRecipe: (name: string) => void;
  onApplyRecipe: (recipe: FilmRecipe) => void;
  onDeleteRecipe: (id: string) => void;
  onCopyShareLink: (name?: string) => Promise<void>;
}

export function RecipePresets({
  savedRecipes,
  activeRecipeName,
  onSaveRecipe,
  onApplyRecipe,
  onDeleteRecipe,
  onCopyShareLink,
}: RecipePresetsProps) {
  const [nameInput, setNameInput] = useState("");
  const [copied, setCopied] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    onSaveRecipe(trimmed);
    setNameInput("");
  };

  const handleShare = async () => {
    await onCopyShareLink(nameInput.trim() || activeRecipeName || "CUSTOM LOOK");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-3 border-t border-zinc-800 pt-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs font-bold tracking-wider text-amber-400">
          FILM RECIPES
        </span>
        <button
          type="button"
          onClick={handleShare}
          className="flex items-center gap-1 rounded bg-zinc-800 px-2 py-1 font-mono text-[10px] font-bold text-amber-300 hover:bg-zinc-700"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              LINK COPIED
            </>
          ) : (
            <>
              <Share2 className="h-3 w-3" />
              SHARE LOOK
            </>
          )}
        </button>
      </div>

      {/* Save Current Settings as Named Recipe */}
      <form onSubmit={handleSave} className="flex gap-1.5">
        <input
          type="text"
          maxLength={24}
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          placeholder="RECIPE NAME (E.G. NIGHT PORTRA)"
          className="min-w-0 flex-1 rounded border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-[11px] text-zinc-100 uppercase focus:border-amber-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!nameInput.trim()}
          title="Save recipe"
          className="flex items-center gap-1 rounded bg-amber-400 px-2.5 py-1.5 font-mono text-[11px] font-bold text-zinc-950 hover:bg-amber-300 disabled:opacity-40"
        >
          <BookmarkPlus className="h-3.5 w-3.5" />
          SAVE
        </button>
      </form>

      {/* Saved Custom Recipes List */}
      {savedRecipes.length > 0 && (
        <div className="max-h-32 space-y-1.5 overflow-y-auto pr-1">
          {savedRecipes.map((recipe) => (
            <div
              key={recipe.id}
              className="flex items-center justify-between rounded border border-zinc-800 bg-zinc-950/80 px-2.5 py-1.5"
            >
              <button
                type="button"
                onClick={() => onApplyRecipe(recipe)}
                className="truncate text-left font-mono text-[11px] font-bold text-zinc-200 hover:text-amber-300"
              >
                {recipe.name}
              </button>
              <button
                type="button"
                onClick={() => onDeleteRecipe(recipe.id)}
                title="Delete recipe"
                className="ml-2 text-zinc-500 hover:text-red-400"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
