/*!
 * dc-lite.js — a small runtime for the Business Growers screen templates.
 *
 * Each screen in /views is one "Design Component" file:
 *   - markup inside <x-dc> with {{holes}}, <sc-if value="{{flag}}"> and <sc-for list="{{items}}" as="item">
 *   - a logic class (class Component extends DCLogic) whose renderVals() returns everything the markup needs
 *
 * The PHP layout (app/View.php) prints the markup into <script id="dc-template"> and the class into
 * <script id="dc-logic">. This file parses the markup once, then re-renders on every setState(),
 * patching the live DOM in place so focus, caret and scroll positions survive.
 *
 * Supported: {{a.b.c}} lookups, {{ $index }}, whole-value attribute bindings (functions, booleans, numbers),
 * on* events (onClick, onChange, onInput, onFocus, onBlur, onMouseMove, onMouseEnter, onMouseLeave, onKeyDown,
 * onSubmit, ...), ref="{{fn}}" callback refs, componentDidMount / componentDidUpdate / componentWillUnmount,
 * SVG (namespaced), controlled value / checked.
 */
(function () {
  'use strict';

  var VOID = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, source: 1, track: 1, wbr: 1 };
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var XLINK_NS = 'http://www.w3.org/1999/xlink';
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  var EVENTS = {
    onClick: 'click', onDoubleClick: 'dblclick', onInput: 'input', onSubmit: 'submit', onFocus: 'focus', onBlur: 'blur',
    onKeyDown: 'keydown', onKeyUp: 'keyup', onMouseMove: 'mousemove', onMouseEnter: 'mouseenter', onMouseLeave: 'mouseleave',
    onMouseOver: 'mouseover', onMouseOut: 'mouseout', onMouseDown: 'mousedown', onMouseUp: 'mouseup',
    onPointerDown: 'pointerdown', onPointerUp: 'pointerup', onPointerMove: 'pointermove', onTouchStart: 'touchstart', onTouchEnd: 'touchend'
  };

  // ---------- entities ----------
  var decoder = document.createElement('textarea');
  function decode(s) {
    if (s.indexOf('&') === -1) return s;
    decoder.innerHTML = s;
    return decoder.value;
  }

  // ---------- parser: markup text -> tree (keeps tag/attribute case for SVG) ----------
  function parse(html) {
    var root = { tag: '#root', attrs: [], children: [] };
    var stack = [root];
    var re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:.-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|([^<]+|<)/g;
    var m;
    while ((m = re.exec(html))) {
      if (m[0].charAt(1) === '!' && m[0].slice(0, 4) === '<!--') continue;
      var top = stack[stack.length - 1];
      if (m[5] !== undefined) { top.children.push({ tag: '#text', text: decode(m[5]) }); continue; }
      var tag = m[2];
      if (m[1] === '/') {
        for (var i = stack.length - 1; i > 0; i--) { if (stack[i].tag === tag) { stack.length = i; break; } }
        continue;
      }
      var attrs = [];
      var ar = /([^\s=>\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
      var a;
      while ((a = ar.exec(m[3] || ''))) {
        var v = a[2] !== undefined ? a[2] : a[3] !== undefined ? a[3] : a[4] !== undefined ? a[4] : '';
        attrs.push([a[1], decode(v)]);
      }
      var node = { tag: tag, attrs: attrs, children: [] };
      top.children.push(node);
      if (m[4] !== '/' && !VOID[tag.toLowerCase()]) stack.push(node);
    }
    return root;
  }

  // ---------- lookups ----------
  function lookup(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    if (/^(['"]).*\1$/.test(path)) return path.slice(1, -1);
    var parts = path.split('.');
    var cur = scope[parts[0]];
    for (var i = 1; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }
  function interp(text, scope) {
    return text.replace(HOLE, function (_, p) { var v = lookup(p, scope); return v == null || v === false ? '' : String(v); });
  }
  function attr(node, name) {
    for (var i = 0; i < node.attrs.length; i++) if (node.attrs[i][0] === name) return node.attrs[i][1];
    return null;
  }
  function attrValue(node, name, scope) {
    var raw = attr(node, name);
    if (raw == null) return undefined;
    var w = raw.match(WHOLE);
    return w ? lookup(w[1], scope) : interp(raw, scope);
  }

  // ---------- template tree + values -> virtual nodes ----------
  function build(nodes, scope, out, inSvg) {
    for (var n = 0; n < nodes.length; n++) {
      var node = nodes[n];
      if (node.tag === '#text') {
        var t = node.text.indexOf('{{') === -1 ? node.text : interp(node.text, scope);
        if (t !== '') out.push({ text: t });
        continue;
      }
      var tl = node.tag.toLowerCase();
      if (tl === 'helmet') continue;
      if (tl === 'sc-if') {
        var cond = attrValue(node, 'value', scope);
        if (cond && cond !== 'false') build(node.children, scope, out, inSvg);
        continue;
      }
      if (tl === 'sc-for') {
        var list = attrValue(node, 'list', scope) || [];
        var as = attr(node, 'as') || 'item';
        for (var i = 0; i < list.length; i++) {
          var sc = Object.create(scope);
          sc[as] = list[i];
          sc.$index = i;
          build(node.children, sc, out, inSvg);
        }
        continue;
      }
      var svg = inSvg || tl === 'svg';
      var v = { tag: svg ? node.tag : tl, svg: svg, attrs: {}, on: {}, props: {}, ref: null, children: [] };
      for (var k = 0; k < node.attrs.length; k++) {
        var name = node.attrs[k][0], raw = node.attrs[k][1];
        if (name.slice(0, 5) === 'hint-') continue;
        var whole = raw.match(WHOLE);
        if (/^on[A-Z]/.test(name)) {
          if (whole) { var fn = lookup(whole[1], scope); if (typeof fn === 'function') v.on[name] = fn; }
          continue;
        }
        if (name === 'ref') {
          if (whole) { var rf = lookup(whole[1], scope); if (typeof rf === 'function') v.ref = rf; }
          continue;
        }
        var val = whole ? lookup(whole[1], scope) : interp(raw, scope);
        if (name === 'value' && (tl === 'input' || tl === 'textarea' || tl === 'select')) {
          if (whole) v.props.value = val == null ? '' : String(val);
          else v.props.defaultValue = val;
          continue;
        }
        if (name === 'checked' && tl === 'input') { v.props.checked = !!val && val !== 'false'; continue; }
        if (val === false || val == null) continue;
        if (name === 'className') name = 'class';
        if (name === 'htmlFor') name = 'for';
        v.attrs[name] = val === true ? '' : String(val);
      }
      build(node.children, scope, v.children, svg && tl !== 'foreignobject');
      out.push(v);
    }
  }

  // ---------- virtual nodes -> live DOM (patch in place) ----------
  var pendingRefs = [];
  function eventName(prop, el) {
    if (prop === 'onChange') {
      var tg = el.tagName;
      if (tg === 'TEXTAREA' || (tg === 'INPUT' && !/^(checkbox|radio|file|range|color|date|datetime-local|month|time|week)$/i.test(el.type))) return 'input';
      return 'change';
    }
    return EVENTS[prop] || prop.slice(2).toLowerCase();
  }
  function create(v) {
    if (v.text !== undefined) return document.createTextNode(v.text);
    var el = v.svg ? document.createElementNS(SVG_NS, v.tag) : document.createElement(v.tag);
    el.__key = v.tag + (v.svg ? ':svg' : '');
    update(el, v, true);
    return el;
  }
  function update(el, v, fresh) {
    var old = el.__attrs || {};
    for (var k in old) if (!(k in v.attrs)) el.removeAttribute(k);
    for (var a in v.attrs) {
      if (old[a] === v.attrs[a]) continue;
      if (v.svg && a.indexOf('xlink:') === 0) el.setAttributeNS(XLINK_NS, a, v.attrs[a]);
      else el.setAttribute(a, v.attrs[a]);
    }
    el.__attrs = v.attrs;
    var bound = el.__bound || (el.__bound = {});
    el.__on = {};
    for (var p in v.on) {
      var type = eventName(p, el);
      el.__on[type] = v.on[p];
      if (!bound[type]) {
        bound[type] = true;
        el.addEventListener(type, (function (t) { return function (e) { var h = el.__on[t]; if (h) h(e); }; })(type));
      }
    }
    patchChildren(el, v.children);
    if ('value' in v.props && el.value !== v.props.value) el.value = v.props.value;
    if (fresh && 'defaultValue' in v.props && v.props.defaultValue != null) el.value = v.props.defaultValue;
    if ('checked' in v.props && el.checked !== v.props.checked) el.checked = v.props.checked;
    if (v.ref && el.__ref !== v.ref) { el.__ref = v.ref; pendingRefs.push([v.ref, el]); }
  }
  function patchChildren(el, list) {
    var kids = el.childNodes;
    for (var i = 0; i < list.length; i++) {
      var v = list[i], cur = kids[i];
      if (!cur) { el.appendChild(create(v)); continue; }
      if (v.text !== undefined) {
        if (cur.nodeType === 3) { if (cur.nodeValue !== v.text) cur.nodeValue = v.text; }
        else el.replaceChild(document.createTextNode(v.text), cur);
        continue;
      }
      if (cur.nodeType !== 1 || cur.__key !== v.tag + (v.svg ? ':svg' : '')) { el.replaceChild(create(v), cur); continue; }
      update(cur, v, false);
    }
    while (kids.length > list.length) el.removeChild(el.lastChild);
  }

  // ---------- component base ----------
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (partial, cb) {
    var upd = typeof partial === 'function' ? partial(this.state, this.props) : partial;
    this.state = Object.assign({}, this.state, upd);
    schedule(this, cb);
  };
  DCLogic.prototype.forceUpdate = function (cb) { schedule(this, cb); };

  function schedule(inst, cb) {
    if (cb) (inst.__cbs || (inst.__cbs = [])).push(cb);
    if (!inst.__mounted || inst.__queued) return;
    inst.__queued = true;
    Promise.resolve().then(function () {
      inst.__queued = false;
      inst.__render();
      if (typeof inst.componentDidUpdate === 'function') inst.componentDidUpdate();
      var cbs = inst.__cbs || []; inst.__cbs = [];
      cbs.forEach(function (f) { f(); });
    });
  }

  // ---------- mount ----------
  function mount() {
    var tplEl = document.getElementById('dc-template');
    var logicEl = document.getElementById('dc-logic');
    var host = document.getElementById('app');
    if (!tplEl || !logicEl || !host) return;

    var tree = parse(tplEl.textContent);
    var defs = {};
    try { defs = JSON.parse(logicEl.getAttribute('data-props') || '{}'); } catch (e) { defs = {}; }
    var props = {};
    Object.keys(defs).forEach(function (k) { if (k.charAt(0) !== '$' && defs[k] && 'default' in defs[k]) props[k] = defs[k].default; });

    var Component = new Function('DCLogic', logicEl.textContent + '\n;return Component;')(DCLogic);
    var inst = new Component(props);
    if (!inst.props) inst.props = props;

    inst.__render = function () {
      var vals = inst.renderVals() || {};
      var scope = Object.assign(Object.create(null), vals);
      var out = [];
      build(tree.children, scope, out, false);
      pendingRefs = [];
      patchChildren(host, out);
      var refs = pendingRefs; pendingRefs = [];
      refs.forEach(function (r) { r[0](r[1]); });
    };
    inst.__render();
    inst.__mounted = true;
    if (typeof inst.componentDidMount === 'function') inst.componentDidMount();
    window.addEventListener('pagehide', function () { if (typeof inst.componentWillUnmount === 'function') inst.componentWillUnmount(); });
    window.__dc = inst; // handy in the browser console while developing
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
