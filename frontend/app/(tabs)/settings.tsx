import React from "react";
import { View, Text, StyleSheet, Switch, TouchableOpacity, Linking, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Moon, Sun, Info, Image as ImgIcon, Tag } from "lucide-react-native";

import { useTheme } from "@/src/theme/ThemeProvider";

export default function SettingsScreen() {
  const { colors, name, toggle } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 140 }}
    >
      <View style={styles.header}>
        <Text style={[styles.brand, { color: colors.textPrimary }]} testID="settings-title">
          Settings
        </Text>
        <Text style={[styles.brandSub, { color: colors.textSecondary }]}>
          Tune your wallpaper experience
        </Text>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.rowInner}>
          <View style={[styles.iconBubble, { backgroundColor: colors.background }]}>
            {name === "dark" ? (
              <Moon size={18} color={colors.textPrimary} strokeWidth={1.8} />
            ) : (
              <Sun size={18} color={colors.textPrimary} strokeWidth={1.8} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Dark mode</Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
              {name === "dark" ? "Cinematic dark theme" : "Bright, clean light theme"}
            </Text>
          </View>
          <Switch
            testID="theme-toggle"
            value={name === "dark"}
            onValueChange={toggle}
            thumbColor={name === "dark" ? "#fff" : "#fff"}
            trackColor={{ false: "#bbb", true: "#444" }}
          />
        </View>
      </View>

      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>About</Text>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.rowInner}>
          <View style={[styles.iconBubble, { backgroundColor: colors.background }]}>
            <ImgIcon size={18} color={colors.textPrimary} strokeWidth={1.8} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Walls</Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
              Infinite HD & 8K wallpapers · live videos · no sign-in
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <TouchableOpacity
          testID="pexels-link"
          style={styles.rowInner}
          onPress={() => Linking.openURL("https://www.pexels.com")}
        >
          <View style={[styles.iconBubble, { backgroundColor: colors.background }]}>
            <Info size={18} color={colors.textPrimary} strokeWidth={1.8} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
              Powered by Pexels
            </Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
              Photos & videos provided by Pexels.com
            </Text>
          </View>
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.rowInner}>
          <View style={[styles.iconBubble, { backgroundColor: colors.background }]}>
            <Tag size={18} color={colors.textPrimary} strokeWidth={1.8} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Version</Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>1.0.0</Text>
          </View>
        </View>
      </View>

      <Text style={[styles.attribution, { color: colors.textSecondary }]}>
        Photos and videos provided by Pexels.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 16 },
  brand: { fontSize: 34, fontWeight: "800", letterSpacing: -1, fontFamily: "Outfit_800ExtraBold" },
  brandSub: { fontSize: 13, marginTop: 2, fontFamily: "PlusJakartaSans_400Regular" },
  sectionLabel: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 8,
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    fontFamily: "PlusJakartaSans_500Medium",
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  rowInner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Outfit_600SemiBold",
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
    fontFamily: "PlusJakartaSans_400Regular",
  },
  divider: { height: 1, marginLeft: 62 },
  attribution: {
    textAlign: "center",
    marginTop: 32,
    fontSize: 11,
    letterSpacing: 0.5,
  },
});
