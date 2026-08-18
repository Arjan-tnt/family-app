// Centraal designsysteem: kleuren, spacing, radius, typografie.
// Bewust licht gehouden zodat de UI consistent oogt zonder extra libraries.

export const colors = {
  primary: "#0EA5A4", // teal
  primaryDark: "#0F766E",
  accent: "#F59E0B", // amber (punten/gamification)
  success: "#22C55E",
  danger: "#EF4444",
  bg: "#F8FAFC",
  card: "#FFFFFF",
  border: "#E2E8F0",
  text: "#0F172A",
  textMuted: "#64748B",
  textFaint: "#94A3B8",
  // vaste kleurenset voor gezinsleden-avatars
  memberPalette: [
    "#0EA5A4",
    "#6366F1",
    "#EC4899",
    "#F59E0B",
    "#10B981",
    "#F97316",
  ],
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
};

export const font = {
  h1: 28,
  h2: 22,
  h3: 18,
  body: 16,
  small: 14,
  tiny: 12,
};

export const kindMeta: Record<
  string,
  { label: string; emoji: string; color: string }
> = {
  daily: { label: "Dagelijks", emoji: "🔁", color: colors.primary },
  habit: { label: "Gewoonte", emoji: "🌱", color: colors.success },
  oneoff: { label: "Eenmalig", emoji: "📌", color: colors.accent },
};
