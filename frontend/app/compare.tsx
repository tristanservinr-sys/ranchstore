import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, router } from "expo-router";
import { api } from "@/src/api/client";
import { c, spacing } from "@/src/theme";

export default function Compare() {
  const { ids } = useLocalSearchParams<{ ids: string }>();
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => {
    const arr = (ids || "").split(",").filter(Boolean);
    Promise.all(arr.map((i) => api.get(`/products/${i}`).then((r) => r.data.product))).then(setItems);
  }, [ids]);

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]} style={styles.h}>
        <Pressable onPress={() => router.back()}><MaterialCommunityIcons name="arrow-left" size={24} color={c.onSurface} /></Pressable>
        <Text style={styles.title}>Comparador</Text>
        <View style={{ width: 24 }} />
      </SafeAreaView>
      <ScrollView horizontal contentContainerStyle={{ padding: spacing.lg, gap: 12 }}>
        {items.map((p) => (
          <View key={p.id} style={styles.card}>
            <Image source={{ uri: p.images?.[0] }} style={styles.img} contentFit="cover" />
            <Text style={styles.name} numberOfLines={2}>{p.name}</Text>
            <Row k="Precio" v={`$${p.price.toLocaleString()}/${p.unit}`} />
            <Row k="Stock" v={String(p.stock)} />
            <Row k="Calificación" v={`★ ${p.rating?.toFixed(1) || "—"}`} />
            <Row k="Origen" v={`${p.origin_municipio || ""}, ${p.origin_state || ""}`} />
            <Row k="Cultivo" v={p.recommended_crop || "—"} />
            <Row k="Temporada" v={p.season || "—"} />
            <Row k="Uso" v={p.main_use || "—"} />
            <Pressable testID={`compare-view-${p.id}`} onPress={() => router.push(`/product/${p.id}` as any)} style={styles.viewBtn}>
              <Text style={{ color: "#fff", fontWeight: "700" }}>Ver detalle</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
const Row = ({ k, v }: any) => (
  <View style={styles.row}><Text style={{ color: c.muted, fontSize: 12 }}>{k}</Text><Text style={{ fontWeight: "600", fontSize: 13, marginTop: 2 }}>{v}</Text></View>
);
const styles = StyleSheet.create({
  h: { flexDirection: "row", padding: spacing.lg, justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontSize: 18, fontWeight: "800", color: c.onSurface },
  card: { width: 240, backgroundColor: c.surfaceSecondary, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: c.border },
  img: { width: "100%", height: 120, borderRadius: 10, backgroundColor: c.surfaceTertiary },
  name: { fontWeight: "800", marginTop: 8, fontSize: 14 },
  row: { paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: c.divider },
  viewBtn: { marginTop: 10, backgroundColor: c.brandPrimary, padding: 10, borderRadius: 8, alignItems: "center" },
});
