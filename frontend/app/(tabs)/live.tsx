import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Pressable,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Play } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTheme } from "@/src/theme/ThemeProvider";
import { fetchPopularVideos, searchVideos, VideoItem } from "@/src/api/wallpapers";
import { LIVE_CATEGORIES, Category } from "@/src/data/categories";

const { width: SCREEN_W } = Dimensions.get("window");
const COL_GAP = 10;
const SIDE_PAD = 16;
const COLS = 2;
const COL_WIDTH = (SCREEN_W - SIDE_PAD * 2 - COL_GAP * (COLS - 1)) / COLS;
const CARD_HEIGHT = COL_WIDTH * 1.4;

export default function LiveScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [category, setCategory] = useState<Category>(LIVE_CATEGORIES[0]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const reqRef = useRef(0);

  const load = useCallback(
    async (pageToLoad: number, replace: boolean) => {
      const reqId = ++reqRef.current;
      try {
        setLoading(true);
        const res = category.query
          ? await searchVideos(category.query, pageToLoad, 12)
          : await fetchPopularVideos(pageToLoad, 12);
        if (reqId !== reqRef.current) return;
        const usable = res.videos.filter((v) => v.src && v.src.url);
        setVideos((prev) => (replace ? usable : [...prev, ...usable]));
        setPage(res.page);
        const total = (res.page - 1) * res.per_page + res.videos.length;
        setHasMore(total < res.total_results && res.videos.length > 0);
      } catch (e) {
        // ignore
      } finally {
        if (reqId === reqRef.current) {
          setLoading(false);
          setInitialLoading(false);
        }
      }
    },
    [category]
  );

  useEffect(() => {
    setVideos([]);
    setPage(1);
    setHasMore(true);
    setInitialLoading(true);
    load(1, true);
  }, [category, load]);

  const pickCategory = (c: Category) => {
    Haptics.selectionAsync();
    setCategory(c);
  };

  const openPreview = (v: VideoItem) => {
    if (!v.src) return;
    Haptics.selectionAsync();
    router.push({
      pathname: "/preview-video",
      params: {
        id: String(v.id),
        url: v.src.url,
        poster: v.poster || v.image,
        photographer: v.photographer || "",
        photographerUrl: v.photographer_url || "",
        pageUrl: v.url,
        duration: String(v.duration || 0),
        width: String(v.width),
        height: String(v.height),
      },
    });
  };

  const renderItem = ({ item }: { item: VideoItem }) => (
    <Pressable
      testID={`video-card-${item.id}`}
      onPress={() => openPreview(item)}
      style={[styles.card, { backgroundColor: colors.skeleton }]}
    >
      <Image
        source={{ uri: item.poster || item.image }}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
        transition={250}
        cachePolicy="memory-disk"
      />
      <View style={styles.cardOverlay} />
      <View style={styles.playBadge}>
        <Play size={14} color="#fff" fill="#fff" strokeWidth={0} />
        <Text style={styles.playText}>Live</Text>
      </View>
      {item.duration ? (
        <View style={styles.durationBadge}>
          <Text style={styles.durationText}>{item.duration}s</Text>
        </View>
      ) : null}
    </Pressable>
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={[styles.brand, { color: colors.textPrimary }]} testID="live-title">
          Live
        </Text>
        <Text style={[styles.brandSub, { color: colors.textSecondary }]}>
          Looping video wallpapers
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsRow}
      >
        {LIVE_CATEGORIES.map((c) => {
          const active = c.id === category.id;
          return (
            <TouchableOpacity
              key={c.id}
              testID={`live-chip-${c.id}`}
              onPress={() => pickCategory(c)}
              activeOpacity={0.8}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.textPrimary : "transparent",
                  borderColor: active ? colors.textPrimary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? colors.background : colors.textPrimary },
                ]}
              >
                {c.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {initialLoading ? (
        <View style={styles.center} testID="live-loading">
          <ActivityIndicator color={colors.textPrimary} />
        </View>
      ) : videos.length === 0 ? (
        <View style={styles.center}>
          <Text style={{ color: colors.textSecondary }}>No live wallpapers found</Text>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <FlatList
            testID="video-grid"
            data={videos}
            renderItem={renderItem}
            keyExtractor={(item, idx) => `${item.id}-${idx}`}
            numColumns={COLS}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: SIDE_PAD,
              paddingBottom: 120,
              paddingTop: 4,
            }}
            onEndReached={() => {
              if (!loading && hasMore) load(page + 1, false);
            }}
            onEndReachedThreshold={0.6}
            removeClippedSubviews
            initialNumToRender={8}
            maxToRenderPerBatch={8}
            windowSize={7}
            ListFooterComponent={
              loading ? (
                <View style={{ paddingVertical: 24 }}>
                  <ActivityIndicator color={colors.textPrimary} />
                </View>
              ) : null
            }
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: SIDE_PAD, paddingTop: 8, paddingBottom: 12 },
  brand: { fontSize: 34, fontWeight: "800", letterSpacing: -1, fontFamily: "Outfit_800ExtraBold" },
  brandSub: { fontSize: 13, marginTop: 2, fontFamily: "PlusJakartaSans_400Regular" },
  chipsScroll: { flexGrow: 0, flexShrink: 0 },
  chipsRow: { paddingHorizontal: SIDE_PAD, paddingVertical: 14, gap: 8, alignItems: "center" },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
  },
  chipText: { fontSize: 13, fontWeight: "600", fontFamily: "PlusJakartaSans_500Medium" },
  card: {
    flex: 1,
    margin: COL_GAP / 2,
    borderRadius: 18,
    overflow: "hidden",
    height: CARD_HEIGHT,
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.18)",
  },
  playBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 5,
  },
  playText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    fontFamily: "PlusJakartaSans_500Medium",
  },
  durationBadge: {
    position: "absolute",
    bottom: 10,
    right: 10,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  durationText: { color: "#fff", fontSize: 11, fontWeight: "600" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
