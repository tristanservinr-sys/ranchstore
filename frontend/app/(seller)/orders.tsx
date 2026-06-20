import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { api } from "@/src/api/client";
import { c, spacing, statusColors } from "@/src/theme";

export default function SellerOrders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => { const r = await api.get("/orders"); setOrders(r.data); }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]} style={styles.header}>
        <Text style={styles.title}>Pedidos recibidos ({orders.length})</Text>
      </SafeAreaView>
      <FlatList
        data={orders}
        keyExtractor={(o) => o.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        contentContainerStyle={{ padding: spacing.lg, gap: 10 }}
        ListEmptyComponent={<Text style={{ textAlign: "center", color: c.muted, padding: 40 }}>Sin pedidos aún.</Text>}
        renderItem={({ item }) => (
          <Pressable testID={`seller-order-${item.id}`} onPress={() => router.push(`/order/${item.id}` as any)} style={styles.card}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontWeight: "800" }}>#{item.id.slice(0, 8).toUpperCase()}</Text>
              <View style={[styles.badge, { backgroundColor: statusColors[item.status]?.bg }]}>
                <Text style={[styles.bt, { color: statusColors[item.status]?.fg }]}>{item.status}</Text>
              </View>
            </View>
            <Text style={{ color: c.muted, fontSize: 12, marginTop: 4 }}>{item.buyer_name} · {new Date(item.created_at).toLocaleDateString("es-MX")}</Text>
            <Text style={{ color: c.brandPrimary, fontWeight: "800", marginTop: 6, fontSize: 16 }}>${item.total.toLocaleString()}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  header: { padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontSize: 22, fontWeight: "800", color: c.onSurface },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  bt: { fontSize: 10, fontWeight: "800", textTransform: "uppercase" },
});
