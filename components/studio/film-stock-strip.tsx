import { FILM_STOCKS, type FilmStock } from "@/lib/film-stocks";

interface FilmStockStripProps {
  selectedStockId: string;
  onSelectStock: (stock: FilmStock) => void;
}

export function FilmStockStrip({
  selectedStockId,
  onSelectStock,
}: FilmStockStripProps) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
      {FILM_STOCKS.map((stock) => {
        const active = selectedStockId === stock.id;
        return (
          <button
            key={stock.id}
            type="button"
            onClick={() => onSelectStock(stock)}
            className={`flex flex-col items-start rounded-lg border p-3 text-left transition ${active
                ? "border-amber-400 bg-amber-500/10 text-amber-300"
                : "border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700"
              }`}
          >
            <span className="font-mono text-[10px] text-zinc-400">
              ISO {stock.iso}
            </span>
            <span className="mt-0.5 font-mono text-xs font-bold">
              {stock.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
