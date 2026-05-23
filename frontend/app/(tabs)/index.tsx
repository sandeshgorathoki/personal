import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Pressable,
  ScrollView,
  Keyboard,
  FlatList,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Search, X } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTheme } from "@/src/theme/ThemeProvider";
import { fetchCuratedPhotos, searchPhotos, Photo } from "@/src/api/wallpapers";
import { CATEGORIES, Category } from "@/src/data/categories";

const { width: SCREEN_W } = Dimensions.get("window");
const COL_GAP = 10;
const SIDE_PAD = 16;
const COLS = 2;
const COL_WIDTH = (SCREEN_W - SIDE_PAD * 2 - COL_GAP * (COLS - 1)) / COLS;

interface PhotoWithCol extends Photo {
  __h: number;
}

export default function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [category, setCategory] = useState<Category>(CATEGORIES[0]);
  const [searchInput, setSearchInput] = useState("");
  const [activeQuery, setActiveQuery] = useState<string>("");
  const [photos, setPhotos] = useState<PhotoWithCol[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const requestIdRef = useRef(0);

  const buildQuery = useCallback(() => {
    if (activeQuery.trim()) return activeQuery.trim();
    return category.query;
  }, [activeQuery, category]);

  const load = useCallback(
    async (pageToLoad: number, replace: boolean) => {
      const reqId = ++requestIdRef.current;
      try {
        setLoading(true);
        const query = buildQuery();
        const res = query
          ? await searchPhotos(query, pageToLoad, 30)
          : await fetchCuratedPhotos(pageToLoad, 30);

        if (reqId !== requestIdRef.current) return; // stale

        const mapped: PhotoWithCol[] = res.photos.map((p) => ({
          ...p,
          __h: Math.max(180, Math.min(360, Math.round((COL_WIDTH * p.height) / Math.max(1, p.width)))),
        }));

        setPhotos((prev) => (replace ? mapped : [...prev, ...mapped]));
        setPage(res.page);
        const total = (res.page - 1) * res.per_page + res.photos.length;
        setHasMore(total < res.total_results && res.photos.length > 0);
      } catch (e) {
        // network error — keep prev state
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
          setInitialLoading(false);
        }
      }
    },
    [buildQuery]
  );

  // Reload on query/category change
  useEffect(() => {
    setPhotos([]);
    setPage(1);
    setHasMore(true);
    setInitialLoading(true);
    load(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeQuery, category.id]);

  const onSubmitSearch = () => {
    Keyboard.dismiss();
    setActiveQuery(searchInput.trim());
  };

  const clearSearch = () => {
    setSearchInput("");
    setActiveQuery("");
  };

  const handlePickCategory = (c: Category) => {
    Haptics.selectionAsync();
    setSearchInput("");
    setActiveQuery("");
    setCategory(c);
  };

  const openPreview = (p: Photo) => {
    Haptics.selectionAsync();
    router.push({
      pathname: "/preview",
      params: {
        id: String(p.id),
        url: p.src.full,
        large: p.src.large,
        photographer: p.photographer,
        photographerUrl: p.photographer_url,
        pageUrl: p.url,
        alt: p.alt ?? "",
        avg: p.avg_color ?? colors.skeleton,
        width: String(p.width),
        height: String(p.height),
      },
    });
  };

  const renderItem = ({ item }: { item: PhotoWithCol }) => (
    <Pressable
      testID={`photo-card-${item.id}`}
      onPress={() => openPreview(item)}
      style={[styles.card, { height: item.__h, backgroundColor: item.avg_color || colors.skeleton }]}
    >
      <Image
        source={{ uri: item.src.medium }}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
        transition={250}
        cachePolicy="memory-disk"
      />
    </Pressable>
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.brand, { color: colors.textPrimary }]} testID="home-title">
          Walls
        </Text>
        <Text style={[styles.brandSub, { color: colors.textSecondary }]}>
          HD & 8K wallpapers
        </Text>
      </View>

      {/* Search bar */}
      <View
        style={[
          styles.searchWrap,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Search size={18} color={colors.textSecondary} strokeWidth={1.8} />
        <TextInput
          testID="search-input"
          placeholder="Search wallpapers"
          placeholderTextColor={colors.textSecondary}
          value={searchInput}
          onChangeText={setSearchInput}
          onSubmitEditing={onSubmitSearch}
          returnKeyType="search"
          style={[styles.searchInput, { color: colors.textPrimary }]}
        />
        {searchInput.length > 0 ? (
          <TouchableOpacity testID="clear-search-btn" onPress={clearSearch} hitSlop={10}>
            <X size={18} color={colors.textSecondary} strokeWidth={1.8} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Categories */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsRow}
      >
        {CATEGORIES.map((c) => {
          const active = c.id === category.id && !activeQuery;
          return (
            <TouchableOpacity
              key={c.id}
              testID={`category-chip-${c.id}`}
              onPress={() => handlePickCategory(c)}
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

      {/* Grid */}
      {initialLoading ? (
        <View style={styles.center} testID="home-loading">
          <ActivityIndicator color={colors.textPrimary} />
        </View>
      ) : photos.length === 0 ? (
        <View style={styles.center}>
          <Text style={{ color: colors.textSecondary }}>No wallpapers found</Text>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <FlatList
            testID="photo-grid"
            data={photos}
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
            initialNumToRender={12}
            maxToRenderPerBatch={12}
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
  header: {
    paddingHorizontal: SIDE_PAD,
    paddingTop: 8,
    paddingBottom: 12,
  },
  brand: {
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -1,
    fontFamily: "Outfit_800ExtraBold",
  },
  brandSub: {
    fontSize: 13,
    marginTop: 2,
    fontFamily: "PlusJakartaSans_400Regular",
  },
  searchWrap: {
    marginHorizontal: SIDE_PAD,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
    fontFamily: "PlusJakartaSans_400Regular",
  },
  chipsScroll: { flexGrow: 0, flexShrink: 0 },
  chipsRow: {
    paddingHorizontal: SIDE_PAD,
    paddingVertical: 14,
    gap: 8,
    alignItems: "center",
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "PlusJakartaSans_500Medium",
  },
  card: {
    flex: 1,
    margin: COL_GAP / 2,
    borderRadius: 18,
    overflow: "hidden",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
