/**
 * ZD.charts — pure chart-shape builders for the hand-built SVG charts. Each takes plain data and
 * returns the renderVals() shape the markup reads; none touches component state, so none needs
 * `this`. Builders that do need state (a hover position held in this.state, a reset bound to
 * this.setState) stay in the screen itself and start from CH0 the same way these do.
 */
import { ZD } from "./zd-api";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

/** The default shape every chart builder starts from, so a template never reads undefined. */
const CH0: Json = {
  perf: false, s1: "", s2: "",
  mk: { hasMark: false, mx: "0%", my: "0%", tipL: "0%", tipT: "0%", tipLabel: "", tipVal: "", onMove: null, onLeave: null },
  reset: null, hasPairTip: false, pairTipL: "0%", pairTip: "", pairTipName: "", isPair: false, groups: [],
  isFancy: false, fcols: [], avg: "", avgPos: "0%", cols: [], gap: "", colMax: "", bw: "", stats: [],
  legend: [], hasLegend: false, isArea: false, isBars: false, isDonut: false, isRings: false, cap: "",
  aria: "", area: "", line: "", c: "#1F8A3B", from: "", to: "", bars: [], labels: [], arcs: [],
  center: "", centerL: "", rings: [],
};

/**
 * Makes a series safe to draw from. A chart whose data has not arrived is the normal case on a
 * fresh database or when one endpoint failed: an empty series gives Math.max() -Infinity and a
 * one-point series divides by length - 1 === 0, which put NaN into paths.
 *
 *   span  the x divisor, never 0 — a one-point series draws a flat line
 *   min / max  finite even when the series was empty
 */
function series(values?: unknown[]) {
  let d = (values || []).map(Number).filter((v) => isFinite(v));
  if (!d.length) d = [0];
  return { d, n: d.length, span: Math.max(1, d.length - 1), min: Math.min(...d), max: Math.max(...d) };
}

/** Paired/grouped bars — the "Posting ledger" and similar wide-bar cards. */
function bars(vals: number[], colors: string | string[], labels: string[], cap: string, group = 1, extra?: Json): Json {
  const n = vals.length / group;
  const mx = series(vals).max || 1;
  const dense = n > 16;
  const cols = [];
  for (let g = 0; g < n; g++) {
    const rowBars = [];
    for (let k = 0; k < group; k++) {
      const i = g * group + k;
      rowBars.push({
        hp: ((vals[i] / mx) * 100).toFixed(1) + "%",
        c: Array.isArray(colors) ? colors[i % colors.length] : colors,
      });
    }
    cols.push({ label: labels[g] || "", bars: rowBars });
  }
  return Object.assign(
    {},
    CH0,
    {
      isBars: true, cap, cols,
      gap: dense ? "3px" : "10px",
      colMax: dense ? "16px" : group > 1 ? "30px" : "26px",
      bw: dense ? "7px" : group > 1 ? "9px" : "12px",
      stats: [], legend: [], hasLegend: false,
    },
    extra || {},
    { aria: cap + ": " + cols.map((c, g) => (c.label || String(g + 1)) + " " + vals[g * group]).join(", ") },
  );
}

/** A donut with a labelled centre — "Onboarding" and money-flow cards. */
function donut(segs: [string, number, string][], center: string, centerL: string, cap: string): Json {
  const C = 2 * Math.PI * 34;
  const tot = segs.reduce((a, g) => a + g[1], 0) || 1;
  let acc = 0;
  const arcs = segs.map((seg) => {
    const len = (seg[1] / tot) * C;
    const o = { c: seg[2], dash: Math.max(0, len - 1.5).toFixed(1) + " " + C.toFixed(1), off: (-acc).toFixed(1) };
    acc += len;
    return o;
  });
  return Object.assign({}, CH0, {
    isDonut: true, cap, arcs, center, centerL,
    legend: segs.map((s) => ({ label: s[0], v: String(s[1]), c: s[2] })),
    aria: cap + ": " + segs.map((s) => s[0] + " " + s[1]).join(", "),
  });
}

/** A row of progress rings — the collector and food-package overview cards. */
function rings(items: [string, number, string][], cap: string): Json {
  const C = 2 * Math.PI * 28;
  return Object.assign({}, CH0, {
    isRings: true, cap,
    rings: items.map(([label, pct, c]) => ({
      label, c,
      pct: Math.round(pct) + "%",
      dash: ((pct / 100) * C).toFixed(1) + " " + C.toFixed(1),
      aria: label + " " + Math.round(pct) + "%",
    })),
  });
}

ZD.charts = { CH0, series, bars, donut, rings };
