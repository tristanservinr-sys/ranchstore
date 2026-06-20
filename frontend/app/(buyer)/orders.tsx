import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, FlatList, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { api } from "@/src/api/client";
import { c, spacing, statusColors } from "@/src/theme";

export default function BuyerOrders() {
  const [tab, setTab] = useState<"orders" | "necesario">("orders");
  const [orders, setOrders] = useState<any[]>([]);
  const [necesario, setNecesario] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [oRes, nRes] = await Promise.all([api.get("/orders"), api.get("/necesario")]);
    setOrders(oRes.data);
    setNecesario(nRes.data);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]} style={styles.header}>
        <Text style={styles.title}>Mis Pedidos</Text>
        <View style={styles.segment}>
          <Pressable testID="tab-orders" onPress={() => setTab("orders")} style={[styles.segBtn, tab === "orders" && styles.segActive]}>
            <Text style={[styles.segText, tab === "orders" && styles.segTextActive]}>Pedidos ({orders.length})</Text>
          </Pressable>
          <Pressable testID="tab-necesario" onPress={() => setTab("necesario")} style={[styles.segBtn, tab === "necesario" && styles.segActive]}>
            <Text style={[styles.segText, tab === "necesario" && styles.segTextActive]}>Necesario ({necesario.length})</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      {loading ? <ActivityIndicator style={{ marginTop: 30 }} color={c.brandPrimary} /> : tab === "orders" ? (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
          contentContainerStyle={{ padding: spacing.lg, gap: 12, paddingBottom: 40 }}
          ListEmptyComponent={<EmptyOrders />}
          renderItem={({ item }) => (
            <Pressable testID={`order-card-${item.id}`} onPress={() => router.push(`/order/${item.id}` as any)} style={styles.orderCard}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={styles.orderId}>#{item.id.slice(0, 8).toUpperCase()}</Text>
                <View style={[styles.badge, { backgroundColor: statusColors[item.status]?.bg }]}>
                  <Text style={[styles.badgeText, { color: statusColors[item.status]?.fg }]}>{item.status}</Text>
                </View>
              </View>
              <Text style={styles.orderDate}>{new Date(item.created_at).toLocaleString("es-MX")}</Text>
              <Text style={styles.orderItems} numberOfLines={1}>{item.items.map((i: any) => `${i.quantity}× ${i.name}`).join(", ")}</Text>
              <View style={styles.orderFooter}>
                <Text style={styles.orderTotal}>${item.total.toLocaleString()}</Text>
                {item.status === "enviado" && <Text style={styles.codeHint}>📦 Código de entrega listo</Text>}
              </View>
            </Pressable>
          )}
        />
      ) : (
        <FlatList
          data={necesario}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: spacing.lg, gap: 12, paddingBottom: 40 }}
          ListEmptyComponent={<EmptyNeces />}
          renderItem={({ item }) => (
            <Pressable testID={`nec-card-${item.id}`} onPress={() => router.push(`/product/${item.id}` as any)} style={styles.necRow}>
              <Image source={{ uri: item.images?.[0] }} style={styles.necImg} contentFit="cover" />
              <View style={{ flex: 1, padding: 12 }}>
                <Text style={styles.rName} numberOfLines={1}>{item.name}</Text>
                <Text style={{ color: c.muted, fontSize: 12, marginTop: 2 }}>{item.category}</Text>
                <Text style={{ color: c.brandPrimary, fontWeight: "800", marginTop: 6 }}>${item.price.toLocaleString()}</Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const EmptyOrders = () => (
  <View style={{ alignItems: "center", padding: 40 }}>
    <MaterialCommunityIcons name="package-variant-closed" size={64} color={c.muted} />
    <Text style={{ color: c.muted, marginTop: 12 }}>Aún no tienes pedidos</Text>
  </View>
);
const EmptyNeces = () => (
  <View style={{ alignItems: "center", padding: 40 }}>
    <MaterialCommunityIcons name="bookmark-outline" size={64} color={c.muted} />
    <Text style={{ color: c.muted, marginTop: 12 }}>Guarda productos para tenerlos a la mano</Text>
  </View>
);

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingBottom: 12, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontSize: 26, fontWeight: "800", color: c.onSurface, marginTop: 8 },
  segment: { flexDirection: "row", backgroundColor: c.surfaceTertiary, borderRadius: 12, padding: 4, marginTop: 12 },
  segBtn: { flex: 1, padding: 10, borderRadius: 8, alignItems: "center" },
  segActive: { backgroundColor: c.surfaceSecondary },
  segText: { color: c.onSurfaceTertiary, fontWeight: "600", fontSize: 13 },
  segTextActive: { color: c.brandPrimary, fontWeight: "700" },
  orderCard: { backgroundColor: c.surfaceSecondary, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: c.border },
  orderId: { fontWeight: "800", color: c.onSurface, fontSize: 14 },
  orderDate: { color: c.muted, fontSize: 11, marginTop: 4 },
  orderItems: { color: c.onSurfaceTertiary, fontSize: 13, marginTop: 8 },
  orderFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  orderTotal: { color: c.brandPrimary, fontWeight: "800", fontSize: 18 },
  codeHint: { color: c.warning, fontSize: 11, fontWeight: "700" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  necRow: { flexDirection: "row", backgroundColor: c.surfaceSecondary, borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: c.border },
  necImg: { width: 90, height: 90, backgroundColor: c.surfaceTertiary },
  rName: { fontWeight: "700", color: c.onSurface, fontSize: 15 },
});
