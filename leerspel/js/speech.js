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
export const kanLuisteren = !!Rec;

let actief = null;

/** Luister één keer. Geeft een lijst met mogelijke zinnen terug (kan leeg zijn). */
export function luister(lang, maxMs = 8000) {
  stopLuisteren();
  return new Promise((resolve, reject) => {
    if (!Rec) return reject(new Error("Spraakherkenning wordt niet ondersteund in deze browser."));
    const rec = new Rec();
    actief = rec;
    rec.lang = lang;
    rec.interimResults = false;
    rec.continuous = false;
    rec.maxAlternatives = 5;
    let resultaat = [];
    let fout = null;
    const timer = setTimeout(() => rec.stop(), maxMs);
    rec.onresult = (e) => {
      const r = e.results[e.results.length - 1];
      resultaat = Array.from(r).map((a) => a.transcript);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed")
        fout = new Error("Geen toegang tot de microfoon. Sta de microfoon toe in je browser.");
      else if (e.error !== "no-speech" && e.error !== "aborted") fout = new Error("Luisteren lukte niet (" + e.error + ").");
    };
    rec.onend = () => {
      clearTimeout(timer);
      if (actief === rec) actief = null;
      fout ? reject(fout) : resolve(resultaat);
    };
    try {
      rec.start();
    } catch (err) {
      clearTimeout(timer);
      reject(err);
    }
  });
}

export function stopLuisteren() {
  if (actief) {
    try { actief.abort(); } catch {}
    actief = null;
  }
}
