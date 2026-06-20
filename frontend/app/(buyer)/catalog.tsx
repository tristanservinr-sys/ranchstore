import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, FlatList, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { api } from "@/src/api/client";
import { c, spacing, radius } from "@/src/theme";

export default function Catalog() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [cats, setCats] = useState<string[]>([]);
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    const [pRes, cRes] = await Promise.all([
      api.get("/products", { params: { q: q || undefined, category: cat !== "all" ? cat : undefined } }),
      api.get("/products/categories"),
    ]);
    setList(pRes.data);
    setCats(cRes.data);
    setLoading(false);
  }, [q, cat]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]} style={styles.header}>
        <Text style={styles.title}>Catálogo</Text>
        <View style={styles.searchBox}>
          <MaterialCommunityIcons name="magnify" size={20} color={c.muted} />
          <TextInput
            testID="catalog-search"
            value={q} onChangeText={setQ}
            placeholder="Buscar productos…" placeholderTextColor={c.muted}
            style={{ flex: 1, marginLeft: 8, color: c.onSurface, fontSize: 15 }}
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 12, paddingHorizontal: 4 }}>
          <Chip name="Todas" active={cat === "all"} onPress={() => setCat("all")} testID="catalog-chip-all" />
          {cats.map((cn) => (
            <Chip key={cn} name={cn} active={cat === cn} onPress={() => setCat(cn)} testID={`catalog-chip-${cn}`} />
          ))}
        </ScrollView>
      </SafeAreaView>

      {loading ? (
        <ActivityIndicator color={c.brandPrimary} style={{ marginTop: 30 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(it) => it.id}
          contentContainerStyle={{ padding: spacing.lg, gap: 12, paddingBottom: 100 }}
          ListEmptyComponent={<Text style={{ textAlign: "center", color: c.muted, marginTop: 40 }}>Sin resultados</Text>}
          renderItem={({ item }) => (
            <Pressable testID={`catalog-card-${item.id}`} onPress={() => router.push(`/product/${item.id}` as any)} style={styles.row}>
              <Image source={{ uri: item.images?.[0] }} style={styles.rowImg} contentFit="cover" />
              <View style={{ flex: 1, padding: 12 }}>
                <Text numberOfLines={1} style={styles.rName}>{item.name}</Text>
                <Text style={styles.rDesc} numberOfLines={2}>{item.description}</Text>
                <View style={styles.rFooter}>
                  <Text style={styles.rPrice}>${item.price.toLocaleString()} <Text style={styles.rUnit}>/{item.unit}</Text></Text>
                  <Pressable testID={`compare-toggle-${item.id}`} onPress={() => toggleCompare(item.id)} hitSlop={10}>
                    <MaterialCommunityIcons name={compareIds.includes(item.id) ? "checkbox-marked-circle" : "checkbox-blank-circle-outline"} size={22} color={compareIds.includes(item.id) ? c.brandPrimary : c.muted} />
                  </Pressable>
                </View>
              </View>
            </Pressable>
          )}
        />
      )}

      {compareIds.length >= 2 && (
        <Pressable testID="compare-fab" onPress={() => router.push(`/compare?ids=${compareIds.join(",")}` as any)} style={styles.compareFab}>
          <MaterialCommunityIcons name="compare-horizontal" size={20} color="#fff" />
          <Text style={{ color: "#fff", fontWeight: "700", marginLeft: 6 }}>Comparar ({compareIds.length})</Text>
        </Pressable>
      )}
    </View>
  );
}

function Chip({ name, active, onPress, testID }: any) {
  return (
    <Pressable testID={testID} onPress={onPress} style={[chipS.chip, active && { backgroundColor: c.brandPrimary, borderColor: c.brandPrimary }]}>
      <Text style={[chipS.chipText, active && { color: "#fff" }]}>{name}</Text>
    </Pressable>
  );
}

const chipS = StyleSheet.create({
  chip: { paddingHorizontal: 14, height: 36, justifyContent: "center", borderRadius: 18, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, flexShrink: 0 },
  chipText: { color: c.onSurfaceTertiary, fontWeight: "600", fontSize: 13 },
});

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingBottom: 12, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontSize: 26, fontWeight: "800", color: c.onSurface, marginTop: 8 },
  searchBox: { flexDirection: "row", alignItems: "center", backgroundColor: c.surfaceSecondary, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginTop: 12, borderWidth: 1, borderColor: c.border },
  row: { flexDirection: "row", backgroundColor: c.surfaceSecondary, borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: c.border },
  rowImg: { width: 100, height: 100, backgroundColor: c.surfaceTertiary },
  rName: { fontWeight: "700", color: c.onSurface, fontSize: 15 },
  rDesc: { fontSize: 12, color: c.muted, marginTop: 4 },
  rFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 },
  rPrice: { color: c.brandPrimary, fontWeight: "800", fontSize: 16 },
  rUnit: { color: c.muted, fontWeight: "500", fontSize: 12 },
  compareFab: { position: "absolute", bottom: 24, alignSelf: "center", flexDirection: "row", alignItems: "center", backgroundColor: c.brandPrimary, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 28, elevation: 6, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
});
