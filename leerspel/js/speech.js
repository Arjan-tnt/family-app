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

/**
 * Luister naar één antwoord. Geeft een lijst met mogelijke zinnen terug (kan leeg zijn).
 * Safari op iPad/iPhone stopt de herkenning vaak al na een tel stilte. Daarom
 * luisteren we doorlopend, stoppen we zelf na een korte stilte nadat er iets
 * gezegd is, en starten we opnieuw als de browser te vroeg stopt.
 */
export function luister(lang, maxMs = 10000, stilteMs = 1300) {
  stopLuisteren();
  return new Promise((resolve, reject) => {
    if (!kanLuisteren) return reject(new Error(waaromNietLuisteren));
    const t0 = Date.now();
    let resultaat = [];   // definitieve alternatieven
    let tussen = "";      // voorlopige tekst
    let fout = null;
    let klaar = false;
    let gestart = false;
    let geluid = false;   // kwam er ooit audio binnen?
    let pogingen = 0;
    let rec = null;
    let stilteTimer = null;

    const afronden = () => {
      if (klaar) return;
      klaar = true;
      clearTimeout(stilteTimer);
      clearTimeout(startWacht);
      clearTimeout(maxTimer);
      try { rec && rec.abort(); } catch {}
      if (actief && actief.rec === rec) actief = null;
      if (!resultaat.length && tussen) resultaat = [tussen];
      if (!resultaat.length && !fout && !geluid && Date.now() - t0 < maxMs - 500) {
        fout = new Error(isIOS
          ? "De iPad geeft geen geluid door aan het spel. Zet Dicteren aan: Instellingen > Algemeen > Toetsenbord > Dicteren. Gebruik je Schermtijd? Zet dan ook Siri en Dicteren aan bij Schermtijd > Beperkingen > Toegestane apps."
          : "Er komt geen geluid binnen. Controleer of de microfoon aan staat en de site hem mag gebruiken.");
      }
      fout && !resultaat.length ? reject(fout) : resolve(resultaat);
    };

    const startWacht = setTimeout(() => {
      if (gestart || klaar) return;
      fout = new Error("De microfoon start niet. Controleer of de site de microfoon mag gebruiken" +
        (isIOS ? " en of Dicteren aan staat (Instellingen > Algemeen > Toetsenbord)." : "."));
      afronden();
    }, 4000);
    const maxTimer = setTimeout(afronden, maxMs);

    function begin() {
      rec = new Rec();
      actief = { rec, afronden };
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 5;
      rec.onstart = () => { gestart = true; };
      rec.onaudiostart = () => { gestart = true; geluid = true; };
      rec.onsoundstart = () => { geluid = true; };
      rec.onspeechstart = () => { geluid = true; };
      rec.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) {
            resultaat = Array.from(r).map((x) => x.transcript.trim()).filter(Boolean);
            if (resultaat.length) return afronden();
          } else {
            tussen = r[0].transcript.trim();
          }
        }
        // iets gehoord maar nog niet definitief: stop na korte stilte
        clearTimeout(stilteTimer);
        stilteTimer = setTimeout(afronden, stilteMs);
      };
      rec.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          fout = new Error("Geen toegang tot de microfoon. Sta de microfoon toe voor deze site" +
            (isIOS ? " en zet Dicteren aan (Instellingen > Algemeen > Toetsenbord)." : "."));
          afronden();
        } else if (e.error !== "no-speech" && e.error !== "aborted") {
          fout = new Error("Luisteren lukte niet (" + e.error + ").");
        }
      };
      rec.onend = () => {
        if (klaar) return;
        if (resultaat.length || tussen || fout) return afronden();
        // Te vroeg gestopt zonder iets te horen: opnieuw beginnen zolang er tijd is.
        if (Date.now() - t0 < maxMs - 800 && pogingen < 6) {
          pogingen++;
          setTimeout(() => { if (!klaar) { try { begin(); } catch (err) { fout = err; afronden(); } } }, 150);
        } else afronden();
      };
      rec.start();
    }

    // Direct starten: Safari wil dat de microfoon start binnen de tik.
    try { begin(); } catch (err) { fout = err; afronden(); }
  });
}

export function stopLuisteren() {
  if (actief) {
    const a = actief;
    actief = null;
    try { a.rec.abort(); } catch {}
    a.afronden?.();
  }
}
