import { FilmStudio } from "@/components/darkroom/film-studio";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-zinc-950 py-8 text-zinc-100">
      <div className="mx-auto max-w-6xl px-4 pb-6">
        <div className="flex items-center gap-2.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />
          <h1 className="font-mono text-xl font-bold tracking-tight">
            35MM.LAB // ANALOG FILM DARKROOM
          </h1>
        </div>
        <p className="mt-1 font-mono text-xs text-zinc-400">
          GPU-accelerated 35mm film stocks, CineStill red halation &amp; quartz date burn-in.
        </p>
      </div>
      <FilmStudio />
    </main>
  );
}
