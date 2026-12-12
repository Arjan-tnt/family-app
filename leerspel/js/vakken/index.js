// Alle vakken. Een nieuw vak toevoegen: maak een bestand zoals frans.js
// en zet het hieronder in de lijst.
import frans from "./frans.js";
import engels from "./engels.js";
import geschiedenis from "./geschiedenis.js";
import aardrijkskunde from "./aardrijkskunde.js";

// Heeft een vak meerdere lijsten, dan komt er automatisch "Alle woorden" bij
// (elk woord één keer).
function metAlles(vak) {
  if (vak.lijsten.length < 2) return vak;
  const gezien = new Set();
  const woorden = [];
  for (const l of vak.lijsten)
    for (const w of l.woorden) {
      const k = JSON.stringify(w);
      if (!gezien.has(k)) { gezien.add(k); woorden.push(w); }
    }
  return { ...vak, lijsten: [...vak.lijsten, { id: "alles", naam: "Alle woorden", woorden }] };
}

export const VAKKEN = [frans, engels, geschiedenis, aardrijkskunde].map(metAlles);
