import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/src/context/AuthContext";
import { api } from "@/src/api/client";
import { c, spacing } from "@/src/theme";

export default function SellerDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  useEffect(() => { api.get("/seller/stats").then((r) => setStats(r.data)); }, []);

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <LinearGradient colors={["#1B5E20", "#2E7D32"]} style={styles.header}>
        <SafeAreaView edges={["top"]}>
          <Text style={styles.hello}>Hola, {user?.name?.split(" ")[0]}</Text>
          <Text style={styles.company}>{user?.company || "Tu negocio en UP Store"}</Text>
        </SafeAreaView>
      </LinearGradient>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: 12 }}>
        <View style={styles.heroCard}>
          <Text style={{ color: c.muted, fontSize: 12, fontWeight: "700" }}>INGRESOS BRUTOS</Text>
          <Text style={styles.heroNum}>${stats?.revenue?.toLocaleString() || "0"}</Text>
          <Text style={{ color: c.success, fontSize: 12, fontWeight: "600" }}>Neto: ${stats?.net_after_commission?.toLocaleString() || "0"} (- 6% comisión)</Text>
        </View>

        <View style={{ flexDirection: "row", gap: 12 }}>
          <Stat label="Pedidos entregados" value={stats?.orders_delivered || 0} icon="check-circle" color={c.success} />
          <Stat label="Pendientes" value={stats?.orders_pending || 0} icon="clock-outline" color={c.warning} />
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Stat label="Total pedidos" value={stats?.orders_total || 0} icon="package-variant" color={c.brandPrimary} />
          <Stat label="Productos activos" value={stats?.products || 0} icon="tag" color={c.info} />
        </View>

        <Pressable testID="vega-seller-fab" onPress={() => router.push("/vega" as any)} style={styles.vegaCard}>
          <LinearGradient colors={["#388E3C", "#1B5E20"]} style={styles.vegaGrad}>
            <MaterialCommunityIcons name="robot-happy" size={28} color="#fff" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>Pregunta a Vega IA</Text>
              <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 11, marginTop: 2 }}>Recomendaciones para tu negocio</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color="#fff" />
          </LinearGradient>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const Stat = ({ label, value, icon, color }: any) => (
  <View style={styles.statCard}>
    <MaterialCommunityIcons name={icon} size={20} color={color} />
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  header: { padding: spacing.lg, paddingBottom: 24 },
  hello: { color: "#fff", fontSize: 22, fontWeight: "800" },
  company: { color: "rgba(255,255,255,0.85)", marginTop: 4 },
  heroCard: { backgroundColor: c.surfaceSecondary, padding: spacing.lg, borderRadius: 14, borderWidth: 1, borderColor: c.border },
  heroNum: { fontSize: 36, fontWeight: "900", color: c.brandPrimary, marginVertical: 4 },
  statCard: { flex: 1, backgroundColor: c.surfaceSecondary, padding: spacing.md, borderRadius: 12, borderWidth: 1, borderColor: c.border },
  statValue: { fontSize: 22, fontWeight: "800", color: c.onSurface, marginTop: 6 },
  statLabel: { color: c.muted, fontSize: 11, fontWeight: "600" },
  vegaCard: { borderRadius: 14, overflow: "hidden" },
  vegaGrad: { flexDirection: "row", alignItems: "center", padding: 14 },
});
