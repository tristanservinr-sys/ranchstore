import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from "react-native";
import { router, Link } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/context/AuthContext";
import { c, spacing, radius } from "@/src/theme";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const submit = async () => {
    setErr("");
    setLoading(true);
    try {
      const u = await login(email.trim(), pwd);
      if (u.role === "buyer") router.replace("/(buyer)/home");
      else if (u.role === "seller") router.replace("/(seller)/dashboard");
      else router.replace("/(admin)/stats");
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Credenciales inválidas");
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (kind: "buyer" | "seller" | "admin") => {
    if (kind === "buyer") { setEmail("comprador@upstore.mx"); setPwd("Buyer123!"); }
    if (kind === "seller") { setEmail("vendedor@upstore.mx"); setPwd("Seller123!"); }
    if (kind === "admin") { setEmail("admin@upstore.mx"); setPwd("Admin123!"); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <LinearGradient colors={["#1B5E20", "#2E7D32"]} style={styles.header}>
        <SafeAreaView edges={["top"]}>
          <View style={styles.brandRow}>
            <MaterialCommunityIcons name="sprout" size={36} color="#fff" />
            <Text style={styles.brand}>UP Store</Text>
          </View>
          <Text style={styles.hello}>Bienvenido de vuelta</Text>
          <Text style={styles.sub}>Marketplace Agrícola Inteligente</Text>
        </SafeAreaView>
      </LinearGradient>

      <ScrollView style={styles.card} contentContainerStyle={{ padding: spacing.xl, paddingBottom: 60 }}>
        <Text style={styles.label}>Correo electrónico</Text>
        <TextInput
          testID="login-email"
          value={email} onChangeText={setEmail}
          autoCapitalize="none" keyboardType="email-address"
          placeholder="tu@correo.com" placeholderTextColor={c.muted}
          style={styles.input}
        />

        <Text style={styles.label}>Contraseña</Text>
        <TextInput
          testID="login-password"
          value={pwd} onChangeText={setPwd}
          secureTextEntry placeholder="••••••••" placeholderTextColor={c.muted}
          style={styles.input}
        />

        {!!err && <Text style={styles.err} testID="login-error">{err}</Text>}

        <Pressable testID="login-submit-button" onPress={submit} disabled={loading} style={({ pressed }) => [styles.btn, pressed && { opacity: 0.8 }]}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Iniciar sesión</Text>}
        </Pressable>

        <Link href="/(auth)/register" asChild>
          <Pressable testID="go-register-link" style={styles.linkBtn}>
            <Text style={styles.linkText}>¿No tienes cuenta? <Text style={{ fontWeight: "700", color: c.brandPrimary }}>Regístrate</Text></Text>
          </Pressable>
        </Link>

        <View style={styles.divider}><View style={styles.line} /><Text style={styles.dividerText}>Demo rápido</Text><View style={styles.line} /></View>

        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Pressable testID="demo-buyer-btn" onPress={() => quickFill("buyer")} style={styles.demoBtn}>
            <MaterialCommunityIcons name="account" size={18} color={c.brandPrimary} />
            <Text style={styles.demoText}>Comprador</Text>
          </Pressable>
          <Pressable testID="demo-seller-btn" onPress={() => quickFill("seller")} style={styles.demoBtn}>
            <MaterialCommunityIcons name="storefront" size={18} color={c.brandPrimary} />
            <Text style={styles.demoText}>Vendedor</Text>
          </Pressable>
          <Pressable testID="demo-admin-btn" onPress={() => quickFill("admin")} style={styles.demoBtn}>
            <MaterialCommunityIcons name="shield-account" size={18} color={c.brandPrimary} />
            <Text style={styles.demoText}>Admin</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 24, paddingBottom: 36 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8 },
  brand: { color: "#fff", fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  hello: { color: "#fff", fontSize: 30, fontWeight: "800", marginTop: 24 },
  sub: { color: "rgba(255,255,255,0.85)", marginTop: 4 },
  card: { flex: 1, backgroundColor: c.surface, marginTop: -20, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  label: { fontSize: 13, color: c.onSurfaceTertiary, fontWeight: "600", marginTop: spacing.lg, marginBottom: spacing.sm },
  input: { backgroundColor: c.surfaceSecondary, borderRadius: radius.md, padding: 14, fontSize: 16, color: c.onSurface, borderWidth: 1, borderColor: c.border },
  err: { color: c.error, marginTop: spacing.md, textAlign: "center", fontWeight: "600" },
  btn: { backgroundColor: c.brandPrimary, borderRadius: radius.md, padding: 16, alignItems: "center", marginTop: spacing.xl },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  linkBtn: { padding: spacing.md, alignItems: "center" },
  linkText: { color: c.onSurfaceSecondary },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: spacing.lg, gap: spacing.md },
  line: { flex: 1, height: 1, backgroundColor: c.border },
  dividerText: { color: c.muted, fontSize: 12 },
  demoBtn: { flex: 1, backgroundColor: c.brandTertiary, borderRadius: radius.md, padding: 12, alignItems: "center", gap: 4 },
  demoText: { color: c.brandPrimary, fontWeight: "600", fontSize: 12 },
});
