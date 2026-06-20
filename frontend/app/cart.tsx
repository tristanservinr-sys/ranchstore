import { useState, useEffect } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/src/context/AuthContext";
import { api } from "@/src/api/client";
import { c, spacing } from "@/src/theme";

export default function Cart() {
  const { cart, setCartQty, removeFromCart, clearCart } = useAuth();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [addrId, setAddrId] = useState<string | null>(null);
  const [payment, setPayment] = useState<"card" | "cash">("card");
  const [placing, setPlacing] = useState(false);
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  useEffect(() => {
    api.get("/addresses").then((r) => { setAddresses(r.data); if (r.data[0]) setAddrId(r.data[0].id); });
  }, []);

  const placeOrder = async () => {
    if (!addrId || cart.length === 0) return;
    setPlacing(true);
    try {
      const r = await api.post("/orders", {
        items: cart.map((c) => ({ product_id: c.product_id, quantity: c.quantity })),
        address_id: addrId,
        payment_method: payment,
      });
      clearCart();
      router.replace(`/order/${r.data.orders[0].id}` as any);
    } catch (e: any) {
      alert(e?.response?.data?.detail || "Error al crear pedido");
    } finally {
      setPlacing(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]} style={styles.header}>
        <Pressable testID="cart-back-btn" onPress={() => router.back()}><MaterialCommunityIcons name="arrow-left" size={24} color={c.onSurface} /></Pressable>
        <Text style={styles.title}>Carrito</Text>
        <View style={{ width: 24 }} />
      </SafeAreaView>

      {cart.length === 0 ? (
        <View style={{ alignItems: "center", padding: 50 }}>
          <MaterialCommunityIcons name="cart-off" size={64} color={c.muted} />
          <Text style={{ color: c.muted, marginTop: 12 }}>Tu carrito está vacío</Text>
        </View>
      ) : (
        <FlatList
          data={cart}
          keyExtractor={(i) => i.product_id}
          contentContainerStyle={{ padding: spacing.lg, gap: 10, paddingBottom: 260 }}
          renderItem={({ item }) => (
            <View style={styles.row} testID={`cart-row-${item.product_id}`}>
              <Image source={{ uri: item.image }} style={styles.img} contentFit="cover" />
              <View style={{ flex: 1, padding: 10 }}>
                <Text numberOfLines={1} style={{ fontWeight: "700" }}>{item.name}</Text>
                <Text style={{ color: c.brandPrimary, fontWeight: "800", marginTop: 4 }}>${(item.price * item.quantity).toLocaleString()}</Text>
                <View style={{ flexDirection: "row", marginTop: 6, alignItems: "center" }}>
                  <Pressable testID={`cart-minus-${item.product_id}`} onPress={() => setCartQty(item.product_id, item.quantity - 1)} style={styles.qb}><Text style={styles.qbt}>−</Text></Pressable>
                  <Text style={{ marginHorizontal: 12, fontWeight: "700" }}>{item.quantity}</Text>
                  <Pressable testID={`cart-plus-${item.product_id}`} onPress={() => setCartQty(item.product_id, item.quantity + 1)} style={styles.qb}><Text style={styles.qbt}>+</Text></Pressable>
                  <Pressable testID={`cart-del-${item.product_id}`} onPress={() => removeFromCart(item.product_id)} style={{ marginLeft: "auto", padding: 4 }}>
                    <MaterialCommunityIcons name="trash-can-outline" size={18} color={c.error} />
                  </Pressable>
                </View>
              </View>
            </View>
          )}
        />
      )}

      {cart.length > 0 && (
        <SafeAreaView edges={["bottom"]} style={styles.checkoutBar}>
          <Text style={styles.sectionTitle}>Domicilio</Text>
          {addresses.length === 0 ? (
            <Pressable testID="add-addr-from-cart" onPress={() => router.push("/(buyer)/profile" as any)} style={styles.addAddr}>
              <Text style={{ color: c.error, fontWeight: "700" }}>+ Agrega un domicilio para continuar</Text>
            </Pressable>
          ) : (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {addresses.map((a) => (
                <Pressable key={a.id} testID={`addr-pick-${a.id}`} onPress={() => setAddrId(a.id)} style={[styles.addrPill, addrId === a.id && { backgroundColor: c.brandPrimary }]}>
                  <Text style={[{ fontSize: 12, fontWeight: "600", color: c.onSurfaceTertiary }, addrId === a.id && { color: "#fff" }]}>{a.label}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Pago</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Pressable testID="pay-card" onPress={() => setPayment("card")} style={[styles.payPill, payment === "card" && { backgroundColor: c.brandPrimary }]}>
              <MaterialCommunityIcons name="credit-card" size={16} color={payment === "card" ? "#fff" : c.brandPrimary} />
              <Text style={[styles.payTxt, payment === "card" && { color: "#fff" }]}>Tarjeta (MOCK)</Text>
            </Pressable>
            <Pressable testID="pay-cash" onPress={() => setPayment("cash")} style={[styles.payPill, payment === "cash" && { backgroundColor: c.brandPrimary }]}>
              <MaterialCommunityIcons name="cash" size={16} color={payment === "cash" ? "#fff" : c.brandPrimary} />
              <Text style={[styles.payTxt, payment === "cash" && { color: "#fff" }]}>Efectivo</Text>
            </Pressable>
          </View>

          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
            <Text style={{ color: c.muted }}>Total</Text>
            <Text style={{ fontSize: 22, fontWeight: "800", color: c.brandPrimary }}>${total.toLocaleString()}</Text>
          </View>
          <Pressable testID="place-order-btn" onPress={placeOrder} disabled={!addrId || placing} style={[styles.checkoutBtn, !addrId && { opacity: 0.5 }]}>
            {placing ? <ActivityIndicator color="#fff" /> : <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16 }}>Confirmar Pedido</Text>}
          </Pressable>
        </SafeAreaView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", padding: spacing.lg, alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 20, fontWeight: "800", color: c.onSurface },
  row: { flexDirection: "row", backgroundColor: c.surfaceSecondary, borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: c.border },
  img: { width: 90, height: 90, backgroundColor: c.surfaceTertiary },
  qb: { width: 28, height: 28, borderRadius: 14, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" },
  qbt: { fontSize: 18, fontWeight: "800", color: c.brandPrimary },
  checkoutBar: { position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: c.surfaceSecondary, padding: spacing.lg, borderTopWidth: 1, borderTopColor: c.border },
  sectionTitle: { fontSize: 13, fontWeight: "700", color: c.onSurfaceTertiary, marginBottom: 6 },
  addAddr: { padding: 10, alignItems: "center", borderWidth: 1, borderColor: c.error, borderRadius: 10, borderStyle: "dashed" },
  addrPill: { paddingHorizontal: 12, height: 32, justifyContent: "center", borderRadius: 16, backgroundColor: c.surfaceTertiary },
  payPill: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 10, backgroundColor: c.brandTertiary },
  payTxt: { color: c.brandPrimary, fontWeight: "700", fontSize: 12 },
  checkoutBtn: { backgroundColor: c.brandPrimary, padding: 14, borderRadius: 12, alignItems: "center", marginTop: 10 },
});
