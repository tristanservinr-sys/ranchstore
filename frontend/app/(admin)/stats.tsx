import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api/client";
import { c, spacing } from "@/src/theme";

export default function AdminStats() {
  const [s, setS] = useState<any>(null);
  useEffect(() => { api.get("/admin/stats").then((r) => setS(r.data)); }, []);
  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <LinearGradient colors={["#1A1C18", "#2D2F2A"]} style={styles.h}>
        <SafeAreaView edges={["top"]}>
          <Text style={{ color: "#fff", fontWeight: "800", fontSize: 22 }}>Admin · UP Store</Text>
          <Text style={{ color: "rgba(255,255,255,0.7)" }}>Estadísticas globales</Text>
        </SafeAreaView>
      </LinearGradient>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: 12 }}>
        <View style={styles.hero}>
          <Text style={{ color: c.muted, fontWeight: "700" }}>COMISIÓN UP STORE (6%)</Text>
          <Text style={styles.bigNum}>${s?.commission_revenue?.toLocaleString() || "0"}</Text>
          <Text style={{ color: c.success }}>GMV: ${s?.gmv?.toLocaleString() || "0"}</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Stat label="Compradores" value={s?.buyers || 0} icon="account-multiple" color={c.brandPrimary} />
          <Stat label="Vendedores activos" value={s?.sellers || 0} icon="storefront" color={c.success} />
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Stat label="Pendientes aprobación" value={s?.pending_sellers || 0} icon="account-clock" color={c.warning} />
          <Stat label="Productos" value={s?.products || 0} icon="tag-multiple" color={c.info} />
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Stat label="Pedidos totales" value={s?.orders || 0} icon="package-variant" color={c.brandPrimary} />
        </View>
      </ScrollView>
    </View>
  );
}
const Stat = ({ label, value, icon, color }: any) => (
  <View style={styles.statCard}><MaterialCommunityIcons name={icon} size={20} color={color} /><Text style={styles.sv}>{value}</Text><Text style={styles.sl}>{label}</Text></View>
);
const styles = StyleSheet.create({
  h: { padding: spacing.lg, paddingBottom: 24 },
  hero: { backgroundColor: "#1A1C18", padding: spacing.lg, borderRadius: 14 },
  bigNum: { color: "#81C784", fontSize: 36, fontWeight: "900", marginVertical: 4 },
  statCard: { flex: 1, backgroundColor: c.surfaceSecondary, padding: spacing.md, borderRadius: 12, borderWidth: 1, borderColor: c.border },
  sv: { fontSize: 22, fontWeight: "800", color: c.onSurface, marginTop: 6 },
  sl: { color: c.muted, fontSize: 11, fontWeight: "600" },
});
