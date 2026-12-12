import { VAKKEN } from "./vakken/index.js";
import * as store from "./store.js";
import { beoordeel } from "./check.js";
import { spreek, stopSpreken, luister, stopLuisteren, kanLuisteren, waaromNietLuisteren, isIOS, stemmenVoor, zetStem, opStemmen, debug, log, klaarMetPraten } from "./speech.js";
import { tekenTrend, trendTabel } from "./grafiek.js";
import { BLOK_MINUTEN, PAUZE_MINUTEN, DAGDOEL_PER_VAK, INACTIEF_NA_SEC, PAUZE_MUZIEK } from "./config.js";

const app = document.getElementById("app");
const $ = (id) => document.getElementById(id);
const BLOK = BLOK_MINUTEN * 60;
const PAUZE = PAUZE_MINUTEN * 60 * 1000;
const ACCENTEN = { fr: ["é", "è", "ê", "à", "â", "ç", "ë", "î", "ï", "ô", "û", "ù", "œ"] };

let schermOpruimen = () => {};

function toon(tplId) {
  schermOpruimen();
  schermOpruimen = () => {};
  stopSpreken();
  stopLuisteren();
  app.replaceChildren($(tplId).content.cloneNode(true));
  window.scrollTo(0, 0);
}

function mmss(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------------- Start ----------------
function laadStemKeuzes() {
  for (const vak of VAKKEN) for (const t of vak.talen) zetStem(t.code, store.voorkeur("stem." + t.code.slice(0, 2), ""));
}

async function start() {
  laadStemKeuzes();
  if (debug) {
    const d = document.createElement("pre");
    d.id = "debuglog";
    d.className = "debuglog";
    document.body.appendChild(d);
    addEventListener("error", (e) => log("JS-fout", e.message));
    addEventListener("unhandledrejection", (e) => log("promise-fout", String(e.reason?.message || e.reason)));
    document.addEventListener("visibilitychange", () => log("zichtbaar", document.visibilityState));
    log("debug aan", navigator.userAgent);
  }
  $("naarHome").onclick = () => naarHome();
  $("uitloggen").onclick = async () => {
    await store.logout();
    $("uitloggen").hidden = true;
    $("kopNaam").textContent = "";
    toonLogin();
  };
  try {
    await store.init();
  } catch (e) {
    app.innerHTML = `<p class="fout">Kon geen verbinding maken. Controleer je internet en herlaad de pagina.</p>`;
    return;
  }
  if (!store.ingelogd()) return toonLogin();
  naarHome();
}

function toonLogin() {
  toon("t-login");
  let nieuw = false;
  const form = $("loginForm");
  const zetModus = () => {
    $("naamVeld").hidden = !nieuw;
    form.naam.required = nieuw;
    form.pw.autocomplete = nieuw ? "new-password" : "current-password";
    document.querySelector("#app h1").textContent = nieuw ? "Account maken" : "Inloggen";
    $("loginUitleg").textContent = nieuw
      ? "Maak een account. Je krijgt een mail om je e-mailadres te bevestigen."
      : "Log in met je account (hetzelfde als in de gezinsapp).";
    $("loginKnop").textContent = nieuw ? "Account maken" : "Inloggen";
    $("wisselModus").textContent = nieuw ? "Heb je al een account? Log in" : "Nog geen account? Maak er een";
    $("loginFout").textContent = "";
  };
  $("wisselModus").onclick = () => { nieuw = !nieuw; zetModus(); };
  zetModus();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    $("loginFout").textContent = "";
    $("loginMelding").textContent = "";
    $("loginKnop").disabled = true;
    try {
      if (nieuw) {
        const direct = await store.registreer(f.get("naam").trim(), f.get("email").trim(), f.get("pw"));
        if (direct) return naarHome();
        $("loginMelding").textContent = "Gelukt! Open de mail die je kreeg en klik op de link. Daarna kun je hier inloggen.";
        nieuw = false;
        zetModus();
      } else {
        await store.login(f.get("email").trim(), f.get("pw"));
        naarHome();
      }
    } catch (err) {
      $("loginFout").textContent = vertaalFout(err.message);
    } finally {
      $("loginKnop").disabled = false;
    }
  };
}

