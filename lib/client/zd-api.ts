/**
 * window.ZD — the only thing the screens use to talk to the server.
 *
 *   ZD.get('/api/dashboard', { range: 'month' })      → data (the `data` field, unwrapped)
 *   ZD.post('/api/postings/12/approve')               → data
 *   ZD.money(12400)                                   → "₦12,400"
 *   ZD.queue.add(posting) / ZD.queue.flush()          → offline postings for the collector app
 *
 * Writes carry the CSRF token from GET /api/session. A failed call throws an Error whose message
 * is the plain-English one the server sent, so a screen can show it as it is.
 *
 * A call that never reached the server (restarting, a dead keep-alive socket, no network) throws
 * one too, with `status: 0` and a message of our own — never the browser's bare "Failed to fetch".
 * Those are replayed once when replaying is safe: every GET, and POST /api/sync, which the server
 * keys on the device-generated reference. A write like POST /api/staff is never replayed, because
 * a request that did arrive before the socket died would create the staff member twice.
 */
import { geo } from "./geo";

export interface ApiError extends Error {
  status?: number;
  network?: boolean;
}

interface Tried {
  csrf?: boolean;
  net?: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

let csrf: string | null = null;
let sessionPromise: Promise<Json> | null = null;

function url(path: string, params?: Record<string, unknown> | null): string {
  if (!params) return path;
  const qs = Object.keys(params)
    .filter((k) => params[k] !== null && params[k] !== undefined && params[k] !== "")
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k]))}`)
    .join("&");
  return qs ? `${path}?${qs}` : path;
}

/** Reads a response body as JSON without ever throwing: an HTML error page or an empty body must
 *  surface as the message below, not as a SyntaxError nobody can act on. */
async function readJson(response: Response): Promise<Json> {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

/** fetch() rejects with a TypeError when no response was ever received. */
const isNetworkError = (e: unknown): boolean => e instanceof TypeError;

function unreachable(): ApiError {
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  const error: ApiError = new Error(
    offline
      ? "No network right now. Check the connection and try again."
      : "Could not reach the office server. It may be restarting — try again in a moment.",
  );
  error.status = 0;
  error.network = true;
  return error;
}

function failed(response: Response, payload: Json): ApiError {
  const error: ApiError = new Error(payload.error || "Something went wrong. Please try again.");
  error.status = response.status;
  // The screen shows people a sentence they can act on; the real reason, when the server is
  // willing to send one (APP_DEBUG), goes to the browser console for whoever is debugging.
  if (payload.debug) console.error(`[bg-api] ${response.status} ${response.url}:`, payload.debug);
  return error;
}

/**
 * The CSRF token and who is signed in. Pass `true` to force a refetch. A rejection is never
 * cached: one blocked /api/session must not make every write in the tab fail until a reload.
 */
function session(force?: boolean): Promise<Json> {
  if (force) sessionPromise = null;
  if (!sessionPromise) {
    const ask = () => fetch("/api/session", { credentials: "same-origin", headers: { Accept: "application/json" } });
    const pending: Promise<Json> = ask()
      // A keep-alive socket the server already closed. Idempotent, so just ask again.
      .catch((e) => {
        if (!isNetworkError(e)) throw e;
        return ask();
      })
      .then(async (response) => {
        const payload = await readJson(response);
        if (!response.ok || !payload.ok) throw failed(response, payload);
        csrf = payload.data?.csrf || null;
        return payload.data;
      })
      .catch((e) => {
        if (sessionPromise === pending) sessionPromise = null;
        throw isNetworkError(e) ? unreachable() : e;
      });
    sessionPromise = pending;
  }
  return sessionPromise;
}

/** `tried` lets each recovery fire at most once, so a loop is impossible. */
function send(method: string, path: string, body?: unknown, params?: Record<string, unknown> | null, tried: Tried = {}): Promise<Json> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const options: RequestInit = { method, credentials: "same-origin", headers };
  if (body !== undefined && body !== null) {
    if (typeof FormData !== "undefined" && body instanceof FormData) {
      options.body = body; // the browser sets the multipart Content-Type and boundary itself
    } else {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }
  }
  if (method !== "GET" && csrf) headers["X-CSRF-Token"] = csrf;

  return fetch(url(path, params), options).then(
    async (response) => {
      const payload = await readJson(response);
      if (response.ok && payload.ok) return payload.data;

      // The token rotated under this tab (a second tab signed in, or the session was lost).
      // Fetch the new one and replay once rather than making the operator retype the form.
      if (payload.code === "csrf" && !tried.csrf) {
        const stale = csrf;
        await session(true);
        if (!csrf || csrf === stale) throw failed(response, payload);
        return send(method, path, body, params, { csrf: true, net: tried.net });
      }

      // A session that timed out: take the user back to the right sign-in page. A failed login
      // is also a 401, but it is bad credentials, not an expired session.
      if (response.status === 401 && path.indexOf("/api/login/") !== 0) {
        // `ZD.loginPath` is set by whichever console is open; otherwise fall back to the door this
    // device last used. (A `document.body.dataset.login` was read here and never written
    // anywhere in the app — a middle term that could only ever be undefined.)
    const login = ZD.loginPath || lastDoor();
        if (location.pathname !== login) location.href = login;
      }
      throw failed(response, payload);
    },
    (e) => {
      if (!isNetworkError(e)) throw e;
      // Nothing came back, so we cannot know whether the server ran the request. Replay only what
      // is safe to run twice.
      const replayable = method === "GET" || path === "/api/sync";
      if (replayable && !tried.net) return send(method, path, body, params, { csrf: tried.csrf, net: true });
      throw unreachable();
    },
  );
}

function withSession(method: string, path: string, body?: unknown, params?: Record<string, unknown> | null): Promise<Json> {
  if (method === "GET" || csrf) return send(method, path, body, params);
  return session().then(() => send(method, path, body, params));
}

// ---------------------------------------------------------------- offline queue
//
// The collector app must work with no network: a collection is written to IndexedDB with a
// reference generated on the device, then pushed to POST /api/sync later. The server keys on
// that reference, so sending a batch twice is harmless.

// A fresh store name every time the queued shape changes, so a row written by an older build is
// never resurrected to fail at sync. v3 carries {card_id, days}; v2 carried {account_id, amount},
// which the server now refuses by name rather than guessing how many boxes it meant.
// v4 adds a SECOND store for savers a collector took down in the market, keyed on its own
// request_ref. A second store rather than overloading the first: the two have different shapes,
// different references and different failure modes, and a queue that holds one kind of thing is
// a queue you can reason about.
const DB_NAME = "zion-delight-v4";
const STORE = "postings";
const SAVERS = "savers";
let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("no-indexeddb"));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE)) database.createObjectStore(STORE, { keyPath: "reference" });
      if (!database.objectStoreNames.contains(SAVERS)) database.createObjectStore(SAVERS, { keyPath: "request_ref" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((e) => {
    dbPromise = null;
    throw e;
  });
  return dbPromise;
}

/** Runs one store operation. Resolves null when IndexedDB is blocked, so a caller can fall back. */
function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T> | void, name = STORE): Promise<T | null | undefined> {
  return openDb()
    .then(
      (db) =>
        new Promise<T | null | undefined>((resolve, reject) => {
          const transaction = db.transaction(name, mode);
          const result = run(transaction.objectStore(name));
          transaction.oncomplete = () => resolve(result ? result.result : undefined);
          transaction.onerror = () => reject(transaction.error);
        }),
    )
    .catch(() => null);
}

const LOCAL_KEY = "zd-queue-v4";
const LOCAL_SAVERS = "zd-savers-v4";

function localRows(key = LOCAL_KEY): Json[] {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

function saveLocalRows(rows: Json[], key = LOCAL_KEY): void {
  try {
    localStorage.setItem(key, JSON.stringify(rows));
  } catch {
    /* private mode: the queue only lives for this page */
  }
}

/** SAV-261026-YQEVV2SB, generated on the device so a repeated sync is idempotent. */
function reference(prefix: string): string {
  const now = new Date();
  const day = String(now.getFullYear()).slice(2) + String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0");
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const bytes = new Uint8Array(8);
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
  else for (let b = 0; b < 8; b++) bytes[b] = Math.floor(Math.random() * 256);
  let random = "";
  for (let i = 0; i < 8; i++) random += alphabet[bytes[i] % alphabet.length];
  return `${prefix}-${day}-${random}`;
}

const queue = {
  /** Writes a collection down. Returns the posting, with the reference it was given. */
  async add(posting: Json): Promise<Json> {
    const row = {
      ...posting,
      reference: posting.reference || reference("SAV"),
      // The full ISO time, zone included. A bare "Y-m-d H:i:s" in the device's UTC would be read
      // by the server as Lagos time, an hour early.
      posted_at: posting.posted_at || new Date().toISOString(),
      queued_at: Date.now(),
    };
    const stored = await tx("readwrite", (store) => {
      store.put(row);
    });
    if (stored === null) {
      const rows = localRows();
      rows.push(row);
      saveLocalRows(rows);
    }
    return row;
  },

  async all(): Promise<Json[]> {
    const rows = await tx<Json[]>("readonly", (store) => store.getAll());
    return rows === null ? localRows() : rows || [];
  },

  async count(): Promise<number> {
    return (await queue.all()).length;
  },

  async remove(references: string[]): Promise<void> {
    const result = await tx("readwrite", (store) => {
      references.forEach((ref) => store.delete(ref));
    });
    if (result === null) saveLocalRows(localRows().filter((row) => references.indexOf(row.reference) === -1));
  },

  /** A saver taken down in the market. The reference is made here, before anything is sent. */
  async addSaver(saver: Json): Promise<Json> {
    const row = { ...saver, request_ref: saver.request_ref || reference("SVR"), queued_at: Date.now() };
    const stored = await tx("readwrite", (store) => { store.put(row); }, SAVERS);
    if (stored === null) saveLocalRows(localRows(LOCAL_SAVERS).concat([row]), LOCAL_SAVERS);
    return row;
  },

  async savers(): Promise<Json[]> {
    const rows = await tx<Json[]>("readonly", (store) => store.getAll(), SAVERS);
    return rows === null ? localRows(LOCAL_SAVERS) : rows || [];
  },

  async removeSavers(refs: string[]): Promise<void> {
    const result = await tx("readwrite", (store) => { refs.forEach((r) => store.delete(r)); }, SAVERS);
    if (result === null) {
      saveLocalRows(localRows(LOCAL_SAVERS).filter((row) => refs.indexOf(row.request_ref as string) === -1), LOCAL_SAVERS);
    }
  },

  /**
   * Pushes everything queued, of both kinds, in one call. Accepted and duplicate references
   * leave the queue; a row the server REJECTED stays put, so the collector can see what went
   * wrong instead of losing it.
   */
  async flush(): Promise<Json> {
    if (!navigator.onLine) return { offline: true, synced: 0, failed: 0 };
    const rows = await queue.all();
    const savers = await queue.savers();
    if (!rows.length && !savers.length) return { synced: 0, failed: 0, pending: 0 };
    const data = await ZD.post("/api/sync", {
      postings: rows.slice(0, 200),
      savers: savers.slice(0, 200),
    });
    const done: string[] = data.accepted.map((a: { reference: string }) => a.reference).concat(data.duplicates);
    await queue.remove(done);

    // Reported per kind, because "3 sent" means something different for each.
    const saverResult = data.savers || { accepted: [], duplicates: [], failed: [] };
    const saversDone: string[] = saverResult.accepted
      .map((a: { request_ref: string }) => a.request_ref)
      .concat(saverResult.duplicates);
    if (saversDone.length) await queue.removeSavers(saversDone);

    return {
      synced: done.length,
      failed: data.failed.length,
      failures: data.failed,
      saversSynced: saversDone.length,
      saversFailed: saverResult.failed.length,
      saverFailures: saverResult.failed,
      round: data.round,
      pending: Math.max(0, rows.length - done.length) + Math.max(0, savers.length - saversDone.length),
    };
  },
};

/**
 * Three doors now — the super admin's, the office's and the collector's — and a signed-out
 * visitor to /admin cannot be told apart until they sign in. So the browser remembers the door
 * that last worked on this device and goes back to it. A first-ever visit gets the staff door,
 * which is the common case and the one that offers links to the other two.
 */
const DOOR_KEY = "bg-door";
const DOORS = ["/admin/login", "/staff/login", "/collector/login"];

function forgetDoor(): void {
  try {
    window.localStorage.removeItem(DOOR_KEY);
  } catch {
    // Private mode, or storage turned off. There was nothing to forget.
  }
}

function lastDoor(): string {
  try {
    const kept = window.localStorage.getItem(DOOR_KEY);
    return kept && DOORS.indexOf(kept) !== -1 ? kept : "/staff/login";
  } catch {
    // Private mode, or storage turned off. The default is a working answer, not an error.
    return "/staff/login";
  }
}

/**
 * The collector app's install prompt. The browser fires `beforeinstallprompt` once, well before
 * the screen that wants to show an "Install app" button has mounted, so the event is captured
 * eagerly at module load and held until something asks for it. iOS fires nothing at all — that
 * caller gets `null` back and falls to its own "Share → Add to Home Screen" copy.
 */
let deferredInstallPrompt: Event & { prompt(): Promise<void> } | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event as typeof deferredInstallPrompt;
  });
}

const pwa = {
  /** Registered once, only from the collector screens — see app/manifest.ts's scope. */
  registerServiceWorker(): void {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Installability is a nicety, not a requirement — a failed registration changes nothing
      // about the app actually working.
    });
  },

  /** Whether a real install prompt is ready to show right now. */
  canInstall: (): boolean => deferredInstallPrompt !== null,

  /** Shows the captured prompt. Resolves once the person has answered, either way. */
  async promptInstall(): Promise<boolean> {
    if (!deferredInstallPrompt) return false;
    const prompt = deferredInstallPrompt;
    deferredInstallPrompt = null;
    await prompt.prompt();
    return true;
  },
};

export const ZD = {
  /** Where a signed-out visitor goes when a call comes back 401. Each page sets its own. */
  loginPath: "",
  pwa,

  /** Called on sign-out. The memory is a convenience, never a rule — see lastDoor(). */
  forgetDoor,

  /** Called once a sign-in has actually succeeded, never on a failed attempt. */
  rememberDoor(path: string): void {
    try {
      if (DOORS.indexOf(path) !== -1) window.localStorage.setItem(DOOR_KEY, path);
    } catch {
      // Not being able to remember is not worth failing a sign-in over.
    }
  },

  lastDoor,

  session,

  get: (path: string, params?: Record<string, unknown> | null) => withSession("GET", path, null, params),
  post: (path: string, body?: unknown) => withSession("POST", path, body || {}),
  /** POST a FormData body (e.g. a photo upload), skipping JSON encoding. */
  postForm: (path: string, formData: FormData) => withSession("POST", path, formData),
  patch: (path: string, body?: unknown) => withSession("PATCH", path, body || {}),
  del: (path: string) => withSession("DELETE", path, null),

  async login(kind: string, body: unknown): Promise<Json> {
    await session();
    const data = await send("POST", `/api/login/${kind}`, body);
    // Signing in rotates the token. Adopt the new one and drop the cached pre-rotation payload,
    // or the next session() would hand back a dead token.
    csrf = (data && data.csrf) || csrf;
    sessionPromise = null;
    return data;
  },

  async logout(): Promise<void> {
    const data = await ZD.post("/api/logout");
    csrf = null;
    sessionPromise = null;
    // Forget which door this device used. Remembering it past a sign-out steers whoever sits
    // down next — on a shared office machine that is somebody else.
    forgetDoor();
    location.href = data.redirect;
  },

  /** Who is signed in, and whether this is a super admin viewing someone else's app. */
  whoami(force?: boolean): Promise<Json> {
    return session(force);
  },

  /** Opens a collector's own app, read-only. Both ends rotate the session, so both reload. */
  async viewAs(staffId: number): Promise<void> {
    const data = await ZD.post(`/api/impersonate/${staffId}/start`);
    csrf = (data && data.csrf) || csrf;
    sessionPromise = null;
    location.href = data.redirect;
  },

  async leaveView(): Promise<void> {
    const data = await ZD.post("/api/impersonate/stop");
    csrf = (data && data.csrf) || csrf;
    sessionPromise = null;
    location.href = data.redirect;
  },

  /** ₦12,400 — money is whole naira everywhere. */
  /**
   * Whether a posting still counts towards a card, a round or a total. Mirrors `stands` in
   * lib/server/data/types.ts — a declined posting (the money never came) and a reversed one
   * (an approved entry taken back) both stop counting, and neither is ever deleted.
   */
  stands: (status: unknown) => status === "pending" || status === "approved",

  /**
   * ₦12,400, and −₦9,350 rather than ₦-9,350: the sign belongs to the amount, not to the
   * symbol. Nothing showed a negative figure until the books did.
   */
  money: (naira: unknown) => {
    const whole = Math.round(Number(naira) || 0);
    return (whole < 0 ? "\u2212\u20a6" : "\u20a6") + Math.abs(whole).toLocaleString("en-NG");
  },

  /**
   * Mirrors `assertStrongPassword` in lib/server/auth/password.ts rule for rule, so the meter
   * shown while typing and the server's final check can never disagree. `score` is 0-4 (one
   * point per satisfied rule); `missing` lists what's still needed, in the order checked.
   */
  passwordStrength(password: unknown): { score: number; missing: string[]; label: string } {
    const value = String(password ?? "");
    const rules: [boolean, string][] = [
      [value.length >= 8, "at least 8 characters"],
      [/[a-z]/.test(value), "a lowercase letter"],
      [/[A-Z]/.test(value), "an uppercase letter"],
      [/[0-9]/.test(value), "a number"],
      [/[^A-Za-z0-9]/.test(value), "a special character"],
    ];
    const missing = rules.filter(([ok]) => !ok).map(([, label]) => label);
    const score = rules.length - missing.length;
    const labels = ["Too weak", "Weak", "Weak", "Fair", "Good", "Strong"];
    return { score, missing, label: value ? labels[score] : "" };
  },

  /** ₦1.2m / ₦94k — for chart labels and tight cards. */
  shortMoney(naira: unknown): string {
    const n = Number(naira) || 0;
    const sign = n < 0 ? "\u2212" : "";
    const size = Math.abs(n);
    if (size >= 1000000) return sign + "\u20a6" + (size / 1000000).toFixed(1).replace(/\.0$/, "") + "m";
    if (size >= 1000) return sign + "\u20a6" + Math.round(size / 1000) + "k";
    return sign + "\u20a6" + size;
  },

  /** 29 Oct 2026 */
  date(value: unknown): string {
    if (!value) return "";
    const d = new Date(String(value).replace(" ", "T"));
    if (isNaN(d.getTime())) return String(value);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  },

  initials: (name: unknown) =>
    String(name || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join(""),

  today(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  },

  geo,
  reference,
  queue,
  // Filled in by zd-charts.ts.
  charts: {} as Json,
};

if (typeof window !== "undefined") (window as unknown as { ZD: typeof ZD }).ZD = ZD;
