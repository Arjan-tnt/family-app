// Trendlijn: minuten gespeeld per dag (SVG, met hover/tik-tooltip).

const DAGEN = ["zo", "ma", "di", "wo", "do", "vr", "za"];
const MAANDEN = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

function datumLabel(iso, lang = false) {
  const d = new Date(iso + "T12:00:00");
  return lang ? `${DAGEN[d.getDay()]} ${d.getDate()} ${MAANDEN[d.getMonth()]}` : DAGEN[d.getDay()];
}

/**
 * @param {HTMLElement} el     container
 * @param {Array} data         [{dag, perVak, totaal}] (seconden)
 * @param {number} doel        doellijn in minuten
 * @param {Object} vakNamen    {id: naam}
 */
export function tekenTrend(el, data, doel, vakNamen) {
  const W = Math.max(280, el.clientWidth || 600);
  const H = W < 480 ? 200 : 240;
  const m = { l: 34, r: 14, t: 16, b: 28 };
  const pw = W - m.l - m.r;
  const ph = H - m.t - m.b;
  const min = data.map((d) => Math.round(d.totaal / 60));
  const maxY = Math.max(doel * 1.25, ...min, 10);
  const stap = maxY > 60 ? 20 : 10;
  const top = Math.ceil(maxY / stap) * stap;
  const x = (i) => m.l + (data.length === 1 ? pw / 2 : (i * pw) / (data.length - 1));
  const y = (v) => m.t + ph - (v / top) * ph;

  let grid = "";
  for (let v = 0; v <= top; v += stap) {
    grid += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" class="g-grid"/>
      <text x="${m.l - 6}" y="${y(v) + 4}" class="g-as" text-anchor="end">${v}</text>`;
  }
  const smal = W < 480;
  let xl = "";
  data.forEach((d, i) => {
    if (smal && i % 2 !== (data.length - 1) % 2) return;
    xl += `<text x="${x(i)}" y="${H - 8}" class="g-as" text-anchor="middle">${datumLabel(d.dag)}</text>`;
  });
  const pad = min.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  const punten = min
    .map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4" class="g-punt${v >= doel ? " g-gehaald" : ""}"/>`)
    .join("");
  const hit = data
    .map((_, i) => {
      const bw = pw / Math.max(1, data.length - 1);
      return `<rect x="${x(i) - bw / 2}" y="${m.t}" width="${bw}" height="${ph}" fill="transparent" data-i="${i}"/>`;
    })
    .join("");

  el.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img"
      aria-label="Minuten gespeeld per dag, laatste ${data.length} dagen">
      ${grid}
      <line x1="${m.l}" x2="${W - m.r}" y1="${y(doel)}" y2="${y(doel)}" class="g-doel"/>
      <text x="${W - m.r - 12}" y="${y(doel) - 8}" class="g-doeltxt" text-anchor="end">doel ${doel} min</text>
      ${xl}
      <path d="${pad}" class="g-lijn"/>
      <line class="g-kruis" y1="${m.t}" y2="${m.t + ph}" x1="-10" x2="-10"/>
      ${punten}
      ${hit}
    </svg>
    <div class="g-tip" hidden></div>`;

  const svg = el.querySelector("svg");
  const tip = el.querySelector(".g-tip");
  const kruis = el.querySelector(".g-kruis");
  const toon = (i) => {
    const d = data[i];
    const delen = Object.entries(d.perVak)
      .filter(([, s]) => s >= 30)
      .map(([v, s]) => `<div>${vakNamen[v] || v}: ${Math.round(s / 60)} min</div>`)
      .join("");
    tip.innerHTML = `<strong>${datumLabel(d.dag, true)}</strong><div>${min[i]} minuten</div>${delen}`;
    tip.hidden = false;
    const px = (x(i) / W) * svg.clientWidth;
    tip.style.left = Math.min(Math.max(px, 70), svg.clientWidth - 70) + "px";
    tip.style.top = (y(min[i]) / H) * svg.clientHeight + "px";
    kruis.setAttribute("x1", x(i));
    kruis.setAttribute("x2", x(i));
  };
  svg.querySelectorAll("rect[data-i]").forEach((r) => {
    r.addEventListener("pointerenter", () => toon(+r.dataset.i));
    r.addEventListener("pointerdown", () => toon(+r.dataset.i));
  });
  svg.addEventListener("pointerleave", () => {
    tip.hidden = true;
    kruis.setAttribute("x1", -10);
    kruis.setAttribute("x2", -10);
  });
}

export function trendTabel(data) {
  return `<table><thead><tr><th>Dag</th><th>Minuten</th></tr></thead><tbody>${data
    .slice()
    .reverse()
    .map((d) => `<tr><td>${datumLabel(d.dag, true)}</td><td>${Math.round(d.totaal / 60)}</td></tr>`)
    .join("")}</tbody></table>`;
}
