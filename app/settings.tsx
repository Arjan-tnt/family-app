import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { Button, Card } from "@/components/ui";
import { useMembers } from "@/hooks/useMembers";
import { colors, font, radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

const EMOJI_CHOICES = ["🙂", "😎", "🦊", "🐻", "🐱", "🐶", "🦄", "🐼", "🦁", "🐧", "👦", "👧", "👨", "👩"];

export default function SettingsModal() {
  const router = useRouter();
  const { profile, household, updateProfile, signOut } = useAuth();
  const { members } = useMembers(household?.id);

  const [name, setName] = useState(profile?.display_name ?? "");
  const [emoji, setEmoji] = useState(profile?.avatar_emoji ?? "🙂");
  const [color, setColor] = useState(profile?.color ?? colors.primary);
  const [saving, setSaving] = useState(false);

  const saveProfile = async () => {
    setSaving(true);
    try {
      await updateProfile({ display_name: name.trim(), avatar_emoji: emoji, color });
      Alert.alert("Opgeslagen", "Je profiel is bijgewerkt.");
    } catch {
      Alert.alert("Oeps", "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  };

  const shareCode = async () => {
    if (!household) return;
    await Share.share({
      message: `Sluit je aan bij "${household.name}" in de Gezinstaken-app met code: ${household.invite_code}`,
    });
  };

  const confirmSignOut = () => {
    Alert.alert("Uitloggen", "Weet je het zeker?", [
      { text: "Annuleren", style: "cancel" },
      { text: "Uitloggen", style: "destructive", onPress: signOut },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={styles.close}>Sluiten</Text>
        </Pressable>
        <Text style={styles.topTitle}>Instellingen</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Profiel */}
        <Text style={styles.sectionTitle}>Jouw profiel</Text>
        <Card style={{ gap: spacing.md }}>
          <View style={styles.previewRow}>
            <Avatar emoji={emoji} color={color} size={56} ring />
            <View style={{ flex: 1 }}>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Je naam"
                placeholderTextColor={colors.textFaint}
              />
            </View>
          </View>

          <Text style={styles.label}>Avatar</Text>
          <View style={styles.emojiWrap}>
            {EMOJI_CHOICES.map((e) => (
              <Pressable
                key={e}
                onPress={() => setEmoji(e)}
                style={[
                  styles.emojiChip,
                  emoji === e && { borderColor: color, backgroundColor: `${color}18` },
                ]}
              >
                <Text style={{ fontSize: 24 }}>{e}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Kleur</Text>
          <View style={styles.colorWrap}>
            {colors.memberPalette.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                style={[
                  styles.colorDot,
                  { backgroundColor: c, borderWidth: color === c ? 3 : 0 },
                ]}
              />
            ))}
          </View>

          <Button title="Profiel opslaan" onPress={saveProfile} loading={saving} />
        </Card>

        {/* Gezin */}
        <Text style={styles.sectionTitle}>{household?.name}</Text>
        <Card style={{ gap: spacing.md }}>
          <View>
            <Text style={styles.label}>Uitnodigingscode</Text>
            <View style={styles.codeRow}>
              <Text style={styles.code}>{household?.invite_code}</Text>
              <Button title="Delen" variant="secondary" onPress={shareCode} />
            </View>
            <Text style={styles.hint}>
              Deel deze code zodat je gezinsleden zich kunnen aansluiten.
            </Text>
          </View>

          <View style={styles.divider} />

          <Text style={styles.label}>Gezinsleden ({members.length})</Text>
          {members.map((m) => (
            <View key={m.id} style={styles.memberRow}>
              <Avatar emoji={m.avatar_emoji} color={m.color} size={36} />
              <Text style={styles.memberName}>{m.display_name}</Text>
              {m.is_admin ? <Text style={styles.adminTag}>beheerder</Text> : null}
              {m.id === profile?.id ? <Text style={styles.meTag}>jij</Text> : null}
            </View>
          ))}
        </Card>

        <Button title="Uitloggen" variant="danger" onPress={confirmSignOut} />
        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  close: { color: colors.textMuted, fontSize: font.body, width: 60 },
  topTitle: { fontSize: font.h3, fontWeight: "800", color: colors.text },
  content: { padding: spacing.lg, gap: spacing.md },
  sectionTitle: { fontSize: font.h3, fontWeight: "800", color: colors.text, marginTop: spacing.sm },
  previewRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  label: { fontSize: font.small, fontWeight: "700", color: colors.text },
  hint: { fontSize: font.tiny, color: colors.textMuted, marginTop: 4 },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: font.body,
    color: colors.text,
  },
  emojiWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  emojiChip: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  colorWrap: { flexDirection: "row", gap: spacing.md },
  colorDot: { width: 36, height: 36, borderRadius: 18, borderColor: colors.text },
  codeRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: 4 },
  code: {
    fontSize: font.h2,
    fontWeight: "900",
    letterSpacing: 4,
    color: colors.primary,
    flex: 1,
  },
  divider: { height: 1, backgroundColor: colors.border },
  memberRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  memberName: { fontSize: font.body, fontWeight: "600", color: colors.text, flex: 1 },
  adminTag: {
    fontSize: font.tiny,
    color: colors.accent,
    fontWeight: "700",
  },
  meTag: {
    fontSize: font.tiny,
    color: colors.primary,
    fontWeight: "700",
    marginLeft: spacing.sm,
  },
});
