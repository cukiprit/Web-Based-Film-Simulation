"use client";

import { useFilmStudio } from "@/hooks/use-film-studio";
import { ModeSwitcherBar } from "./mode-switcher-bar";
import { SingleExposureStage } from "./single-exposure-stage";
import { ContactSheetStage } from "./contact-sheet-stage";
import { FilmStockStrip } from "./film-stock-strip";
import { DevelopingControls } from "./developing-controls";

export function FilmStudio() {
  const studio = useFilmStudio();

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <ModeSwitcherBar
          mode={studio.mode}
          onModeChange={studio.setMode}
          frameCount={studio.rollFrames.length}
          onBatchUpload={studio.handleBatchUpload}
          onClearRoll={() => studio.setRollFrames([])}
        />

        {studio.mode === "sheet" ? (
          <ContactSheetStage
            rollFrames={studio.rollFrames}
            sheetPreviewUrl={studio.sheetPreviewUrl}
            isBuildingSheet={studio.isBuildingSheet}
            onBatchUpload={studio.handleBatchUpload}
            onMoveFrame={studio.moveFrame}
            onRemoveFrame={studio.removeFrame}
            onCycleCrop={studio.cycleFrameCrop}
          />
        ) : (
          <SingleExposureStage
            sourceUrl={studio.sourceUrl}
            previewUrl={studio.previewUrl}
            stockCode={studio.selectedStock.code}
            splitPercent={studio.splitPercent}
            isDraggingSplit={studio.isDraggingSplit}
            stageRef={studio.stageRef}
            onFileChange={studio.handleFileChange}
            onDragSplitChange={studio.setIsDraggingSplit}
            onUpdateSplit={studio.updateSplitFromClientX}
          />
        )}

        <FilmStockStrip
          selectedStockId={studio.selectedStock.id}
          onSelectStock={studio.handleSelectStock}
        />
      </div>

      <DevelopingControls
        mode={studio.mode}
        hasSourceImage={Boolean(studio.sourceUrl)}
        canExport={
          studio.mode === "single"
            ? Boolean(studio.loadedImage)
            : Boolean(studio.sheetPreviewUrl)
        }
        selectedStock={studio.selectedStock}
        splitPercent={studio.splitPercent}
        onToggleSplit={() =>
          studio.setSplitPercent((p) => (p === 0 ? 50 : 0))
        }
        onFileChange={studio.handleFileChange}
        exposure={studio.exposure}
        onExposureChange={studio.setExposure}
        halation={studio.halation}
        onHalationChange={studio.setHalation}
        grain={studio.grain}
        onGrainChange={studio.setGrain}
        fade={studio.fade}
        onFadeChange={studio.setFade}
        style={studio.style}
        onStyleChange={studio.updateStyle}
        wb={studio.wb}
        onWbChange={studio.updateWb}
        optics={studio.optics}
        onOpticsChange={studio.updateOptics}
        savedRecipes={studio.savedRecipes}
        activeRecipeName={studio.activeRecipeName}
        onSaveRecipe={studio.handleSaveRecipe}
        onApplyRecipe={studio.applyRecipeValues}
        onDeleteRecipe={studio.handleDeleteRecipe}
        onCopyShareLink={studio.handleCopyShareLink}
        filmFormat={studio.filmFormat}
        onFilmFormatChange={studio.setFilmFormat}
        rollTitle={studio.rollTitle}
        onRollTitleChange={studio.setRollTitle}
        showDateStamp={studio.showDateStamp}
        onToggleDateStamp={() => studio.setShowDateStamp((s) => !s)}
        dateStampText={studio.dateStampText}
        onDateStampTextChange={studio.setDateStampText}
        onExport={studio.handleExport}
      />
    </div>
  );
}
