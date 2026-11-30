// Builds index.html (mirrored unit histogram) from languages.tsv. Usage: node build.js
const fs = require("fs");
const path = require("path");

const [header, ...rows] = fs.readFileSync(path.join(__dirname, "languages.tsv"), "utf8").trim().split("\n");
const cols = header.split("\t");
const langs = rows.map(r => Object.fromEntries(r.split("\t").map((v, i) => [cols[i], v])))
  .map(l => ({ ...l, year: +l.year }));

const BIN = 5, FIRST = 1950, LAST = 2024;
const bins = [];
for (let y = FIRST; y <= LAST; y += BIN) bins.push(y);
const binOf = y => Math.floor((y - FIRST) / BIN);

const kinds = {
  PL: { title: "General-purpose programming languages", dir: -1 },
  HDL: { title: "General-purpose hardware description languages", dir: 1 },
};
const stacks = {};
for (const k in kinds) {
  stacks[k] = bins.map(() => []);
  langs.filter(l => l.kind === k).sort((a, b) => a.year - b.year || a.name.localeCompare(b.name))
    .forEach(l => stacks[k][binOf(l.year)].push(l));
  kinds[k].count = langs.filter(l => l.kind === k).length;
  kinds[k].max = Math.max(...stacks[k].map(s => s.length));
}

// Layout (px)
const W = 1480, ML = 44, MR = 16, UNIT = 18, BLOCK = 16, AXIS_BAND = 26;
const binW = (W - ML - MR) / bins.length;
const topH = (kinds.PL.max + 1) * UNIT, botH = (kinds.HDL.max + 1) * UNIT;
const PT = 8;
const baseTop = PT + topH;                 // PL stacks grow up from here
const baseBot = baseTop + AXIS_BAND;       // HDL stacks grow down from here
const H = baseBot + botH + 8;

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
let svg = "";

// Count gridlines + ticks, same scale both sides
const tickStep = 2;
for (const k in kinds) {
  const { dir, max } = kinds[k];
  const base = dir < 0 ? baseTop : baseBot;
  for (let n = tickStep; n <= max + 1; n += tickStep) {
    const y = base + dir * n * UNIT;
    svg += `<line class="grid" x1="${ML}" x2="${W - MR}" y1="${y}" y2="${y}"/>`;
    svg += `<text class="tick" x="${ML - 8}" y="${y + 3.5}" text-anchor="end">${n}</text>`;
  }
}
svg += `<line class="baseline" x1="${ML}" x2="${W - MR}" y1="${baseTop}" y2="${baseTop}"/>`;
svg += `<line class="baseline" x1="${ML}" x2="${W - MR}" y1="${baseBot}" y2="${baseBot}"/>`;

bins.forEach((b, i) => {
  const x = ML + i * binW;
  const label = b % 10 === 0 ? `<tspan class="decade">${b}</tspan>–${String(b + BIN - 1).slice(2)}` : `${b}–${String(b + BIN - 1).slice(2)}`;
  svg += `<text class="bin" x="${x + binW / 2}" y="${baseTop + AXIS_BAND / 2 + 4}" text-anchor="middle">${label}</text>`;
});

for (const k in kinds) {
  const { dir } = kinds[k];
  stacks[k].forEach((stack, i) => {
    const x = ML + i * binW + 1;
    stack.forEach((l, j) => {
      const y = dir < 0 ? baseTop - (j + 1) * UNIT + (UNIT - BLOCK) : baseBot + j * UNIT + (UNIT - BLOCK);
      const idx = langs.indexOf(l);
      svg += `<g class="lang ${k} ${l.adoption}" data-i="${idx}" tabindex="0">` +
        `<rect x="${x}" y="${y}" width="${binW - 2}" height="${BLOCK}" rx="3"/>` +
        `<text x="${x + 5}" y="${y + BLOCK / 2 + 3.6}">${esc(l.label)}</text></g>`;
    });
  });
}

const sideLabel = (k, y) => `<text class="side" x="${ML + 6}" y="${y}">${kinds[k].title} <tspan class="n">(${kinds[k].count})</tspan></text>`;
svg += sideLabel("PL", PT + 14) + sideLabel("HDL", baseBot + 3 * UNIT + 4);

