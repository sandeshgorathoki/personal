// Lightweight API client for the Pexels-backed FastAPI proxy.

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

export interface PhotoSrc {
  full: string;
  large: string;
  medium: string;
  thumb: string;
  tiny?: string;
}

export interface Photo {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  avg_color?: string;
  alt?: string;
  src: PhotoSrc;
}

export interface VideoSrc {
  url: string;
  width: number;
  height: number;
  quality?: string;
  file_type?: string;
}

export interface VideoItem {
  id: number;
  width: number;
  height: number;
  duration: number;
  url: string;
  image: string;
  poster?: string;
  photographer?: string;
  photographer_url?: string;
  src: VideoSrc | null;
}

export interface PhotoPage {
  page: number;
  per_page: number;
  total_results: number;
  next_page?: string | null;
  photos: Photo[];
}

export interface VideoPage {
  page: number;
  per_page: number;
  total_results: number;
  next_page?: string | null;
  videos: VideoItem[];
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`);
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`API ${res.status}: ${txt}`);
  }
  return res.json();
}

export function fetchCuratedPhotos(page = 1, perPage = 30) {
  return get<PhotoPage>(`/photos/curated?page=${page}&per_page=${perPage}`);
}

export function searchPhotos(query: string, page = 1, perPage = 30) {
  const q = encodeURIComponent(query);
  return get<PhotoPage>(`/photos/search?query=${q}&page=${page}&per_page=${perPage}`);
}

export function fetchPopularVideos(page = 1, perPage = 12) {
  return get<VideoPage>(`/videos/popular?page=${page}&per_page=${perPage}`);
}

export function searchVideos(query: string, page = 1, perPage = 12) {
  const q = encodeURIComponent(query);
  return get<VideoPage>(`/videos/search?query=${q}&page=${page}&per_page=${perPage}`);
}

// Favorites
export interface FavoriteRecord {
  id: string;
  device_id: string;
  media_id: string;
  media_type: "photo" | "video";
  data: any;
  created_at: string;
}

export async function listFavorites(deviceId: string): Promise<FavoriteRecord[]> {
  return get<FavoriteRecord[]>(`/favorites?device_id=${encodeURIComponent(deviceId)}`);
}

export async function addFavorite(
  deviceId: string,
  mediaId: string | number,
  mediaType: "photo" | "video",
  data: any
): Promise<FavoriteRecord> {
  const res = await fetch(`${BASE}/api/favorites`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      device_id: deviceId,
      media_id: String(mediaId),
      media_type: mediaType,
      data,
    }),
  });
  if (!res.ok) throw new Error(`addFavorite failed: ${res.status}`);
  return res.json();
}

export async function removeFavorite(
  deviceId: string,
  mediaId: string | number,
  mediaType: "photo" | "video"
) {
  const url = `${BASE}/api/favorites?device_id=${encodeURIComponent(deviceId)}&media_id=${encodeURIComponent(
    String(mediaId)
  )}&media_type=${mediaType}`;
  const res = await fetch(url, { method: "DELETE" });
  if (!res.ok) throw new Error(`removeFavorite failed: ${res.status}`);
  return res.json();
}