function vertaalFout(m) {
  if (/already registered/i.test(m)) return "Dit e-mailadres heeft al een account. Log in.";
  if (/email not confirmed/i.test(m)) return "Bevestig eerst je e-mailadres via de link in je mail.";
  if (/password/i.test(m) && /6/.test(m)) return "Kies een wachtwoord van minstens 6 tekens.";
  if (/rate limit/i.test(m)) return "Even te veel pogingen. Probeer het over een paar minuten opnieuw.";
  return m;
}

// ---------------- Home ----------------
async function naarHome() {
  if (!store.ingelogd()) return toonLogin();
  if (inPauze()) return toonPauze();
  toon("t-home");
  const scherm = app.firstElementChild;
  const nogHier = () => app.contains(scherm);

  const naam = await store.naam();
  if (!nogHier()) return;
  $("groet").textContent = naam ? `Hoi ${naam}!` : "Hoi!";
  $("kopNaam").textContent = naam || "";
  $("uitloggen").hidden = !store.online;
  $("modusInfo").textContent = store.online
    ? `Kies een vak. Speel ${DAGDOEL_PER_VAK} minuten per vak, daarna ${PAUZE_MINUTEN} minuten pauze.`
    : "Oefenmodus: je speeltijd wordt alleen op dit apparaat bewaard.";

  const data = await store.speeltijd(14);
  if (!nogHier()) return;
  const vandaag = data[data.length - 1];

  const vakkenEl = $("vakken");
  vakkenEl.innerHTML = "";
  for (const vak of VAKKEN) {
    const min = Math.floor((vandaag.perVak[vak.id] || 0) / 60);
    const pct = Math.min(100, (min / DAGDOEL_PER_VAK) * 100);
    const b = document.createElement("button");
    b.className = "vak";
    b.style.setProperty("--vak", vak.kleur);
    b.innerHTML = `
      <span class="vak-icoon">${vak.icoon}</span>
      <span class="vak-naam">${vak.naam}</span>
      <span class="vak-doel"><span style="width:${pct}%"></span></span>
      <span class="zacht klein">${min} van ${DAGDOEL_PER_VAK} min vandaag${min >= DAGDOEL_PER_VAK ? " – gehaald!" : ""}</span>`;
    if (!vak.lijsten.length) {
      b.disabled = true;
      b.classList.add("leeg");
      b.querySelector(".vak-doel").remove();
      b.lastElementChild.textContent = "Nog geen lesstof";
    } else b.onclick = () => toonSetup(vak);
    vakkenEl.appendChild(b);
  }

  const vakNamen = Object.fromEntries(VAKKEN.map((v) => [v.id, v.naam]));
  const teken = () => nogHier() && tekenTrend($("grafiek"), data, DAGDOEL_PER_VAK, vakNamen);
  teken();
  $("trendTabel").innerHTML = trendTabel(data);
  const week = data.slice(-7).reduce((a, d) => a + d.totaal, 0);
  $("trendTotaal").textContent = `${Math.round(week / 60)} min deze week`;

  let rt;
  const opResize = () => { clearTimeout(rt); rt = setTimeout(teken, 150); };
  addEventListener("resize", opResize);
  schermOpruimen = () => { clearTimeout(rt); removeEventListener("resize", opResize); };
}

