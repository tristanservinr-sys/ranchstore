import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, TextInput, ActivityIndicator, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/src/context/AuthContext";
import { api } from "@/src/api/client";
import { c, spacing } from "@/src/theme";

export default function SellerProducts() {
  const { user } = useAuth();
  const [list, setList] = useState<any[]>([]);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>({ name: "", category: "Semillas", price: "", stock: "", unit: "kg", description: "", origin_state: "", recommended_crop: "", season: "", images: [] });

  const load = useCallback(async () => {
    const r = await api.get("/products", { params: { seller_id: user?.id } });
    setList(r.data);
  }, [user]);
  useEffect(() => { load(); }, [load]);

  const submit = async () => {
    const body = { ...form, price: parseFloat(form.price || 0), stock: parseInt(form.stock || 0), images: form.images?.length ? form.images : ["https://images.pexels.com/photos/3963207/pexels-photo-3963207.jpeg?auto=compress&cs=tinysrgb&w=940"] };
    if (editing) await api.patch(`/products/${editing.id}`, body);
    else await api.post("/products", body);
    setAdding(false); setEditing(null); setForm({ name: "", category: "Semillas", price: "", stock: "", unit: "kg", description: "", origin_state: "", recommended_crop: "", season: "", images: [] });
    load();
  };

  const del = async (id: string) => { await api.delete(`/products/${id}`); load(); };

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]} style={styles.header}>
        <Text style={styles.title}>Mis Productos</Text>
        <Pressable testID="add-product-btn" onPress={() => { setAdding(!adding); setEditing(null); }}>
          <MaterialCommunityIcons name={adding ? "close" : "plus-circle"} size={30} color={c.brandPrimary} />
        </Pressable>
      </SafeAreaView>

      {adding && (
        <ScrollView style={styles.form} contentContainerStyle={{ padding: 16, gap: 8 }}>
          <TextInput testID="p-name" value={form.name} onChangeText={(t) => setForm({ ...form, name: t })} placeholder="Nombre" placeholderTextColor={c.muted} style={styles.input} />
          <TextInput testID="p-cat" value={form.category} onChangeText={(t) => setForm({ ...form, category: t })} placeholder="Categoría (Semillas, Fertilizantes…)" placeholderTextColor={c.muted} style={styles.input} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput testID="p-price" value={form.price} onChangeText={(t) => setForm({ ...form, price: t })} keyboardType="numeric" placeholder="Precio MXN" placeholderTextColor={c.muted} style={[styles.input, { flex: 1 }]} />
            <TextInput testID="p-stock" value={form.stock} onChangeText={(t) => setForm({ ...form, stock: t })} keyboardType="numeric" placeholder="Stock" placeholderTextColor={c.muted} style={[styles.input, { flex: 1 }]} />
            <TextInput testID="p-unit" value={form.unit} onChangeText={(t) => setForm({ ...form, unit: t })} placeholder="Unidad" placeholderTextColor={c.muted} style={[styles.input, { width: 80 }]} />
          </View>
          <TextInput testID="p-desc" value={form.description} onChangeText={(t) => setForm({ ...form, description: t })} placeholder="Descripción" placeholderTextColor={c.muted} multiline style={[styles.input, { height: 70 }]} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput testID="p-state" value={form.origin_state} onChangeText={(t) => setForm({ ...form, origin_state: t })} placeholder="Estado origen" placeholderTextColor={c.muted} style={[styles.input, { flex: 1 }]} />
            <TextInput testID="p-crop" value={form.recommended_crop} onChangeText={(t) => setForm({ ...form, recommended_crop: t })} placeholder="Cultivo" placeholderTextColor={c.muted} style={[styles.input, { flex: 1 }]} />
          </View>
          <Pressable testID="p-save" onPress={submit} style={styles.saveBtn}><Text style={{ color: "#fff", fontWeight: "800" }}>{editing ? "Actualizar" : "Crear producto"}</Text></Pressable>
        </ScrollView>
      )}

      <FlatList
        data={list}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: spacing.lg, gap: 10, paddingBottom: 40 }}
        ListEmptyComponent={<Text style={{ textAlign: "center", color: c.muted, padding: 40 }}>Aún no tienes productos.</Text>}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "700" }}>{item.name}</Text>
              <Text style={{ color: c.muted, fontSize: 12 }}>{item.category} · ${item.price} · Stock: {item.stock}</Text>
            </View>
            <Pressable testID={`edit-product-${item.id}`} onPress={() => { setEditing(item); setForm({ ...item, price: String(item.price), stock: String(item.stock) }); setAdding(true); }}>
              <MaterialCommunityIcons name="pencil" size={20} color={c.brandPrimary} />
            </Pressable>
            <Pressable testID={`del-product-${item.id}`} onPress={() => del(item.id)} style={{ marginLeft: 12 }}>
              <MaterialCommunityIcons name="trash-can-outline" size={20} color={c.error} />
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", padding: spacing.lg, justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontSize: 22, fontWeight: "800", color: c.onSurface },
  form: { maxHeight: 360, backgroundColor: c.surfaceSecondary },
  input: { backgroundColor: c.surface, borderRadius: 10, padding: 10, fontSize: 14, color: c.onSurface, borderWidth: 1, borderColor: c.border },
  saveBtn: { backgroundColor: c.brandPrimary, padding: 12, borderRadius: 10, alignItems: "center" },
  row: { flexDirection: "row", alignItems: "center", padding: 12, backgroundColor: c.surfaceSecondary, borderRadius: 12, borderWidth: 1, borderColor: c.border },
});
