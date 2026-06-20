import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from "react-native";
import { router, Link } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/context/AuthContext";
import { c, spacing, radius } from "@/src/theme";

export default function Register() {
  const { register } = useAuth();
  const [role, setRole] = useState<"buyer" | "seller">("buyer");
  const [form, setForm] = useState({ email: "", password: "", name: "", phone: "", rfc: "", company: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async () => {
    setErr("");
    setLoading(true);
    try {
      const { user, pending } = await register({ ...form, role });
      if (pending) {
        setPending(true);
      } else {
        if (user.role === "buyer") router.replace("/(buyer)/home");
        else if (user.role === "seller") router.replace("/(seller)/dashboard");
      }
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Error al registrarse");
    } finally {
      setLoading(false);
    }
  };

  if (pending) {
    return (
      <View style={[styles.container, { padding: 24 }]}>
        <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <MaterialCommunityIcons name="clock-check-outline" size={84} color={c.warning} />
          <Text style={styles.pendingTitle}>Solicitud enviada</Text>
          <Text style={styles.pendingText}>Tu cuenta de vendedor está en revisión por UP Store. Te notificaremos cuando sea aprobada.</Text>
          <Pressable testID="back-to-login" onPress={() => router.replace("/(auth)/login")} style={[styles.btn, { marginTop: 32 }]}>
            <Text style={styles.btnText}>Volver al inicio</Text>
          </Pressable>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <LinearGradient colors={["#1B5E20", "#2E7D32"]} style={styles.header}>
        <SafeAreaView edges={["top"]}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
          </Pressable>
          <Text style={styles.hello}>Crea tu cuenta</Text>
          <Text style={styles.sub}>Únete al marketplace agrícola</Text>
        </SafeAreaView>
      </LinearGradient>

      <ScrollView style={styles.card} contentContainerStyle={{ padding: spacing.xl, paddingBottom: 60 }}>
        <View style={styles.segment}>
          <Pressable testID="role-buyer" onPress={() => setRole("buyer")} style={[styles.segBtn, role === "buyer" && styles.segActive]}>
            <Text style={[styles.segText, role === "buyer" && styles.segTextActive]}>Comprador</Text>
          </Pressable>
          <Pressable testID="role-seller" onPress={() => setRole("seller")} style={[styles.segBtn, role === "seller" && styles.segActive]}>
            <Text style={[styles.segText, role === "seller" && styles.segTextActive]}>Vendedor</Text>
          </Pressable>
        </View>

        <Text style={styles.label}>Nombre completo</Text>
        <TextInput testID="reg-name" value={form.name} onChangeText={(t) => setForm({ ...form, name: t })} placeholder="Juan Pérez" placeholderTextColor={c.muted} style={styles.input} />

        <Text style={styles.label}>Correo electrónico</Text>
        <TextInput testID="reg-email" value={form.email} onChangeText={(t) => setForm({ ...form, email: t })} autoCapitalize="none" keyboardType="email-address" placeholder="tu@correo.com" placeholderTextColor={c.muted} style={styles.input} />

        <Text style={styles.label}>Teléfono</Text>
        <TextInput testID="reg-phone" value={form.phone} onChangeText={(t) => setForm({ ...form, phone: t })} keyboardType="phone-pad" placeholder="+52 55 1234 5678" placeholderTextColor={c.muted} style={styles.input} />

        <Text style={styles.label}>Contraseña (mín. 6)</Text>
        <TextInput testID="reg-password" value={form.password} onChangeText={(t) => setForm({ ...form, password: t })} secureTextEntry placeholder="••••••••" placeholderTextColor={c.muted} style={styles.input} />

        {role === "seller" && (
          <>
            <Text style={styles.label}>Empresa / Razón social</Text>
            <TextInput testID="reg-company" value={form.company} onChangeText={(t) => setForm({ ...form, company: t })} placeholder="AgroEjemplo SA de CV" placeholderTextColor={c.muted} style={styles.input} />
            <Text style={styles.label}>RFC</Text>
            <TextInput testID="reg-rfc" value={form.rfc} onChangeText={(t) => setForm({ ...form, rfc: t })} autoCapitalize="characters" placeholder="XAXX010101000" placeholderTextColor={c.muted} style={styles.input} />
            <Text style={styles.hint}>Tu cuenta requerirá aprobación de UP Store.</Text>
          </>
        )}

        {!!err && <Text style={styles.err} testID="reg-error">{err}</Text>}

        <Pressable testID="reg-submit-button" onPress={submit} disabled={loading} style={({ pressed }) => [styles.btn, pressed && { opacity: 0.8 }, { marginTop: spacing.xl }]}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Crear cuenta</Text>}
        </Pressable>

        <Link href="/(auth)/login" asChild>
          <Pressable style={styles.linkBtn}>
            <Text style={styles.linkText}>¿Ya tienes cuenta? <Text style={{ fontWeight: "700", color: c.brandPrimary }}>Inicia sesión</Text></Text>
          </Pressable>
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: c.surface },
  header: { paddingHorizontal: 24, paddingBottom: 36 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  hello: { color: "#fff", fontSize: 30, fontWeight: "800", marginTop: 16 },
  sub: { color: "rgba(255,255,255,0.85)", marginTop: 4 },
  card: { flex: 1, backgroundColor: c.surface, marginTop: -20, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  segment: { flexDirection: "row", backgroundColor: c.surfaceTertiary, borderRadius: 12, padding: 4, marginBottom: 8 },
  segBtn: { flex: 1, padding: 12, borderRadius: 8, alignItems: "center" },
  segActive: { backgroundColor: c.surfaceSecondary, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  segText: { color: c.onSurfaceTertiary, fontWeight: "600" },
  segTextActive: { color: c.brandPrimary, fontWeight: "700" },
  label: { fontSize: 13, color: c.onSurfaceTertiary, fontWeight: "600", marginTop: spacing.lg, marginBottom: spacing.sm },
  input: { backgroundColor: c.surfaceSecondary, borderRadius: radius.md, padding: 14, fontSize: 16, color: c.onSurface, borderWidth: 1, borderColor: c.border },
  hint: { color: c.warning, marginTop: 8, fontSize: 12 },
  err: { color: c.error, marginTop: spacing.md, textAlign: "center", fontWeight: "600" },
  btn: { backgroundColor: c.brandPrimary, borderRadius: radius.md, padding: 16, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  linkBtn: { padding: spacing.md, alignItems: "center" },
  linkText: { color: c.onSurfaceSecondary },
  pendingTitle: { fontSize: 24, fontWeight: "800", color: c.onSurface, marginTop: 16 },
  pendingText: { fontSize: 14, color: c.onSurfaceTertiary, textAlign: "center", marginTop: 8, lineHeight: 22 },
});
