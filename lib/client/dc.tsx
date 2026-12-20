"use client";

/**
 * The runtime for the screens. Each screen is a class with a `renderVals()` that returns every
 * value the markup reads, and a template (generated from the old design file) that only reads
 * them. This file holds what both need, and behaves like the old dc-lite engine:
 *
 *   - setState() updates this.state at once (React's own would not until the next render),
 *     then re-renders; several calls in one tick make one render
 *   - the helpers below reproduce how dc-lite turned a value into text, an attribute or a
 *     condition, so the ported markup reads exactly as it did
 */
import React, { useEffect, useReducer, useRef, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { ZD } from "./zd-api";
import "./zd-charts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** {{x}} in text or in the middle of an attribute: nothing for null/false, else the text. */
export const S = (x: unknown): string => (x == null || x === false ? "" : String(x));

/** {{x}} filling a whole attribute: omitted for false/null, empty for true, else the text. */
export const A = (x: unknown): string | undefined => (x === false || x == null ? undefined : x === true ? "" : String(x));

/** A yes/no attribute such as `disabled`: present unless the value is false or null. */
export const B = (x: unknown): boolean => !(x === false || x == null);

/** <sc-if value="{{x}}">: truthy, and not the text "false". */
export const T = (x: unknown): boolean => !!x && x !== "false";

/** An event handler: used if it is a function, ignored otherwise. */
export const E = (x: unknown): Any => (typeof x === "function" ? x : undefined);

/** <sc-for list="{{x}}">: a missing list is an empty one. */
export const L = (x: unknown): Any[] => (x as Any[]) || [];

/** value="{{x}}" on an input: always text, never undefined, so the input stays controlled. */
export const V = (x: unknown): string => (x == null ? "" : String(x));

/** checked="{{x}}" */
export const C = (x: unknown): boolean => !!x && x !== "false";

/** An input that has a value but no handler of its own still needs one for React. */
export const NOOP = (): void => undefined;

/**
 * ref="{{fn}}": the old engine called the function once per element, and again only if a different
 * function arrived. React calls a ref callback again whenever the callback itself is new, so each
 * function gets one stable wrapper and the element remembers which function it already ran.
 */
const wrappers = new WeakMap<object, (el: Element | null) => void>();
export function R(fn: unknown): ((el: Element | null) => void) | undefined {
  if (typeof fn !== "function") return undefined;
  let wrapper = wrappers.get(fn);
  if (!wrapper) {
    wrapper = (el) => {
      const mark = el as unknown as { __ref?: unknown } | null;
      if (mark && mark.__ref !== fn) {
        mark.__ref = fn;
        fn(el);
      }
    };
    wrappers.set(fn, wrapper);
  }
  return wrapper;
}

/** Splits a CSS declaration list on `;`, leaving alone any inside quotes or brackets (data: URLs). */
function declarations(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote = "";
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (ch === ";" && depth === 0) {
      out.push(text.slice(start, i));
      start = i + 1;
    }
  }
  out.push(text.slice(start));
  return out.filter((d) => d.trim() !== "");
}

const cache = new Map<string, CSSProperties>();

/** style="…" built from live data: a string of declarations becomes React's style object. */
export function css(value: unknown): CSSProperties | undefined {
  if (value == null || value === false || value === "") return undefined;
  if (typeof value === "object") return value as CSSProperties;
  const text = String(value);
  const known = cache.get(text);
  if (known) return known;
  const style: Record<string, string> = {};
  for (const declaration of declarations(text)) {
    const colon = declaration.indexOf(":");
    if (colon < 0) continue;
    const name = declaration.slice(0, colon).trim();
    const val = declaration.slice(colon + 1).trim();
    if (!name || val === "") continue;
    const key = name.startsWith("--")
      ? name
      : name
          .replace(/^-ms-/, "ms-")
          .replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    style[key] = val;
  }
  if (cache.size > 2000) cache.clear();
  cache.set(text, style as CSSProperties);
  return style as CSSProperties;
}

/** The base of every screen's logic class. */
export class DCLogic extends React.Component<Any, Any> {
  declare props: Any;
  private __rendered = false;
  private __state: Any = {};

  // React copies its own (never updated) state onto the instance before every render. This class
  // keeps the real state itself, so once the first render has happened that copy is ignored.
  // @ts-expect-error React declares `state` as a field; an accessor is the point (see above).
  get state(): Any {
    return this.__state;
  }
  set state(value: Any) {
    if (!this.__rendered) this.__state = value;
  }
  /** Set by createView: asks the wrapping function component to render again. */
  __notify: (() => void) | null = null;

  constructor(props: Any) {
    super(props);
  }

  setState(partial: Any, callback?: () => void): void {
    const update = typeof partial === "function" ? partial(this.state, this.props) : partial;
    this.__state = Object.assign({}, this.__state, update);
    if (this.__rendered && this.__notify) {
      this.__notify();
      if (callback) setTimeout(callback, 0);
    } else if (this.__rendered) this.forceUpdate(callback);
    else if (callback) callback();
  }

  renderVals(): Any {
    return {};
  }

  render(): ReactNode {
    this.__rendered = true;
    const template = (this.constructor as unknown as { template: (v: Any) => ReactNode }).template;
    return template(this.renderVals() || {});
  }
}

/**
 * Wraps a screen's logic class and template into the component a page renders. `login` is where a
 * signed-out visitor is sent when the server answers 401 — a starting point only. A screen that
 * learns who is signed in may set `ZD.loginPath` itself afterwards (the console does, once it
 * knows whether this is the super admin), so this is applied on the first render and not on
 * every one, which would undo it.
 */
export function createView(Component: ComponentType<Any> & { template?: unknown }, template: (v: Any) => ReactNode, login?: string) {
  Component.template = template;
  return function View() {
    const ref = useRef<Any>(null);
    const [, tick] = useReducer((n: number) => n + 1, 0);
    const applied = useRef(false);
    if (login && !applied.current) {
      applied.current = true;
      ZD.loginPath = login;
    }
    useEffect(() => {
      const instance = ref.current;
      if (instance) instance.__notify = tick;
      (window as Any).__dc = instance; // handy in the browser console while developing
      const leaving = () => {
        if (typeof instance?.componentWillUnmount === "function") instance.componentWillUnmount();
      };
      window.addEventListener("pagehide", leaving);
      return () => window.removeEventListener("pagehide", leaving);
    }, []);
    return <Component ref={ref} />;
  };
}
