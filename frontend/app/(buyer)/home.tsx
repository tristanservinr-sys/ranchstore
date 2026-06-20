import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, FlatList, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/src/context/AuthContext";
import { api } from "@/src/api/client";
import { c, spacing, radius } from "@/src/theme";

const HERO_IMG = "https://images.unsplash.com/photo-1633509966230-1f2d8801105b?crop=entropy&cs=srgb&fm=jpg&w=940&q=85";

export default function Home() {
  const { user, cart } = useAuth();
  const [cats, setCats] = useState<string[]>([]);
  const [activeCat, setActiveCat] = useState<string>("all");
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [pRes, cRes] = await Promise.all([
      api.get("/products", { params: { category: activeCat !== "all" ? activeCat : undefined, limit: 12 } }),
      api.get("/products/categories"),
    ]);
    setProducts(pRes.data);
    setCats(cRes.data);
    setLoading(false);
  }, [activeCat]);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const renderProduct = ({ item }: any) => (
    <Pressable testID={`product-card-${item.id}`} onPress={() => router.push(`/product/${item.id}` as any)} style={styles.pCard}>
      <Image source={{ uri: item.images?.[0] }} style={styles.pImg} contentFit="cover" transition={200} />
      <View style={{ padding: 10 }}>
        <Text numberOfLines={1} style={styles.pName}>{item.name}</Text>
        <Text style={styles.pCat}>{item.category}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 }}>
          <Text style={styles.pPrice}>${item.price.toLocaleString()}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
            <MaterialCommunityIcons name="star" size={12} color="#F57C00" />
            <Text style={styles.pRating}>{item.rating?.toFixed(1) || "—"}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <LinearGradient colors={["#1B5E20", "#2E7D32"]} style={styles.header}>
          <SafeAreaView edges={["top"]}>
            <View style={styles.headerTop}>
              <View>
                <Text style={styles.hello}>Hola, {user?.name?.split(" ")[0] || "Agricultor"} 🌱</Text>
                <Text style={styles.sub}>¿Qué necesitas hoy en el campo?</Text>
              </View>
              <Pressable testID="cart-icon-btn" onPress={() => router.push("/cart" as any)} style={styles.cartBtn}>
                <MaterialCommunityIcons name="cart-outline" size={24} color="#fff" />
                {cart.length > 0 && <View style={styles.cartBadge}><Text style={styles.cartBadgeText}>{cart.length}</Text></View>}
              </Pressable>
            </View>
            <Pressable testID="search-input-btn" onPress={() => router.push("/(buyer)/catalog" as any)} style={styles.searchBar}>
              <MaterialCommunityIcons name="magnify" size={20} color={c.muted} />
              <Text style={{ color: c.muted, marginLeft: 8 }}>Buscar semillas, fertilizantes…</Text>
            </Pressable>
          </SafeAreaView>
        </LinearGradient>

        <Pressable testID="vega-fab" onPress={() => router.push("/vega" as any)} style={styles.vegaCard}>
          <LinearGradient colors={["#388E3C", "#1B5E20"]} style={styles.vegaGrad}>
            <View style={styles.vegaIcon}>
              <MaterialCommunityIcons name="robot-happy" size={28} color="#fff" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.vegaTitle}>Pregunta a Vega IA</Text>
              <Text style={styles.vegaSub}>Tu agrónomo experto • Claude Sonnet 4.5</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={28} color="#fff" />
          </LinearGradient>
        </Pressable>

        <View style={{ paddingHorizontal: spacing.lg, marginTop: 4 }}>
          <Text style={styles.sectionTitle}>Categorías</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 10, paddingVertical: 12 }}>
          <CatChip name="Todas" icon="view-grid" active={activeCat === "all"} onPress={() => setActiveCat("all")} testID="cat-chip-all" />
          {cats.map((cat) => (
            <CatChip key={cat} name={cat} icon={catIcon(cat)} active={activeCat === cat} onPress={() => setActiveCat(cat)} testID={`cat-chip-${cat}`} />
          ))}
        </ScrollView>

        <View style={{ paddingHorizontal: spacing.lg, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={styles.sectionTitle}>Destacados</Text>
          <Pressable testID="see-all-products" onPress={() => router.push("/(buyer)/catalog" as any)}>
            <Text style={{ color: c.brandPrimary, fontWeight: "600", fontSize: 13 }}>Ver todos</Text>
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator color={c.brandPrimary} style={{ marginTop: 24 }} />
        ) : (
          <FlatList
            data={products.slice(0, 8)}
            renderItem={renderProduct}
            keyExtractor={(it) => it.id}
            numColumns={2}
            columnWrapperStyle={{ gap: 12, paddingHorizontal: spacing.lg }}
            contentContainerStyle={{ gap: 12, paddingVertical: 12, paddingBottom: 40 }}
            scrollEnabled={false}
          />
        )}
      </ScrollView>
    </View>
  );
}

function catIcon(cat: string) {
  const map: any = { Semillas: "seed-outline", Fertilizantes: "leaf", Agroquímicos: "flask-outline", Cosecha: "food-apple-outline", Maquinaria: "tractor" };
  return map[cat] || "tag-outline";
}

function CatChip({ name, icon, active, onPress, testID }: any) {
  return (
    <Pressable testID={testID} onPress={onPress} style={[styles.chip, active && { backgroundColor: c.brandPrimary, borderColor: c.brandPrimary }]}>
      <MaterialCommunityIcons name={icon as any} size={16} color={active ? "#fff" : c.brandPrimary} />
      <Text style={[styles.chipText, active && { color: "#fff" }]}>{name}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingBottom: 24, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  headerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 },
  hello: { color: "#fff", fontSize: 22, fontWeight: "800" },
  sub: { color: "rgba(255,255,255,0.85)", marginTop: 2, fontSize: 13 },
  cartBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  cartBadge: { position: "absolute", top: -2, right: -2, backgroundColor: "#F57C00", borderRadius: 10, minWidth: 18, height: 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  cartBadgeText: { color: "#fff", fontSize: 10, fontWeight: "800" },
  searchBar: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginTop: 16 },
  vegaCard: { marginHorizontal: spacing.lg, marginTop: -14, borderRadius: 16, overflow: "hidden", elevation: 4, shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  vegaGrad: { flexDirection: "row", alignItems: "center", padding: 14 },
  vegaIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  vegaTitle: { color: "#fff", fontWeight: "700", fontSize: 16 },
  vegaSub: { color: "rgba(255,255,255,0.85)", fontSize: 11, marginTop: 2 },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: c.onSurface, marginTop: 18 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: c.brandTertiary, borderWidth: 1, borderColor: c.brandTertiary, flexShrink: 0 },
  chipText: { color: c.brandPrimary, fontWeight: "600", fontSize: 13 },
  pCard: { flex: 1, backgroundColor: c.surfaceSecondary, borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: c.border },
  pImg: { width: "100%", height: 120, backgroundColor: c.surfaceTertiary },
  pName: { fontWeight: "700", color: c.onSurface, fontSize: 13 },
  pCat: { fontSize: 11, color: c.muted, marginTop: 2 },
  pPrice: { fontWeight: "800", color: c.brandPrimary, fontSize: 15 },
  pRating: { fontSize: 11, color: c.onSurfaceTertiary, fontWeight: "600" },
});
