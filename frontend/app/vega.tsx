import { useState, useRef, useEffect } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/src/context/AuthContext";
import { API_BASE, getToken } from "@/src/api/client";
import { c, spacing } from "@/src/theme";

type Msg = { role: "user" | "vega"; text: string };

const SESSION_ID = "vega-" + Date.now();

const SUGGESTIONS = [
  "¿Qué fertilizante recomiendas para maíz en Jalisco?",
  "Compara herbicidas glifosato vs paraquat",
  "¿Cuál es la mejor semilla de jitomate?",
  "Tengo plaga en mi cultivo de chile, ¿qué hago?",
];

export default function VegaChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<FlatList>(null);

  const send = async (textOverride?: string) => {
    const text = (textOverride || input).trim();
    if (!text || loading) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text }, { role: "vega", text: "" }]);
    setLoading(true);

    const token = await getToken();
    try {
      const res = await fetch(`${API_BASE}/vega/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ session_id: SESSION_ID, message: text }),
      });
      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (reader) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        chunk.split("\n\n").forEach((line) => {
          if (!line.startsWith("data: ")) return;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.delta) {
              acc += data.delta;
              setMessages((prev) => {
                const cp = [...prev];
                cp[cp.length - 1] = { role: "vega", text: acc };
                return cp;
              });
            }
          } catch {}
        });
      }
    } catch (e) {
      setMessages((prev) => {
        const cp = [...prev];
        cp[cp.length - 1] = { role: "vega", text: "Lo siento, Vega tuvo un problema. Intenta de nuevo." };
        return cp;
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <LinearGradient colors={["#1B5E20", "#2E7D32"]} style={styles.header}>
        <SafeAreaView edges={["top"]} style={{ flexDirection: "row", alignItems: "center", padding: spacing.lg }}>
          <Pressable testID="vega-back" onPress={() => router.back()}><MaterialCommunityIcons name="arrow-left" size={24} color="#fff" /></Pressable>
          <View style={styles.vegaAvatar}>
            <MaterialCommunityIcons name="robot-happy" size={20} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.vegaName}>Vega IA</Text>
            <Text style={styles.vegaRole}>Agrónomo experto · {loading ? "escribiendo…" : "en línea"}</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>

      {messages.length === 0 ? (
        <View style={{ padding: spacing.lg, flex: 1, backgroundColor: c.surface }}>
          <Text style={styles.welcome}>¡Hola {user?.name?.split(" ")[0]}! Soy Vega 🌿</Text>
          <Text style={styles.welcomeSub}>Tu agrónomo experto. Pregúntame sobre cultivos, fertilizantes, plagas o productos del catálogo.</Text>
          <Text style={[styles.welcomeSub, { marginTop: 16, fontWeight: "700" }]}>Sugerencias:</Text>
          {SUGGESTIONS.map((s, i) => (
            <Pressable key={i} testID={`vega-suggestion-${i}`} onPress={() => send(s)} style={styles.suggestion}>
              <MaterialCommunityIcons name="lightbulb-outline" size={16} color={c.brandPrimary} />
              <Text style={{ marginLeft: 8, color: c.onSurface }}>{s}</Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={{ padding: spacing.lg, gap: 10, backgroundColor: c.surface, flexGrow: 1 }}
          style={{ backgroundColor: c.surface }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.role === "user" ? styles.userBubble : styles.vegaBubble]} testID={`msg-${item.role}`}>
              {item.role === "vega" && item.text === "" ? (
                <ActivityIndicator color={c.brandPrimary} size="small" />
              ) : (
                <Text style={[styles.bubbleText, item.role === "user" && { color: "#fff" }]}>{item.text}</Text>
              )}
            </View>
          )}
        />
      )}

      <SafeAreaView edges={["bottom"]} style={styles.inputBar}>
        <TextInput
          testID="vega-input"
          value={input} onChangeText={setInput}
          placeholder="Pregunta a Vega…" placeholderTextColor={c.muted}
          style={styles.input} multiline
        />
        <Pressable testID="vega-send-btn" onPress={() => send()} disabled={loading || !input.trim()} style={[styles.sendBtn, (!input.trim() || loading) && { opacity: 0.4 }]}>
          <MaterialCommunityIcons name="send" size={20} color="#fff" />
        </Pressable>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { paddingBottom: 4 },
  vegaAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", marginLeft: 12, marginRight: 10 },
  vegaName: { color: "#fff", fontSize: 16, fontWeight: "800" },
  vegaRole: { color: "rgba(255,255,255,0.85)", fontSize: 11 },
  welcome: { fontSize: 22, fontWeight: "800", color: c.onSurface },
  welcomeSub: { color: c.onSurfaceTertiary, fontSize: 14, marginTop: 8, lineHeight: 20 },
  suggestion: { flexDirection: "row", alignItems: "center", backgroundColor: c.brandTertiary, padding: 12, borderRadius: 10, marginTop: 8 },
  bubble: { padding: 12, borderRadius: 14, maxWidth: "85%" },
  userBubble: { backgroundColor: c.brandPrimary, alignSelf: "flex-end", borderBottomRightRadius: 4 },
  vegaBubble: { backgroundColor: c.surfaceSecondary, alignSelf: "flex-start", borderBottomLeftRadius: 4, borderWidth: 1, borderColor: c.border },
  bubbleText: { fontSize: 15, color: c.onSurface, lineHeight: 22 },
  inputBar: { flexDirection: "row", padding: spacing.md, backgroundColor: c.surfaceSecondary, borderTopWidth: 1, borderTopColor: c.border, gap: 8, alignItems: "flex-end" },
  input: { flex: 1, backgroundColor: c.surface, borderRadius: 22, padding: 12, paddingHorizontal: 16, fontSize: 15, color: c.onSurface, maxHeight: 100, borderWidth: 1, borderColor: c.border },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
});
