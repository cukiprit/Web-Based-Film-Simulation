export interface FilmStock {
  id: string;
  name: string;
  code: string;
  iso: number;
  description: string;
  // Color grading parameters passed to the WebGL shader
  contrast: number;
  saturation: number;
  warmth: number;
  tint: number; // green (-) to magenta (+)
  shadowTint: [number, number, number]; // RGB lift in shadows
  highlightTint: [number, number, number]; // RGB gain in highlights
  fade: number; // Lifted black point (0.0 - 0.15)
  defaultGrain: number; // 0 - 1
  defaultHalation: number; // 0 - 1
  monochrome?: boolean;
}

export const FILM_STOCKS: FilmStock[] = [
  {
    id: "portra-400",
    name: "Portra 400",
    code: "KODAK 400NC",
    iso: 400,
    description: "Warm, natural skin tones with soft highlight roll-off",
    contrast: 0.96,
    saturation: 1.06,
    warmth: 0.08,
    tint: 0.03,
    shadowTint: [0.02, 0.015, 0.0],
    highlightTint: [1.03, 1.0, 0.94],
    fade: 0.03,
    defaultGrain: 0.25,
    defaultHalation: 0.08,
  },
  {
    id: "cinestill-800t",
    name: "CineStill 800T",
    code: "CS 800T",
    iso: 800,
    description: "Tungsten-balanced cool shadows with iconic red halation glow",
    contrast: 1.12,
    saturation: 1.15,
    warmth: -0.12,
    tint: -0.02,
    shadowTint: [0.0, 0.03, 0.06],
    highlightTint: [0.96, 0.99, 1.05],
    fade: 0.02,
    defaultGrain: 0.35,
    defaultHalation: 0.72,
  },
  {
    id: "fuji-superia",
    name: "Superia 400",
    code: "FUJI X-TRA",
    iso: 400,
    description: "Cool emerald shadows, crisp contrast, punchy greens & reds",
    contrast: 1.08,
    saturation: 1.14,
    warmth: -0.04,
    tint: -0.06,
    shadowTint: [0.0, 0.04, 0.025],
    highlightTint: [1.01, 1.01, 0.98],
    fade: 0.025,
    defaultGrain: 0.3,
    defaultHalation: 0.1,
  },
  {
    id: "kodak-gold",
    name: "Gold 200",
    code: "KODAK GC200",
    iso: 200,
    description: "Nostalgic golden-hour warmth and rich amber highlights",
    contrast: 1.05,
    saturation: 1.2,
    warmth: 0.15,
    tint: 0.02,
    shadowTint: [0.04, 0.02, -0.01],
    highlightTint: [1.06, 1.01, 0.88],
    fade: 0.035,
    defaultGrain: 0.28,
    defaultHalation: 0.15,
  },
  {
    id: "ilford-hp5",
    name: "Ilford HP5",
    code: "HP5 PLUS",
    iso: 400,
    description: "Classic silver-gelatin monochrome with gritty midtone punch",
    contrast: 1.26,
    saturation: 0.0,
    warmth: 0.0,
    tint: 0.0,
    shadowTint: [0.01, 0.01, 0.01],
    highlightTint: [1.0, 1.0, 1.0],
    fade: 0.04,
    defaultGrain: 0.48,
    defaultHalation: 0.0,
    monochrome: true,
  },
];