const tableRows = [...langs].sort((a, b) => a.year - b.year || a.kind.localeCompare(b.kind))
  .map(l => `<tr><td>${l.year}</td><td>${l.kind}</td><td>${esc(l.name)}</td><td>${l.adoption}</td><td>${esc(l.note)}</td><td><a href="${esc(l.source)}">source</a></td></tr>`).join("");

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Introduction of programming languages and HDLs, 1950–2024</title>
<style>
.viz-root {
  color-scheme: light;
  --surface-1: #fcfcfb; --text-primary: #0b0b0b; --text-secondary: #52514e; --text-muted: #77766f;
  --grid: #e6e5e0; --axis: #b9b8b0;
  --series-1: #2a78d6; --series-2: #eb6834; --focus: #0b0b0b;
}
@media (prefers-color-scheme: dark) {
  :root:where(:not([data-theme="light"])) .viz-root {
    color-scheme: dark;
    --surface-1: #1a1a19; --text-primary: #f0efec; --text-secondary: #c3c2b7; --text-muted: #9a998f;
    --grid: #2c2c2a; --axis: #55544f;
    --series-1: #3987e5; --series-2: #d95926; --focus: #f0efec;
  }
}
:root[data-theme="dark"] .viz-root {
  color-scheme: dark;
  --surface-1: #1a1a19; --text-primary: #f0efec; --text-secondary: #c3c2b7; --text-muted: #9a998f;
  --grid: #2c2c2a; --axis: #55544f;
  --series-1: #3987e5; --series-2: #d95926; --focus: #f0efec;
}
body { margin: 0; }
.viz-root { background: var(--surface-1); color: var(--text-primary); padding: 24px 20px 32px;
  font: 13px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; min-height: 100vh; box-sizing: border-box; }
h1 { font-size: 20px; font-weight: 600; margin: 0 0 4px; }
.sub { color: var(--text-secondary); margin: 0 0 14px; max-width: 1180px; }
.legend { display: flex; gap: 22px; flex-wrap: wrap; align-items: center; color: var(--text-secondary); margin-bottom: 8px; }
.legend .sw { display: inline-block; width: 22px; height: 12px; border-radius: 3px; vertical-align: -1px; margin-right: 6px; }
.legend b { color: var(--text-primary); }
svg { display: block; overflow: visible; }
.grid { stroke: var(--grid); stroke-width: 1; }
.baseline { stroke: var(--axis); stroke-width: 1; }
.tick { fill: var(--text-muted); font-size: 11px; font-variant-numeric: tabular-nums; }
.bin { fill: var(--text-secondary); font-size: 11.5px; font-variant-numeric: tabular-nums; }
.bin .decade { fill: var(--text-primary); font-weight: 600; }
.side { fill: var(--text-primary); font-size: 14px; font-weight: 600; }
.side .n { fill: var(--text-secondary); font-weight: 400; }
.lang rect { stroke: var(--surface-1); stroke-width: 0; }
.lang.PL rect { fill: var(--series-1); }
.lang.HDL rect { fill: var(--series-2); }
.lang text { fill: #0b0b0b; font-size: 10.5px; pointer-events: none; }
.lang.high text { font-weight: 700; }
.lang.medium text { font-weight: 500; }
.lang.low text { font-style: italic; }
.lang { cursor: pointer; outline: none; }
.lang:hover rect, .lang:focus rect { stroke: var(--focus); stroke-width: 2; }
#tip { position: fixed; pointer-events: none; display: none; max-width: 320px; padding: 8px 10px; border-radius: 6px;
  background: var(--surface-1); color: var(--text-primary); border: 1px solid var(--axis); box-shadow: 0 4px 14px rgba(0,0,0,.18); font-size: 12.5px; }
