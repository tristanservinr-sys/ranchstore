import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/src/context/AuthContext";
import { c, spacing } from "@/src/theme";

export default function SellerProfile() {
  const { user, logout } = useAuth();
  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]} style={styles.h}>
        <View style={styles.avatar}><Text style={{ color: "#fff", fontSize: 28, fontWeight: "800" }}>{user?.name?.[0]}</Text></View>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={{ color: c.onSurfaceTertiary }}>{user?.company}</Text>
        <Text style={{ color: c.muted, fontSize: 12 }}>RFC: {user?.rfc} · {user?.email}</Text>
      </SafeAreaView>
      <ScrollView>
        <Item icon="chat" label="Mis chats" onPress={() => router.push("/chats" as any)} testID="seller-chats" />
        <Item icon="robot-happy" label="Asesor Vega IA" onPress={() => router.push("/vega" as any)} testID="seller-vega" />
        <Item icon="logout" label="Cerrar sesión" onPress={async () => { await logout(); router.replace("/(auth)/login"); }} testID="seller-logout" danger />
      </ScrollView>
    </View>
  );
}
const Item = ({ icon, label, onPress, testID, danger }: any) => (
  <Pressable testID={testID} onPress={onPress} style={[styles.item, danger && { borderTopWidth: 1, borderTopColor: c.divider, marginTop: 16 }]}>
    <MaterialCommunityIcons name={icon} size={22} color={danger ? c.error : c.brandPrimary} />
    <Text style={[styles.label, danger && { color: c.error }]}>{label}</Text>
    <MaterialCommunityIcons name="chevron-right" size={20} color={c.muted} />
  </Pressable>
);
const styles = StyleSheet.create({
  h: { padding: spacing.xl, alignItems: "center", backgroundColor: c.brandTertiary },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 20, fontWeight: "800", marginTop: 12, color: c.onSurface },
  item: { flexDirection: "row", padding: spacing.lg, alignItems: "center", gap: 12, backgroundColor: c.surfaceSecondary, borderBottomWidth: 1, borderBottomColor: c.divider },
  label: { flex: 1, fontSize: 15, fontWeight: "600", color: c.onSurface },
});
