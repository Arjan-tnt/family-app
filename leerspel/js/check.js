// Antwoorden controleren: vergevingsgezind bij hoofdletters, accenten en
// lidwoorden (met tip), streng genoeg om spelling te leren.

export function normaliseer(s) {
  return (s || "")
    .toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[.,!?;:"()]/g, " ")
    .replace(/\s*-\s*/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

export function zonderAccenten(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function zonderLidwoord(s, lidwoorden = []) {
  for (const lw of lidwoorden) {
    if (lw.endsWith("'")) {
      if (s.startsWith(lw)) return s.slice(lw.length).trim();
    } else if (s.startsWith(lw + " ")) {
      return s.slice(lw.length + 1).trim();
    }
  }
  return s;
}

function afstand(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
  return d[a.length][b.length];
}

/**
 * Beoordeel een of meer pogingen (bij spraak meerdere alternatieven).
 * @returns {{goed:boolean, soort:string, tip:string}}
 *   soort: perfect | accent | lidwoord | bijna | fout
 */
export function beoordeel(pogingen, antwoorden, lidwoorden, gesproken) {
  const lijst = Array.isArray(pogingen) ? pogingen : [pogingen];
  let beste = { goed: false, soort: "fout", tip: "", rang: 9 };

  for (const p of lijst) {
    const in1 = normaliseer(p);
    if (!in1) continue;
    for (const ant of antwoorden) {
      const a1 = normaliseer(ant);
      const kernIn = zonderAccenten(zonderLidwoord(in1, lidwoorden));
      const kernA = zonderAccenten(zonderLidwoord(a1, lidwoorden));
      let r;
      if (in1 === a1) r = { goed: true, soort: "perfect", tip: "", rang: 0 };
      else if (zonderAccenten(in1) === zonderAccenten(a1))
        r = gesproken
          ? { goed: true, soort: "perfect", tip: "", rang: 0 }
          : { goed: true, soort: "accent", tip: `Let op de accenten: ${ant}`, rang: 1 };
      else if (kernIn === kernA) {
        const lwIn = zonderLidwoord(in1, lidwoorden) !== in1;
        const lwA = zonderLidwoord(a1, lidwoorden) !== a1;
        r = lwIn && lwA
          ? { goed: false, soort: "bijna", tip: `Bijna! Let op het lidwoord: ${ant}`, rang: 3 }
          : lwA
          ? { goed: true, soort: "lidwoord", tip: `Vergeet het lidwoord niet: ${ant}`, rang: 2 }
          : { goed: true, soort: "perfect", tip: "", rang: 0 };
      }
      else {
        const max = gesproken ? (kernA.length >= 5 ? 2 : 1) : kernA.length >= 5 ? 1 : 0;
        if (max > 0 && afstand(kernIn, kernA) <= max)
          r = gesproken
            ? { goed: true, soort: "perfect", tip: "", rang: 0 }
            : { goed: false, soort: "bijna", tip: `Bijna! Let op de spelling: ${ant}`, rang: 3 };
        else continue;
      }
      if (r.rang < beste.rang) beste = r;
    }
  }
  const { rang, ...uit } = beste;
  return uit;
}
