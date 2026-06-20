import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, router } from "expo-router";
import { useAuth } from "@/src/context/AuthContext";
import { api } from "@/src/api/client";
import { c, spacing, statusColors } from "@/src/theme";

export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [order, setOrder] = useState<any>(null);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [rejectReason, setRejectReason] = useState("");

  const load = async () => {
    const r = await api.get(`/orders/${id}`);
    setOrder(r.data);
  };
  useEffect(() => { load(); }, [id]);

  if (!order) return <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}><ActivityIndicator color={c.brandPrimary} /></View>;

  const updateStatus = async (status: string, reason?: string) => {
    await api.patch(`/orders/${id}/status`, { status, reason });
    load();
  };

  const confirm = async () => {
    setErr("");
    try {
      await api.post(`/orders/${id}/confirm-delivery`, { code });
      load();
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Código incorrecto");
    }
  };

  const startChat = async () => {
    const r = await api.post(`/chats/start/${order.seller_id}`);
    router.push(`/chat/${r.data.id}` as any);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]} style={styles.header}>
        <Pressable onPress={() => router.back()}><MaterialCommunityIcons name="arrow-left" size={24} color={c.onSurface} /></Pressable>
        <Text style={styles.title}>Pedido #{order.id.slice(0, 8).toUpperCase()}</Text>
        <View style={{ width: 24 }} />
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: 12 }}>
        <View style={[styles.statusCard, { backgroundColor: statusColors[order.status]?.bg }]}>
          <MaterialCommunityIcons name="package-variant" size={32} color={statusColors[order.status]?.fg} />
          <View style={{ marginLeft: 12 }}>
            <Text style={[styles.statusLabel, { color: statusColors[order.status]?.fg }]}>{order.status.toUpperCase()}</Text>
            <Text style={{ color: statusColors[order.status]?.fg, fontSize: 12 }}>{new Date(order.updated_at).toLocaleString("es-MX")}</Text>
          </View>
        </View>

        {order.status === "rechazado" && order.rejection_reason && (
          <View style={[styles.warnBox, { borderColor: c.error }]}>
            <Text style={{ fontWeight: "700", color: c.error }}>Motivo de rechazo:</Text>
            <Text style={{ color: c.onSurfaceTertiary, marginTop: 4 }}>{order.rejection_reason}</Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Productos</Text>
          {order.items.map((it: any, i: number) => (
            <View key={i} style={styles.itemRow}>
              <Text style={{ flex: 1 }}>{it.quantity}× {it.name}</Text>
              <Text style={{ fontWeight: "700" }}>${it.subtotal.toLocaleString()}</Text>
            </View>
          ))}
          <View style={[styles.itemRow, { borderTopWidth: 1, borderTopColor: c.divider, paddingTop: 10, marginTop: 6 }]}>
            <Text style={{ fontWeight: "800" }}>Total</Text>
            <Text style={{ fontWeight: "800", color: c.brandPrimary, fontSize: 18 }}>${order.total.toLocaleString()}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Domicilio</Text>
          <Text>{order.address?.label}: {order.address?.street}, {order.address?.city}, {order.address?.state}</Text>
        </View>

        {user?.role === "buyer" && order.status === "enviado" && order.delivery_code && (
          <View style={styles.codeBox}>
            <Text style={styles.cardTitle}>📦 Código de Entrega</Text>
            <Text style={styles.deliveryCode}>{order.delivery_code}</Text>
            <Text style={styles.codeHint}>Compártelo con el vendedor al recibir tu pedido.</Text>
            <TextInput testID="confirm-code-input" value={code} onChangeText={setCode} placeholder="Ingresa código para confirmar" placeholderTextColor={c.muted} keyboardType="number-pad" style={styles.codeInput} />
            {!!err && <Text style={{ color: c.error, marginTop: 4, fontSize: 12 }}>{err}</Text>}
            <Pressable testID="confirm-delivery-btn" onPress={confirm} style={styles.actionBtn}>
              <Text style={{ color: "#fff", fontWeight: "800" }}>Confirmar Entrega</Text>
            </Pressable>
          </View>
        )}

        {user?.role === "seller" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Acciones del vendedor</Text>
            {order.status === "pendiente" && (
              <>
                <Pressable testID="accept-order-btn" onPress={() => updateStatus("aceptado")} style={[styles.actionBtn, { marginTop: 8 }]}>
                  <Text style={{ color: "#fff", fontWeight: "800" }}>Aceptar pedido</Text>
                </Pressable>
                <TextInput testID="reject-reason" value={rejectReason} onChangeText={setRejectReason} placeholder="Motivo del rechazo" placeholderTextColor={c.muted} style={styles.codeInput} />
                <Pressable testID="reject-order-btn" onPress={() => updateStatus("rechazado", rejectReason || "Sin stock")} style={[styles.actionBtn, { backgroundColor: c.error, marginTop: 4 }]}>
                  <Text style={{ color: "#fff", fontWeight: "800" }}>Rechazar pedido</Text>
                </Pressable>
              </>
            )}
            {order.status === "aceptado" && (
              <Pressable testID="preparing-btn" onPress={() => updateStatus("preparando")} style={[styles.actionBtn, { marginTop: 8 }]}>
                <Text style={{ color: "#fff", fontWeight: "800" }}>Marcar como Preparando</Text>
              </Pressable>
            )}
            {order.status === "preparando" && (
              <Pressable testID="ship-btn" onPress={() => updateStatus("enviado")} style={[styles.actionBtn, { marginTop: 8 }]}>
                <Text style={{ color: "#fff", fontWeight: "800" }}>Marcar como Enviado</Text>
              </Pressable>
            )}
          </View>
        )}

        <Pressable testID="open-order-chat-btn" onPress={startChat} style={[styles.actionBtn, { backgroundColor: c.info }]}>
          <MaterialCommunityIcons name="chat" size={18} color="#fff" />
          <Text style={{ color: "#fff", fontWeight: "800", marginLeft: 6 }}>Chat con {user?.role === "buyer" ? "vendedor" : "comprador"}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", padding: spacing.lg, alignItems: "center", justifyContent: "space-between", backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontSize: 18, fontWeight: "800", color: c.onSurface },
  statusCard: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 14 },
  statusLabel: { fontSize: 18, fontWeight: "800" },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: c.border },
  cardTitle: { fontWeight: "800", color: c.onSurface, fontSize: 14, marginBottom: 8 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  codeBox: { backgroundColor: "#FFF3E0", borderRadius: 14, padding: 16, borderWidth: 2, borderColor: "#F57C00" },
  deliveryCode: { fontSize: 36, fontWeight: "900", textAlign: "center", color: "#E65100", letterSpacing: 8, marginVertical: 12 },
  codeHint: { color: "#8D4E00", textAlign: "center", fontSize: 12 },
  codeInput: { backgroundColor: "#fff", borderRadius: 10, padding: 12, marginTop: 10, fontSize: 16, borderWidth: 1, borderColor: c.border, textAlign: "center", fontWeight: "700" },
  actionBtn: { backgroundColor: c.brandPrimary, borderRadius: 10, padding: 14, alignItems: "center", marginTop: 10, flexDirection: "row", justifyContent: "center" },
  warnBox: { backgroundColor: c.surfaceSecondary, borderRadius: 12, padding: 12, borderWidth: 1 },
});
