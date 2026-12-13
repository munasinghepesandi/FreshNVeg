import "../global.css";

import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function RootLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#16A34A",
        tabBarInactiveTintColor: "#64748B",
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: "#E2E8F0",
          height: 88 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Fresh&Veg",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="leaf"
              size={size + 2}
              color={typeof color === "string" ? color : "#64748B"}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: "Cart",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="cart"
              size={size + 2}
              color={typeof color === "string" ? color : "#64748B"}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="manage"
        options={{
          title: "Manage & Orders",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="create"
              size={size + 4}
              color={typeof color === "string" ? color : "#64748B"}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="vegetables/[id]"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
