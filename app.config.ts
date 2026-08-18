import { ExpoConfig, ConfigContext } from "expo/config";

/**
 * Expo app-configuratie.
 *
 * Publieke Supabase-waarden komen uit .env (EXPO_PUBLIC_*) zodat ze in de
 * client-bundle terechtkomen. De EAS project-id vul je in nadat je
 * `eas init` hebt gedraaid.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Gezinstaken",
  slug: "family-app",
  scheme: "gezinstaken",
  version: "1.0.0",
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  backgroundColor: "#F8FAFC",
  // Tip: voeg later eigen iconen toe (zie assets/README.md) en zet hier
  // `icon`, `splash` en `android.adaptiveIcon` terug.
  assetBundlePatterns: ["**/*"],
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.familyapp.gezinstaken",
    infoPlist: {
      // Push-notificaties draaien op de productie APNs-omgeving in EAS builds.
      UIBackgroundModes: ["remote-notification"],
    },
  },
  android: {
    package: "com.familyapp.gezinstaken",
  },
  plugins: [
    "expo-router",
    [
      "expo-notifications",
      {
        color: "#0EA5A4",
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: {},
    eas: {
      // Vul in met de waarde uit `eas init` (of laat weg voor lokaal draaien).
      projectId: process.env.EAS_PROJECT_ID ?? undefined,
    },
  },
});
