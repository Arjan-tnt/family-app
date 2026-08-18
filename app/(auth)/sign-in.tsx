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

import { Button } from "@/components/ui";
import { colors, font, radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

export default function SignInScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(null);
    setLoading(true);
    try {
      if (mode === "up") {
        if (!name.trim()) throw new Error("Vul je naam in.");
        await signUp(email.trim(), password, name.trim());
      } else {
        await signIn(email.trim(), password);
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
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.hero}>
            <Text style={styles.logo}>🏡</Text>
            <Text style={styles.appName}>Gezinstaken</Text>
            <Text style={styles.tagline}>
              Samen taken doen, gewoontes bouwen en punten scoren.
            </Text>
          </View>

          <View style={styles.form}>
            {mode === "up" ? (
              <TextInput
                style={styles.input}
                placeholder="Je naam"
                placeholderTextColor={colors.textFaint}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            ) : null}
            <TextInput
              style={styles.input}
              placeholder="E-mailadres"
              placeholderTextColor={colors.textFaint}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
            />
            <TextInput
              style={styles.input}
              placeholder="Wachtwoord"
              placeholderTextColor={colors.textFaint}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Button
              title={mode === "in" ? "Inloggen" : "Account aanmaken"}
              onPress={submit}
              loading={loading}
            />

            <Button
              title={
                mode === "in"
                  ? "Nog geen account? Registreer"
                  : "Al een account? Inloggen"
              }
              variant="ghost"
              onPress={() => {
                setError(null);
                setMode(mode === "in" ? "up" : "in");
              }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, justifyContent: "center", padding: spacing.xl, gap: spacing.xxl },
  hero: { alignItems: "center", gap: spacing.sm },
  logo: { fontSize: 64 },
  appName: { fontSize: font.h1, fontWeight: "900", color: colors.text },
  tagline: {
    fontSize: font.body,
    color: colors.textMuted,
    textAlign: "center",
    paddingHorizontal: spacing.lg,
  },
  form: { gap: spacing.md },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: font.body,
    color: colors.text,
  },
  error: { color: colors.danger, fontSize: font.small, textAlign: "center" },
});
