import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Location from "expo-location";
import { useAuth } from "@/src/context/AuthContext";
import { api } from "@/src/api/client";
import { c, spacing, radius } from "@/src/theme";

export default function Profile() {
  const { user, logout } = useAuth();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<any>({ label: "", street: "", city: "", state: "", municipio: "", is_primary: false });

  const load = async () => {
    const r = await api.get("/addresses");
    setAddresses(r.data);
  };
  useEffect(() => { load(); }, []);

  const captureGPS = async () => {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== "granted") return;
    const loc = await Location.getCurrentPositionAsync({});
    setForm((f: any) => ({ ...f, lat: loc.coords.latitude, lng: loc.coords.longitude }));
  };

  const saveAddress = async () => {
    if (!form.label || !form.street || !form.city || !form.state) return;
    await api.post("/addresses", form);
    setAdding(false);
    setForm({ label: "", street: "", city: "", state: "", municipio: "", is_primary: false });
    load();
  };

  const del = async (id: string) => {
    await api.delete(`/addresses/${id}`);
    load();
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]}>
        <View style={styles.headerBlock}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.[0] || "U"}</Text>
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.roleBadge}><Text style={styles.roleText}>{user?.role?.toUpperCase()}</Text></View>
        </View>
      </SafeAreaView>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.section}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <Text style={styles.sectionTitle}>Mis Domicilios</Text>
            <Pressable testID="add-address-btn" onPress={() => setAdding(!adding)}>
              <MaterialCommunityIcons name={adding ? "close" : "plus-circle"} size={26} color={c.brandPrimary} />
            </Pressable>
          </View>

          {adding && (
            <View style={styles.formCard}>
              <TextInput testID="addr-label" value={form.label} onChangeText={(t) => setForm({ ...form, label: t })} placeholder="Etiqueta (Rancho, Casa…)" placeholderTextColor={c.muted} style={styles.input} />
              <TextInput testID="addr-street" value={form.street} onChangeText={(t) => setForm({ ...form, street: t })} placeholder="Calle y número" placeholderTextColor={c.muted} style={styles.input} />
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput testID="addr-city" value={form.city} onChangeText={(t) => setForm({ ...form, city: t })} placeholder="Ciudad" placeholderTextColor={c.muted} style={[styles.input, { flex: 1 }]} />
                <TextInput testID="addr-state" value={form.state} onChangeText={(t) => setForm({ ...form, state: t })} placeholder="Estado" placeholderTextColor={c.muted} style={[styles.input, { flex: 1 }]} />
              </View>
              <TextInput testID="addr-mun" value={form.municipio} onChangeText={(t) => setForm({ ...form, municipio: t })} placeholder="Municipio" placeholderTextColor={c.muted} style={styles.input} />
              <Pressable testID="capture-gps-btn" onPress={captureGPS} style={styles.gpsBtn}>
                <MaterialCommunityIcons name="crosshairs-gps" size={18} color="#fff" />
                <Text style={{ color: "#fff", marginLeft: 6, fontWeight: "700" }}>
                  {form.lat ? `GPS: ${form.lat.toFixed(4)}, ${form.lng.toFixed(4)}` : "Capturar GPS"}
                </Text>
              </Pressable>
              <Pressable testID="save-address-btn" onPress={saveAddress} style={styles.saveBtn}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>Guardar domicilio</Text>
              </Pressable>
            </View>
          )}

          {addresses.length === 0 && !adding && (
            <Text style={{ color: c.muted, textAlign: "center", paddingVertical: 20 }}>Aún no agregas domicilios.</Text>
          )}
          {addresses.map((a) => (
            <View key={a.id} style={styles.addrCard} testID={`addr-${a.id}`}>
              <View style={{ flex: 1 }}>
                <Text style={styles.addrLabel}>{a.label} {a.is_primary && "★"}</Text>
                <Text style={{ color: c.onSurfaceTertiary, fontSize: 13 }}>{a.street}, {a.city}, {a.state}</Text>
                {a.lat && <Text style={{ color: c.muted, fontSize: 11, marginTop: 2 }}>GPS: {a.lat.toFixed(4)}, {a.lng.toFixed(4)}</Text>}
              </View>
              <Pressable onPress={() => del(a.id)} testID={`del-addr-${a.id}`}>
                <MaterialCommunityIcons name="trash-can-outline" size={20} color={c.error} />
              </Pressable>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cuenta</Text>
          <MenuItem icon="chat" label="Mis Chats" onPress={() => router.push("/chats" as any)} testID="menu-chats" />
          <MenuItem icon="robot-happy" label="Chat con Vega IA" onPress={() => router.push("/vega" as any)} testID="menu-vega" />
          <MenuItem icon="logout" label="Cerrar sesión" onPress={async () => { await logout(); router.replace("/(auth)/login"); }} testID="logout-btn" danger />
        </View>
      </ScrollView>
    </View>
  );
}

function MenuItem({ icon, label, onPress, testID, danger }: any) {
  return (
    <Pressable testID={testID} onPress={onPress} style={styles.menuItem}>
      <MaterialCommunityIcons name={icon} size={22} color={danger ? c.error : c.brandPrimary} />
      <Text style={[styles.menuLabel, danger && { color: c.error }]}>{label}</Text>
      <MaterialCommunityIcons name="chevron-right" size={22} color={c.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerBlock: { alignItems: "center", padding: spacing.xl, backgroundColor: c.brandTertiary },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 30, fontWeight: "800" },
  name: { fontSize: 20, fontWeight: "800", color: c.onSurface, marginTop: 12 },
  email: { color: c.onSurfaceTertiary, marginTop: 2 },
  roleBadge: { backgroundColor: c.brandPrimary, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, marginTop: 8 },
  roleText: { color: "#fff", fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  section: { backgroundColor: c.surfaceSecondary, marginTop: 12, padding: spacing.lg, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: c.onSurface, marginBottom: 8 },
  formCard: { backgroundColor: c.surface, borderRadius: 12, padding: 12, gap: 8 },
  input: { backgroundColor: c.surfaceSecondary, borderRadius: 10, padding: 12, fontSize: 14, color: c.onSurface, borderWidth: 1, borderColor: c.border },
  gpsBtn: { flexDirection: "row", alignItems: "center", backgroundColor: c.info, padding: 10, borderRadius: 10, justifyContent: "center" },
  saveBtn: { backgroundColor: c.brandPrimary, padding: 12, borderRadius: 10, alignItems: "center" },
  addrCard: { flexDirection: "row", backgroundColor: c.surface, borderRadius: 12, padding: 14, marginTop: 8, alignItems: "center", borderWidth: 1, borderColor: c.border },
  addrLabel: { fontWeight: "700", color: c.onSurface, fontSize: 15 },
  menuItem: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 12 },
  menuLabel: { flex: 1, fontSize: 15, color: c.onSurface, fontWeight: "600" },
});
