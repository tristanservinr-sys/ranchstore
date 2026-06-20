import { Tabs } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { c } from "@/src/theme";
export default function AdminLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.brandPrimary, tabBarInactiveTintColor: c.muted, tabBarStyle: { borderTopColor: c.border, height: 64, paddingBottom: 8, paddingTop: 6 } }}>
      <Tabs.Screen name="stats" options={{ title: "Estadísticas", tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="chart-line" color={color} size={size} /> }} />
      <Tabs.Screen name="approvals" options={{ title: "Aprobaciones", tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="account-check" color={color} size={size} /> }} />
      <Tabs.Screen name="users" options={{ title: "Usuarios", tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="account-group" color={color} size={size} /> }} />
      <Tabs.Screen name="profile" options={{ title: "Perfil", tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="shield-account" color={color} size={size} /> }} />
    </Tabs>
  );
}
