import { View, Text, StyleSheet, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/src/context/AuthContext";
import { c, spacing } from "@/src/theme";

export default function AdminProfile() {
  const { user, logout } = useAuth();
  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]} style={styles.h}>
        <View style={styles.av}><MaterialCommunityIcons name="shield-account" size={36} color="#fff" /></View>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={{ color: c.onSurfaceTertiary }}>{user?.email}</Text>
        <Text style={styles.badge}>ADMIN</Text>
      </SafeAreaView>
      <Pressable testID="admin-logout" onPress={async () => { await logout(); router.replace("/(auth)/login"); }} style={styles.btn}>
        <MaterialCommunityIcons name="logout" size={20} color={c.error} />
        <Text style={{ marginLeft: 8, color: c.error, fontWeight: "700" }}>Cerrar sesión</Text>
      </Pressable>
    </View>
  );
}
const styles = StyleSheet.create({
  h: { padding: spacing.xl, alignItems: "center", backgroundColor: "#1A1C18" },
  av: { width: 80, height: 80, borderRadius: 40, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 20, fontWeight: "800", color: "#fff", marginTop: 12 },
  badge: { color: c.warning, fontWeight: "800", marginTop: 4, fontSize: 11, letterSpacing: 2 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", padding: 18, margin: 20, borderRadius: 12, borderWidth: 1, borderColor: c.error },
});
