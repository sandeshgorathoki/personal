// Curated wallpaper-friendly categories (photos & live)
export interface Category {
  id: string;
  label: string;
  query: string;
}

export const CATEGORIES: Category[] = [
  { id: "all", label: "For You", query: "" },
  { id: "nature", label: "Nature", query: "nature 4k wallpaper" },
  { id: "abstract", label: "Abstract", query: "abstract wallpaper" },
  { id: "anime", label: "Anime", query: "anime illustration" },
  { id: "cars", label: "Cars", query: "supercar" },
  { id: "space", label: "Space", query: "galaxy space" },
  { id: "city", label: "City", query: "city skyline night" },
  { id: "minimal", label: "Minimal", query: "minimal aesthetic" },
  { id: "dark", label: "Dark", query: "dark moody" },
  { id: "neon", label: "Neon", query: "neon cyberpunk" },
  { id: "animals", label: "Animals", query: "wildlife close up" },
  { id: "flowers", label: "Flowers", query: "macro flowers" },
];

export const LIVE_CATEGORIES: Category[] = [
  { id: "all", label: "Trending", query: "" },
  { id: "nature", label: "Nature", query: "nature cinematic" },
  { id: "space", label: "Space", query: "galaxy nebula" },
  { id: "abstract", label: "Abstract", query: "abstract motion" },
  { id: "city", label: "City", query: "city night timelapse" },
  { id: "ocean", label: "Ocean", query: "ocean waves" },
  { id: "fire", label: "Fire", query: "fire flames" },
  { id: "rain", label: "Rain", query: "rain window" },
  { id: "neon", label: "Neon", query: "neon lights" },
];