// ---------------- Setup ----------------
function toonSetup(vak) {
  if (inPauze()) return toonPauze();
  toon("t-setup");
  $("setupTitel").textContent = vak.naam;
  const [a, b] = vak.talen;
  const pref = store.voorkeur(vak.id, { lijst: vak.lijsten[0].id, richting: "ab", invoer: kanLuisteren ? "spreken" : "typen" });

  $("lijstKeuze").innerHTML = vak.lijsten
    .map((l) => `<label class="keuze"><input type="radio" name="lijst" value="${l.id}" ${l.id === pref.lijst ? "checked" : ""}/> <span>${l.naam} <small>(${l.woorden.length})</small></span></label>`)
    .join("");
  if (!vak.lijsten.some((l) => l.id === pref.lijst)) $("lijstKeuze").querySelector("input").checked = true;

  const richtingen = [
    ["ab", `${a.naam} → ${b.naam}`],
    ["ba", `${b.naam} → ${a.naam}`],
    ["mix", "Door elkaar"],
  ];
  $("richtingKeuze").innerHTML = richtingen
    .map(([v, t]) => `<label class="keuze"><input type="radio" name="richting" value="${v}" ${v === pref.richting ? "checked" : ""}/> <span>${t}</span></label>`)
    .join("");

  const form = $("setupForm");
  form.invoer.value = kanLuisteren ? pref.invoer : "typen";
  if (!kanLuisteren) {
    form.querySelector('input[value="spreken"]').disabled = true;
    $("micInfo").textContent = waaromNietLuisteren;
  } else {
    $("micInfo").textContent = "Bij spreken kun je ook altijd typen.";
  }

  // Stemkeuze per taal
  const tekenStemmen = () => {
    const el = $("stemKeuze");
    if (!el) return;
    el.innerHTML = "";
    for (const t of vak.talen) {
      const lijst = stemmenVoor(t.code);
      const rij = document.createElement("div");
      rij.className = "stemrij";
      const sel = document.createElement("select");
      sel.setAttribute("aria-label", "Stem " + t.naam);
      for (const v of lijst) {
        const o = document.createElement("option");
        o.value = v.voiceURI;
        o.textContent = v.name;
        sel.appendChild(o);
      }
      if (!lijst.length) sel.innerHTML = "<option>Geen stem gevonden</option>";
      const bewaard = store.voorkeur("stem." + t.code.slice(0, 2), "");
      if (bewaard && lijst.some((v) => v.voiceURI === bewaard)) sel.value = bewaard;
      sel.onchange = () => {
        store.bewaarVoorkeur("stem." + t.code.slice(0, 2), sel.value);
        zetStem(t.code, sel.value);
      };
      const test = document.createElement("button");
      test.type = "button";
      test.className = "knop licht";
      test.textContent = "Test";
      const voorbeeld = vak.lijsten[0].woorden[1]?.[t.key]?.[0] || t.naam;
      test.onclick = () => { zetStem(t.code, sel.value); spreek(voorbeeld, t.code); };
      const label = document.createElement("span");
      label.textContent = t.naam;
      rij.append(label, sel, test);
      el.appendChild(rij);
    }
    $("stemTip").textContent = isIOS
      ? "Klinkt het als een robot? Download een betere stem: Instellingen > Toegankelijkheid > Gesproken materiaal > Stemmen > Frans > kies een stem met (Verbeterd) of (Premium). Herlaad daarna deze pagina."
      : "Kies de stem die het mooist klinkt. Stemmen met 'Google', 'Natural' of 'Premium' klinken meestal het best.";
  };
  tekenStemmen();
  schermOpruimen = opStemmen(tekenStemmen);

  form.onsubmit = (e) => {
    e.preventDefault();
    const keuze = { lijst: form.lijst.value, richting: form.richting.value, invoer: form.invoer.value };
    store.bewaarVoorkeur(vak.id, keuze);
    speel(vak, keuze);
  };
}

// ---------------- Blok/pauze ----------------
function inPauze() {
  return store.timerStatus().pauzeTot > Date.now();
}

