"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { FILM_STOCKS, type FilmStock } from "@/lib/film-stocks";
import { renderFilm } from "@/lib/film-renderer";
import { DEFAULT_OPTICS, type OpticalParams } from "@/lib/film-optics";
import {
  DEFAULT_STYLE,
  DEFAULT_WB,
  type FilmStyleParams,
  type WhiteBalanceParams,
} from "@/lib/film-style";
import {
  decodeRecipeFromSearch,
  encodeRecipeToUrl,
  loadSavedRecipes,
  saveCustomRecipe,
  deleteCustomRecipe,
  type FilmRecipe,
} from "@/lib/film-recipes";
import {
  generateContactSheet,
  type FilmFormat,
  type RollFrameItem,
  type CropAlign,
} from "@/lib/contact-sheet";

const CROP_CYCLE: CropAlign[] = ["center", "start", "end"];

export function useFilmStudio() {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);

  const [selectedStock, setSelectedStock] = useState<FilmStock>(FILM_STOCKS[0]);
  const [exposure, setExposure] = useState(0);
  const [grain, setGrain] = useState(FILM_STOCKS[0].defaultGrain);
  const [halation, setHalation] = useState(FILM_STOCKS[0].defaultHalation);
  const [fade, setFade] = useState(FILM_STOCKS[0].fade);

  // NeoFilm Style & White Balance
  const [style, setStyle] = useState<FilmStyleParams>(DEFAULT_STYLE);
  const updateStyle = (patch: Partial<FilmStyleParams>) =>
    setStyle((prev) => ({ ...prev, ...patch }));

  const [wb, setWb] = useState<WhiteBalanceParams>(DEFAULT_WB);
  const updateWb = (patch: Partial<WhiteBalanceParams>) =>
    setWb((prev) => ({ ...prev, ...patch }));

  // Optical Imperfections
  const [optics, setOptics] = useState<OpticalParams>(DEFAULT_OPTICS);
  const updateOptics = (patch: Partial<OpticalParams>) =>
    setOptics((prev) => ({ ...prev, ...patch }));

  // Shareable Film Recipes
  const [savedRecipes, setSavedRecipes] = useState<FilmRecipe[]>([]);
  const [activeRecipeName, setActiveRecipeName] = useState<string | null>(null);

  const [showDateStamp, setShowDateStamp] = useState(true);
  const [dateStampText, setDateStampText] = useState("'98 11 28");
  const [splitPercent, setSplitPercent] = useState(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Contact Sheet state
  const [mode, setMode] = useState<"single" | "sheet">("single");
  const [rollFrames, setRollFrames] = useState<RollFrameItem[]>([]);
  const [filmFormat, setFilmFormat] = useState<FilmFormat>("35mm");
  const [rollTitle, setRollTitle] = useState("ROLL #01 // 35MM ARCHIVE");
  const [sheetPreviewUrl, setSheetPreviewUrl] = useState<string | null>(null);
  const [isBuildingSheet, setIsBuildingSheet] = useState(false);

  const applyRecipeValues = useCallback(
    (recipe: Omit<FilmRecipe, "id">) => {
      const matchedStock =
        FILM_STOCKS.find((s) => s.id === recipe.stockId) ?? FILM_STOCKS[0];
      setSelectedStock(matchedStock);
      setExposure(recipe.exposure ?? 0);
      setGrain(recipe.grain ?? matchedStock.defaultGrain);
      setHalation(recipe.halation ?? matchedStock.defaultHalation);
      setFade(recipe.fade ?? matchedStock.fade);
      setStyle({ ...DEFAULT_STYLE, ...recipe.style });
      setWb({ ...DEFAULT_WB, ...recipe.wb });
      setOptics({ ...DEFAULT_OPTICS, ...recipe.optics });
      setActiveRecipeName(recipe.name || null);
    },
    []
  );

  // Load saved recipes & hydrate from shared `?recipe=` URL param on mount
  useEffect(() => {
    setSavedRecipes(loadSavedRecipes());
    const shared = decodeRecipeFromSearch(window.location.search);
    if (shared) {
      applyRecipeValues(shared);
    }
  }, [applyRecipeValues]);

  useEffect(() => {
    if (!sourceUrl) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setLoadedImage(img);
    img.src = sourceUrl;
  }, [sourceUrl]);

  const handleSelectStock = (stock: FilmStock) => {
    setSelectedStock(stock);
    setGrain(stock.defaultGrain);
    setHalation(stock.defaultHalation);
    setFade(stock.fade);
    setActiveRecipeName(null);
  };

  // Re-render Single Exposure preview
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
        style,
        wb,
        optics,
      },
      1400
    );
    if (url) setPreviewUrl(url);
  }, [
    loadedImage,
    selectedStock,
    exposure,
    grain,
    halation,
    fade,
    showDateStamp,
    dateStampText,
    style,
    wb,
    optics,
  ]);

  const handleFileChange = (file?: File) => {
    if (!file) return;
    setSourceUrl(URL.createObjectURL(file));
  };

  const updateSplitFromClientX = useCallback((clientX: number) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.min(100, Math.max(0, pct)));
  }, []);

  const handleBatchUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).slice(0, 12);

    const loaded = await Promise.all(
      files.map(
        (file) =>
          new Promise<RollFrameItem>((resolve) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () =>
              resolve({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                url,
                img,
                cropAlign: "center",
              });
            img.src = url;
          })
      )
    );

    setRollFrames((prev) => [...prev, ...loaded].slice(0, 12));
  };

  const moveFrame = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rollFrames.length) return;
    setRollFrames((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeFrame = (id: string) => {
    setRollFrames((prev) => prev.filter((f) => f.id !== id));
  };

  const cycleFrameCrop = (id: string) => {
    setRollFrames((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        const nextIdx = (CROP_CYCLE.indexOf(f.cropAlign) + 1) % CROP_CYCLE.length;
        return { ...f, cropAlign: CROP_CYCLE[nextIdx] };
      })
    );
  };

  // Re-render Contact Sheet
  useEffect(() => {
    if (mode !== "sheet" || rollFrames.length === 0) {
      setSheetPreviewUrl(null);
      return;
    }

    let cancelled = false;
    setIsBuildingSheet(true);

    const timer = setTimeout(async () => {
      const url = await generateContactSheet({
        frames: rollFrames,
        renderParams: {
          stock: selectedStock,
          exposure,
          grain,
          halation,
          fade,
          style,
          wb,
          optics,
        },
        rollTitle,
        filmFormat,
        columns: rollFrames.length <= 6 ? 3 : 4,
      });
      if (!cancelled) {
        setSheetPreviewUrl(url);
        setIsBuildingSheet(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    mode,
    rollFrames,
    filmFormat,
    selectedStock,
    exposure,
    grain,
    halation,
    fade,
    rollTitle,
    style,
    wb,
    optics,
  ]);

  // Recipe Save / Apply / Delete / Share Link
  const handleSaveRecipe = (name: string) => {
    const upperName = name.toUpperCase();
    const newRecipe: FilmRecipe = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: upperName,
      stockId: selectedStock.id,
      exposure,
      grain,
      halation,
      fade,
      style,
      wb,
      optics,
    };
    setSavedRecipes(saveCustomRecipe(newRecipe));
    setActiveRecipeName(upperName);
  };

  const handleDeleteRecipe = (id: string) => {
    setSavedRecipes(deleteCustomRecipe(id));
  };

  const handleCopyShareLink = async (name = "CUSTOM LOOK") => {
    const shareUrl = encodeRecipeToUrl({
      name: name.toUpperCase(),
      stockId: selectedStock.id,
      exposure,
      grain,
      halation,
      fade,
      style,
      wb,
      optics,
    });
    await navigator.clipboard.writeText(shareUrl);
  };

  const handleExport = () => {
    if (mode === "sheet") {
      if (!sheetPreviewUrl) return;
      const link = document.createElement("a");
      link.download = `${filmFormat}-contact-sheet-${selectedStock.id}-${Date.now()}.jpg`;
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
      style,
      wb,
      optics,
    });
    if (!fullResUrl) return;

    const link = document.createElement("a");
    link.download = `35mm-${selectedStock.id}-${Date.now()}.jpg`;
    link.href = fullResUrl;
    link.click();
  };

  return {
    mode,
    setMode,
    sourceUrl,
    loadedImage,
    previewUrl,
    selectedStock,
    handleSelectStock,
    exposure,
    setExposure,
    grain,
    setGrain,
    halation,
    setHalation,
    fade,
    setFade,
    style,
    updateStyle,
    wb,
    updateWb,
    optics,
    updateOptics,
    savedRecipes,
    activeRecipeName,
    handleSaveRecipe,
    applyRecipeValues,
    handleDeleteRecipe,
    handleCopyShareLink,
    showDateStamp,
    setShowDateStamp,
    dateStampText,
    setDateStampText,
    splitPercent,
    setSplitPercent,
    isDraggingSplit,
    setIsDraggingSplit,
    stageRef,
    updateSplitFromClientX,
    handleFileChange,
    rollFrames,
    setRollFrames,
    filmFormat,
    setFilmFormat,
    rollTitle,
    setRollTitle,
    sheetPreviewUrl,
    isBuildingSheet,
    handleBatchUpload,
    moveFrame,
    removeFrame,
    cycleFrameCrop,
    handleExport,
  };
}
