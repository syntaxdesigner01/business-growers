/**
 * window.ZD.charts — pure chart-shape builders shared by views that draw the hand-built
 * SVG charts (see design_architecture.md §4). Each builder takes plain data and returns
 * the renderVals() shape the markup reads; none of them touch component state, so they
 * don't need `this` and can be called from any view's logic block.
 *
 * Builders that DO need state (a hover position held in this.state, a reset handler bound
 * to this.setState) stay in the view itself — chArea, chFancy and chPair in Admin.dc's
 * logic are like that, and each spreads ...ZD.charts.CH0 the same way these do.
 */
(function () {
  'use strict';

  if (!window.ZD) {
    throw new Error('zd-charts.js must load after zd-api.js');
  }

  /** The default shape every chart builder starts from, so a template never reads undefined. */
  var CH0 = {
    perf: false, s1: '', s2: '',
    mk: { hasMark: false, mx: '0%', my: '0%', tipL: '0%', tipT: '0%', tipLabel: '', tipVal: '', onMove: null, onLeave: null },
    reset: null, hasPairTip: false, pairTipL: '0%', pairTip: '', pairTipName: '', isPair: false, groups: [],
    isFancy: false, fcols: [], avg: '', avgPos: '0%', cols: [], gap: '', colMax: '', bw: '', stats: [],
    legend: [], hasLegend: false, isArea: false, isBars: false, isDonut: false, isRings: false, cap: '',
    aria: '', area: '', line: '', c: '#1F8A3B', from: '', to: '', bars: [], labels: [], arcs: [],
    center: '', centerL: '', rings: [],
  };

  /**
   * Make a series safe to draw from. A chart whose data has not arrived is the normal
   * case on a fresh database or when one endpoint failed, and it used to put NaN into a
   * path ("MNaN 72.0 L300 80") or -Infinity into a bar width, because an empty series
   * gives Math.max() -Infinity and a one-point series divides by length - 1 === 0.
   *
   *   span  the x divisor, never 0 — a one-point series draws a flat line
   *   min / max  finite even when the series was empty
   */
  function series(values) {
    var d = (values || []).map(Number).filter(function (v) { return isFinite(v); });
    if (!d.length) d = [0];
    return {
      d: d,
      n: d.length,
      span: Math.max(1, d.length - 1),
      min: Math.min.apply(null, d),
      max: Math.max.apply(null, d),
    };
  }

  /** Paired/grouped bars — Admin's "Posting ledger" and similar wide-bar cards. */
  function bars(vals, colors, labels, cap, group, extra) {
    group = group || 1;
    var n = vals.length / group;
    var mx = series(vals).max || 1;
    var dense = n > 16;
    var cols = [];
    for (var g = 0; g < n; g++) {
      var rowBars = [];
      for (var k = 0; k < group; k++) {
        var i = g * group + k;
        rowBars.push({ hp: ((vals[i] / mx) * 100).toFixed(1) + '%', c: Array.isArray(colors) ? colors[i % colors.length] : colors });
      }
      cols.push({ label: labels[g] || '', bars: rowBars });
    }
    return Object.assign({}, CH0, {
      isBars: true, cap: cap, cols: cols,
      gap: dense ? '3px' : '10px',
      colMax: dense ? '16px' : (group > 1 ? '30px' : '26px'),
      bw: dense ? '7px' : (group > 1 ? '9px' : '12px'),
      stats: [], legend: [], hasLegend: false,
    }, extra || {}, {
      aria: cap + ': ' + cols.map(function (c, g) { return (c.label || String(g + 1)) + ' ' + vals[g * group]; }).join(', '),
    });
  }

  /** A donut with a labelled centre — Admin's "Onboarding" and money-flow cards. */
  function donut(segs, center, centerL, cap) {
    var C = 2 * Math.PI * 34;
    var tot = segs.reduce(function (a, g) { return a + g[1]; }, 0) || 1;
    var acc = 0;
    var arcs = segs.map(function (seg) {
      var v = seg[1], c = seg[2];
      var len = (v / tot) * C;
      var o = { c: c, dash: Math.max(0, len - 1.5).toFixed(1) + ' ' + C.toFixed(1), off: (-acc).toFixed(1) };
      acc += len;
      return o;
    });
    return Object.assign({}, CH0, {
      isDonut: true, cap: cap, arcs: arcs, center: center, centerL: centerL,
      legend: segs.map(function (s) { return { label: s[0], v: String(s[1]), c: s[2] }; }),
      aria: cap + ': ' + segs.map(function (s) { return s[0] + ' ' + s[1]; }).join(', '),
    });
  }

  /** A row of progress rings — Admin's collector and food-package overview cards. */
  function rings(items, cap) {
    var C = 2 * Math.PI * 28;
    return Object.assign({}, CH0, {
      isRings: true, cap: cap,
      rings: items.map(function (it) {
        var label = it[0], pct = it[1], c = it[2];
        return { label: label, c: c, pct: Math.round(pct) + '%', dash: ((pct / 100) * C).toFixed(1) + ' ' + C.toFixed(1), aria: label + ' ' + Math.round(pct) + '%' };
      }),
    });
  }

  window.ZD.charts = { CH0: CH0, series: series, bars: bars, donut: donut, rings: rings };
})();
