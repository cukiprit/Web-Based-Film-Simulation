import type { OpticalParams } from "./film-optics";
import type { FilmStyleParams, WhiteBalanceParams } from "./film-style";

export interface FilmRecipe {
  id: string;
  name: string;
  stockId: string;
  exposure: number;
  grain: number;
  halation: number;
  fade: number;
  style: FilmStyleParams;
  wb: WhiteBalanceParams;
  optics: OpticalParams;
}

const STORAGE_KEY = "neofilm-custom-recipes-v1";

export function encodeRecipeToUrl(recipe: Omit<FilmRecipe, "id">): string {
  const json = JSON.stringify(recipe);
  const encoded = btoa(encodeURIComponent(json));
  const url = new URL(window.location.href);
  url.searchParams.set("recipe", encoded);
  return url.toString();
}

export function decodeRecipeFromSearch(
  search: string
): Omit<FilmRecipe, "id"> | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get("recipe");
    if (!raw) return null;
    const json = decodeURIComponent(atob(raw));
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed.stockId !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function loadSavedRecipes(): FilmRecipe[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as FilmRecipe[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomRecipe(recipe: FilmRecipe): FilmRecipe[] {
  const existing = loadSavedRecipes();
  const next = [recipe, ...existing].slice(0, 20);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function deleteCustomRecipe(id: string): FilmRecipe[] {
  const next = loadSavedRecipes().filter((r) => r.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}
