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
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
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

/** Stop voorlezen, alleen als er echt iets wordt voorgelezen. Geeft true als er gestopt is. */
export function stopSpreken() {
  if (kanSpreken && (speechSynthesis.speaking || speechSynthesis.pending)) {
    speechSynthesis.cancel();
    return true;
  }
  return false;
}

const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
const ua = navigator.userAgent;
// iPad meldt zich soms als Mac; touch verraadt het.
export const isIOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
// Chrome, Firefox en Edge op iOS hebben wel de functie, maar die doet niets.
const iosAndereBrowser = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
export const kanLuisteren = !!Rec && !iosAndereBrowser;
// Safari (Mac, iPad, iPhone): breekt niet-doorlopend luisteren direct af.
const isSafari = /safari/i.test(ua) && !/chrome|chromium|crios|fxios|edg|android/i.test(ua);
export const waaromNietLuisteren = iosAndereBrowser
  ? "Op iPad en iPhone werkt spreken alleen in Safari. Open de site in Safari, of typ je antwoord."
  : "Spreken werkt niet in deze browser. Probeer Safari of Chrome. Typen kan altijd.";

let actief = null;

// Foutzoeken: open de site met ?debug om dit logboek op het scherm te zien.
export const debug = /[?&]debug/.test(location.search);
export function log(...m) {
  if (!debug) return;
  const el = document.getElementById("debuglog");
  const t = new Date().toLocaleTimeString("nl-NL");
  const regel = t + " " + m.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ");
  console.log(regel);
  if (el) { el.textContent = (regel + "\n" + el.textContent).slice(0, 4000); }
}

/**
 * Luister naar één antwoord. Geeft een lijst met mogelijke zinnen terug (kan leeg zijn).
 * Safari op iPad/iPhone stopt soms al na een tel stilte; dan starten we opnieuw.
 * Er zijn altijd harde tijdslimieten, zodat het spel nooit blijft hangen.
 */
