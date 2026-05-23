import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
  Platform,
  Linking,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { BlurView } from "expo-blur";
import { X, Download, Heart, ExternalLink, Wand2 } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library";
import * as Sharing from "expo-sharing";

import { useTheme } from "@/src/theme/ThemeProvider";
import { useFavorites } from "@/src/favorites/FavoritesProvider";

export default function PreviewScreen() {
  const params = useLocalSearchParams<{
    id: string;
    url: string;
    large?: string;
    photographer?: string;
    photographerUrl?: string;
    pageUrl?: string;
    alt?: string;
    avg?: string;
    width?: string;
    height?: string;
  }>();

  const { colors, name } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isFav, toggle } = useFavorites();

  const [showUI, setShowUI] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [applying, setApplying] = useState(false);

  const id = String(params.id);
  const url = String(params.url);
  const avg = String(params.avg || "#111");
  const photographer = String(params.photographer || "");
  const pageUrl = String(params.pageUrl || "");

  const favored = isFav(id, "photo");

  const downloadToCache = async (): Promise<string> => {
    const ext = url.split("?")[0].split(".").pop() || "jpg";
    const target = `${FileSystem.cacheDirectory}wallpaper-${id}.${ext}`;
    const dl = await FileSystem.downloadAsync(url, target);
    if (dl.status !== 200) throw new Error(`HTTP ${dl.status}`);
    return dl.uri;
  };

  const onApplyWallpaper = async () => {
    if (applying) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setApplying(true);
    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        Alert.alert(
          "Not supported",
          "Sharing is not available on this device. Try downloading the image and setting it as wallpaper from your Photos app."
        );
        return;
      }
      const localUri = await downloadToCache();
      // The native share sheet exposes "Use as wallpaper" / "Set as wallpaper"
      // on both Android (via Google Photos / Files / Gallery) and on iOS users
      // can save then long-press from Photos. This is the cleanest cross-platform path.
      await Sharing.shareAsync(localUri, {
        mimeType: "image/jpeg",
        dialogTitle: "Set as wallpaper",
        UTI: "public.jpeg",
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Couldn't apply", e?.message || "Please try again.");
    } finally {
      setApplying(false);
    }
  };

  const onToggleFav = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await toggle(id, "photo", {
      full: params.url,
      large: params.large || params.url,
      medium: params.large || params.url,
      photographer: params.photographer,
      photographerUrl: params.photographerUrl,
      pageUrl: params.pageUrl,
      alt: params.alt,
      avg: params.avg,
      width: Number(params.width || 1080),
      height: Number(params.height || 1920),
    });
  };

  const onDownload = async () => {
    if (downloading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setDownloading(true);
    try {
      // request media library permission
      const { status, canAskAgain } = await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        setDownloading(false);
        if (!canAskAgain) {
          Alert.alert(
            "Permission needed",
            "Grant access to Photos to save wallpapers.",
            [
              { text: "Cancel", style: "cancel" },
              { text: "Open Settings", onPress: () => Linking.openSettings() },
            ]
          );
        } else {
          Alert.alert("Permission denied", "We need access to your photo library to save wallpapers.");
        }
        return;
      }

      const localUri = await downloadToCache();
      const asset = await MediaLibrary.createAssetAsync(localUri);
      try {
        await MediaLibrary.createAlbumAsync("Walls", asset, false);
      } catch {
        // album creation may fail on iOS the first time; asset is still saved
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Saved!", "Wallpaper saved to your gallery.");
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Download failed", e?.message || "Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const tintLight = name === "dark" ? "dark" : "light";

  return (
    <View style={[styles.root, { backgroundColor: "#000" }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowUI((v) => !v)}>
        <View style={[StyleSheet.absoluteFillObject, { backgroundColor: avg }]} />
        <Image
          source={{ uri: url }}
          style={StyleSheet.absoluteFillObject}
          contentFit="contain"
          transition={350}
          cachePolicy="memory-disk"
        />
      </Pressable>

      {showUI ? (
        <>
          {/* Top bar */}
          <View style={[styles.topBar, { top: insets.top + 12 }]} pointerEvents="box-none">
            <BlurView
              intensity={Platform.OS === "android" ? 70 : 50}
              tint={tintLight}
              style={styles.topBarBlur}
            >
              <Pressable
                testID="preview-close"
                onPress={() => router.back()}
                style={styles.topBtn}
                hitSlop={10}
              >
                <X size={22} color="#fff" strokeWidth={2} />
              </Pressable>
              <View style={{ flex: 1 }}>
                {photographer ? (
                  <>
                    <Text style={styles.byText}>Photo by</Text>
                    <Text style={styles.author} numberOfLines={1}>
                      {photographer}
                    </Text>
                  </>
                ) : null}
              </View>
              {pageUrl ? (
                <Pressable
                  testID="preview-source-link"
                  style={styles.topBtn}
                  onPress={() => Linking.openURL(pageUrl)}
                  hitSlop={10}
                >
                  <ExternalLink size={20} color="#fff" strokeWidth={1.8} />
                </Pressable>
              ) : null}
            </BlurView>
          </View>

          {/* Bottom actions */}
          <View style={[styles.bottomBar, { bottom: insets.bottom + 24 }]} pointerEvents="box-none">
            <ActionButton
              testID="favorite-btn"
              onPress={onToggleFav}
              tint={tintLight}
              icon={<Heart size={24} color={favored ? "#ff3b6b" : "#fff"} fill={favored ? "#ff3b6b" : "transparent"} strokeWidth={1.8} />}
            />
            <ActionButton
              testID="apply-wallpaper-btn"
              onPress={onApplyWallpaper}
              tint={tintLight}
              icon={
                applying ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Wand2 size={26} color="#fff" strokeWidth={1.8} />
                )
              }
              big
            />
            <ActionButton
              testID="download-btn"
              onPress={onDownload}
              tint={tintLight}
              icon={
                downloading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Download size={24} color="#fff" strokeWidth={1.8} />
                )
              }
            />
          </View>
        </>
      ) : null}
    </View>
  );
}

function ActionButton({
  onPress,
  icon,
  tint,
  big,
  testID,
}: {
  onPress: () => void;
  icon: React.ReactNode;
  tint: "dark" | "light";
  big?: boolean;
  testID?: string;
}) {
  return (
    <Pressable testID={testID} onPress={onPress} style={styles.actionWrap}>
      <BlurView
        intensity={Platform.OS === "android" ? 80 : 60}
        tint={tint}
        style={[styles.actionBlur, big && styles.actionBlurBig]}
      >
        {icon}
      </BlurView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
  },
  topBarBlur: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 24,
    overflow: "hidden",
    gap: 8,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  topBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
  },
  byText: { color: "rgba(255,255,255,0.7)", fontSize: 11, letterSpacing: 0.5 },
  author: { color: "#fff", fontSize: 14, fontWeight: "600" },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
  },
  actionWrap: { borderRadius: 999, overflow: "hidden" },
  actionBlur: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  actionBlurBig: { width: 72, height: 72, borderRadius: 36 },
  actionSpacer: { width: 56 },
});
