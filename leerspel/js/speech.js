// Spraak: voorlezen (speechSynthesis) en luisteren (SpeechRecognition).

let stemmen = [];
function laadStemmen() {
  stemmen = window.speechSynthesis ? speechSynthesis.getVoices() : [];
}
if (window.speechSynthesis) {
  laadStemmen();
  speechSynthesis.addEventListener?.("voiceschanged", laadStemmen);
}

function kiesStem(lang) {
  const pre = lang.slice(0, 2);
  const kandidaten = stemmen.filter((v) => v.lang.replace("_", "-").startsWith(pre));
  return (
    kandidaten.find((v) => v.lang.replace("_", "-") === lang && /premium|enhanced|google/i.test(v.name)) ||
    kandidaten.find((v) => v.lang.replace("_", "-") === lang) ||
    kandidaten[0] ||
    null
  );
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
