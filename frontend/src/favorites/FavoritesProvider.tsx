// Favorites context — persists favorites locally; mirrors to backend in background.
// No auth: identifies the user with a per-device UUID stored locally.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { storage } from "@/src/utils/storage";
import { addFavorite, listFavorites, removeFavorite, FavoriteRecord } from "@/src/api/wallpapers";

const DEVICE_KEY = "wallpaper.device_id";
const LOCAL_KEY = "wallpaper.favorites";

function makeUUID(): string {
  // RFC4122-ish v4 (good enough for non-auth identifier)
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export interface FavoritePayload {
  mediaId: string;
  mediaType: "photo" | "video";
  data: any;
  createdAt: string;
}

interface FavCtx {
  deviceId: string | null;
  favorites: FavoritePayload[];
  isFav: (mediaId: string | number, mediaType: "photo" | "video") => boolean;
  toggle: (mediaId: string | number, mediaType: "photo" | "video", data: any) => Promise<void>;
}

const FavoritesContext = createContext<FavCtx | null>(null);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<FavoritePayload[]>([]);

  useEffect(() => {
    (async () => {
      let id = await storage.getItem<string>(DEVICE_KEY, "");
      if (!id) {
        id = makeUUID();
        await storage.setItem(DEVICE_KEY, id);
      }
      setDeviceId(id);

      // Load cached favorites instantly
      const cached = await storage.getItem<string>(LOCAL_KEY, "");
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as FavoritePayload[];
          if (Array.isArray(parsed)) setFavorites(parsed);
        } catch {}
      }

      // Sync from backend (best-effort)
      try {
        const remote = await listFavorites(id);
        const mapped: FavoritePayload[] = remote.map((r: FavoriteRecord) => ({
          mediaId: r.media_id,
          mediaType: r.media_type,
          data: r.data,
          createdAt: r.created_at,
        }));
        setFavorites(mapped);
        storage.setItem(LOCAL_KEY, JSON.stringify(mapped));
      } catch (e) {
        // ignore network errors; cached state is fine
      }
    })();
  }, []);

  const persist = useCallback((next: FavoritePayload[]) => {
    setFavorites(next);
    storage.setItem(LOCAL_KEY, JSON.stringify(next));
  }, []);

  const isFav = useCallback(
    (mediaId: string | number, mediaType: "photo" | "video") => {
      const id = String(mediaId);
      return favorites.some((f) => f.mediaId === id && f.mediaType === mediaType);
    },
    [favorites]
  );

  const toggle = useCallback(
    async (mediaId: string | number, mediaType: "photo" | "video", data: any) => {
      if (!deviceId) return;
      const id = String(mediaId);
      const exists = favorites.some((f) => f.mediaId === id && f.mediaType === mediaType);
      if (exists) {
        const next = favorites.filter((f) => !(f.mediaId === id && f.mediaType === mediaType));
        persist(next);
        try {
          await removeFavorite(deviceId, id, mediaType);
        } catch {}
      } else {
        const item: FavoritePayload = {
          mediaId: id,
          mediaType,
          data,
          createdAt: new Date().toISOString(),
        };
        persist([item, ...favorites]);
        try {
          await addFavorite(deviceId, id, mediaType, data);
        } catch {}
      }
    },
    [deviceId, favorites, persist]
  );

  const value = useMemo<FavCtx>(() => ({ deviceId, favorites, isFav, toggle }), [
    deviceId,
    favorites,
    isFav,
    toggle,
  ]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavCtx {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within FavoritesProvider");
  return ctx;
}
