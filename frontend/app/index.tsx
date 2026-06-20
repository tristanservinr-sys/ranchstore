import { useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/src/context/AuthContext";
import { c } from "@/src/theme";

export default function Splash() {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => {
      if (!user) router.replace("/(auth)/login");
      else if (user.role === "buyer") router.replace("/(buyer)/home");
      else if (user.role === "seller") router.replace("/(seller)/dashboard");
      else if (user.role === "admin") router.replace("/(admin)/stats");
    }, 700);
    return () => clearTimeout(t);
  }, [user, loading]);

  return (
    <LinearGradient colors={["#1B5E20", "#2E7D32", "#81C784"]} style={styles.container} testID="splash-screen">
      <View style={styles.logo}>
        <MaterialCommunityIcons name="sprout" size={84} color="#fff" />
      </View>
      <Text style={styles.title}>UP Store</Text>
      <Text style={styles.subtitle}>Marketplace Agrícola con IA Vega</Text>
      <ActivityIndicator color="#fff" style={{ marginTop: 32 }} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center" },
  logo: { width: 120, height: 120, borderRadius: 28, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center", marginBottom: 24 },
  title: { fontSize: 42, fontWeight: "800", color: "#fff", letterSpacing: -1 },
  subtitle: { fontSize: 15, color: "rgba(255,255,255,0.9)", marginTop: 8 },
});