function toonPauze() {
  toon("t-pauze");
  // Muziek: de speler kiest een artiest, elke keer het volgende nummer van die artiest.
  if (PAUZE_MUZIEK.length) {
    $("muziek").hidden = false;
    const knoppen = $("artiesten");
    const vorige = store.voorkeur("artiest", "");
    knoppen.innerHTML = PAUZE_MUZIEK.map((a, i) =>
      `<button type="button" class="artiest${a.naam === vorige ? " gekozen" : ""}" data-i="${i}">${a.naam}</button>`).join("");
    knoppen.onclick = (e) => {
      const k = e.target.closest(".artiest");
      if (!k) return;
      const a = PAUZE_MUZIEK[+k.dataset.i];
      const n = store.voorkeur("lied." + a.naam, -1) + 1;
      store.bewaarVoorkeur("lied." + a.naam, n);
      store.bewaarVoorkeur("artiest", a.naam);
      const lied = a.nummers[n % a.nummers.length];
      knoppen.querySelectorAll(".artiest").forEach((x) => x.classList.toggle("gekozen", x === k));
      $("liedTitel").textContent = `${a.naam} – ${lied.titel}`;
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${lied.id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`;
      f.title = `${a.naam} – ${lied.titel}`;
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      $("video").replaceChildren(f);
      $("video").hidden = false;
      $("muziekHint").textContent = "Tik nog een keer op de naam voor het volgende nummer. Start het niet vanzelf? Tik op het filmpje.";
    };
  }
  const tik = () => {
    const rest = (store.timerStatus().pauzeTot - Date.now()) / 1000;
    if (rest <= 0) {
      clearInterval(iv);
      spreek("De pauze is voorbij. Je kunt weer verder!", "nl-NL");
      naarHome();
      return;
    }
    $("aftellen").textContent = mmss(rest);
  };
  const iv = setInterval(tik, 500);
  tik();
  schermOpruimen = () => clearInterval(iv);
}

// ---------------- Spelen ----------------
function speel(vak, keuze) {
  if (inPauze()) return toonPauze();
  toon("t-spel");

  const lijst = vak.lijsten.find((l) => l.id === keuze.lijst) || vak.lijsten[0];
  const [A, B] = vak.talen;
  const scores = store.scores(vak.id, lijst.id);
  const sleutel = (w) => w[A.key][0];
  let punten = 0;
  let reeks = 0;
  let huidig = null;
  let wachtrij = [];
  let terugKomen = []; // [{woord, over}]
  let vorige = null;
  let beantwoord = false;
  let laatsteActie = Date.now();
  // Seconden Frans (dit vak) vandaag. De pauzetimer volgt hieruit:
  // elke 20 minuten van dit vak vandaag is een ronde, daarna pauze.
  let vakVandaag = 0;
  let dag = store.vandaag();
  let geladen = false;
  let voorLaden = 0; // seconden geteld voordat de stand binnen was

  const toonBlok = () => { $("blokTijd").textContent = geladen ? mmss(BLOK - (vakVandaag % BLOK)) : "…"; };
  toonBlok();
  store.speeltijd(1).then((d) => {
    vakVandaag = (d[d.length - 1].perVak[vak.id] || 0);
    geladen = true;
    voorLaden = 0;
    toonBlok();
    toonDoel();
  }).catch(() => { geladen = true; vakVandaag += voorLaden; toonBlok(); });

  // --- timer: telt alleen als het scherm zichtbaar is en er recent iets gebeurde
  let tikTeller = 0;
  const tik = setInterval(() => { try {
    if (++tikTeller % 10 === 0) log("tik", { zichtbaar: document.visibilityState, stil: Math.round((Date.now() - laatsteActie) / 1000), vakVandaag });
    if (document.visibilityState !== "visible") return;
    if (Date.now() - laatsteActie > INACTIEF_NA_SEC * 1000) {
      $("micStatus").textContent = "Ben je er nog? De tijd staat stil tot je verder speelt.";
      return;
    }
    if (store.vandaag() !== dag) { dag = store.vandaag(); vakVandaag = 0; } // na middernacht
    store.telSeconden(vak.id, 1);
    if (!geladen) { voorLaden++; return; } // speeltijd() telt deze seconden al mee
    vakVandaag++;
    if (vakVandaag % BLOK === 0) {
      store.bewaarTimer({ pauzeTot: Date.now() + PAUZE });
      store.flush();
      spreek("Goed gewerkt! Tijd voor vijf minuten pauze.", "nl-NL");
      toonPauze();
      return;
    }
    toonBlok();
    toonDoel();
  } catch (err) { log("fout in timer", err.message); } }, 1000);

  schermOpruimen = () => {
    clearInterval(tik);
    store.flush();
  };

  function actie() { laatsteActie = Date.now(); }

  function toonDoel() {
    const min = Math.floor(vakVandaag / 60);
    $("doelVulling").style.width = Math.min(100, (vakVandaag / (DAGDOEL_PER_VAK * 60)) * 100) + "%";
    $("doelTekst").textContent = min >= DAGDOEL_PER_VAK
      ? `Dagdoel ${vak.naam} gehaald!`
      : `${vak.naam} vandaag: ${min} van ${DAGDOEL_PER_VAK} minuten`;
  }

  // --- woord kiezen: zwakke woorden (lage doos) vaker
  function kiesWoord() {
    terugKomen.forEach((t) => t.over--);
    const klaar = terugKomen.findIndex((t) => t.over <= 0);
    if (klaar >= 0) return terugKomen.splice(klaar, 1)[0].woord;
    if (!wachtrij.length) {
      const pool = [];
      for (const w of lijst.woorden) {
        const doos = scores[sleutel(w)]?.doos ?? 0;
        const gewicht = Math.max(1, 4 - doos);
        for (let i = 0; i < gewicht; i++) pool.push(w);
      }
      wachtrij = shuffle(pool);
    }
    let w = wachtrij.pop();
    if (w === vorige && wachtrij.length) w = wachtrij.pop();
    return w;
  }

  async function volgende() {
    actie();
    beantwoord = false;
    const woord = kiesWoord();
    vorige = woord;
    const richting = keuze.richting === "mix" ? (Math.random() < 0.5 ? "ab" : "ba") : keuze.richting;
    const [V, Ant] = richting === "ab" ? [A, B] : [B, A];
    huidig = { woord, V, Ant };

    $("vraagTaal").textContent = `${V.naam} → ${Ant.naam}`;
    $("vraag").textContent = woord[V.key].join(" / ");
    const hint = woord.hint?.[V.key];
    $("vraagHint").textContent = hint ? `(${hint})` : "";
    $("vraagHint").hidden = !hint;
    $("uitslag").hidden = true;
    $("antwoordZone").hidden = false;
    $("typIn").value = "";
    $("typIn").lang = Ant.code;
    $("micStatus").textContent = "";

    const acc = ACCENTEN[Ant.key] || [];
    $("accenten").innerHTML = acc.map((c) => `<button type="button" class="acc">${c}</button>`).join("");

    const spreken = keuze.invoer === "spreken" && kanLuisteren;
    $("mic").hidden = !spreken;
    if (!spreken) $("typIn").focus({ preventScroll: true });

    await spreek(woord[V.key][0], V.code);
    // Op iPad/iPhone mag de microfoon alleen starten na een tik.
    if (spreken && huidig?.woord === woord && !beantwoord) {
      if (isIOS) $("micStatus").textContent = "Tik op de microfoon en zeg je antwoord.";
      else startLuisteren();
    }
  }

  async function startLuisteren() {
    if (beantwoord) return;
    const mic = $("mic");
    // Tik tijdens het luisteren = klaar met praten
    if (mic.classList.contains("luistert")) { klaarMetPraten(); $("micStatus").textContent = "Even luisteren wat je zei..."; return; }
    actie();
    // Werd er nog voorgelezen? Eerst stoppen en even wachten, anders breekt Safari de microfoon af.
    if (stopSpreken()) await new Promise((r) => setTimeout(r, 350));
    if (beantwoord) return;
    mic.classList.add("luistert");
    $("micStatus").classList.remove("micfout");
    $("micStatus").textContent = `Zeg het in het ${huidig.Ant.naam}. Klaar? Tik nog een keer op de microfoon.`;
    try {
      const opties = await luister(huidig.Ant.code);
      log("opties", opties);
      if (beantwoord || !document.contains(mic)) return;
      if (!opties.length) {
        $("micStatus").textContent = "Ik hoorde niks. Tik op de microfoon en probeer opnieuw, of typ.";
        return;
      }
      controleer(opties, true);
    } catch (err) {
      log("luisterfout", err.message);
      $("micStatus").textContent = err.message + " Tot die tijd kun je typen.";
      $("micStatus").classList.add("micfout");
    } finally {
      mic.classList.remove("luistert");
    }
  }

  async function controleer(poging, gesproken) {
    if (beantwoord) return;
    log("controleer", poging);
    beantwoord = true;
    actie();
    stopLuisteren();
    const { woord, V, Ant } = huidig;
    const antwoorden = woord[Ant.key];
    const r = poging === null
      ? { goed: false, soort: "fout", tip: "" }
      : beoordeel(poging, antwoorden, vak.lidwoorden?.[Ant.key], gesproken);

    const k = sleutel(woord);
    const s = scores[k] || { doos: 0, goed: 0, fout: 0 };
    if (r.goed) {
      s.goed++;
      s.doos = Math.min(4, s.doos + 1);
      reeks++;
      punten += 10 + Math.min(reeks, 10);
    } else {
      s.fout++;
      s.doos = 0;
      reeks = 0;
      terugKomen.push({ woord, over: 3 });
    }
    scores[k] = s;
    store.bewaarScores(vak.id, lijst.id, scores);

    $("punten").textContent = punten;
    $("reeks").textContent = reeks;
    $("antwoordZone").hidden = true;
    $("uitslag").hidden = false;
    $("uitslag").className = "uitslag " + (r.goed ? "is-goed" : "is-fout");
    const lof = ["Goed zo!", "Top!", "Super!", "Klopt!", "Knap!"];
    $("oordeel").textContent = r.goed
      ? (reeks >= 5 ? `${reeks} op rij!` : lof[Math.floor(Math.random() * lof.length)])
      : poging === null ? "Geeft niks, onthoud deze:" : r.soort === "bijna" ? "Bijna!" : "Helaas, het is:";
    $("goedAntwoord").textContent = antwoorden.join(" / ");
    const jouw = Array.isArray(poging) ? poging[0] : poging;
    $("jouwAntwoord").textContent = jouw && r.soort !== "perfect" ? `Jij: ${jouw}` : "";
    $("tip").textContent = [r.tip, woord.info].filter(Boolean).join(" · ");
    $("volgende").focus({ preventScroll: true });

    // Spreek het goede antwoord uit; Frans woord altijd ook in het Frans
    await spreek(antwoorden[0], Ant.code);
    if (Ant.key === A.key && huidig?.woord === woord) {
      // vraag was Frans -> herhaal het Franse woord nog eens
      await spreek(woord[V.key][0], V.code);
    }
    if (r.goed && huidig?.woord === woord && !$("uitslag").hidden) {
      setTimeout(() => { if (huidig?.woord === woord && !$("uitslag").hidden) volgende(); }, 900);
    }
  }

  // --- knoppen
  $("mic").onclick = () => startLuisteren();
  $("herhaal").onclick = () => { actie(); spreek(huidig.woord[huidig.V.key][0], huidig.V.code); };
  $("typForm").onsubmit = (e) => {
    e.preventDefault();
    const v = $("typIn").value.trim();
    if (v) controleer(v, false);
  };
  $("typIn").oninput = actie;
  $("accenten").onclick = (e) => {
    const b = e.target.closest(".acc");
    if (!b) return;
    const inp = $("typIn");
    const p = inp.selectionStart ?? inp.value.length;
    inp.value = inp.value.slice(0, p) + b.textContent + inp.value.slice(inp.selectionEnd ?? p);
    inp.focus();
    inp.setSelectionRange(p + 1, p + 1);
    actie();
  };
  $("weetNiet").onclick = () => controleer(null, false);
  $("volgende").onclick = () => volgende();
  $("stoppen").onclick = () => naarHome();

  volgende();
}

start();
