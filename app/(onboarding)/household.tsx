import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button, Card } from "@/components/ui";
import { colors, font, radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

export default function HouseholdOnboarding() {
  const { profile, createHousehold, joinHousehold, signOut } = useAuth();
  const [tab, setTab] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = async () => {
    setError(null);
    setLoading(true);
    try {
      if (tab === "create") {
        if (!name.trim()) throw new Error("Geef je gezin een naam.");
        await createHousehold(name.trim());
      } else {
        if (!code.trim()) throw new Error("Vul een uitnodigingscode in.");
        await joinHousehold(code.trim());
      }
    } catch (e: any) {
      setError(e.message ?? "Er ging iets mis.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.emoji}>👋</Text>
            <Text style={styles.title}>Hoi {profile?.display_name}!</Text>
            <Text style={styles.subtitle}>
              Start een nieuw gezin of sluit je aan bij een bestaand gezin.
            </Text>
          </View>

          <View style={styles.tabs}>
            <Button
              title="Gezin starten"
              variant={tab === "create" ? "primary" : "secondary"}
              onPress={() => setTab("create")}
            />
            <Button
              title="Aansluiten"
              variant={tab === "join" ? "primary" : "secondary"}
              onPress={() => setTab("join")}
            />
          </View>

          <Card style={{ gap: spacing.md }}>
            {tab === "create" ? (
              <>
                <Text style={styles.label}>Naam van het gezin</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Bijv. Familie Van Limborgh"
                  placeholderTextColor={colors.textFaint}
                  value={name}
                  onChangeText={setName}
                />
                <Text style={styles.hint}>
                  Je wordt beheerder en krijgt een uitnodigingscode om de rest van
                  je gezin toe te voegen.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.label}>Uitnodigingscode</Text>
                <TextInput
                  style={[styles.input, { letterSpacing: 4, fontWeight: "800" }]}
                  placeholder="ABC123"
                  placeholderTextColor={colors.textFaint}
                  value={code}
                  onChangeText={(t) => setCode(t.toUpperCase())}
                  autoCapitalize="characters"
                />
                <Text style={styles.hint}>
                  Vraag de beheerder van je gezin om de 6-tekens code (te vinden
                  onder Instellingen).
                </Text>
              </>
            )}

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Button
              title={tab === "create" ? "Gezin aanmaken" : "Aansluiten bij gezin"}
              onPress={go}
              loading={loading}
            />
          </Card>

          <Button title="Uitloggen" variant="ghost" onPress={signOut} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, justifyContent: "center", padding: spacing.xl, gap: spacing.lg },
  header: { alignItems: "center", gap: spacing.sm },
  emoji: { fontSize: 56 },
  title: { fontSize: font.h1, fontWeight: "900", color: colors.text },
  subtitle: { fontSize: font.body, color: colors.textMuted, textAlign: "center" },
  tabs: { flexDirection: "row", gap: spacing.md },
  label: { fontSize: font.small, fontWeight: "700", color: colors.text },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: font.body,
    color: colors.text,
  },
  hint: { fontSize: font.tiny, color: colors.textMuted },
  error: { color: colors.danger, fontSize: font.small },
});
