import { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/src/api/client";
import { c, spacing } from "@/src/theme";

export default function AdminUsers() {
  const [role, setRole] = useState("buyer");
  const [list, setList] = useState<any[]>([]);
  useEffect(() => { api.get("/admin/users", { params: { role } }).then((r) => setList(r.data)); }, [role]);

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]} style={styles.h}>
        <Text style={styles.title}>Usuarios</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 12 }}>
          {["buyer", "seller", "admin"].map((r) => (
            <Pressable key={r} testID={`role-tab-${r}`} onPress={() => setRole(r)} style={[styles.chip, role === r && { backgroundColor: c.brandPrimary }]}>
              <Text style={[styles.chipText, role === r && { color: "#fff" }]}>{r}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </SafeAreaView>
      <FlatList
        data={list}
        keyExtractor={(u) => u.id}
        contentContainerStyle={{ padding: spacing.lg, gap: 8 }}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "700" }}>{item.company || item.name}</Text>
              <Text style={{ color: c.muted, fontSize: 12 }}>{item.email}</Text>
            </View>
            <View style={[styles.badge, item.status === "active" ? { backgroundColor: c.brandTertiary } : { backgroundColor: "#FFF3E0" }]}>
              <Text style={{ fontSize: 10, fontWeight: "800", color: item.status === "active" ? c.brandPrimary : c.warning }}>{item.status}</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  h: { padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontSize: 22, fontWeight: "800", color: c.onSurface },
  chip: { paddingHorizontal: 14, height: 32, justifyContent: "center", borderRadius: 16, backgroundColor: c.surfaceTertiary, flexShrink: 0 },
  chipText: { fontWeight: "600", color: c.onSurfaceTertiary, fontSize: 12, textTransform: "uppercase" },
  row: { flexDirection: "row", alignItems: "center", padding: 12, backgroundColor: c.surfaceSecondary, borderRadius: 10, borderWidth: 1, borderColor: c.border },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
});
