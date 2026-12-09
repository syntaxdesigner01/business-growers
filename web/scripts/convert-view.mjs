// One-time tool: turns a design file in ../views/<Name>.html into a React component at
// components/views/<Name>.tsx. The template becomes JSX, the logic class is carried over as it is.
// Run: node scripts/convert-view.mjs Main About Contact ...   (from web/)
//
// What the old engine (dc-lite.js) did with each construct is reproduced by the helpers in
// lib/client/dc.tsx, so the output behaves like the original. Once converted, the .tsx file is the
// source and this script is not needed again.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const VIEWS = path.join(ROOT, "views");
const OUT = path.resolve(import.meta.dirname, "../components/views");

// Same table as app/routes.php and View::rewrite().
const ROUTES = {
  "Main.html": "/", "About.html": "/about", "Contact.html": "/contact", "Privacy.html": "/privacy",
  "AdminLogin.html": "/staff/login", "CollectorLogin.html": "/collector/login",
  "Admin.html": "/admin", "Collector.html": "/collector",
};
const LOGIN = { Admin: "/staff/login", Collector: "/collector/login" };
const IMAGES = {
  "6a82613e": "logo.png", a80357e9: "market-woman-stall.jpg", "63a0bad1": "fruit-seller-naira.jpg",
  b9d305d1: "pepper-seller.jpg", "89a2bd95": "calabash-woman.jpg", f519be06: "plantain-seller.jpg",
  "1ec07524": "food-seller-grill.jpg", "81b8bd67": "wheelbarrow.jpg", b60b8d18: "mother-daughter-shop.jpg",
  fcfb5318: "tailor.jpg",
};

// ---------- source preparation (what app/View.php did) ----------
function resolveIncludes(src) {
  return src.replace(/<!--include:(\w+)(?:\s+(\{.*?\}))?-->/g, (_, name, json) => {
    let html = fs.readFileSync(path.join(VIEWS, "partials", `${name}.html`), "utf8");
    const params = json ? JSON.parse(json) : {};
    for (const [key, value] of Object.entries(params)) html = html.split(`{{partial:${key}}}`).join(String(value));
    return html;
  });
}

function rewrite(s) {
  s = s.replace(/(?:\.\/)?([A-Za-z]+)\.html/g, (m, name) => ROUTES[`${name}.html`] ?? m);
  return s.replace(/\/_blob\/([0-9a-f]{8})[0-9a-f-]*/g, (m, id) => (IMAGES[id] ? `/assets/img/${IMAGES[id]}` : m));
}

// ---------- entities ----------
const NAMED = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", middot: "·", mdash: "—", ndash: "–",
  times: "×", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", rsaquo: "›", lsaquo: "‹", larr: "←", rarr: "→",
  hellip: "…", copy: "©", reg: "®", trade: "™", bull: "•", check: "✓", uarr: "↑", darr: "↓",
};
function decode(s) {
  if (!s.includes("&")) return s;
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    if (e in NAMED) return NAMED[e];
    console.warn(`  unknown entity ${m}`);
    return m;
  });
}

// ---------- parser: the same one dc-lite used ----------
const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
function parse(html) {
  const root = { tag: "#root", attrs: [], children: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:.-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|([^<]+|<)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].slice(0, 4) === "<!--") continue;
    const top = stack[stack.length - 1];
    if (m[5] !== undefined) { top.children.push({ tag: "#text", text: decode(m[5]) }); continue; }
    const tag = m[2];
    if (m[1] === "/") {
      for (let i = stack.length - 1; i > 0; i--) if (stack[i].tag === tag) { stack.length = i; break; }
      continue;
    }
    const attrs = [];
    const ar = /([^\s=>\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    let a;
    while ((a = ar.exec(m[3] || ""))) {
      const v = a[2] !== undefined ? a[2] : a[3] !== undefined ? a[3] : a[4] !== undefined ? a[4] : "";
      attrs.push([a[1], decode(v)]);
    }
    const node = { tag, attrs, children: [] };
    top.children.push(node);
    if (m[4] !== "/" && !VOID.has(tag.toLowerCase())) stack.push(node);
  }
  return root;
}

// ---------- expressions ----------
const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
const WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
const IDENT = /^[A-Za-z_$][\w$]*$/;

