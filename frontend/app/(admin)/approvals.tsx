import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api/client";
import { c, spacing } from "@/src/theme";

export default function Approvals() {
  const [list, setList] = useState<any[]>([]);
  const load = useCallback(async () => {
    const r = await api.get("/admin/users", { params: { role: "seller", user_status: "pending" } });
    setList(r.data);
  }, []);
  useEffect(() => { load(); }, [load]);

  const approve = async (id: string) => { await api.post(`/admin/sellers/${id}/approve`); load(); };
  const reject = async (id: string) => { await api.post(`/admin/sellers/${id}/reject`); load(); };

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]} style={styles.h}>
        <Text style={styles.title}>Aprobaciones pendientes ({list.length})</Text>
      </SafeAreaView>
      <FlatList
        data={list}
        keyExtractor={(u) => u.id}
        contentContainerStyle={{ padding: spacing.lg, gap: 10 }}
        ListEmptyComponent={<Text style={{ textAlign: "center", color: c.muted, padding: 40 }}>Sin solicitudes pendientes.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={styles.av}><MaterialCommunityIcons name="storefront" size={22} color={c.brandPrimary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "800" }}>{item.company || item.name}</Text>
                <Text style={{ color: c.muted, fontSize: 12 }}>{item.email} · RFC: {item.rfc}</Text>
                <Text style={{ color: c.muted, fontSize: 12 }}>📞 {item.phone}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
              <Pressable testID={`approve-${item.id}`} onPress={() => approve(item.id)} style={[styles.btn, { backgroundColor: c.success }]}>
                <Text style={styles.btnText}>Aprobar</Text>
              </Pressable>
              <Pressable testID={`reject-${item.id}`} onPress={() => reject(item.id)} style={[styles.btn, { backgroundColor: c.error }]}>
                <Text style={styles.btnText}>Rechazar</Text>
              </Pressable>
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
  card: { backgroundColor: c.surfaceSecondary, padding: spacing.lg, borderRadius: 14, borderWidth: 1, borderColor: c.border },
  av: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" },
  btn: { flex: 1, padding: 10, borderRadius: 10, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "800" },
});