#tip .t { font-weight: 600; } #tip .m { color: var(--text-secondary); }
.notes { color: var(--text-secondary); max-width: 1180px; margin-top: 14px; font-size: 12px; }
details { margin-top: 16px; } summary { cursor: pointer; color: var(--text-secondary); }
table { border-collapse: collapse; margin-top: 8px; font-size: 12px; }
td { padding: 3px 10px 3px 0; border-bottom: 1px solid var(--grid); vertical-align: top; }
td:first-child { font-variant-numeric: tabular-nums; }
a { color: var(--series-1); }
</style></head>
<body><div class="viz-root">
<h1>Introduction of general-purpose programming languages and hardware description languages, 1950–2024</h1>
<p class="sub">Each block is one language that gained appreciable adoption, stacked by year of first public release, publication or announcement, in 5-year bins.
Programming languages stack upward and HDLs downward, on the same scale.</p>
<div class="legend">
  <span><span class="sw" style="background:var(--series-1)"></span>Programming language</span>
  <span><span class="sw" style="background:var(--series-2)"></span>Hardware description language</span>
  <span>Adoption: <b style="font-weight:700">Bold</b> = widespread · <b style="font-weight:500">Regular</b> = moderate · <b style="font-weight:400;font-style:italic">Italic</b> = niche, regional or academic</span>
</div>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mirrored histogram of language introductions by 5-year bin">${svg}</svg>
<div id="tip"></div>
<p class="notes">Counted once per language, dated by its first version: revisions and successors released as the next version of the same language are folded in (VHDL-2008 into VHDL, SystemVerilog into Verilog, Amaranth into Migen, VB.NET into Visual Basic), but new languages built on another count separately (C and C++, Lisp and Scheme).
Excluded: domain-specific languages (SQL, shells, awk, MATLAB, R), dialects (Turbo Pascal, Delphi, Maclisp), proof assistants, block-based languages (Scratch), analog-only and verification-only HDLs, IRs (FIRRTL, Calyx), and HLS tools that take plain C/C++.
Programming-language years follow the English Wikipedia infobox ("First appeared"). HDL years come from papers, Wikipedia and repository or release history.
Adoption ratings are judgment calls. Several early years are disputed (e.g. Lisp 1958 vs 1960, Rust 2010 vs 2012, PALASM 1978 vs early 1980s, AHDL is approximate); hover a block for notes, or see the table. Recent bins undercount: newer languages have had less time to gain adoption.
Data: <a href="https://github.com/stevehoover/language-histogram/blob/main/languages.tsv">languages.tsv</a>, gathered 2026-11-29.</p>
<details><summary>Table view: all ${langs.length} languages, with sources</summary>
<table><thead><tr><td>Year</td><td>Kind</td><td>Language</td><td>Adoption</td><td>Note</td><td></td></tr></thead><tbody>${tableRows}</tbody></table></details>
</div>
<script>
const LANGS = ${JSON.stringify(langs)};
const tip = document.getElementById("tip");
// Shrink any label that overflows its block.
document.querySelectorAll(".lang").forEach(g => {
  const t = g.querySelector("text"), w = +g.querySelector("rect").getAttribute("width") - 8;
  if (t.getComputedTextLength() > w) t.setAttribute("textLength", w), t.setAttribute("lengthAdjust", "spacingAndGlyphs");
});
function show(g, x, y) {
  const l = LANGS[g.dataset.i];
  tip.innerHTML = '<div class="t">' + l.name + ' · ' + l.year + '</div><div class="m">' +
    (l.kind === "PL" ? "Programming language" : "HDL") + ' · ' + l.adoption + ' adoption</div>' + (l.note ? '<div>' + l.note + '</div>' : '');
  tip.style.display = "block";
  const r = tip.getBoundingClientRect();
  tip.style.left = Math.min(x + 14, innerWidth - r.width - 8) + "px";
  tip.style.top = (y + 14 + r.height > innerHeight ? y - r.height - 10 : y + 14) + "px";
}
document.querySelectorAll(".lang").forEach(g => {
  g.addEventListener("mousemove", e => show(g, e.clientX, e.clientY));
  g.addEventListener("mouseleave", () => tip.style.display = "none");
  g.addEventListener("focus", () => { const r = g.getBoundingClientRect(); show(g, r.right, r.top); });
  g.addEventListener("blur", () => tip.style.display = "none");
  g.addEventListener("click", () => window.open(LANGS[g.dataset.i].source, "_blank"));
});
</script></body></html>
`;
fs.writeFileSync(path.join(__dirname, "index.html"), html);
console.log(`index.html: ${langs.length} languages (PL ${kinds.PL.count}, HDL ${kinds.HDL.count}); max/bin PL ${kinds.PL.max}, HDL ${kinds.HDL.max}; svg ${W}x${H}`);