function expr(p, scope) {
  p = p.trim();
  if (p === "true" || p === "false" || p === "null") return p;
  if (/^-?\d+(\.\d+)?$/.test(p)) return p;
  if (/^(['"]).*\1$/.test(p)) return JSON.stringify(p.slice(1, -1));
  if (!/^[\w$.\-]+$/.test(p)) { console.warn(`  cannot read {{${p}}} — left empty`); return "undefined"; }
  const [head, ...rest] = p.split(".");
  let out = scope.has(head) ? scope.get(head) : IDENT.test(head) ? `v.${head}` : `v[${JSON.stringify(head)}]`;
  for (const seg of rest) out += IDENT.test(seg) ? `?.${seg}` : `?.[${JSON.stringify(seg)}]`;
  return out;
}

const tpl = (s) => s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
/** "text {{a}} more" → a template literal that reads the way dc-lite's interp() did. */
function interpolated(raw, scope) {
  let out = "";
  let last = 0;
  for (const m of raw.matchAll(HOLE)) {
    out += tpl(raw.slice(last, m.index)) + "${S(" + expr(m[1], scope) + ")}";
    last = m.index + m[0].length;
  }
  return "`" + out + tpl(raw.slice(last)) + "`";
}

// ---------- attribute names ----------
const HTML_NAMES = {
  class: "className", for: "htmlFor", tabindex: "tabIndex", maxlength: "maxLength", minlength: "minLength",
  colspan: "colSpan", rowspan: "rowSpan", readonly: "readOnly", autocomplete: "autoComplete", autofocus: "autoFocus",
  inputmode: "inputMode", enctype: "encType", novalidate: "noValidate", spellcheck: "spellCheck",
  contenteditable: "contentEditable", srcset: "srcSet", crossorigin: "crossOrigin", referrerpolicy: "referrerPolicy",
  datetime: "dateTime", frameborder: "frameBorder", allowfullscreen: "allowFullScreen", playsinline: "playsInline",
  charset: "charSet", "http-equiv": "httpEquiv", "accept-charset": "acceptCharset", cellpadding: "cellPadding",
  cellspacing: "cellSpacing", usemap: "useMap", accesskey: "accessKey", formaction: "formAction", enterkeyhint: "enterKeyHint",
};
const BOOLEAN = new Set("disabled hidden readOnly required multiple selected autoFocus open checked defaultChecked allowFullScreen playsInline noValidate".split(" "));
const BLOCK = new Set("div p section ul ol li table thead tbody tfoot tr td th h1 h2 h3 h4 h5 h6 header footer nav aside main form article figure hr details summary".split(" "));
const NO_TEXT_PARENT = new Set("table thead tbody tfoot tr colgroup select optgroup svg g defs lineargradient radialgradient clippath mask pattern filter symbol".split(" "));
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

function jsxName(name, svg) {
  if (name === "class") return "className";
  if (name === "for") return "htmlFor";
  if (name.startsWith("data-") || name.startsWith("aria-")) return name;
  if (name === "xlink:href") return "xlinkHref";
  if (name === "xml:space") return "xmlSpace";
  if (name === "xmlns:xlink") return "xmlnsXlink";
  if (svg) return camel(name);
  return HTML_NAMES[name] ?? (name.includes("-") ? camel(name) : name);
}

// ---------- style ----------
function splitDeclarations(text) {
  const out = []; let depth = 0, quote = "", start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) { if (ch === quote) quote = ""; }
    else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (ch === ";" && depth === 0) { out.push(text.slice(start, i)); start = i + 1; }
  }
  out.push(text.slice(start));
  return out.filter((d) => d.trim() !== "");
}
function styleObject(text) {
  const entries = [];
  for (const d of splitDeclarations(text)) {
    const c = d.indexOf(":");
    if (c < 0) continue;
    const name = d.slice(0, c).trim(), val = d.slice(c + 1).trim();
    if (!name || val === "") continue;
    const key = name.startsWith("--") ? name : name.replace(/^-ms-/, "ms-").replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
    entries.push(`${JSON.stringify(key)}:${JSON.stringify(val)}`);
  }
  return `{${entries.join(",")}}`;
}

// ---------- JSX ----------
let warnings = 0;
function attrs(node, scope, svg) {
  const tl = node.tag.toLowerCase();
  const out = [];
  const names = node.attrs.map(([n]) => n);
  let controlled = false;
  for (const [name, raw] of node.attrs) {
    if (name.startsWith("hint-")) continue;
    const whole = raw.match(WHOLE);
    const hasHole = raw.includes("{{");

    if (/^on[A-Z]/.test(name)) {
      if (whole) out.push(`${name}={E(${expr(whole[1], scope)})}`);
      continue;
    }
    if (name === "ref") {
      if (whole) out.push(`ref={R(${expr(whole[1], scope)})}`);
      continue;
    }
    if (name === "style") {
      if (!hasHole) out.push(`style={${styleObject(raw)}}`);
      else if (whole) out.push(`style={css(${expr(whole[1], scope)})}`);
      else out.push(`style={css(${interpolated(raw, scope)})}`);
      continue;
    }
    if ((tl === "input" || tl === "textarea" || tl === "select") && name === "value") {
      if (whole) { out.push(`value={V(${expr(whole[1], scope)})}`); controlled = true; }
      else out.push(hasHole ? `defaultValue={${interpolated(raw, scope)}}` : `defaultValue=${JSON.stringify(raw)}`);
      continue;
    }
    if (tl === "input" && name === "checked") {
      if (whole) { out.push(`checked={C(${expr(whole[1], scope)})}`); controlled = true; }
      else out.push("defaultChecked");
      continue;
    }

    const jn = jsxName(name, svg);
    if (!hasHole) {
      if (raw === "" && (BOOLEAN.has(jn) || name === "hidden")) out.push(jn);
      else if (/^[^"&\\\n{}<>]*$/.test(raw)) out.push(`${jn}="${raw}"`);
      else out.push(`${jn}={${JSON.stringify(raw)}}`);
    } else if (whole) {
      const e = expr(whole[1], scope);
      out.push(BOOLEAN.has(jn) ? `${jn}={B(${e})}` : `${jn}={A(${e})}`);
    } else {
      out.push(`${jn}={${interpolated(raw, scope)}}`);
    }
  }
  // An input given a value but no handler of its own still needs one for React.
  if (controlled && !names.includes("onChange")) out.push("onChange={NOOP}");
  return out.length ? " " + out.join(" ") : "";
}

function children(nodes, scope, parentTag, svg) {
  const out = [];
  const noText = NO_TEXT_PARENT.has(parentTag.toLowerCase());
  nodes.forEach((node, i) => {
    if (node.tag === "#text") {
      let text = node.text;
      if (parentTag.toLowerCase() !== "textarea" && parentTag.toLowerCase() !== "pre") text = text.replace(/\s+/g, " ");
      if (text.trim() === "") {
        if (noText || i === 0 || i === nodes.length - 1) return;
        const near = [nodes[i - 1], nodes[i + 1]];
        if (near.some((n) => n && n.tag !== "#text" && BLOCK.has(n.tag.toLowerCase()))) return;
        out.push('{" "}');
        return;
      }
      out.push(text.includes("{{") ? `{${interpolated(text, scope)}}` : `{${JSON.stringify(text)}}`);
      return;
    }
    const tl = node.tag.toLowerCase();
    if (tl === "helmet") return;
    if (tl === "sc-if") {
      const raw = node.attrs.find(([n]) => n === "value")?.[1] ?? "";
      const w = raw.match(WHOLE);
      const test = w ? `T(${expr(w[1], scope)})` : `T(${interpolated(raw, scope)})`;
      out.push(`{${test} ? (<>${children(node.children, scope, parentTag, svg)}</>) : null}`);
      return;
    }
    if (tl === "sc-for") {
      const raw = node.attrs.find(([n]) => n === "list")?.[1] ?? "";
      const as = node.attrs.find(([n]) => n === "as")?.[1] ?? "item";
      const w = raw.match(WHOLE);
      const list = w ? expr(w[1], scope) : "[]";
      const inner = new Map(scope);
      const js = "_" + as.replace(/[^\w$]/g, "_");
      inner.set(as, js);
      inner.set("$index", "$index");
      out.push(`{L(${list}).map((${js}, $index) => (<Fragment key={$index}>${children(node.children, inner, parentTag, svg)}</Fragment>))}`);
      return;
    }
    const inSvg = svg || tl === "svg";
    const tag = inSvg ? node.tag : tl;
    const a = attrs(node, scope, inSvg);
    if (VOID.has(tl)) { out.push(`<${tag}${a} />`); return; }
    const kids = children(node.children, scope, tag, inSvg && tl !== "foreignobject");
    out.push(kids === "" ? `<${tag}${a}></${tag}>` : `<${tag}${a}>${kids}</${tag}>`);
  });
  return out.join("\n");
}

// ---------- one file ----------
function convert(name) {
  console.log(`${name}`);
  let src = fs.readFileSync(path.join(VIEWS, `${name}.html`), "utf8");
  src = rewrite(resolveIncludes(src));
  const body = /<x-dc>([\s\S]*)<\/x-dc>/.exec(src)?.[1] ?? "";
  const logic = /<script type="text\/x-dc"[^>]*data-props='[^']*'[^>]*>([\s\S]*?)<\/script>/.exec(src)?.[1]
    ?? "class Component extends DCLogic { renderVals(){ return {}; } }";
  const jsx = children(parse(body.trim()).children, new Map(), "#root", false);
  const wrapped = `(\n<>\n${jsx}\n</>\n)`;

  const login = LOGIN[name];
  const file = `// @ts-nocheck
/* eslint-disable */
"use client";
// Generated from views/${name}.html by scripts/convert-view.mjs. This file is the source from now on.
import { Fragment } from "react";
import { A, B, C, DCLogic, E, L, NOOP, R, S, T, V, createView, css } from "@/lib/client/dc";
import { ZD } from "@/lib/client/zd-api";
import "@/lib/client/zd-charts";

${logic.trim()}

export default createView(Component, (v) => ${wrapped}${login ? `, ${JSON.stringify(login)}` : ""});
`;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `${name}.tsx`), file);
  console.log(`  → components/views/${name}.tsx (${(file.length / 1024).toFixed(0)} KB)`);
}

const names = process.argv.slice(2);
if (names.length === 0) { console.error("usage: node scripts/convert-view.mjs <View> ..."); process.exit(1); }
names.forEach(convert);
void warnings;
