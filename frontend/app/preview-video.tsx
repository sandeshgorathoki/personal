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
import { useVideoPlayer, VideoView } from "expo-video";
import { BlurView } from "expo-blur";
import { X, Download, Heart, ExternalLink, Wand2 } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library";
import * as Sharing from "expo-sharing";

import { useTheme } from "@/src/theme/ThemeProvider";
import { useFavorites } from "@/src/favorites/FavoritesProvider";

export default function PreviewVideoScreen() {
  const params = useLocalSearchParams<{
    id: string;
    url: string;
    poster?: string;
    photographer?: string;
    photographerUrl?: string;
    pageUrl?: string;
    duration?: string;
    width?: string;
    height?: string;
  }>();

  const { name } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isFav, toggle } = useFavorites();

  const id = String(params.id);
  const url = String(params.url);
  const poster = String(params.poster || "");
  const photographer = String(params.photographer || "");
  const pageUrl = String(params.pageUrl || "");

  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  const [showUI, setShowUI] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const favored = isFav(id, "video");

  const onToggleFav = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await toggle(id, "video", {
      url,
      poster,
      photographer,
      photographerUrl: params.photographerUrl,
      pageUrl,
      duration: Number(params.duration || 0),
      width: Number(params.width || 1920),
      height: Number(params.height || 1080),
    });
  };

  const onDownload = async () => {
    if (downloading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setDownloading(true);
    try {
      const { status, canAskAgain } = await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        setDownloading(false);
        if (!canAskAgain) {
          Alert.alert(
            "Permission needed",
            "Grant access to Photos to save live wallpapers.",
            [
              { text: "Cancel", style: "cancel" },
              { text: "Open Settings", onPress: () => Linking.openSettings() },
            ]
          );
        } else {
          Alert.alert("Permission denied", "We need access to your gallery to save the video.");
        }
        return;
      }

      const localUri = await downloadToCache();
      const asset = await MediaLibrary.createAssetAsync(localUri);
      try {
        await MediaLibrary.createAlbumAsync("Walls", asset, false);
      } catch {}
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Saved!", "Live wallpaper saved to your gallery.");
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
        <VideoView
          player={player}
          style={StyleSheet.absoluteFillObject}
          contentFit="cover"
          allowsFullscreen={false}
          allowsPictureInPicture={false}
          nativeControls={false}
        />
      </Pressable>

      {showUI ? (
        <>
          <View style={[styles.topBar, { top: insets.top + 12 }]} pointerEvents="box-none">
            <BlurView
              intensity={Platform.OS === "android" ? 70 : 50}
              tint={tintLight}
              style={styles.topBarBlur}
            >
              <Pressable
                testID="preview-video-close"
                onPress={() => router.back()}
                style={styles.topBtn}
                hitSlop={10}
              >
                <X size={22} color="#fff" strokeWidth={2} />
              </Pressable>
              <View style={{ flex: 1 }}>
                {photographer ? (
                  <>
                    <Text style={styles.byText}>Video by</Text>
                    <Text style={styles.author} numberOfLines={1}>
                      {photographer}
                    </Text>
                  </>
                ) : null}
              </View>
              {pageUrl ? (
                <Pressable
                  testID="preview-video-source"
                  style={styles.topBtn}
                  onPress={() => Linking.openURL(pageUrl)}
                  hitSlop={10}
                >
                  <ExternalLink size={20} color="#fff" strokeWidth={1.8} />
                </Pressable>
              ) : null}
            </BlurView>
          </View>

          <View style={[styles.bottomBar, { bottom: insets.bottom + 24 }]} pointerEvents="box-none">
            <ActionButton
              testID="favorite-video-btn"
              onPress={onToggleFav}
              tint={tintLight}
              icon={
                <Heart
                  size={24}
                  color={favored ? "#ff3b6b" : "#fff"}
                  fill={favored ? "#ff3b6b" : "transparent"}
                  strokeWidth={1.8}
                />
              }
            />
            <ActionButton
              testID="apply-wallpaper-video-btn"
              onPress={onApplyWallpaper}
              tint={tintLight}
              icon={applying ? <ActivityIndicator color="#fff" /> : <Wand2 size={26} color="#fff" strokeWidth={1.8} />}
              big
            />
            <ActionButton
              testID="download-video-btn"
              onPress={onDownload}
              tint={tintLight}
              icon={downloading ? <ActivityIndicator color="#fff" /> : <Download size={24} color="#fff" strokeWidth={1.8} />}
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
  topBar: { position: "absolute", left: 16, right: 16, flexDirection: "row" },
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
  topBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderRadius: 18 },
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