export function luister(lang, maxMs = 10000) {
  stopLuisteren();
  return new Promise((resolve, reject) => {
    if (!kanLuisteren) return reject(new Error(waaromNietLuisteren));
    const t0 = Date.now();
    let resultaat = [];
    let tussen = "";
    let fout = null;
    let klaar = false;
    let gestart = false;
    let geluid = false;
    let pogingen = 0;
    let rec = null;
    let stilteTimer = null;
    let stopTimer = null;
    let afgebroken = false; // Safari brak af ("aborted")
    let gestopt = false;    // wij vroegen om te stoppen

    const afronden = (reden) => {
      if (klaar) return;
      klaar = true;
      log("afronden", reden || "", { resultaat, tussen, geluid, fout: fout?.message });
      [stilteTimer, stopTimer, startWacht, maxTimer, noodrem].forEach(clearTimeout);
      const r = rec;
      if (actief && actief.rec === r) actief = null;
      setTimeout(() => { try { r && r.abort(); } catch {} }, 0);
      if (!resultaat.length && tussen) resultaat = [tussen];
      if (!resultaat.length && !fout && !geluid && Date.now() - t0 < maxMs - 500) {
        fout = new Error(isIOS
          ? "De iPad geeft geen geluid door aan het spel. Zet Dicteren aan: Instellingen > Algemeen > Toetsenbord > Dicteren. Gebruik je Schermtijd? Zet dan ook Siri en Dicteren aan bij Schermtijd > Beperkingen > Toegestane apps."
          : "Er komt geen geluid binnen. Controleer of de microfoon aan staat en de site hem mag gebruiken.");
      }
      fout && !resultaat.length ? reject(fout) : resolve(resultaat);
    };

    // Netjes stoppen (dan levert de browser nog het eindresultaat), met vangnet.
    const zachtStoppen = (reden) => {
      if (klaar) return;
      if (gestopt) return;
      gestopt = true;
      log("stop()", reden);
      try { rec && rec.stop(); } catch {}
      clearTimeout(stopTimer);
      stopTimer = setTimeout(() => afronden(reden + " (geen onend)"), 2500);
    };

    const startWacht = setTimeout(() => {
      if (gestart || klaar) return;
      fout = new Error("De microfoon start niet. Controleer of de site de microfoon mag gebruiken" +
        (isIOS ? " en of Dicteren aan staat (Instellingen > Algemeen > Toetsenbord)." : "."));
      afronden("start niet");
    }, 4000);
    const maxTimer = setTimeout(() => zachtStoppen("max tijd"), maxMs);
    const noodrem = setTimeout(() => afronden("noodrem"), maxMs + 3000);

    function begin() {
      rec = new Rec();
      actief = { rec, afronden, klaarMetPraten: () => zachtStoppen("tik") };
      rec.lang = lang;
      rec.continuous = isSafari;
      rec.interimResults = true;
      rec.maxAlternatives = 5;
      rec.onstart = () => { gestart = true; log("onstart", pogingen); };
      rec.onaudiostart = () => { gestart = true; geluid = true; log("onaudiostart"); };
      rec.onsoundstart = () => { geluid = true; };
      rec.onspeechstart = () => { geluid = true; log("onspeechstart"); };
      rec.onspeechend = () => { log("onspeechend"); setTimeout(() => zachtStoppen("speechend"), 400); };
      rec.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          const alt = Array.from(r).map((x) => (x.transcript || "").trim()).filter(Boolean);
          log("onresult", r.isFinal ? "final" : "tussen", alt);
          if (r.isFinal && alt.length) { resultaat = alt; return afronden("final"); }
          if (alt.length) tussen = alt[0];
        }
        clearTimeout(stilteTimer);
        stilteTimer = setTimeout(() => zachtStoppen("stilte"), 1200);
      };
      rec.onerror = (e) => {
        log("onerror", e.error);
        if (e.error === "aborted") afgebroken = true;
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          fout = new Error("Geen toegang tot de microfoon. Sta de microfoon toe voor deze site" +
            (isIOS ? " en zet Dicteren aan (Instellingen > Algemeen > Toetsenbord)." : "."));
          afronden("geen toegang");
        } else if (e.error !== "no-speech" && e.error !== "aborted") {
          fout = new Error("Luisteren lukte niet (" + e.error + ").");
        }
      };
      rec.onend = () => {
        log("onend");
        if (klaar) return;
        if (resultaat.length || tussen || fout || gestopt) return afronden("onend");
        // Safari brak af: één keer opnieuw proberen, met wat rust ertussen.
        // Anders (te vroeg gestopt zonder iets): opnieuw zolang er tijd is.
        const max = afgebroken ? 1 : 4;
        if (Date.now() - t0 < maxMs - 1500 && pogingen < max) {
          pogingen++;
          const wacht = afgebroken ? 600 : 250;
          afgebroken = false;
          setTimeout(() => { if (!klaar) { try { begin(); } catch (err) { fout = err; afronden("herstart mislukt"); } } }, wacht);
        } else {
          if (geluid) fout = fout || new Error("Safari stopte de microfoon voordat ik je hoorde. Tik nog een keer op de microfoon en begin meteen te praten.");
          afronden("onend leeg");
        }
      };
      rec.start();
      log("start()", lang, { doorlopend: rec.continuous }, { spreekt: kanSpreken && speechSynthesis.speaking, pending: kanSpreken && speechSynthesis.pending });
    }

    try { begin(); } catch (err) { fout = err; afronden("start fout"); }
  });
}

/** De speler is klaar met praten: netjes stoppen zodat Safari het antwoord nog doorgeeft. */
export function klaarMetPraten() {
  if (actief?.klaarMetPraten) { actief.klaarMetPraten(); return true; }
  return false;
}

export function stopLuisteren() {
  if (actief) {
    const a = actief;
    actief = null;
    try { a.rec.abort(); } catch {}
    a.afronden?.();
  }
}
