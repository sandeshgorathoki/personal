import React from "react";
import { Tabs } from "expo-router";
import { Platform, StyleSheet, View, Pressable, Text } from "react-native";
import { BlurView } from "expo-blur";
import { Home, Sparkles, Heart, Settings as SettingsIcon } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTheme } from "@/src/theme/ThemeProvider";

type TabIconProps = { focused: boolean; color: string };

function TabIcon({ Icon, focused, color }: { Icon: any; focused: boolean; color: string }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center", height: 28 }}>
      <Icon
        size={22}
        color={color}
        strokeWidth={focused ? 2.4 : 1.6}
        fill={focused ? color : "transparent"}
      />
    </View>
  );
}

function CustomTabButton(props: any) {
  const { onPress, children, accessibilityState, testID } = props;
  return (
    <Pressable
      testID={testID}
      onPress={(e) => {
        Haptics.selectionAsync();
        onPress?.(e);
      }}
      style={[styles.tabBtn, accessibilityState?.selected && styles.tabBtnActive]}
      android_ripple={null}
    >
      {children}
    </Pressable>
  );
}

export default function TabsLayout() {
  const { colors, name } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.textPrimary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarHideOnKeyboard: true,
        tabBarStyle: styles.tabBarOuter,
        tabBarBackground: () => (
          <BlurView
            intensity={Platform.OS === "android" ? 80 : 60}
            tint={name === "dark" ? "dark" : "light"}
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: 32,
                overflow: "hidden",
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor:
                  Platform.OS === "android" ? colors.surfaceGlass : "transparent",
              },
            ]}
          />
        ),
        tabBarButton: (p) => <CustomTabButton {...p} />,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: (p: TabIconProps) => <TabIcon Icon={Home} {...p} />,
          tabBarButtonTestID: "tab-home",
        }}
      />
      <Tabs.Screen
        name="live"
        options={{
          title: "Live",
          tabBarIcon: (p: TabIconProps) => <TabIcon Icon={Sparkles} {...p} />,
          tabBarButtonTestID: "tab-live",
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: "Favorites",
          tabBarIcon: (p: TabIconProps) => <TabIcon Icon={Heart} {...p} />,
          tabBarButtonTestID: "tab-favorites",
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: (p: TabIconProps) => <TabIcon Icon={SettingsIcon} {...p} />,
          tabBarButtonTestID: "tab-settings",
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarOuter: {
    position: "absolute",
    bottom: 20,
    left: 24,
    right: 24,
    height: 64,
    borderRadius: 32,
    borderWidth: 0,
    elevation: 0,
    backgroundColor: "transparent",
    paddingHorizontal: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: 64,
  },
  tabBtnActive: {
    transform: [{ scale: 1.05 }],
  },
});
