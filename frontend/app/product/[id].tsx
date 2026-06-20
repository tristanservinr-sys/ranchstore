import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, router } from "expo-router";
import { useAuth } from "@/src/context/AuthContext";
import { api } from "@/src/api/client";
import { c, spacing } from "@/src/theme";

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, addToCart } = useAuth();
  const [data, setData] = useState<any>(null);
  const [saved, setSaved] = useState(false);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    api.get(`/products/${id}`).then((r) => setData(r.data));
  }, [id]);

  if (!data) return <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}><ActivityIndicator color={c.brandPrimary} /></View>;

  const p = data.product;

  const handleAdd = () => {
    addToCart({ product_id: p.id, quantity: qty, name: p.name, price: p.price, image: p.images?.[0] });
    router.push("/cart" as any);
  };

  const toggleSave = async () => {
    if (saved) { await api.delete(`/necesario/${p.id}`); setSaved(false); }
    else { await api.post(`/necesario/${p.id}`); setSaved(true); }
  };

  const chatSeller = async () => {
    const r = await api.post(`/chats/start/${p.seller_id}`);
    router.push(`/chat/${r.data.id}` as any);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.imgWrap}>
          <Image source={{ uri: p.images?.[0] }} style={styles.img} contentFit="cover" />
          <SafeAreaView edges={["top"]} style={styles.imgTop}>
            <Pressable testID="back-btn" onPress={() => router.back()} style={styles.iconBtn}>
              <MaterialCommunityIcons name="arrow-left" size={22} color="#fff" />
            </Pressable>
            <Pressable testID="save-product-btn" onPress={toggleSave} style={styles.iconBtn}>
              <MaterialCommunityIcons name={saved ? "bookmark" : "bookmark-outline"} size={22} color="#fff" />
            </Pressable>
          </SafeAreaView>
        </View>

        <View style={{ padding: spacing.lg }}>
          <Text style={styles.cat}>{p.category}</Text>
          <Text style={styles.name}>{p.name}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
            <MaterialCommunityIcons name="star" size={16} color="#F57C00" />
            <Text style={{ fontWeight: "700" }}>{p.rating?.toFixed(1) || "—"}</Text>
            <Text style={{ color: c.muted }}>· {p.reviews_count || 0} reseñas</Text>
            <Text style={{ color: c.muted }}>· Stock: {p.stock}</Text>
          </View>

          <Text style={styles.price}>${p.price.toLocaleString()} <Text style={styles.unit}>/{p.unit}</Text></Text>

          <View style={styles.sellerRow}>
            <MaterialCommunityIcons name="storefront" size={20} color={c.brandPrimary} />
            <Text style={{ flex: 1, marginLeft: 8, fontWeight: "600" }}>{data.seller?.name}</Text>
            {user?.role === "buyer" && (
              <Pressable testID="chat-seller-btn" onPress={chatSeller} style={styles.chatSellerBtn}>
                <MaterialCommunityIcons name="chat" size={16} color="#fff" />
                <Text style={{ color: "#fff", fontWeight: "700", marginLeft: 4, fontSize: 12 }}>Chat</Text>
              </Pressable>
            )}
          </View>

          <Section title="Descripción">
            <Text style={styles.desc}>{p.description}</Text>
          </Section>

          <Section title="Detalles">
            <Detail label="Origen" value={`${p.origin_municipio || ""}, ${p.origin_state || "MX"}`} />
            <Detail label="Uso principal" value={p.main_use} />
            <Detail label="Cultivo recomendado" value={p.recommended_crop} />
            <Detail label="Temporada" value={p.season} />
            <Detail label="Unidad de venta" value={p.unit} />
          </Section>

          {data.reviews?.length > 0 && (
            <Section title="Reseñas">
              {data.reviews.slice(0, 5).map((r: any) => (
                <View key={r.id} style={styles.review}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={{ fontWeight: "700" }}>{r.buyer_name}</Text>
                    <Text>{"★".repeat(r.rating)}<Text style={{ color: c.muted }}>{"★".repeat(5 - r.rating)}</Text></Text>
                  </View>
                  {r.comment && <Text style={{ color: c.onSurfaceTertiary, marginTop: 4 }}>{r.comment}</Text>}
                </View>
              ))}
            </Section>
          )}
        </View>
      </ScrollView>

      {user?.role === "buyer" && (
        <SafeAreaView edges={["bottom"]} style={styles.bottomBar}>
          <View style={styles.qtyRow}>
            <Pressable testID="qty-minus" onPress={() => setQty(Math.max(1, qty - 1))} style={styles.qtyBtn}><Text style={styles.qtyTxt}>−</Text></Pressable>
            <Text style={styles.qtyVal}>{qty}</Text>
            <Pressable testID="qty-plus" onPress={() => setQty(qty + 1)} style={styles.qtyBtn}><Text style={styles.qtyTxt}>+</Text></Pressable>
          </View>
          <Pressable testID="add-to-cart-btn" onPress={handleAdd} style={styles.addBtn}>
            <MaterialCommunityIcons name="cart-plus" size={20} color="#fff" />
            <Text style={{ color: "#fff", fontWeight: "800", marginLeft: 8 }}>Agregar al carrito</Text>
          </Pressable>
        </SafeAreaView>
      )}
    </View>
  );
}

const Section = ({ title, children }: any) => (
  <View style={{ marginTop: 18 }}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={{ marginTop: 8 }}>{children}</View>
  </View>
);
const Detail = ({ label, value }: any) => value ? (
  <View style={styles.detailRow}>
    <Text style={{ color: c.muted, fontSize: 13 }}>{label}</Text>
    <Text style={{ fontWeight: "600", flex: 1, textAlign: "right" }}>{value}</Text>
  </View>
) : null;

const styles = StyleSheet.create({
  imgWrap: { height: 320, backgroundColor: c.surfaceTertiary },
  img: { width: "100%", height: "100%" },
  imgTop: { position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", justifyContent: "space-between", padding: spacing.lg },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center" },
  cat: { color: c.brandPrimary, fontWeight: "700", fontSize: 12, textTransform: "uppercase" },
  name: { fontSize: 24, fontWeight: "800", color: c.onSurface, marginTop: 4 },
  price: { fontSize: 28, fontWeight: "800", color: c.brandPrimary, marginTop: 12 },
  unit: { fontSize: 14, color: c.muted, fontWeight: "500" },
  sellerRow: { flexDirection: "row", alignItems: "center", padding: 12, backgroundColor: c.brandTertiary, borderRadius: 12, marginTop: 16 },
  chatSellerBtn: { flexDirection: "row", alignItems: "center", backgroundColor: c.brandPrimary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16 },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: c.onSurface },
  desc: { color: c.onSurfaceTertiary, lineHeight: 22 },
  detailRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.divider },
  review: { backgroundColor: c.surfaceSecondary, borderRadius: 10, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: c.border },
  bottomBar: { position: "absolute", bottom: 0, left: 0, right: 0, flexDirection: "row", padding: spacing.lg, gap: 12, backgroundColor: c.surfaceSecondary, borderTopWidth: 1, borderTopColor: c.border },
  qtyRow: { flexDirection: "row", alignItems: "center", backgroundColor: c.surfaceTertiary, borderRadius: 12 },
  qtyBtn: { width: 38, height: 44, alignItems: "center", justifyContent: "center" },
  qtyTxt: { fontSize: 22, fontWeight: "800", color: c.brandPrimary },
  qtyVal: { minWidth: 28, textAlign: "center", fontWeight: "800", fontSize: 16 },
  addBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: c.brandPrimary, borderRadius: 12, paddingVertical: 14 },
});
