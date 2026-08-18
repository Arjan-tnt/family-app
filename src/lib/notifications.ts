import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";

// Toon notificaties ook als de app op de voorgrond staat.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Vraagt toestemming, haalt het Expo push-token op en slaat het op in Supabase
 * gekoppeld aan het profiel + huishouden. Retourneert het token of null.
 */
export async function registerForPushNotifications(
  profileId: string,
  householdId: string,
): Promise<string | null> {
  if (!Device.isDevice) {
    // Push werkt niet op een simulator/emulator.
    return null;
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  let status = existing;
  if (status !== "granted") {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }
  if (status !== "granted") {
    return null;
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Gezinstaken",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#0EA5A4",
    });
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  const tokenResponse = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined,
  );
  const token = tokenResponse.data;

  await supabase.from("push_tokens").upsert(
    {
      token,
      profile_id: profileId,
      household_id: householdId,
      platform: Platform.OS,
    },
    { onConflict: "token" },
  );

  return token;
}
