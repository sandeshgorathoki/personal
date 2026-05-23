import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  FlatList,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Heart } from "lucide-react-native";

import { useTheme } from "@/src/theme/ThemeProvider";
import { useFavorites } from "@/src/favorites/FavoritesProvider";

const { width: SCREEN_W } = Dimensions.get("window");
const COL_GAP = 10;
const SIDE_PAD = 16;
const COLS = 2;
const COL_WIDTH = (SCREEN_W - SIDE_PAD * 2 - COL_GAP * (COLS - 1)) / COLS;

export default function FavoritesScreen() {
  const { colors } = useTheme();
  const { favorites } = useFavorites();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const openItem = (item: any) => {
    const d = item.data || {};
    if (item.mediaType === "photo") {
      router.push({
        pathname: "/preview",
        params: {
          id: String(item.mediaId),
          url: d.full || d.large || d.medium,
          large: d.large || d.full,
          photographer: d.photographer || "",
          photographerUrl: d.photographerUrl || "",
          pageUrl: d.pageUrl || "",
          alt: d.alt || "",
          avg: d.avg || colors.skeleton,
          width: String(d.width || 1080),
          height: String(d.height || 1920),
        },
      });
    } else {
      router.push({
        pathname: "/preview-video",
        params: {
          id: String(item.mediaId),
          url: d.url,
          poster: d.poster || "",
          photographer: d.photographer || "",
          photographerUrl: d.photographerUrl || "",
          pageUrl: d.pageUrl || "",
          duration: String(d.duration || 0),
          width: String(d.width || 1920),
          height: String(d.height || 1080),
        },
      });
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const d = item.data || {};
    const isPhoto = item.mediaType === "photo";
    const thumb = isPhoto ? d.medium || d.large : d.poster;
    const ratio = isPhoto ? (d.width || 1) / (d.height || 1) : 0.7;
    const h = isPhoto
      ? Math.max(180, Math.min(360, Math.round(COL_WIDTH / Math.max(0.4, ratio))))
      : COL_WIDTH * 1.4;
    return (
      <Pressable
        testID={`favorite-item-${item.mediaId}`}
        onPress={() => openItem(item)}
        style={[styles.card, { height: h, backgroundColor: colors.skeleton }]}
      >
        {thumb ? (
          <Image
            source={{ uri: thumb }}
            style={StyleSheet.absoluteFillObject}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
          />
        ) : null}
        {!isPhoto ? (
          <View style={styles.liveBadge}>
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        ) : null}
      </Pressable>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={[styles.brand, { color: colors.textPrimary }]} testID="favorites-title">
          Favorites
        </Text>
        <Text style={[styles.brandSub, { color: colors.textSecondary }]}>
          Your saved wallpapers
        </Text>
      </View>

      {favorites.length === 0 ? (
        <View style={styles.empty}>
          <View
            style={[
              styles.emptyIcon,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Heart size={28} color={colors.textSecondary} strokeWidth={1.6} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
            No favorites yet
          </Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            Tap the heart on any wallpaper to save it here.
          </Text>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <FlatList
            testID="favorites-grid"
            data={favorites}
            renderItem={renderItem}
            keyExtractor={(item, idx) => `${item.mediaType}-${item.mediaId}-${idx}`}
            numColumns={COLS}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: SIDE_PAD, paddingBottom: 120 }}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: SIDE_PAD, paddingTop: 8, paddingBottom: 16 },
  brand: { fontSize: 34, fontWeight: "800", letterSpacing: -1, fontFamily: "Outfit_800ExtraBold" },
  brandSub: { fontSize: 13, marginTop: 2, fontFamily: "PlusJakartaSans_400Regular" },
  card: { flex: 1, margin: COL_GAP / 2, borderRadius: 18, overflow: "hidden" },
  liveBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveText: { color: "#fff", fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    fontFamily: "Outfit_600SemiBold",
  },
  emptySub: {
    fontSize: 14,
    marginTop: 6,
    textAlign: "center",
    fontFamily: "PlusJakartaSans_400Regular",
  },
});
