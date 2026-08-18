# App-iconen & splash

Dit project draait out-of-the-box met de standaard Expo-iconen. Wil je een eigen
huisstijl?

1. Maak deze bestanden aan in deze map:
   - `icon.png` — 1024×1024 (app-icoon)
   - `splash.png` — bijv. 1284×2778 (laadscherm)
   - `adaptive-icon.png` — 1024×1024 (Android)

2. Zet de verwijzingen terug in `app.config.ts`:

   ```ts
   icon: "./assets/icon.png",
   splash: { image: "./assets/splash.png", resizeMode: "contain", backgroundColor: "#0EA5A4" },
   android: { adaptiveIcon: { foregroundImage: "./assets/adaptive-icon.png", backgroundColor: "#0EA5A4" } },
   ```

Tip: gebruik `npx @expo/image-utils` of een tool als Figma/Canva. De accentkleur
van de app is teal `#0EA5A4`.
