import { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { api } from "@/src/api/client";
import { c, spacing } from "@/src/theme";

export default function ChatsList() {
  const [list, setList] = useState<any[]>([]);
  useEffect(() => { api.get("/chats").then((r) => setList(r.data)); }, []);
  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <SafeAreaView edges={["top"]} style={styles.header}>
        <Pressable onPress={() => router.back()}><MaterialCommunityIcons name="arrow-left" size={24} color={c.onSurface} /></Pressable>
        <Text style={styles.title}>Chats</Text>
        <View style={{ width: 24 }} />
      </SafeAreaView>
      <FlatList
        data={list}
        keyExtractor={(c) => c.id}
        ListEmptyComponent={<Text style={{ textAlign: "center", color: c.muted, padding: 40 }}>No tienes chats todavía.</Text>}
        contentContainerStyle={{ padding: spacing.lg, gap: 10 }}
        renderItem={({ item }) => (
          <Pressable testID={`chat-row-${item.id}`} onPress={() => router.push(`/chat/${item.id}` as any)} style={styles.row}>
            <View style={styles.avatar}><MaterialCommunityIcons name="account" size={24} color={c.brandPrimary} /></View>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={{ fontWeight: "700" }}>{item.other_name}</Text>
              <Text style={{ color: c.muted, fontSize: 12 }} numberOfLines={1}>{item.last_message || "—"}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={c.muted} />
          </Pressable>
        )}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  header: { flexDirection: "row", padding: spacing.lg, alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontSize: 18, fontWeight: "800", color: c.onSurface },
  row: { flexDirection: "row", alignItems: "center", padding: 12, backgroundColor: c.surfaceSecondary, borderRadius: 12, borderWidth: 1, borderColor: c.border },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" },
});
