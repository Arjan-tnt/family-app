// Spraak: voorlezen (speechSynthesis) en luisteren (SpeechRecognition).

let stemmen = [];
function laadStemmen() {
  stemmen = window.speechSynthesis ? speechSynthesis.getVoices() : [];
}
if (window.speechSynthesis) {
  laadStemmen();
  speechSynthesis.addEventListener?.("voiceschanged", laadStemmen);
}

// Novelty-/robotstemmen (vooral op iPhone/iPad en Mac) die we nooit kiezen.
const ROBOT = /eloquence|jacques|grandma|grandpa|grand-m|grand-p|rocko|shelley|flo\b|reed|sandy|eddy|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|novelty/i;
// Bekende natuurlijke stemmen per taal (Apple, Google, Microsoft).
const GOED = {
  fr: /audrey|am[ée]lie|thomas|aur[ée]lie|marie|daniel|denise|henri|eloise|vivienne|google/i,
  nl: /xander|ellen|claire|fenna|colette|maarten|google/i,
};

function score(v, lang) {
  const vl = v.lang.replace("_", "-");
  let p = 0;
  if (vl === lang) p += 10;
  if (/premium/i.test(v.name)) p += 40;
  if (/enhanced|verbeterd|am[ée]lior[ée]e|neural|natural|online/i.test(v.name)) p += 30;
  if (GOED[lang.slice(0, 2)]?.test(v.name)) p += 15;
  if (v.localService === false) p += 5; // cloudstemmen (Chrome/Edge) klinken vaak beter
  return p;
}

let gekozen = {}; // lang-prefix -> voiceURI (door de speler gekozen)
export function zetStem(lang, uri) {
  gekozen[lang.slice(0, 2)] = uri || null;
}

/** Bruikbare stemmen voor een taal, beste eerst. */
export function stemmenVoor(lang) {
  const pre = lang.slice(0, 2);
  return stemmen
    .filter((v) => v.lang.replace("_", "-").startsWith(pre) && !ROBOT.test(v.name))
    .sort((a, b) => score(b, lang) - score(a, lang));
}

function kiesStem(lang) {
  const lijst = stemmenVoor(lang);
  const uri = gekozen[lang.slice(0, 2)];
  return (uri && lijst.find((v) => v.voiceURI === uri)) || lijst[0] || null;
}

export function opStemmen(fn) {
  if (!window.speechSynthesis?.addEventListener) return () => {};
  speechSynthesis.addEventListener("voiceschanged", fn);
  return () => speechSynthesis.removeEventListener("voiceschanged", fn);
}

export const kanSpreken = !!window.speechSynthesis;

export function spreek(tekst, lang, rate = 0.9) {
  return new Promise((resolve) => {
    if (!kanSpreken || !tekst) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(tekst);
    u.lang = lang;
    u.rate = rate;
    const stem = kiesStem(lang);
    if (stem) u.voice = stem;
    let klaar = false;
    const einde = () => { if (!klaar) { klaar = true; resolve(); } };
    u.onend = einde;
    u.onerror = einde;
    // vangnet: sommige browsers sturen geen onend
    setTimeout(einde, 1500 + tekst.length * 150);
    speechSynthesis.speak(u);
  });
}

export function stopSpreken() {
  if (kanSpreken) speechSynthesis.cancel();
}

const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
const ua = navigator.userAgent;
// iPad meldt zich soms als Mac; touch verraadt het.
export const isIOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
// Chrome, Firefox en Edge op iOS hebben wel de functie, maar die doet niets.
const iosAndereBrowser = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
export const kanLuisteren = !!Rec && !iosAndereBrowser;
export const waaromNietLuisteren = iosAndereBrowser
  ? "Op iPad en iPhone werkt spreken alleen in Safari. Open de site in Safari, of typ je antwoord."
  : "Spreken werkt niet in deze browser. Probeer Safari of Chrome. Typen kan altijd.";

let actief = null;

/** Luister één keer. Geeft een lijst met mogelijke zinnen terug (kan leeg zijn). */
export function luister(lang, maxMs = 8000) {
  stopLuisteren();
  return new Promise((resolve, reject) => {
    if (!kanLuisteren) return reject(new Error(waaromNietLuisteren));
    const rec = new Rec();
    actief = rec;
    rec.lang = lang;
    rec.interimResults = false;
    rec.continuous = false;
    rec.maxAlternatives = 5;
    let resultaat = [];
    let fout = null;
    let klaar = false;
    let gestart = false;

    const afronden = () => {
      if (klaar) return;
      klaar = true;
      clearTimeout(stopTimer);
      clearTimeout(startWacht);
      clearTimeout(vangnet);
      if (actief === rec) actief = null;
      fout ? reject(fout) : resolve(resultaat);
    };
    // Begint de microfoon niet binnen 4 seconden, dan werkt het hier niet.
    const startWacht = setTimeout(() => {
      if (gestart) return;
      fout = new Error("De microfoon start niet. Controleer of de site de microfoon mag gebruiken" +
        (isIOS ? " en of Dicteren aan staat (Instellingen > Algemeen > Toetsenbord)." : "."));
      try { rec.abort(); } catch {}
      afronden();
    }, 4000);
    const stopTimer = setTimeout(() => { try { rec.stop(); } catch {} }, maxMs);
    // Laatste vangnet: nooit langer dan maxMs + 3 s blijven hangen.
    const vangnet = setTimeout(() => { try { rec.abort(); } catch {} afronden(); }, maxMs + 3000);

    rec.onstart = () => { gestart = true; };
    rec.onaudiostart = () => { gestart = true; };
    rec.onresult = (e) => {
      const r = e.results[e.results.length - 1];
      resultaat = Array.from(r).map((a) => a.transcript);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed")
        fout = new Error("Geen toegang tot de microfoon. Sta de microfoon toe voor deze site" +
          (isIOS ? " en zet Dicteren aan (Instellingen > Algemeen > Toetsenbord)." : "."));
      else if (e.error !== "no-speech" && e.error !== "aborted") fout = new Error("Luisteren lukte niet (" + e.error + ").");
    };
    rec.onend = afronden;
    try {
      rec.start();
    } catch (err) {
      fout = err;
      afronden();
    }
  });
}

export function stopLuisteren() {
  if (actief) {
    try { actief.abort(); } catch {}
    actief = null;
  }
}
