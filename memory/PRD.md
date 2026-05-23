# Wallpaper App PRD

## Overview
Walls is a mobile wallpaper app providing HD/8K photos and live video wallpapers from Pexels. No sign-up, no sign-in — just infinite scroll.

## Features
- **Home (Photos)**: Curated HD/8K wallpapers, infinite-scroll masonry grid (2 cols), category chips (For You, Nature, Abstract, Anime, Cars, Space, City, Minimal, Dark, Neon, Animals, Flowers), search bar.
- **Live**: Looping video wallpapers (popular + searchable), 2-col grid, category chips.
- **Preview screen**: Full-screen photo or live video preview, glassmorphic floating controls — favorite, download to gallery, source link, tap to toggle UI.
- **Favorites**: Local + backend-synced (per device UUID), grid view.
- **Settings**: Dark/Light theme toggle, Pexels attribution.
- **Theme**: Dual theme (dark default, light optional), glassmorphic blur tab bar with lucide icons.

## Tech
- **Frontend**: Expo SDK 54 (Expo Router, expo-image, expo-video, expo-haptics, expo-blur, expo-media-library, expo-file-system, lucide-react-native).
- **Backend**: FastAPI proxy in front of Pexels API (key stored server-side in `.env`).
- **DB**: MongoDB stores favorites with device-id (no auth).

## API
- `GET /api/photos/curated`, `GET /api/photos/search`
- `GET /api/videos/popular`, `GET /api/videos/search`
- `POST /api/favorites`, `GET /api/favorites`, `DELETE /api/favorites`
