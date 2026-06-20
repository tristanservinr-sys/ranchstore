import { useState, useEffect, useRef } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, FlatList, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/src/context/AuthContext";
import { api, API_BASE } from "@/src/api/client";
import { c, spacing } from "@/src/theme";

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [msgs, setMsgs] = useState<any[]>([]);
  const [text, setText] = useState("");
  const wsRef = useRef<WebSocket | null>(null);
  const listRef = useRef<FlatList>(null);

  const load = async () => {
    const r = await api.get(`/chats/${id}/messages`);
    setMsgs(r.data);
  };

  useEffect(() => {
    load();
    const wsUrl = API_BASE.replace(/^http/, "ws") + `/ws/chat/${id}`;
    try {
      const ws = new WebSocket(wsUrl);
      ws.onmessage = (ev) => {
        try {
          const m = JSON.parse(ev.data);
          setMsgs((prev) => prev.find((x) => x.id === m.id) ? prev : [...prev, m]);
        } catch {}
      };
      wsRef.current = ws;
    } catch (e) {}
    return () => wsRef.current?.close();
  }, [id]);

  const send = async () => {
    if (!text.trim()) return;
    const t = text;
    setText("");
    await api.post(`/chats/${id}/messages`, { text: t });
    load();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.surface }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <SafeAreaView edges={["top"]} style={styles.header}>
        <Pressable testID="chat-back" onPress={() => router.back()}><MaterialCommunityIcons name="arrow-left" size={24} color={c.onSurface} /></Pressable>
        <Text style={styles.title}>Chat</Text>
        <View style={{ width: 24 }} />
      </SafeAreaView>
      <FlatList
        ref={listRef}
        data={msgs}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: spacing.lg, gap: 8 }}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item }) => {
          const mine = item.sender_id === user?.id;
          return (
            <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              <Text style={[styles.txt, mine && { color: "#fff" }]}>{item.text}</Text>
            </View>
          );
        }}
      />
      <SafeAreaView edges={["bottom"]} style={styles.inputBar}>
        <TextInput testID="chat-input" value={text} onChangeText={setText} placeholder="Escribe…" placeholderTextColor={c.muted} style={styles.input} multiline />
        <Pressable testID="chat-send-btn" onPress={send} style={styles.sendBtn}><MaterialCommunityIcons name="send" size={20} color="#fff" /></Pressable>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", padding: spacing.lg, justifyContent: "space-between", alignItems: "center", backgroundColor: c.surfaceSecondary, borderBottomWidth: 1, borderBottomColor: c.border },
  title: { fontWeight: "800", fontSize: 16, color: c.onSurface },
  bubble: { padding: 12, borderRadius: 12, maxWidth: "80%" },
  mine: { backgroundColor: c.brandPrimary, alignSelf: "flex-end" },
  theirs: { backgroundColor: c.surfaceSecondary, alignSelf: "flex-start", borderWidth: 1, borderColor: c.border },
  txt: { fontSize: 14, color: c.onSurface },
  inputBar: { flexDirection: "row", padding: 10, backgroundColor: c.surfaceSecondary, borderTopWidth: 1, borderTopColor: c.border, gap: 8 },
  input: { flex: 1, backgroundColor: c.surface, borderRadius: 22, padding: 10, paddingHorizontal: 14, color: c.onSurface, borderWidth: 1, borderColor: c.border },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
});
