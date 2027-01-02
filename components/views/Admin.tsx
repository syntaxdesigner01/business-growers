// @ts-nocheck
/* eslint-disable */
"use client";
// Generated from views/Admin.html by scripts/convert-view.mjs. This file is the source from now on.
import { Fragment } from "react";
import { A, B, C, DCLogic, E, L, NOOP, R, S, T, V, createView, css } from "@/lib/client/dc";
import { ZD } from "@/lib/client/zd-api";
import { NameFields } from "../NameFields";
import { joinName, nameBody, nameComplete, partsOf } from "@/lib/names";
import "@/lib/client/zd-charts";

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { sec: 'dashboard', sub: 'overview', role: 'super', chart: 'month', saveTab: 'all', custTab: 'all', sel: null, wTab: 'pending', wStatus: {}, lTab: 'all',
      rp: null, rpSaved: null, rpMsg: '', smSel: null, smSt: {}, smConf: null, smMk: {}, smToast: '', mktName: '', mktToast: '',
      cmAud: 'one', cmTpl: { sms: 'received', email: 'statement' }, cmLang: 'en', cmEdit: {}, cmWhen: 'now', cmAt: '', cmMarket: '', cmSent: { sms: [], email: [] }, cmToast: '',
      kyc: {}, kycQ: '', kycOpen: false, stQ: '', stOpenS: false, lnExtra: [], lnToast: '', stOver: {}, stSusp: {}, stDel: {}, stEditing: false, stDraft: null, stConfirm: false, stToast: '', stUndo: null, pcOpenS: false, pc: {}, pcQ: '', pcList: false, lgNew: [], lgToast: '', hov: {}, rowMenu: null, lnPay: {}, rmCol: 'all', lgSt: {}, lgMenu: null, lgCol: 'all', lgStat: 'all', lnTab: 'req', lnSt: {}, lnMo: {}, rem: {},
      custDetailsOpen: false, custDetails: null, custEditing: false, custDraft: null, custBusy: false, custError: '',
      staffTab: 'all', staffSel: null, ob: { step: 1, type: 'customer', pkg: 'none', mk: {} },
      // `finish`, not `fin`: `fin` is the Finance period filter below, and two different things
      // under one key meant this dialog was permanently open and the period object got clobbered.
      finish: null,
      cardFilter: 'all', cardSel: null, cardBoxes: null, boxSel: null,
      newCard: { open: false, customerId: null, q: '', listOpen: false, amount: '' }, cardToast: '',
      navOpen: false,
      // The books are always read for a period; every Finance screen shares this one.
      fin: { period: 'this_month', from: '', to: '' }, finData: null, finBusy: false, finError: '',
      stream: null, streamBusy: false, streamPage: 1, streamKind: 'all', streamWho: 'all',
      spendForm: { category: 'transport', amount: '', spentAt: '', method: 'cash', payee: '', marketId: '', staffId: '', note: '' },
      spendCat: 'all', spendToast: '',
      payMonth: ZD.today().slice(0, 7), payroll: null, payBusy: false, payToast: '',
      addStaff: { staffId: '', amount: '' },
      cashBook: null, cashBookBusy: false, recon: null, reconBusy: false, reconSort: 'day',
      am: null, cnt: null, pb: null, wo: null, rmOpenCol: null, rmPayMenu: null, rmPayNote: null, finKyc: null,
      stKyc: null, stKycBusy: false, stKycError: '',
      // The day a round is looked at, and the ledger's range. Read server-side, so each is a
      // real filter and not a label: see componentDidUpdate.
      rmDate: ZD.today(), day: null, dayBusy: false,
      // The days before it, newest first, so a round stays on the page after midnight.
      rmPast: null, rmPastBusy: false, rmPastError: '',
      lgFrom: '', lgTo: '', lgRange: null, lgBusy: false,
      freshAt: null,
      // History: what is asked for, and the pages read so far. Filtered by the server.
      hs: { q: '', day: '', who: '', kind: '' }, hsData: null, hsBusy: false, hsError: '',
      api: Component.emptyApi(), loaded: false, apiError: '', busy: '', toast: '' };
  }

  // Everything on this screen comes from PHP. Until the first load lands, the shapes
  // below keep renderVals() working with nothing in them.
  static emptyApi() {
    return { me: null, badges: {}, markets: [], settings: {}, permissions: {},
      dash: null, customers: [], custCounts: {}, postings: [], staff: [], perf: [], withdrawals: [],
      wCounts: {}, owedToSavers: 0, remittances: [], loans: [], loanCounts: {}, messages: [], msgStats: {},
      cards: [], cardCounts: {}, cardHeld: 0, commission: { amount: 0, cards: 0 }, completing: [],
      collectors: [], states: [] };
  }

  componentDidMount() {
    // Seed the guards below before the first update, so arriving on a screen is not read as
    // having just moved to it.
    this.was = this.watched();
    this.reload();
    this.startWatching();
  }

  componentWillUnmount() {
    this.stopWatching();
  }

  /**
   * The console keeps itself up to date, so a collection posted in the market turns up on its
   * own. A collector's work is invisible here otherwise until somebody reloads the browser —
   * and because nothing says it is stale, they reload constantly on spec.
   *
   * It asks GET /api/pulse, which is count aggregates and one timestamp, and only does the real
   * reload when that answer changes. A reload is ten endpoints that read most of the database
   * whole; running THAT every minute, on every open tab, all day, is not a refresh, it is a bill.
   */
  startWatching() {
    this.pulse = null;
    this.tick = setInterval(() => this.look(), 60_000);
    // Coming back to the tab is the moment somebody actually wants to know, so do not make them
    // wait up to a minute for it.
    this.onShow = () => { if (!document.hidden) this.look(); };
    document.addEventListener('visibilitychange', this.onShow);
  }

  stopWatching() {
    if (this.tick) clearInterval(this.tick);
    this.tick = null;
    if (this.onShow) document.removeEventListener('visibilitychange', this.onShow);
  }

  /** Everything that means "not now": the screen is busy, or nobody is looking at it. */
  busyOnScreen() {
    const s = this.state;
    if (document.hidden) return true;
    // An action is saving, or a refresh is already in the air.
    if (s.busy || this.refreshing) return true;
    // A dialog, drawer, row menu or half-typed form. Moving the rows under any of these is
    // worse than being a minute out of date.
    if (s.cnt || s.pb || s.wo || s.am || s.finish || s.finKyc) return true;
    if (s.custDetailsOpen || s.custEditing || s.stEditing || s.stConfirm || s.stPwOpen) return true;
    if (s.sel != null || s.staffSel != null || s.cardSel != null) return true;
    if (s.rowMenu || s.lgMenu || s.rmOpenCol != null || s.smConf != null) return true;
    if (s.rmPayMenu != null || s.rmPayNote) return true;
    if (s.kycOpen || s.pcOpenS || s.mktModalOpen || (s.newCard && s.newCard.open)) return true;
    // The onboarding wizard, once anything has been typed into it.
    if (s.ob && s.ob.step > 1) return true;
    return false;
  }

  /** One pulse. Reloads only if something actually moved since the last look. */
  look() {
    if (this.busyOnScreen()) return;
    ZD.get('/api/pulse')
      .then((now) => {
        const seen = JSON.stringify(now);
        const moved = this.pulse !== null && this.pulse !== seen;
        this.pulse = seen;
        // Nothing to say on the first look — that is just what the page already shows.
        if (moved && !this.busyOnScreen()) return this.reload({ quiet: true });
        return null;
      })
      // A failed pulse says nothing and changes nothing: it tries again in a minute, and the
      // office is not shown an error about a refresh they never asked for.
      .catch(() => {});
  }

  /**
   * The values componentDidUpdate compares against, copied as they were last seen.
   *
   * dc.tsx's DCLogic keeps its own state and bypasses React's (`get state()` returns
   * `this.__state`), so the prevState React hands componentDidUpdate is the object built in the
   * constructor and it never advances. A guard written as `prevState.x !== this.state.x` is
   * therefore not comparing with the previous value, it is comparing with the *first* one — and
   * that does not mean "never fires", it means "fires forever once you move off the initial
   * value". Every Finance read here was refetching on each render. Keep the previous values on
   * the instance instead, and never trust the argument.
   */
  watched() {
    const s = this.state;
    return { chart: s.chart, sec: s.sec, sub: s.sub, payMonth: s.payMonth,
      period: s.fin.period, from: s.fin.from, to: s.fin.to,
      rmDate: s.rmDate, lgFrom: s.lgFrom, lgTo: s.lgTo };
  }

  /** The sidebar is an off-canvas drawer below 900px. Above it the media block makes
      these classes inert, so this flag only ever changes visibility, never layout. */
  toggleNav() {
    this.setState({ navOpen: !this.state.navOpen });
  }

  closeNav() {
    if (this.state.navOpen) this.setState({ navOpen: false });
  }

  // No arguments: what React would pass is not the previous state. See watched().
  componentDidUpdate() {
    const was = this.was;
    if (!was) return;
    this.was = this.watched();
    const now = this.state;
    // The dashboard chart range is read server-side, so changing it refetches.
    if (was.chart !== now.chart) this.loadDashboard();
    // The books are read for a period, and only when you are looking at them — they are the
    // heaviest read in the console and most sessions never open Finance at all.
    const entered = was.sec !== 'finance' && now.sec === 'finance';
    const moved = was.period !== now.fin.period || was.from !== now.fin.from || was.to !== now.fin.to;
    if (now.sec === 'finance' && (entered || moved || now.finData === null)) this.loadFinance();
    const onStream = now.sec === 'finance' && now.sub === 'stream';
    const arrived = onStream && (was.sub !== 'stream' || was.sec !== 'finance');
    if (onStream && (arrived || moved || now.stream === null)) this.loadStream(moved ? 1 : now.streamPage);
    // Salaries is its own read: payroll is tracked by calendar month, not the shared period.
    const onPayroll = now.sec === 'finance' && now.sub === 'payroll';
    const arrivedPayroll = onPayroll && (was.sub !== 'payroll' || was.sec !== 'finance');
    const monthMoved = was.payMonth !== now.payMonth;
    if (onPayroll && (arrivedPayroll || monthMoved || now.payroll === null)) this.loadPayroll();
    // Cash book and Reconciliation share the same period filter as the rest of Finance.
    const onCashBook = now.sec === 'finance' && now.sub === 'cashbook';
    const arrivedCashBook = onCashBook && (was.sub !== 'cashbook' || was.sec !== 'finance');
    if (onCashBook && (arrivedCashBook || moved || now.cashBook === null)) this.loadCashBook();
    // Read afresh each time it is opened, so what was just done is on it.
    if (now.sec === 'history' && was.sec !== 'history' && now.role === 'super') this.loadHistory();
    const onRecon = now.sec === 'finance' && now.sub === 'recon';
    const arrivedRecon = onRecon && (was.sub !== 'recon' || was.sec !== 'finance');
    if (onRecon && (arrivedRecon || moved || now.recon === null)) this.loadReconciliation();
    // The day a round is looked at, and the ledger's range. Both are read server-side.
    // Marketer remittance is its own read, same as Finance above: fetch on arrival, not only
    // when the date changes — otherwise a day never touched since the last visit sits there
    // showing every collector's activity as empty, even though the totals beside it (read from
    // elsewhere) are current.
    const onRemittance = now.sub === 'remittance';
    const arrivedRemittance = onRemittance && was.sub !== 'remittance';
    if (onRemittance && !now.dayBusy && (arrivedRemittance || now.day === null)) this.loadDay();
    if (was.rmDate !== now.rmDate) this.loadDay();
    if (was.lgFrom !== now.lgFrom || was.lgTo !== now.lgTo) this.loadLedger();
  }

  /** The query string every Finance screen is read with. */
  finQuery() {
    const { period, from, to } = this.state.fin;
    return period === 'custom' && from && to ? { from, to } : { period };
  }

  loadFinance() {
    if (this.state.finBusy) return Promise.resolve();
    this.setState({ finBusy: true, finError: '' });
    const q = this.finQuery();
    return Promise.all([
      ZD.get('/api/finance/books', q),
      ZD.get('/api/finance/expenses', q),
    ])
      .then(([books, spend]) => this.setState({ finData: { books, spend }, finBusy: false }))
      .catch((e) => this.setState({ finBusy: false, finError: e.message }));
  }

  loadPayroll() {
    if (this.state.payBusy) return Promise.resolve();
    this.setState({ payBusy: true, apiError: '' });
    return ZD.get('/api/finance/payroll', { month: this.state.payMonth })
      .then((d) => this.setState({ payroll: d, payBusy: false }))
      .catch((e) => this.setState({ payBusy: false, apiError: e.message }));
  }

  /** One person, at their own figure — nothing to override on a single row's own button. */
  paySalary(id) {
    if (this.state.busy) return;
    this.setState({ busy: 'pay' + id, apiError: '' });
    ZD.post('/api/finance/payroll/' + id + '/pay', { month: this.state.payMonth })
      .then(() => {
        this.setState({ busy: '', payToast: 'Paid.' });
        return Promise.all([this.loadPayroll(), this.loadFinance()]);
      })
      .catch((e) => this.setState({ busy: '', apiError: e.message }));
  }

  payAllDue() {
    if (this.state.busy) return;
    this.setState({ busy: 'payall', apiError: '' });
    ZD.post('/api/finance/payroll/pay-all', { month: this.state.payMonth })
      .then((r) => {
        const n = (r.paid || []).length;
        this.setState({ busy: '', payToast: n === 0 ? 'Nobody was left to pay.' : (n === 1 ? '1 person paid.' : n + ' people paid.') });
        return Promise.all([this.loadPayroll(), this.loadFinance()]);
      })
      .catch((e) => this.setState({ busy: '', apiError: e.message }));
  }

  loadCashBook() {
    if (this.state.cashBookBusy) return Promise.resolve();
    this.setState({ cashBookBusy: true, apiError: '' });
    return ZD.get('/api/finance/cash-book', this.finQuery())
      .then((d) => this.setState({ cashBook: d, cashBookBusy: false }))
      .catch((e) => this.setState({ cashBookBusy: false, apiError: e.message }));
  }

  loadReconciliation() {
    if (this.state.reconBusy) return Promise.resolve();
    this.setState({ reconBusy: true, apiError: '' });
    return ZD.get('/api/finance/reconciliation', this.finQuery())
      .then((d) => this.setState({ recon: d, reconBusy: false }))
      .catch((e) => this.setState({ reconBusy: false, apiError: e.message }));
  }

  /** Setting a salary is what puts someone on the payroll — the same PATCH Staff management uses. */
  addToPayroll() {
    if (this.state.busy) return;
    const f = this.state.addStaff;
    const amount = Number(String(f.amount).replace(/\D/g, '')) || 0;
    if (!f.staffId || amount < 1) return;
    this.setState({ busy: 'addstaff', apiError: '' });
    ZD.patch('/api/staff/' + f.staffId, { monthly_salary: amount })
      .then(() => {
        this.setState({ busy: '', payToast: 'Added to the payroll.', addStaff: { staffId: '', amount: '' } });
        return Promise.all([this.loadPayroll(), this.reload()]);
      })
      .catch((e) => this.setState({ busy: '', apiError: e.message }));
  }

  recordExpense() {
    if (this.state.busy) return;
    const f = this.state.spendForm;
    const amount = Number(String(f.amount).replace(/\D/g, '')) || 0;
    if (amount < 1) return;
    this.setState({ busy: 'spend', apiError: '' });
    ZD.post('/api/finance/expenses', {
      category: f.category, amount, spent_at: f.spentAt || ZD.today(), method: f.method,
      payee: f.payee || null, note: f.note || null,
      market_id: f.marketId || null, staff_id: f.staffId || null,
    })
      .then(() => {
        this.setState({ busy: '', spendToast: 'Expense recorded.',
          spendForm: { category: 'transport', amount: '', spentAt: '', method: 'cash', payee: '', marketId: '', staffId: '', note: '' } });
        return Promise.all([this.loadFinance(), this.state.sub === 'payroll' && typeof this.loadPayroll === 'function' ? this.loadPayroll() : null]);
      })
      .catch((e) => this.setState({ busy: '', apiError: e.message }));
  }

  voidExpense(id, ref) {
    if (this.state.busy) return;
    const reason = window.prompt('Why are you voiding ' + ref + '? (optional)');
    if (reason === null) return; // cancelled, not "no reason given"
    this.setState({ busy: 'voidexp' + id, apiError: '' });
    ZD.post('/api/finance/expenses/' + id + '/void', { reason: reason || null })
      .then(() => {
        this.setState({ busy: '', spendToast: 'Expense ' + ref + ' voided.' });
        // Not this.act/this.reload: the expense list and the books are their own reads,
        // separate from the bulk api that reload() refreshes.
        return Promise.all([this.loadFinance(), this.state.sub === 'payroll' && typeof this.loadPayroll === 'function' ? this.loadPayroll() : null]);
      })
      .catch((e) => this.setState({ busy: '', apiError: e.message }));
  }

  /** The stream, a page at a time. Read on its own so the Overview never waits for it. */
  loadStream(page) {
    if (this.state.streamBusy) return Promise.resolve();
    const want = Math.max(1, page || 1);
    this.setState({ streamBusy: true, streamPage: want });
    return ZD.get('/api/finance/stream', { ...this.finQuery(), page: want, per_page: 100 })
      .then((d) => this.setState({ stream: d, streamBusy: false }))
      .catch((e) => this.setState({ streamBusy: false, finError: e.message }));
  }

  patchApi(patch) {
    this.setState({ api: Object.assign({}, this.state.api, patch) });
  }

  dashPatch(dash) {
    return { dash: dash, collectors: dash.collectors };
  }

  loadDashboard() {
    return ZD.get('/api/dashboard', { range: this.state.chart })
      .then((dash) => this.patchApi(this.dashPatch(dash)));
  }

  /**
   * One day of hand-ins, read for the date on screen. Never totalled in the browser from the
   * bulk list: that list is capped and newest-first, so an older day would quietly come out
   * short — and come out short rather than fail, which is the dangerous kind of wrong.
   */
  loadDay() {
    const date = this.state.rmDate;
    this.setState({ dayBusy: true });
    this.loadPastDays();
    return ZD.get('/api/remittances/day', { date })
      .then((day) => this.setState({ day, dayBusy: false }))
      .catch((e) => this.setState({ dayBusy: false, apiError: e.message }));
  }

  /**
   * The days before the one on screen. `older` adds the next page to the end; otherwise what is
   * already shown is read again, so a count or an approval on an old day shows at once.
   */
  loadPastDays(older) {
    const date = this.state.rmDate;
    const had = this.state.rmPast && this.state.rmPast.from === date ? this.state.rmPast : null;
    const shown = had ? had.days : [];
    if (older && (!had || this.state.rmPastBusy)) return Promise.resolve();
    const before = older && shown.length ? shown[shown.length - 1].date : date;
    const days = older ? 7 : Math.max(7, Math.min(shown.length, 31));
    // Only the latest request may land: a slow answer for another date must not replace this one.
    const ask = (this.pastAsk = (this.pastAsk || 0) + 1);
    this.setState({ rmPastBusy: true, rmPastError: '' });
    return ZD.get('/api/remittances/history', { before, days })
      .then((r) => {
        if (ask !== this.pastAsk) return;
        const last = r.days.length ? r.days[r.days.length - 1].date : null;
        const kept = older || !r.more ? [] : shown.filter((d) => d.date < last);
        this.setState({ rmPastBusy: false, rmPast: { from: date,
          days: older ? shown.concat(r.days) : r.days.concat(kept),
          more: kept.length ? had.more : r.more } });
      })
      .catch((e) => { if (ask === this.pastAsk) this.setState({ rmPastBusy: false, rmPastError: e.message }); });
  }

  /** The ledger for a range of days, when one is asked for. */
  loadLedger() {
    const { lgFrom, lgTo } = this.state;
    if (!lgFrom && !lgTo) { this.setState({ lgRange: null }); return Promise.resolve(); }
    this.setState({ lgBusy: true });
    return ZD.get('/api/postings', { from: lgFrom, to: lgTo, limit: 500 })
      .then((r) => this.setState({ lgRange: r.postings, lgBusy: false }))
      .catch((e) => this.setState({ lgBusy: false, apiError: e.message }));
  }

  /**
   * One pass over every endpoint this console shows. Called on load and after each action.
   *
   * Each endpoint owns the slice of state it contributes, and they are settled
   * independently: one failing call used to reject the whole Promise.all, so nothing was
   * patched at all and the console came up empty — which is how Onboarding ended up
   * offering a "Market they cover" picker with no markets in it and a Continue button
   * that could never be satisfied. Now a failed call simply contributes nothing, the rest
   * of the screen is true, and the crumb names the part that is missing.
   */
  /**
   * One pass over every endpoint this console shows.
   *
   * `quiet` is the background refresh: it must not write `apiError`, because a pass landing
   * after a failed action would wipe the message the operator was meant to read, and a refresh
   * nobody asked for has no business reporting its own failure. It tries again in a minute.
   */
  reload(options) {
    const quiet = !!(options && options.quiet);
    // Two passes racing would both write `api`, and the OLDER snapshot can land last — which
    // looks exactly like a save undoing itself.
    if (this.refreshing) {
      // A quiet pass does not queue: it comes round again in a minute anyway.
      // A deliberate one must never be dropped — a write has to be followed by a real refresh —
      // so it waits for the pass in flight and then runs its own.
      return quiet ? Promise.resolve() : this.refreshing.then(() => this.reload(options));
    }
    const parts = [
      { label: 'the console basics', get: () => ZD.get('/api/bootstrap'),
        patch: (b) => {
          // Now that we know whose session this is, an expiry goes back to their own door
          // rather than whichever one this device last used.
          if (b.staff) ZD.loginPath = b.staff.is_super ? '/admin/login' : '/staff/login';
          return { me: b.staff, badges: b.badges, markets: b.markets, settings: b.settings,
            permissions: b.permissions, states: b.states };
        } },
      { label: 'the dashboard', get: () => ZD.get('/api/dashboard', { range: this.state.chart }),
        patch: (d) => this.dashPatch(d) },
      { label: 'customers', get: () => ZD.get('/api/customers'),
        patch: (c) => ({ customers: c.customers, custCounts: c.counts }) },
      { label: 'postings', get: () => ZD.get('/api/postings', { limit: 200 }),
        patch: (p) => ({ postings: p.postings }) },
      { label: 'staff', get: () => ZD.get('/api/staff'),
        patch: (s) => ({ staff: s.staff, perf: s.performance }) },
      { label: 'withdrawals', get: () => ZD.get('/api/withdrawals'),
        patch: (w) => ({ withdrawals: w.withdrawals, wCounts: w.counts, owedToSavers: w.owed_to_savers }) },
      { label: 'remittances', get: () => ZD.get('/api/remittances'),
        patch: (r) => ({ remittances: r.remittances }) },
      { label: 'loans', get: () => ZD.get('/api/loans'),
        patch: (l) => ({ loans: l.loans, loanCounts: l.counts }) },
      { label: 'cards', get: () => ZD.get('/api/cards'),
        patch: (c) => ({ cards: c.cards, cardCounts: c.counts, cardHeld: c.held,
          commission: c.commission, completing: c.completing }) },
      { label: 'messages', get: () => ZD.get('/api/messages'),
        patch: (m) => ({ messages: m.messages, msgStats: m.stats }) },
    ];
    const pass = Promise.allSettled(parts.map((p) => p.get())).then((results) => {
      const patch = {};
      const missing = [];
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') Object.assign(patch, parts[i].patch(r.value));
        else missing.push({ label: parts[i].label, message: (r.reason && r.reason.message) || '' });
      });
      this.refreshing = false;
      // A quiet pass that failed outright changes nothing at all: the screen keeps the figures
      // it already had, which are a minute old rather than wrong.
      if (quiet && missing.length === parts.length) return;
      this.patchApi(patch);
      // Bootstrap may be the call that failed, so fall back to who we already knew about.
      const me = patch.me || this.state.api.me;
      this.setState({
        loaded: true,
        role: me ? (me.is_super ? 'super' : 'admin') : this.state.role,
        ...(quiet ? {} : {
          apiError: missing.length
            ? 'Could not load ' + missing.map((m) => m.label).join(', ') + '. ' + missing[0].message
            : '',
        }),
        // What the office sees instead of wondering whether the screen is stale.
        freshAt: new Date(),
      });
    }, () => { this.refreshing = false; });
    this.refreshing = pass;
    return pass;
  }

  /** Run a write action, then refresh so every total on screen stays true. */
  act(key, call, done) {
    if (this.state.busy) return;
    this.setState({ busy: key, apiError: '', rowMenu: null });
    call()
      // The remittance days are their own read, so an act on one has to refresh them too.
      .then(() => (this.state.sub === 'remittance' ? Promise.all([this.loadDay(), this.reload()]) : this.reload()))
      .then(() => this.setState({ busy: '', toast: done || '' }))
      .catch((e) => this.setState({ busy: '', apiError: e.message }));
  }
  /** What everyone did, newest first. `older` carries on from the last page read. */
  loadHistory(older) {
    const { hs, hsData } = this.state;
    if (older && (!hsData || !hsData.next || this.state.hsBusy)) return Promise.resolve();
    clearTimeout(this.hsTimer);
    // Only the latest request may land, or a slow answer to an old search would replace this one.
    const ask = (this.hsAsk = (this.hsAsk || 0) + 1);
    this.setState({ hsBusy: true, hsError: '' });
    return ZD.get('/api/history', { q: hs.q.trim(), day: hs.day, staff: hs.who, kind: hs.kind, after: older ? hsData.next : '' })
      .then((r) => {
        if (ask !== this.hsAsk) return;
        this.setState({ hsBusy: false, hsData: { ...r, entries: older ? hsData.entries.concat(r.entries) : r.entries } });
      })
      .catch((e) => { if (ask === this.hsAsk) this.setState({ hsBusy: false, hsError: e.message }); });
  }

  /** Change what is asked for. Typing waits for a pause; a pick is asked at once. */
  askHistory(change, wait) {
    this.setState({ hs: { ...this.state.hs, ...change } });
    clearTimeout(this.hsTimer);
    if (wait) this.hsTimer = setTimeout(() => this.loadHistory(), wait);
    else this.loadHistory();
  }

  // "See full details" — loads BVN/NIN/KYC + photo on demand (not part of the bulk list).
  openCustDetails(id) {
    this.setState({ custDetailsOpen: true, custDetails: null, custEditing: false, custError: '' });
    ZD.get('/api/customers/' + id).then((data) => this.setState({ custDetails: data }));
  }
  /**
   * The identity half of a staff record, fetched when the drawer opens. The bulk list does not
   * carry it — a NIN has no business on a screen that only wanted a name — so each of loading,
   * nothing-on-file and failed has to be a state the screen can actually say.
   */
  openStaffKyc(id) {
    this.setState({ stKyc: null, stKycBusy: true, stKycError: '' });
    ZD.get('/api/staff/' + id)
      .then((data) => this.setState({ stKyc: data.kyc || {}, stKycBusy: false }))
      .catch((e) => this.setState({ stKycBusy: false, stKycError: e.message }));
  }

  openCard(id) {
    // The list carries no per-box detail, so the card being opened is fetched on its own.
    this.setState({ cardSel: id, rowMenu: null, boxSel: null });
    return ZD.get('/api/cards/' + id + '/boxes').then((data) => this.setState({ cardBoxes: data }));
  }
  closeCard() {
    this.setState({ cardSel: null, cardBoxes: null });
  }
  custSave(id) {
    const d = this.state.custDraft || {};
    if (this.state.custBusy) return;
    this.setState({ custBusy: true, custError: '' });
    const fd = new FormData();
    let hasKyc = false;
    if (d.bvn) { fd.append('bvn', d.bvn); hasKyc = true; }
    if (d.nin) { fd.append('nin', d.nin); hasKyc = true; }
    if (d.origin) { fd.append('state_of_origin', d.origin); hasKyc = true; }
    if (d.lga) { fd.append('lga_of_origin', d.lga); hasKyc = true; }
    if (d.residence) { fd.append('state_of_residence', d.residence); hasKyc = true; }
    if (d.address) { fd.append('home_address', d.address); hasKyc = true; }
    if (d.photo) { fd.append('photo', d.photo); hasKyc = true; }
    const patch = {};
    if (d.email !== undefined) patch.email = d.email;
    if (d.nickname !== undefined) patch.nickname = d.nickname;
    Promise.resolve(Object.keys(patch).length ? ZD.patch('/api/customers/' + id, patch) : null)
      .then(() => (hasKyc ? ZD.postForm('/api/customers/' + id + '/kyc', fd) : null))
      .then(() => { this.setState({ custBusy: false, custEditing: false }); this.openCustDetails(id); this.reload(); })
      .catch((e) => this.setState({ custBusy: false, custError: e.message }));
  }
  renderVals() {
    const s = this.state;
    const ng = ZD.money; // same formatting as every other screen (public/assets/js/zd-api.js)
    // What each kind of money event is called on screen. Mirrors KIND_LABELS on the server.
    const FIN_LABELS = { collection: 'Collections', collection_back: 'Taken back', commission: 'Day kept',
      commission_back: 'Day given back', payout: 'Payouts', loan_out: 'Loans given', interest: 'Interest charged',
      repayment: 'Repayments', remittance: 'Hand-ins', shortage: 'Short', payback: 'Paid back',
      write_off: 'Written off', expense: 'Expenses' };
    // Money in reads approved, money out reads pending-orange, a loss reads red, and the two
    // that move nothing read grey — so the direction is visible before you read the figure.
    const FIN_NOTE = 'The day the co-op keeps is earnings on money already in hand, and a hand-in is the same money moving from a pocket to the safe. Neither moves the balance \u2014 counting either as cash would count every naira twice.';
    // The categories an expense can carry. Mirrors CATEGORIES in services/expenses.ts.
    const SPEND_CATS = [['salaries', 'Salaries'], ['transport', 'Transport'], ['rent', 'Rent'],
      ['sms', 'SMS'], ['stationery', 'Stationery'], ['equipment', 'Equipment'],
      ['bank_charges', 'Bank charges'], ['written_off', 'Written off'], ['other', 'Other']];
    const SPEND_LABELS = Object.fromEntries(SPEND_CATS);
    const STREAM_PILL = { collection: 'approved', repayment: 'approved', commission: 'approved',
      payback: 'approved',
      collection_back: 'declined', shortage: 'declined', commission_back: 'declined',
      write_off: 'declined',
      payout: 'pending', loan_out: 'pending', expense: 'pending',
      interest: 'dormant', remittance: 'dormant' };

    // ---- the books -------------------------------------------------------------------
    // One period, read once, shared by every Finance screen. `fin.d` is the books for it;
    // until the first read lands every figure reads as a dash rather than as zero, because
    // "nothing yet" and "none" are different answers and only one of them is true.
    const fin = (() => {
      const data = s.finData;
      const books = data ? data.books : null;
      return { ready: !!books, d: books || {}, spend: data ? data.spend.expenses : null, range: books ? books.range : null };
    })();
    const fmoney = (n) => (fin.ready && typeof n === 'number' ? ng(n) : '\u2014');
    /** A figure against the same length of time before it: "up from ₦9,100". */
    const against = (now, was) => {
      if (!fin.ready || typeof was !== 'number') return { note: '', dir: 'flat' };
      if (was === now) return { note: 'the same as the period before', dir: 'flat' };
      const up = now > was;
      return { note: (up ? '\u2191 up from ' : '\u2193 down from ') + ng(was), dir: up ? 'up' : 'down' };
    };

    const isSuper = s.role === 'super';
    const secs = {
      dashboard: { title: 'Dashboard', subs: [] },
      people: { title: 'Users', subs: [['overview', 'Overview'], ['customers', 'Customers'], ['team', 'Staff'], ['onboarding', 'Onboarding']] },
      // Cards stands on its own: it is what the co-op does, not a corner of Users.
      cards: { title: 'Cards', subs: [] },
      tx: { title: 'Transactions', subs: [['overview', 'Overview'], ['ledger', 'Posting ledger'], ['withdrawals', 'Withdrawals'], ['remittance', 'Marketer remittance']] },
      // Everything anyone did, from the audit log. Super admin only, like Settings.
      history: { title: 'History', subs: [] },
      // The books. Alongside Transactions, not inside it: that section is the day's work,
      // this one is what the day's work added up to. Super admin only, like Settings.
      finance: { title: 'Finance', land: 'books', subs: [['books', 'Overview'], ['stream', 'Transactions'], ['cashbook', 'Cash book'], ['recon', 'Reconciliation'], ['spend', 'Expenses'], ['payroll', 'Salaries']] },
      credit: { title: 'Loans', subs: [['kyc', 'New application'], ['loans', 'Loan book']] },
      comm: { title: 'Communication', subs: [['overview', 'Overview'], ['sms', 'SMS'], ['email', 'Email']] },
      settings: { title: 'Settings', subs: [['overview', 'Overview'], ['roles', 'Roles & permissions'], ['staff', 'Staff management'], ['markets', 'Markets setup']] }
    };
    const secOf = {}, titles = { dashboard: 'Dashboard', cards: 'Cards', overview: 'Overview' };
    Object.keys(secs).forEach((k) => secs[k].subs.forEach(([sk, lbl]) => { if (sk !== 'overview') { secOf[sk] = k; titles[sk] = lbl; } }));
    const others = {
      roles: ['Settings', 'Choose what Admins and Agents can see and do, with simple on/off permissions.'],
      staff: ['Settings', 'Add or deactivate staff accounts, assign markets, and reset passwords.']
    };
    const sec = (!isSuper && (s.sec === 'settings' || s.sec === 'finance' || s.sec === 'history')) ? 'dashboard' : s.sec;
    const view = secs[sec] && secs[sec].subs.length === 0 ? sec : s.sub;
    const go = {}, bg = {}, fg = {}, fw = {}, cur = {}, v = {}, sh = {};
    Object.keys(secs).forEach((k) => {
      const on = sec === k;
      // Most sections land on the shared hub; one that has no 'overview' of its own says
      // where it lands instead, rather than every section having to.
      go[k] = () => this.setState({ sec: k, sub: secs[k].land || 'overview', sel: null });
      bg[k] = on ? '#FFFFFF' : 'transparent';
      sh[k] = on ? '0 1px 2px rgba(13,13,13,0.06), 0 4px 12px rgba(13,13,13,0.06)' : 'none';
      fg[k] = on ? '#9A7410' : '#334155';
      fw[k] = on ? '700' : '500';
      cur[k] = on ? 'page' : 'false';
    });
    go.credit = () => this.setState({ sec: 'credit', sub: s.sec === 'credit' ? s.sub : 'kyc', sel: null });
    Object.keys(secOf).forEach((sk) => { go[sk] = () => this.setState({ sec: secOf[sk], sub: sk, sel: null }); });
    // Entering onboarding starts it over. Without this the wizard resumes whatever
    // step, error or busy flag it was left on, which looks like a dead Continue.
    { const jump = go.onboarding; go.onboarding = () => { jump(); this.setState({ ob: { step: 1, type: 'customer', pkg: 'none', mk: {} } }); }; }
    // Tapping a nav target also dismisses the phone off-canvas sidebar (a no-op on desktop,
    // where navOpen is always false).
    Object.keys(go).forEach((k) => { const jump = go[k]; const leaf = !secs[k] || !secs[k].subs.length; go[k] = () => { jump(); if (leaf) this.closeNav(); }; });
    ['dashboard', 'customers', 'withdrawals', 'ledger', 'overview', 'kyc', 'team', 'onboarding', 'cards', 'loans', 'remittance', 'sms', 'email', 'roles', 'staff', 'markets', 'history',
      'books', 'stream', 'cashbook', 'recon', 'spend', 'payroll'].forEach((k) => { v[k] = view === k; });
    // The drawer's sub-lists: a section is expanded when it is the one you are in,
    // so no extra state is held and the 900px block can hide them outright.
    const navSubs = {};
    Object.keys(secs).forEach((k) => {
      navSubs['open' + k[0].toUpperCase() + k.slice(1)] = sec === k && secs[k].subs.length > 0;
      navSubs['subs' + k[0].toUpperCase() + k.slice(1)] = secs[k].subs.map(([sk, label]) => ({
        label,
        cur: view === sk ? 'page' : 'false',
        cls: 'zd-adm-subitem' + (view === sk ? ' zd-adm-subitem-on' : ''),
        pick: () => { this.setState({ sub: sk, sel: null }); this.closeNav(); }
      }));
    });
    v.other = !!others[view];
    const pill = (st) => ({ approved: ['#FBF3D9', '#9A7410'], active: ['#FBF3D9', '#9A7410'], pending: ['#FFF4E5', '#C2410C'], verification: ['#FFF4E5', '#C2410C'], dormant: ['#EEF1F4', '#475569'], flagged: ['#FDECEA', '#B42318'], declined: ['#FDECEA', '#B42318'],
      // Turned down before it counted, against pulled back after it did. Both are trouble, but
      // they are not the same trouble and the ledger must not print one as the other.
      reversed: ['#F4E8E6', '#8C2F26'] }[st] || ['#EEF1F4', '#475569']);
    const ICN = { check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18', flag: 'M5 21V4h11l-2 4 2 4H5', undo: 'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3', coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4' };
    const TONEC = { g: '#9A7410', r: '#B42318', n: '#334155' };
    const markify = (key, pts, labels, vals, fmt) => {
      const n = pts.length; const idx = s.hov[key]; const has = idx != null && idx >= 0 && idx < n;
      const pt = has ? pts[idx] : [0, 0];
      return { hasMark: has, mx: pt[0].toFixed(2) + '%', my: pt[1].toFixed(2) + '%', tipL: Math.min(88, Math.max(12, pt[0])).toFixed(2) + '%', tipT: Math.max(18, pt[1]).toFixed(2) + '%',
        tipLabel: has ? labels[idx] : '', tipVal: has ? fmt(vals[idx]) : '',
        onMove: (e) => { const r = e.currentTarget.getBoundingClientRect(); const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); let best = 0, bd = 1e9; pts.forEach((q, k) => { const d = Math.abs(q[0] / 100 - f); if (d < bd) { bd = d; best = k; } }); const cur = (this.state.hov || {})[key]; if (cur !== best) this.setState({ hov: { ...this.state.hov, [key]: best } }); },
        onLeave: () => { const h = { ...this.state.hov }; delete h[key]; this.setState({ hov: h }); } };
    };
    const MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const rowMenu = (id, label, acts) => { const open = s.rowMenu === id; return { menuOpen: open, expanded: open ? 'true' : 'false', menuLabel: 'Actions for ' + label, dotBg: open ? '#FBF3D9' : '#FFFFFF', dotBd: open ? '#E3B93C' : '#E5E9EF',
      toggle: () => this.setState({ rowMenu: open ? null : id }),
      // An item either patches local state (a filter, an undo) or runs a call against PHP.
      acts: acts.filter(Boolean).map(([l, patch, tone, icon, run]) => ({ label: l, fg: TONEC[tone], icon: ICN[icon],
        fn: run ? () => { this.setState({ rowMenu: null }); run(); } : () => this.setState({ ...patch, rowMenu: null }) })) }; };

    // ---- chart (series and totals from GET /api/dashboard)
    const dash = s.api.dash;
    const dashTotals = dash ? dash.totals : { collected: 0, paid_out: 0, held: 0, commission_month: 0, loans_out: 0, collected_today: 0 };
    const seriesPts = dash && dash.series.points.length ? dash.series.points : [{ label: '', amount: 0 }];
    const chData = seriesPts.map((q) => q.amount);
    const chLabels = seriesPts.map((q) => q.label);
    const ch = {
      big: ng(dashTotals.collected),
      inn: ZD.shortMoney(dashTotals.collected),
      out: ZD.shortMoney(dashTotals.paid_out),
      labels: chLabels.filter((_, i) => i % Math.max(1, Math.ceil(chLabels.length / 7)) === 0),
      data: chData
    };
    const mx = (Math.max(...ch.data) || 1) * 1.12, mn = (Math.min(...ch.data) || 0) * 0.7;
    const span = (mx - mn) || 1;
    const pts = ch.data.map((d, i) => [(i / Math.max(1, ch.data.length - 1)) * 600, 200 - ((d - mn) / span) * 185]);
    const homeMk = markify('home-' + s.chart, pts.map((q) => [q[0] / 6, (q[1] / 210) * 100]), chLabels, ch.data, (v) => ng(v) + ' collected');
    const linePath = pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ');
    const areaPath = linePath + ' L600 210 L0 210 Z';
    // ---- collectors (today's round against each collector's target)
    const collectors = (s.api.collectors || []).map((c) => {
      const share = c.target ? c.collected / c.target : 0;
      return { ini: ZD.initials(c.name), name: c.name, market: c.market || 'Office based',
        got: ng(c.collected), exp: ng(c.target), gotRaw: c.collected, expRaw: c.target,
        pct: Math.round(share * 100) + '%',
        bar: share > 0.8 ? '#E3B93C' : (share > 0.5 ? '#F2B233' : '#E2533B') };
    });

    // ---- posting ledger (GET /api/postings). Postings are approved, declined or reversed, never deleted.
    const daysOf = {};
    (s.api.customers || []).forEach((c) => { daysOf[c.name] = c.days_paid; });
    const row = (p) => {
      // Declined and reversed are different events and the ledger says which: the money never
      // came, or an approved entry was taken back. Four states, four words, four colours.
      const status = p.status;
      const [b, f] = pill(status);
      const d = daysOf[p.customer] || 0;
      return { id: p.id, ref: p.reference, cust: p.customer, col: p.collector, date: ZD.date(p.posted_at),
        method: p.method === 'transfer' ? 'Transfer' : 'Cash', amt: ng(p.amount), raw: p.amount,
        status, label: status[0].toUpperCase() + status.slice(1),
        iniCust: ZD.initials(p.customer || ''),
        isOff: status === 'declined' || status === 'reversed',
        sBg: b, sFg: f, day: String(d), dash: ((d / 30) * 56.55).toFixed(1) + ' 57',
        ringC: d > 20 ? '#E3B93C' : (d > 14 ? '#F2B233' : '#9A7410'),
        isPending: p.status === 'pending', isApproved: p.status === 'approved',
        isDeclined: p.status === 'declined', isReversed: p.status === 'reversed',
        // A flag is a note for a second look, not a verdict — it never touches status.
        flagged: !!p.flag_note, flagNote: p.flag_note || '',
        approve: () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/approve'), 'Posting ' + p.reference + ' approved.'),
        decline: () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/decline'), 'Posting ' + p.reference + ' declined.'),
        reverse: () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/reverse'), 'Posting ' + p.reference + ' reversed.'),
        restore: () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/restore'), ng(p.amount) + ' put back on ' + p.customer + "'s card."),
        flag: (note) => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/flag', { note }), 'Flagged ' + p.reference + ' for a second look.'),
        amend: () => this.setState({ rowMenu: null, am: { id: p.id, ref: p.reference, cust: p.customer, days: String(p.days ?? ''), was: p.days ?? 0, daily: p.daily_amount || 0, note: '' } }),
        // Every state has a way out. A declined posting is approved like any other — nothing
        // was unwound — while a reversed one is restored, which is its own deliberate act.
        ...rowMenu('lg' + p.id, p.customer + ' ' + p.reference, p.status === 'pending'
          ? [['Approve posting', {}, 'g', 'check', () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/approve'), 'Posting approved.')],
             ['Correct the days and approve', {}, 'n', 'coin', () => this.setState({ rowMenu: null, am: { id: p.id, ref: p.reference, cust: p.customer, days: String(p.days ?? ''), was: p.days ?? 0, daily: p.daily_amount || 0, note: '' } })],
             ['Decline posting', {}, 'r', 'x', () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/decline'), 'Posting declined.')]]
          : p.status === 'approved'
            ? [['Reverse posting', {}, 'r', 'undo', () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/reverse'), 'Posting reversed.')]]
            : p.status === 'declined'
              ? [['Approve posting', {}, 'g', 'check', () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/approve'), 'Posting approved.')],
                 ['Correct the days and approve', {}, 'n', 'coin', () => this.setState({ rowMenu: null, am: { id: p.id, ref: p.reference, cust: p.customer, days: String(p.days ?? ''), was: p.days ?? 0, daily: p.daily_amount || 0, note: '' } })]]
              : [['Restore — puts the money back', {}, 'g', 'undo', () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/restore'), 'Put back on the card.')]]) };
    };
    // A range asked for on the ledger is read server-side; the bulk list is capped and
    // newest-first, so filtering it in the browser would quietly under-report an older week.
    const lAll = (s.lgRange || s.api.postings || []).map(row);
    const recent = lAll.filter((r) => s.saveTab === 'all' || r.status === s.saveTab).slice(0, 6);
    const colNames = (s.api.staff || []).filter((x) => x.role === 'collector').map((x) => x.name);
    const ledger = s.lTab === 'all' ? lAll : lAll.filter((r) => r.col === s.lTab);

    // ---- customers (GET /api/customers)
    const statusLabel = { active: 'Active', pending: 'Needs verification', paused: 'Dormant', closed: 'Closed', declined: 'Declined' };
    const statusKey = { active: 'active', pending: 'verification', paused: 'dormant', closed: 'closed', declined: 'declined' };
    const custs = (s.api.customers || []).map((c, i) => {
      const key = statusKey[c.status] || c.status;
      const [b, f] = pill(key);
      const pays = (s.api.postings || []).filter((p) => p.customer_id === c.id && ZD.stands(p.status))
        .slice(0, 3).map((p) => ({ d: ZD.date(p.posted_at), a: ng(p.amount) }));
      // A saver is described by the cards they hold and what they put in each day.
      const nCards = c.cards || 0;
      return { i, id: c.id, code: c.code, ini: ZD.initials(c.name), name: c.name, phone: c.phone,
        market: c.market, col: c.collector || 'Not assigned', stall: c.stall || '', trade: c.trade || '',
        bal: ng(c.balance), balRaw: c.balance,
        cards: String(nCards), daily: c.daily_amount ? ng(c.daily_amount) + ' a day' : 'No card yet',
        lastPaid: c.last_paid ? ZD.date(c.last_paid) : 'Nothing yet',
        status: statusLabel[c.status] || c.status, key, sBg: b, sFg: f,
        plan: nCards ? nCards + (nCards === 1 ? ' card' : ' cards') : 'No card yet',
        joined: ZD.date(c.joined), joinedRaw: String(c.joined).slice(0, 10), pays,
        isPending: c.status === 'pending', isDeclined: c.status === 'declined',
        hasKyc: !!c.has_kyc, capturedBy: c.captured_by || null,
        finish: () => {
          this.setState({ rowMenu: null, finKyc: null, finish: {
            id: c.id, name: c.name, sentBy: c.collector || null, market: c.market || '',
            capturedBy: c.captured_by || null,
          parts: partsOf(c), was: partsOf(c), phone: c.phone || '', email: c.email || '',
          code: c.code,
            stall: c.stall || '', trade: c.trade || '', daily: '' } });
          // The identity fields are not on the bulk list — a BVN has no business travelling to
          // a screen that only wanted a name — so they are fetched when a record is opened.
          if (c.has_kyc) {
            ZD.get('/api/customers/' + c.id)
              .then((full) => this.setState({ finKyc: full.kyc || null }))
              .catch(() => this.setState({ finKyc: null }));
          }
        },
        verify: () => this.act('cust' + c.id, () => ZD.post('/api/customers/' + c.id + '/verify'), c.name + ' is verified and can start saving. They’ll get an email if one is on file.'),
        decline: () => this.act('cust' + c.id, () => ZD.post('/api/customers/' + c.id + '/decline'), c.name + '’s request was declined.'),
        pause: () => this.act('cust' + c.id, () => ZD.post('/api/customers/' + c.id + '/status', { status: 'paused' }), c.name + ' is paused.'),
        activate: () => this.act('cust' + c.id, () => ZD.post('/api/customers/' + c.id + '/status', { status: 'active' }), c.name + ' is active again.') };
    });
    // Savers released when a collector was removed and nobody was named yet. The tab only
    // appears when there are some, so "decide later" has somewhere to happen and does not
    // leave a permanently empty filter behind once it has.
    const looseC = custs.filter((c) => c.col === 'Not assigned');
    const ctabs = [['all', 'All'], ['active', 'Active'], ['verification', 'Needs verification'], ['dormant', 'Dormant']]
      .concat(looseC.length > 0 ? [['loose', 'No collector']] : []);
    const shownC = custs.filter((c) => s.custTab === 'all' || (s.custTab === 'loose' ? c.col === 'Not assigned' : c.key === s.custTab));
    const sel = s.sel == null ? null : (custs.find((c) => c.i === s.sel) || null);

    // ---- withdrawals (GET /api/withdrawals).
    // Notice is two days from the moment the saver asks. A request can be approved straight
    // away, but `pay` stays shut until payable_from passes — the server enforces that too,
    // this is only what the screen shows. A super admin may waive the wait.
    const noticeDays = +(s.api.settings.withdrawal_notice_days || 2);
    const noticeHours = noticeDays * 24;
    const canWaive = (s.api.me || {}).role === 'super_admin';
    const ws = (s.api.withdrawals || []).map((w) => {
      const st = w.status;
      const early = w.early;
      const payableAt = w.payable_from ? new Date(String(w.payable_from).replace(' ', 'T')) : null;
      const msLeft = payableAt ? payableAt.getTime() - Date.now() : 0;
      const payableNow = w.payable_now;
      const hoursLeft = Math.max(0, Math.ceil(msLeft / 3600000));
      const [b, f] = pill(st === 'paid' ? 'approved' : st);
      const run = (action, note, body) => () => this.act('wd' + w.id, () => ZD.post('/api/withdrawals/' + w.id + '/' + action, body || {}), note);
      const kindLabel = w.kind === 'partial' ? 'Part of a card' : 'The whole card';
      return { id: w.id, ini: ZD.initials(w.customer), name: w.customer, market: w.market, ref: w.reference,
        amt: ng(w.amount), raw: w.amount, type: kindLabel, date: ZD.date(w.created_at), st, early,
        account: w.card_no || '—', product: w.daily_amount ? ng(w.daily_amount) + ' a day' : '—',
        term: w.days_paid + (w.days_paid === 1 ? ' day paid' : ' days paid'),
        // The day the co-op kept when the saver asked. Zero if the card had already paid it.
        interest: ng(w.commission), hasInterest: w.commission > 0, noInterest: !(w.commission > 0),
        payout: ng(w.amount),
        partial: w.kind === 'partial',
        waived: w.notice_waived, waivedBy: w.notice_waived_by || '',
        tBg: w.kind === 'partial' ? '#FFF4E5' : '#FBF3D9', tFg: w.kind === 'partial' ? '#C2410C' : '#9A7410',
        // Where it came from: the office typed it in, or a collector raised it in the market.
        askedBy: w.requested_by ? (w.requested_in_market ? 'Asked at the stall \u00b7 ' + w.requested_by : 'Raised by ' + w.requested_by) : '',
        hasAskedBy: !!w.requested_by,
        payableNow, waiting: !payableNow,
        payableFrom: payableAt ? ZD.date(w.payable_from) + ', ' + String(w.payable_from).slice(11, 16) : 'Now',
        noticeLabel: w.notice_waived ? 'Notice waived' : payableNow ? 'Notice served' : 'Payable in ' + hoursLeft + (hoursLeft === 1 ? ' hour' : ' hours'),
        noticeRight: payableNow ? 'Ready to pay' : 'of ' + noticeDays + (noticeDays === 1 ? ' day' : ' days'),
        pct: payableNow ? '100%' : Math.max(2, Math.round((1 - msLeft / (noticeHours * 3600000)) * 100)) + '%',
        barC: payableNow ? '#E3B93C' : '#F2B233',
        pending: st === 'pending', done: st !== 'pending',
        status: st === 'approved' ? 'Approved · payout scheduled' : st === 'paid' ? 'Paid out' : 'Declined',
        sBg: b, sFg: f,
        approve: run('approve', 'Payout approved for ' + w.customer + '.'),
        // Only a super admin may pay before the notice is up; the server checks this again.
        canWaive: canWaive && !w.payable_now,
        approveNow: run('approve', 'Approved for ' + w.customer + ', notice waived — payable now.',
          { waive_notice: true }),
        decline: run('decline', 'Request declined. The day the co-op kept goes back.'),
        pay: run('pay', ng(w.amount) + ' paid to ' + w.customer + '.'),
        undo: run('reopen', 'Back to pending.'),
        stLabel: st[0].toUpperCase() + st.slice(1),
        ...rowMenu('wd' + w.id, w.customer + ' ' + w.reference, st === 'pending'
          ? [['Approve payout', {}, 'g', 'check', run('approve', 'Payout approved.')],
             canWaive && ['Approve and waive the notice', {}, 'g', 'check',
               run('approve', 'Approved, notice waived — payable now.', { waive_notice: true })],
             ['Decline request', {}, 'r', 'x',
               run('decline', 'Request declined. The day the co-op kept goes back.')]]
          : st === 'approved'
            ? [w.payable_now
                 ? ['Mark as paid', {}, 'g', 'coin', run('pay', 'Marked as paid.')]
                 : ['Waiting out the ' + noticeDays + '-day notice', {}, 'n', 'undo'],
               ['Set back to pending', {}, 'n', 'undo', run('reopen', 'Back to pending.')]]
            : st === 'declined'
              ? [['Declined \u2014 the saver has to ask again', {}, 'n', 'x', null]]
              : [['Already paid out', {}, 'n', 'check', null]]) };
    });
    // A request has to be raised somewhere: the office types one in here, and a collector
    // raises one from the market (POST /api/withdrawals). Both land pending for approval.
    const WN = s.wNew || {};
    const setWN = (o) => this.setState({ wNew: { ...WN, ...o } });
    // Only a card that still holds money can be drawn against.
    const wnCards = (s.api.cards || []).filter((c) => c.available > 0 && (c.status === 'active' || c.status === 'completed'));
    const wnq = (WN.q || '').trim().toLowerCase();
    const wnMatches = wnCards
      .filter((c) => !wnq || ((c.holder || '') + ' ' + c.card_no + ' ' + (c.holder_code || '')).toLowerCase().includes(wnq))
      .slice(0, 40);
    const wnCard = wnCards.find((c) => c.id === WN.cid) || null;
    const wnAvail = wnCard ? wnCard.available : 0;
    const wnAmt = WN.amount === '' || WN.amount == null ? 0 : +WN.amount;
    const wnTransfer = WN.method === 'Transfer';
    const wnBankOk = !wnTransfer || ((WN.bank || '').trim().length > 1 && (WN.acct || '').replace(/\D/g, '').length >= 10);
    const wnOk = !!wnCard && wnAmt >= 1 && wnAmt <= wnAvail && wnBankOk;

    const pend = ws.filter((w) => w.st === 'pending');
    const appr = ws.filter((w) => w.st === 'approved');
    const wtabs = [['pending', 'Pending', pend.length], ['approved', 'Approved', appr.length], ['declined', 'Declined', ws.filter((w) => w.st === 'declined').length]];
    const wList = ws.filter((w) => w.st === s.wTab);

    const intros = {
      people: ['Manage customers and staff', 'Pick a task below, or use the tabs above to jump straight in.'],
      tx: ['Manage money in and money out', 'Postings, withdrawals, loans and remittances, all in one place.'],
      comm: ['Talk to your savers', 'Send SMS and email to one person, a market or everyone.'],
      settings: ['Control who can do what', 'Only Super Admins can see this section.']
    };

    // ---- staff (GET /api/staff). Rows carry today's round for collectors.
    const roleLabel = { super_admin: 'Super Admin', admin: 'Admin', collector: 'Collector' };
    const roleCol = { 'Super Admin': ['#9A7410', '#FFFFFF'], Admin: ['#FBF3D9', '#9A7410'], Collector: ['#FBF3D9', '#9A7410'] };
    const perfOf = {}; (s.api.perf || []).forEach((x) => { perfOf[x.id] = x; });
    const staffAll = (s.api.staff || []).map((x, i) => {
      const role = roleLabel[x.role] || x.role;
      const isCol = x.role === 'collector';
      const leave = x.status === 'on_leave';
      const susp = x.status === 'suspended';
      const perf = perfOf[x.id];
      const share = perf && perf.target ? perf.collected / perf.target : 0;
      const posts = lAll.filter((r) => r.col === x.name).slice(0, 4);
      const stat = susp ? ['Suspended', '#FFF4E5', '#C2410C'] : leave ? ['On leave', '#EEF1F4', '#475569'] : ['Active', '#FBF3D9', '#9A7410'];
      const setStatus = (status, note) => () => this.act('staff' + x.id, () => ZD.post('/api/staff/' + x.id + '/status', { status: status }), note);
      return { i, id: x.id, key: x.name, ini: ZD.initials(x.name), name: x.name, first_name: x.first_name, middle_name: x.middle_name, surname: x.surname, role, markets: x.market || 'All markets',
        phone: x.phone, email: x.email, code: x.code, since: ZD.date(x.since), lastLogin: x.last_login, isCol, leave, susp, deleted: false,
        status: stat[0], sBg: stat[1], sFg: stat[2],
        rBg: (roleCol[role] || roleCol.Admin)[0], rFg: (roleCol[role] || roleCol.Admin)[1],
        hasRound: !!perf && !leave && !susp, noRound: !perf || leave || susp,
        roundNote: susp ? 'Suspended' : leave ? 'On leave' : 'Office based',
        got: perf ? ng(perf.collected) : '', exp: perf ? ng(perf.target) : '',
        pct: Math.round(share * 100) + '%', bar: share > 0.8 ? '#E3B93C' : (share > 0.5 ? '#F2B233' : '#E2533B'),
        savers: String(x.savers), posts, noPosts: posts.length === 0,
        postCount: lAll.filter((r) => r.col === x.name).length,
        rowBg: s.staffSel === i ? '#FAF7EE' : 'transparent', op: susp ? '0.6' : '1',
        avBg: susp ? '#FFF4E5' : '#FBF3D9', avFg: susp ? '#C2410C' : '#9A7410',
        openLabel: 'Open ' + x.name + '\u2019s details',
        open: () => { this.setState({ staffSel: i, stEditing: false, stConfirm: false }); this.openStaffKyc(x.id); },
        suspendLabel: susp ? 'Reactivate' : 'Suspend',
        suspendIcon: susp ? 'M5 12.5l4.5 4.5L19 7.5' : 'M10 9v6M14 9v6M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
        // Opens their own app, read-only. Super admin only, and only a collector has an app.
        canView: isCol && !susp && (s.api.me || {}).role === 'super_admin',
        viewApp: () => { ZD.viewAs(x.id).catch((e) => this.setState({ apiError: e.message })); },
        suspendFn: setStatus(susp ? 'active' : 'suspended', susp ? x.name + ' can sign in again.' : x.name + ' is suspended and can\u2019t sign in.'),
        leaveFn: setStatus(leave ? 'active' : 'on_leave', leave ? x.name + ' is back on duty.' : x.name + ' is marked on leave.'),
        deleteFn: () => this.act('staff' + x.id, () => ZD.del('/api/staff/' + x.id), x.name + ' has been removed.') };
    });
    const staffF = { all: () => true, col: (x) => x.isCol, admin: (x) => !x.isCol, leave: (x) => x.leave, susp: (x) => x.susp };
    const stSel = s.staffSel == null ? null : (staffAll.find((x) => x.i === s.staffSel) || null);
    const stDraft = s.stDraft || (stSel ? { nm: partsOf(stSel), phone: stSel.phone, role: stSel.role, markets: stSel.markets } : { nm: {}, phone: '', role: 'Collector', markets: '' });
    // Built from live state, not the render snapshot: an autofill sets several
    // fields in one task, and the snapshot form kept only the last of them.
    // stDraft is seeded from the selected staff member, so it stays the fallback
    // until state has a draft of its own.
    const stNameNew = !!stSel && JSON.stringify(nameBody(stDraft.nm)) !== JSON.stringify(nameBody(partsOf(stSel)));
    const stNameOk = !stNameNew || nameComplete(stDraft.nm);
    const setDraft = (k) => (e) => this.setState((st) => ({ stDraft: { ...(st.stDraft || stDraft), [k]: e.target.value } }));

    // ---- onboarding
    const ob = s.ob; const setOb = (o) => this.setState((st) => ({ ob: { ...st.ob, ...o } }));
    const obIsCust = ob.type === 'customer';
    const obNm = ob.nm || {}; const obFull = joinName(obNm);
    // A saver's first card: one daily amount, fixed for that card's life. The office may
    // leave it blank and open the card later from Users -> Cards.
    const obDaily = String(ob.daily || '').replace(/\D/g, '');
    const obDailyNum = obDaily ? Number(obDaily) : 0;
    const obMinDaily = Number(s.api.settings.min_daily_amount || 200);
    const obDailyLow = obDailyNum > 0 && obDailyNum < obMinDaily;
    const pickBox = (on) => ({ bd: on ? '#E3B93C' : '#E5E9EF', bg: on ? '#FAF7EE' : '#FFFFFF', pressed: on ? 'true' : 'false' });
    const obMk = (s.api.markets || []).map((m) => m.name);
    const obIsCollector = (ob.role || 'agent') === 'agent';
    // No markets to pick from. Either none have been set up, or /api/bootstrap failed on
    // this pass — reload() says which in the crumb. Either way the step must not ask for
    // a market it cannot offer, so it explains itself instead of disabling Continue
    // against a requirement nobody can meet.
    const obMkEmpty = obMk.length === 0;
    // Who we are may itself be the call that failed; state.role survives a bad pass.
    const obMkCanFix = s.api.me ? !!s.api.me.is_super : s.role === 'super';
    // Every office role (not just "admin") needs its own password, set here at creation.
    const obIsAdmin = !obIsCust && !obIsCollector;
    const obRoleMap = { agent: 'collector', admin: 'admin', manager: 'manager', accountant: 'accountant', cashier: 'cashier', secretary: 'secretary' };
    // One combobox factory, used for state-of-origin, LGA-of-origin and state of residence —
    // same pattern as the Markets-setup picker (ZD.geo.states / ZD.geo.lgasByState).
    const geoPicker = (prefix, valueKey, queryKey, openKey, options, clearKeys) => {
      const value = ob[valueKey] || ''; const query = ob[queryKey] || ''; const open = !!ob[openKey];
      const clear = (clearKeys || []).reduce((a, k) => { a[k] = ''; return a; }, {});
      const q = query.trim().toLowerCase();
      const shown = options.filter((n) => !q || n.toLowerCase().includes(q) || (value && q === value.toLowerCase()));
      const out = {};
      out[prefix + 'Q'] = query; out[prefix + 'Open'] = open; out[prefix + 'Exp'] = open ? 'true' : 'false'; out[prefix + 'Z'] = open ? '34' : '1';
      out[prefix + 'Bd'] = value ? '#E3B93C' : '#DDE3EA'; out[prefix + 'Chevron'] = open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6';
      out[prefix + 'Toggle'] = () => setOb({ [openKey]: !open });
      out[prefix + 'OpenList'] = () => setOb({ [openKey]: true });
      out[prefix + 'OnQ'] = (e) => setOb({ [queryKey]: e.target.value, [openKey]: true, [valueKey]: '', ...clear });
      out[prefix + 'Matches'] = shown.map((n) => { const on = value === n; return { name: n, sel: on ? 'true' : 'false', bg: on ? '#FBF3D9' : 'transparent', fw: on ? '700' : '500',
        pick: () => setOb({ [valueKey]: n, [queryKey]: n, [openKey]: false, ...clear }) }; });
      out[prefix + 'None'] = shown.length === 0;
      return out;
    };
    const obOrPicker = geoPicker('obOr', 'stOrigin', 'stOriginQ', 'stOriginOpenS', ZD.geo.states.map((s2) => s2.name), ['lgOrigin', 'lgOriginQ']);
    const obLgPicker = geoPicker('obLg', 'lgOrigin', 'lgOriginQ', 'lgOriginOpenS', ob.stOrigin ? (ZD.geo.lgasByState[ob.stOrigin] || []) : []);
    obLgPicker.obLgDisabled = !ob.stOrigin; obLgPicker.obLgPlaceholder = ob.stOrigin ? 'Choose or type a local government' : 'Choose a state first';
    obLgPicker.obLgToggle = () => { if (ob.stOrigin) setOb({ lgOriginOpenS: !ob.lgOriginOpenS }); };
    obLgPicker.obLgOpenList = () => { if (ob.stOrigin) setOb({ lgOriginOpenS: true }); };
    const obRsPicker = geoPicker('obRs', 'stRes', 'stResQ', 'stResOpenS', ZD.geo.states.map((s2) => s2.name));
    const obSubmitStaff = () => {
      if (ob.busy) return;
      if (!nameComplete(obNm) || !ob.phone || !ob.email) { setOb({ error: 'Fill in their first name, surname, phone and email.' }); return; }
      if (obIsAdmin) {
        const strength = ZD.passwordStrength(ob.password);
        if (strength.missing.length) { setOb({ error: 'Password needs ' + strength.missing.join(', ') + '.' }); return; }
      }
      const marketName = Object.keys(ob.mk || {}).find((m) => (ob.mk || {})[m]);
      const market = marketName ? (s.api.markets || []).find((x) => x.name === marketName) : null;
      if (obIsCollector && !market) { setOb({ error: 'Pick the market they work.' }); return; }
      setOb({ busy: true, error: '' });
      const fd = new FormData();
      Object.entries(nameBody(obNm)).forEach(([k, val]) => fd.append(k, val)); fd.append('phone', ob.phone); fd.append('email', ob.email);
      fd.append('role', obRoleMap[ob.role || 'agent'] || 'collector');
      if (obIsCollector && market) fd.append('market_id', String(market.id));
      if (obIsAdmin) fd.append('password', ob.password);
      if (ob.nin) fd.append('nin', ob.nin);
      if (ob.stOrigin) fd.append('state_of_origin', ob.stOrigin);
      if (ob.lgOrigin) fd.append('lga_of_origin', ob.lgOrigin);
      if (ob.stRes) fd.append('state_of_residence', ob.stRes);
      if (ob.address) fd.append('home_address', ob.address);
      if (ob.photo) fd.append('photo', ob.photo);
      ZD.postForm('/api/staff', fd)
        .then((data) => { setOb({ busy: false, step: 3, staffId: data.id, staffCode: data.code }); })
        .catch((e) => setOb({ busy: false, error: e.message }));
    };
    // Creating the saver. POST /api/customers has always existed; onboarding simply
    // never called it, so a customer could be "added" without a row being written.
    // The product picker rides along as the optional account the endpoint accepts.
    const obSubmitCustomer = () => {
      if (ob.busy) return;
      if (!nameComplete(obNm) || !ob.phone) { setOb({ error: 'Fill in their first name, surname and phone number.' }); return; }
      if (!ob.marketId) { setOb({ error: 'Pick the market they trade in.' }); return; }
      setOb({ busy: true, error: '' });
      const body = { ...nameBody(obNm), phone: ob.phone };
      if (ob.nickname) body.nickname = ob.nickname;
      if (ob.custEmail) body.email = ob.custEmail;
      if (ob.marketId) body.market_id = Number(ob.marketId);
      if (ob.collectorId) body.collector_id = Number(ob.collectorId);
      if (obDailyNum >= obMinDaily) body.card = { daily_amount: obDailyNum };
      ZD.post('/api/customers', body)
        .then((data) => { setOb({ busy: false, step: 3, custId: data.id, custCode: data.code }); })
        .catch((e) => setOb({ busy: false, error: e.message }));
    };
    const obActivateStaff = () => {
      if (ob.busy) return;
      setOb({ busy: true, error: '' });
      ZD.post('/api/staff/' + ob.staffId + '/activate')
        .then(() => { setOb({ busy: false, step: 4 }); this.reload(); })
        .catch((e) => setOb({ busy: false, error: e.message }));
    };
    // Savers a collector requested. They stay pending until an admin verifies them.
    const vqRaw = custs.filter((c) => c.isPending).map((c) => [c.ini, c.name,
      'Customer \u00b7 ' + c.market.replace(' Market', ''),
      // Says at a glance whether the collector took the full record down or just a name.
      'Sent in by ' + c.col + (c.hasKyc ? ' \u00b7 full KYC attached' : ' \u00b7 name and phone only'),
      c.id]);

    // ---- cards (GET /api/cards). A card is 31 boxes at one daily amount; a saver may hold
    // several at once. Rolling is automatic at the last box, so there is no button for it,
    // and a card closes by being withdrawn in full rather than by a Close action here.
    const cards = s.api.cards || [];
    const cardCounts = s.api.cardCounts || {};
    const completing = s.api.completing || [];
    const minDaily = Number(s.api.settings.min_daily_amount || 200);

    const cardRows = cards.map((c) => {
      const st = c.status === 'completed' ? 'Finished \u00b7 waiting to collect'
        : c.status === 'active' ? 'Running'
        : c.status === 'cancelled' ? 'Removed' : 'Collected';
      const [sBg, sFg] = pill(c.status === 'completed' ? 'approved' : c.status === 'active' ? 'active' : 'dormant');
      const acts = [];
      if (c.status === 'active' || c.status === 'completed') {
        // Opens the request form on this very card, rather than just showing the list.
        if (c.available > 0) {
          acts.push(['Request a payout', { sec: 'tx', sub: 'withdrawals' }, 'n', 'coin',
            () => this.setState({ wNew: { open: true, q: c.card_no, cid: c.id, amount: '', method: 'Cash', bank: '', acct: '' } })]);
        }
        acts.push(['See the 31 boxes', {}, 'n', 'check', () => this.openCard(c.id)]);
        if (c.days_paid === 0) {
          acts.push(['Remove (nothing marked yet)', {}, 'r', 'x',
            () => this.act('cd' + c.id, () => ZD.post('/api/cards/' + c.id + '/cancel'), 'Card removed.')]);
        }
      } else {
        acts.push(['Nothing to do \u2014 this card is closed', {}, 'n', 'check']);
      }
      return {
        id: c.id, no: c.card_no, ini: ZD.initials(c.holder || '\u2014'), name: c.holder || '\u2014',
        market: c.market || c.holder_code, daily: ng(c.daily_amount),
        days: c.days_paid + ' of ' + c.cycle_days, daysLeft: String(c.days_left),
        lastBox: c.days_left === 1, pct: c.progress + '%',
        paidIn: ng(c.paid_in), commission: ng(c.commission),
        kept: c.commission_taken, owing: !c.commission_taken && c.days_paid > 0,
        available: ng(c.available), raw: c.available,
        st, sBg, sFg,
        lastPaid: c.last_paid ? ZD.date(c.last_paid) : 'Nothing yet',
        openIt: () => this.openCard(c.id),
        // Anywhere on the row opens the card — except the menu cell, whose own buttons would
        // otherwise open it as well as doing their job.
        openRow: (e) => {
          if (e && e.target && e.target.closest && e.target.closest('.zd-hfffd6c0')) return;
          this.openCard(c.id);
        },
        ...rowMenu('cd' + c.id, (c.holder || '') + ' \u00b7 ' + c.card_no, acts),
      };
    });

    const cardFilters = [
      { k: 'all', label: 'All', count: String(cards.length) },
      { k: 'active', label: 'Running', count: String(cardCounts.active || 0) },
      { k: 'completed', label: 'Waiting to collect', count: String(cardCounts.completed || 0) },
      { k: 'closed', label: 'Collected', count: String(cardCounts.closed || 0) },
    ];
    const cardFiltered = s.cardFilter === 'all' ? cardRows : cardRows.filter((r) => {
      const held = cards.find((c) => c.id === r.id);
      return held && held.status === s.cardFilter;
    });
    const cardChips = cardFilters.map((c) => ({ label: c.label, count: c.count,
      on: s.cardFilter === c.k, off: s.cardFilter !== c.k,
      pick: () => this.setState({ cardFilter: c.k }) }));
    const cardOptions = cardFilters.map((c) => ({ v: c.k, label: c.label }));
    const cardFilterPick = (e) => this.setState({ cardFilter: e.target.value });

    const completingSoon = completing.map((c) => ({
      name: c.holder, no: c.card_no, daily: ng(c.daily_amount),
      days: c.days_paid + ' of ' + c.cycle_days, left: String(c.days_left),
      // What the saver collects when the last box is marked: thirty of the thirty-one days.
      payout: ng(c.payout_at_completion),
    }));

    // ---- the box strip. The list carries no per-box detail, so the card being looked at is
    // fetched on its own — the same shape as openCustDetails.
    const boxCard = s.cardBoxes;
    const boxReady = !!(boxCard && boxCard.id === s.cardSel);
    const boxes = boxReady ? (boxCard.boxes || []).map((b) => ({
      n: String(b.box),
      picked: b.posting_id !== null && s.boxSel === b.posting_id,
      pick: b.posting_id === null ? null : () => this.setState({ boxSel: b.posting_id }),
      empty0: b.posting_id === null,
      filled: b.status === 'filled', waiting: b.status === 'pending', empty: b.status === 'empty',
      // Marked is gold, waiting on approval is edged in black so it reads as "not yet", and a
      // day nobody has paid for is plain white — the three states of a box on a paper card.
      bg: b.status === 'filled' ? '#E3B93C' : '#FFFFFF',
      bd: b.status === 'filled' ? '#E3B93C' : b.status === 'pending' ? '#0D0D0D' : '#DDE3EA',
      fg: b.status === 'filled' ? '#1A1205' : b.status === 'pending' ? '#0D0D0D' : '#94A3B8',
      title: b.status === 'empty' ? 'Box ' + b.box + ' \u2014 not marked yet'
        : 'Box ' + b.box + ' \u2014 ' + (b.status === 'filled' ? 'marked' : 'waiting on approval')
          + ' ' + ZD.date(b.posted_at) + (b.collector ? ' by ' + b.collector : ''),
    })) : [];
    // Acting on a contribution from inside the card. The strip is re-read first so the boxes
    // change under the office's eyes, then the whole screen reloads for the totals.
    const boxAct = (postingId, action, note) => () => {
      if (s.busy) return;
      this.setState({ busy: 'bx' + postingId, apiError: '' });
      ZD.post('/api/postings/' + postingId + '/' + action)
        .then(() => this.openCard(s.cardSel))
        .then(() => this.reload())
        .then(() => this.setState({ busy: '', cardToast: note }))
        .catch((e) => this.setState({ busy: '', apiError: e.message }));
    };
    const boxPostings = boxReady ? (boxCard.postings || []).map((p) => ({
      ref: p.reference, days: p.days + (p.days === 1 ? ' day' : ' days'), amount: ng(p.amount),
      when: ZD.date(p.posted_at), who: p.collector || 'Office',
      st: p.status === 'approved' ? 'Marked' : p.status === 'pending' ? 'Waiting'
        : p.status === 'declined' ? 'Declined' : 'Taken back',
      waiting: p.status === 'pending', marked: p.status === 'approved',
      busy: s.busy === 'bx' + p.id,
      picked: s.boxSel === p.id,
      ...(() => { const [b, f] = pill(p.status === 'approved' ? 'approved' : p.status === 'pending' ? 'pending' : 'dormant'); return { sBg: b, sFg: f }; })(),
      ...rowMenu('bx' + p.id, p.reference, p.status === 'pending'
        ? [['Approve this collection', {}, 'g', 'check',
            boxAct(p.id, 'approve', p.days + (p.days === 1 ? ' day' : ' days') + ' marked on this card.')],
           ['Decline it', {}, 'r', 'x', boxAct(p.id, 'decline', 'That collection was declined. No boxes were marked.')]]
        : p.status === 'approved'
          ? [['Take it back', {}, 'r', 'undo', boxAct(p.id, 'reverse', 'Taken back. Those boxes are empty again.')]]
          : [[p.status === 'declined' ? 'Already declined' : 'Already taken back', {}, 'n', 'check', null]]),
    })) : [];
    const boxWaiting = boxPostings.filter((p) => p.waiting).length;

    // ---- opening a card. One number: what the saver puts in each day.
    const nc = s.newCard;
    const ncAmount = String(nc.amount || '').replace(/\D/g, '');
    const ncNum = ncAmount ? Number(ncAmount) : 0;
    const ncSaver = custs.find((c) => c.id === nc.customerId) || null;
    const ncQ = (nc.q || '').trim().toLowerCase();
    const ncMatches = custs.filter((c) => !c.isPending
      && (!ncQ || (c.name + ' ' + c.code + ' ' + c.market).toLowerCase().includes(ncQ))).slice(0, 40);
    const ncOk = !!ncSaver && ncNum >= minDaily;


    // ---- loans (GET /api/loans). Only existing savers can apply; approval is the super admin's call.
    const loansAll = s.api.loans || [];
    const lnReqs = loansAll.filter((l) => l.status === 'pending' || l.status === 'draft').map((l) => {
      const mo = l.term_months;
      const [b, f] = pill(l.status === 'draft' ? 'pending' : l.status);
      const run = (action, note) => () => this.act('ln' + l.id, () => ZD.post('/api/loans/' + l.id + '/' + action), note);
      return { id: l.id, ref: l.reference, ini: ZD.initials(l.customer), name: l.customer, market: l.market,
        purpose: l.purpose || 'Not given', since: ZD.date(l.created_at), bal: ng(l.savings_balance),
        amt: ng(l.amount), raw: l.amount, mo, monthly: ng(l.amount / mo), rate: l.interest_rate,
        pending: true, done: false, st: null, sBg: b, sFg: f, statusText: '',
        // The term is agreed on the application form, so it is shown, not re-picked here.
        months: [{ label: mo + ' months', pressed: 'true', bg: '#FFFFFF', fg: '#1A1205', pick: null }],
        approve: run('approve', 'Loan ' + l.reference + ' approved.'),
        decline: run('decline', 'Loan ' + l.reference + ' declined.'),
        undo: null, stLabel: l.status === 'draft' ? 'Draft' : 'Waiting',
        moVal: String(mo), moLabel: 'Repayment months for ' + l.customer, pickMo: null,
        ...rowMenu('ln' + l.id, l.customer + ' loan request',
          [['Approve loan \u00b7 ' + mo + ' months', {}, 'g', 'check', run('approve', 'Loan approved.')],
           ['Decline request', {}, 'r', 'x', run('decline', 'Loan declined.')]]) };
    });
    const dotC = { P: ['#9A7410', '#9A7410'], M: ['#E2533B', '#E2533B'], D: ['#FFF4E5', '#F2B233'], U: ['#FFFFFF', '#DDE3EA'] };
    const lnActive = loansAll.filter((l) => l.status === 'active' || l.status === 'approved').map((l) => {
      const n = l.term_months;
      const owed = l.balance;
      const total = Math.round(l.amount * (1 + l.interest_rate / 100)) || l.amount;
      const monthly = total / n;
      const paid = Math.min(n, Math.round((total - owed) / (monthly || 1)));
      // Dots show the repayment plan: paid, then one due, then the months still to come.
      const pat = 'P'.repeat(paid) + (paid < n ? 'D' : '') + 'U'.repeat(Math.max(0, n - paid - 1));
      const run = (amount, note) => () => this.act('ln' + l.id, () => ZD.post('/api/loans/' + l.id + '/repayment', { amount: amount }), note);
      return { id: l.id, name: l.customer, start: ZD.date(l.disbursed_at || l.created_at), amt: ng(l.amount),
        monthly: ng(monthly), owed: ng(owed), owedRaw: owed, missedN: 0,
        dots: pat.split('').map((c) => ({ bg: dotC[c][0], bd: dotC[c][1] })),
        aria: paid + ' of ' + n + ' repayments made',
        next: l.status === 'approved' ? 'Waiting for pay-out' : (paid < n ? ZD.date(new Date(Date.now() + 2592000000).toISOString()) : 'Finished'),
        status: l.status === 'approved' ? 'Approved' : 'On track', sBg: '#FBF3D9', sFg: '#9A7410',
        ...rowMenu('la' + l.id, l.customer + ' loan', l.status === 'approved'
          ? [['Pay the loan out', {}, 'g', 'coin', () => this.act('ln' + l.id, () => ZD.post('/api/loans/' + l.id + '/disburse'), 'Loan paid out.')]]
          : [['Record a repayment of ' + ng(Math.round(monthly)), {}, 'g', 'coin', run(Math.min(owed, Math.round(monthly)), 'Repayment recorded.')]]) };
    });
    const lnRepaid = loansAll.filter((l) => l.status === 'repaid' || l.status === 'declined').map((l) => ({
      name: l.customer, amt: ng(l.amount), term: l.term_months + ' months',
      date: ZD.date(l.decided_at || l.created_at),
      note: l.status === 'repaid' ? 'Fully repaid' : 'Declined' }));

    // ---- remittance. One day per collector, against what arrived.
    // The day comes from GET /api/remittances/day, which totals it server-side for the date on
    // screen. The bulk list is the fallback until that first read lands, and it only ever holds
    // today — which is why the Day control used to be unable to show anything else.
    const today = ZD.today();
    const onDay = s.day && s.day.date === s.rmDate ? s.day : null;
    const shownDay = onDay || { date: s.rmDate, postings: [], submissions: {},
      remittances: s.rmDate === today ? (s.api.remittances || []).filter((r) => r.round_date === today) : [],
      collectors: s.rmDate === today ? (s.api.collectors || []) : [] };
    const rmBaseOf = (day) => {
      const remByCollector = {};
      day.remittances.forEach((r) => { if (!remByCollector[r.collector_id]) remByCollector[r.collector_id] = r; });
      const submittedAt = day.submissions || {};
      return day.collectors.map((c) => {
        const r = remByCollector[c.id] || null;
        return { id: c.id, name: c.name, market: c.market || '', got: c.collected,
          handed: r ? r.handed_in : 0, method: r ? (r.method === 'transfer' ? 'Bank transfer' : 'Cash at office') : '',
          sentAt: submittedAt[c.id] ? ZD.date(submittedAt[c.id]) : '',
          rem: r };
      });
    };
    const rmBase = rmBaseOf(shownDay);
    // The pill reads the stored status and nothing else. It used to fall back to
    // `diff < 0 ? 'Short' : 'Amounts match'` for a round still pending — printing a verdict
    // nobody in the office had reached, off two numbers the system already held.
    const RM_PILL = {
      pending: ['Pending', '#FFF4E5', '#C2410C'],
      approved: ['Approved', '#FBF3D9', '#9A7410'],
      disputed: ['Disputed', '#FDECEA', '#B42318'],
    };
    const canReopen = (s.api.me || {}).role === 'super_admin';
    // One payment's menu open at a time, and one note being composed at a time — same idea as
    // rowMenu() above, but a flag needs a second step (why), not just a single click.
    const rmPayMenuFor = (p) => {
      const open = s.rmPayMenu === p.id;
      const noting = open && !!s.rmPayNote && s.rmPayNote.id === p.id;
      const verdicts = p.isPending
        ? [{ label: 'Approve', cls: '', fn: p.approve }, { label: 'Decline', cls: 'zd-rm-danger', fn: p.decline }]
        : p.isApproved
          ? [{ label: 'Decline', cls: 'zd-rm-danger', fn: p.decline }, { label: 'Reverse', cls: '', fn: p.reverse }]
          : p.isDeclined
            ? [{ label: 'Approve', cls: '', fn: p.approve }]
            : [{ label: 'Restore', cls: '', fn: p.restore }];
      return { ...p,
        rmMenuOpen: open, rmNoting: noting,
        rmVerdicts: verdicts.map((v) => ({ ...v, run: () => { this.setState({ rmPayMenu: null }); v.fn(); } })),
        rmToggle: () => this.setState({ rmPayMenu: open ? null : p.id, rmPayNote: null }),
        rmOpenFlag: () => this.setState({ rmPayNote: { id: p.id, text: p.flagNote } }),
        rmNoteVal: noting ? s.rmPayNote.text : '',
        rmOnNote: (e) => this.setState({ rmPayNote: { id: p.id, text: e.target.value } }),
        rmCancelFlag: () => this.setState({ rmPayNote: null }),
        rmFlagReady: noting && !!(s.rmPayNote.text || '').trim(),
        rmSaveFlag: () => {
          const noteText = (s.rmPayNote.text || '').trim();
          if (!noteText) return;
          this.setState({ rmPayMenu: null, rmPayNote: null });
          p.flag(noteText);
        } };
    };
    const rmRowsOf = (day, base) => base.map((x) => {
      const r = x.rem;
      // Null until a person has counted. Everything derived from it is null too.
      const counted = r && r.counted !== null && r.counted !== undefined ? r.counted : null;
      const outstanding = r && r.outstanding !== null && r.outstanding !== undefined ? r.outstanding : null;
      const lab = !r ? ['Awaiting hand-in', '#EEF1F4', '#475569'] : (RM_PILL[r.status] || RM_PILL.pending);
      const approved = !!r && r.status === 'approved';
      const openCount = () => this.setState({ rowMenu: null, cnt: {
        id: r.id, name: x.name, market: x.market, expected: x.got, declared: x.handed,
        // A first count starts EMPTY, with the expected figure only as a placeholder beside it:
        // one careless click on a pre-filled box would approve a round nobody counted.
        amount: counted === null ? '' : String(counted), recount: counted !== null, note: '' } });
      const openPayback = () => this.setState({ rowMenu: null, pb: {
        id: r.id, name: x.name, outstanding: outstanding || 0,
        amount: '', method: 'Cash', paidOn: ZD.today(), note: '' } });
      const openWriteOff = () => this.setState({ rowMenu: null, wo: {
        id: r.id, name: x.name, expected: x.got, counted: counted || 0,
        paidBack: r.paid_back || 0, outstanding: outstanding || 0, note: '' } });
      // Counted MORE than the round came to. Its own figure, not left to be worked out from a
      // positive difference and a zero outstanding.
      const over = r && r.over ? r.over : 0;
      // One id in state, never a flag per row: two rows can never both think they are open,
      // and nothing has to be reset when the list is rebuilt.
      // The day is part of it, since the same collector is on many days at once.
      const rowId = day.date + '-' + x.id;
      const isOpen = s.rmOpenCol === rowId;
      // The payments the day's totals are made of. Declined and reversed are kept — the office
      // needs to see them — but they are not in the total, which `stands` already decides.
      const mine = (day.postings || []).filter((q) => q.collector_id === x.id);
      return { ini: ZD.initials(x.name), name: x.name, market: x.market, got: ng(x.got),
        gotRaw: x.got, countedRaw: counted,
        expandOpen: isOpen, expandShut: !isOpen,
        expandLabel: (isOpen ? 'Hide' : 'Show') + " what " + x.name.split(' ')[0] + ' took',
        expandIcon: isOpen ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6',
        toggleRow: () => this.setState({ rmOpenCol: isOpen ? null : rowId, rowMenu: null }),
        payments: mine.map(row).map(rmPayMenuFor),
        // A collector who did nothing is shown saying so, rather than quietly left out.
        noneToday: mine.length === 0,
        paymentCount: mine.length + (mine.length === 1 ? ' payment' : ' payments'),
        // An uncounted round prints a dash, in a muted colour. Not a zero.
        counted: counted === null ? '\u2014' : ng(counted),
        countedFg: counted === null ? '#94A3B8' : '#1A1205',
        outstanding: outstanding === null ? '\u2014'
          : over > 0 ? ng(over) + ' over'
          : outstanding === 0 ? '\u20a60' : ng(outstanding),
        outRaw: outstanding,
        // A surplus is not a shortfall and must not read like one.
        outFg: outstanding === null ? '#94A3B8'
          : over > 0 ? '#1F8A3B'
          : outstanding > 0 ? '#B42318' : '#9A7410',
        sentAt: x.sentAt,
        method: x.method || 'Not yet',
        status: lab[0], sBg: lab[1], sFg: lab[2],
        open: !!r && counted === null, closed: !r || counted !== null,
        canCount: !!r && (!approved || canReopen), countLabel: counted === null ? 'Count cash in hand' : (approved ? 'Re-open and re-count' : 'Edit cash in hand'),
        count: openCount,
        ...rowMenu('rm' + rowId, x.name + ' remittance', !r
          ? [['Waiting for the collector to hand in', {}, 'n', 'check', null]]
          : [counted === null
              ? ['Count cash in hand', {}, 'g', 'coin', openCount]
              : approved
                ? (canReopen
                    ? ['Re-open and re-count', {}, 'n', 'undo', openCount]
                    : ['Approved \u2014 a super admin can re-open it', {}, 'n', 'check', null])
                : ['Edit cash in hand', {}, 'n', 'coin', openCount],
             outstanding !== null && outstanding > 0
               ? ['Record payback', {}, 'g', 'coin', openPayback] : null,
             // Giving up on money owed. Graver than approving a round, so a super admin only.
             outstanding !== null && outstanding > 0
               ? (canReopen
                   ? ['Write off the shortfall', {}, 'r', 'x', openWriteOff]
                   : ['A super admin can write this off', {}, 'n', 'x', null])
               : null]),
        undo: null };
    });
    const rmRows = rmRowsOf(shownDay, rmBase);
    // The day on screen first, then every day before it, each under its own date.
    const rmPast = s.rmPast && s.rmPast.from === s.rmDate ? s.rmPast : null;
    const rmPastDays = rmPast ? rmPast.days : [];
    const yesterday = (() => { const d = new Date(today + 'T12:00:00'); d.setDate(d.getDate() - 1);
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
    const rmDays = [[shownDay, rmRows]].concat(rmPastDays.map((day) => [day, rmRowsOf(day, rmBaseOf(day))]))
      .map(([day, all], i) => {
        const rows = all.filter((r) => s.rmCol === 'all' || r.name === s.rmCol);
        const n = rows.reduce((a, r) => a + r.payments.length, 0);
        return { date: day.date, first: i === 0, rows,
          label: new Date(day.date + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
          note: (day.date === today ? 'Today \u00b7 ' : day.date === yesterday ? 'Yesterday \u00b7 ' : '') + n + (n === 1 ? ' payment' : ' payments'),
          // What was collected, what the office has actually counted, what is still owed, and
          // how many collectors nobody has got to yet.
          collected: ng(rows.reduce((a, r) => a + r.gotRaw, 0)),
          counted: ng(rows.reduce((a, r) => a + (r.countedRaw ?? 0), 0)),
          gap: ng(rows.reduce((a, r) => a + (r.outRaw ?? 0), 0)),
          waiting: String(rows.filter((r) => r.open).length) };
      })
      // The chosen day always shows, even empty; an older one only if it has the collector asked for.
      .filter((day) => day.first || day.rows.length > 0);
    const rmNames = [...new Set([shownDay].concat(rmPastDays).flatMap((day) => day.collectors.map((c) => c.name)))];

    const mkWave = (vals) => { const g = ZD.charts.series(vals); const mn = g.min * 0.85, mx = g.max * 1.05 || 1; const span = (mx - mn) || 1; const pts = g.d.map((v, i) => [(i / g.span) * 600, 140 - ((v - mn) / span) * 125]);
      const line = pts.map((q, i) => { if (!i) return 'M' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); const pv = pts[i - 1]; const m = ((pv[0] + q[0]) / 2).toFixed(1); return 'C' + m + ' ' + pv[1].toFixed(1) + ' ' + m + ' ' + q[1].toFixed(1) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ');
      return { line, area: line + ' L600 150 L0 150 Z', pctPts: pts.map((q) => [q[0] / 6, (q[1] / 150) * 100]) }; };
    // Daily collections per collector, grouped out of the postings we already loaded.
    const postingDays = [];
    const postingSeen = {};
    (s.api.postings || []).forEach((q) => {
      const day = String(q.posted_at).slice(0, 10);
      if (!postingSeen[day]) { postingSeen[day] = true; postingDays.push(day); }
    });
    postingDays.sort();
    const dayIndex = {}; postingDays.forEach((d, i) => { dayIndex[d] = i; });
    const byCollector = {};
    (s.api.postings || []).forEach((q) => {
      if (!ZD.stands(q.status)) return;
      if (!byCollector[q.collector]) byCollector[q.collector] = postingDays.map(() => 0);
      byCollector[q.collector][dayIndex[String(q.posted_at).slice(0, 10)]] += q.amount;
    });
    const colSeries = Object.keys(byCollector).map((name) => [name, byCollector[name]]);
    const dayLabels = postingDays.map((d) => ZD.date(d).replace(/ \d{4}$/, ''));
    const rmSel = colSeries.find((c) => c[0] === s.rmCol);
    const rmVals = rmSel ? rmSel[1]
      : (colSeries.length ? postingDays.map((_, i) => colSeries.reduce((a, c) => a + c[1][i], 0)) : [0, 0]);
    const avgOf = (arr) => arr.reduce((a, v) => a + v, 0) / arr.length;
    const rmTrend = Math.round(((avgOf(rmVals.slice(-5)) - avgOf(rmVals.slice(0, 5))) / avgOf(rmVals.slice(0, 5))) * 100);
    const kfmt = (v) => (v >= 1000000 ? '₦' + (v / 1000000).toFixed(2) + 'm' : '₦' + Math.round(v / 1000) + 'k');
    const rmWave = mkWave(rmVals);
    const rmTickAt = [...new Set([0, 1, 2, 3, 4, 5].map((i) => Math.round((i * (dayLabels.length - 1)) / 5)))].filter((i) => i >= 0);
    const rmChart = { ...rmWave, ticks: rmTickAt.map((i) => ({ t: dayLabels[i] })),
      span: postingDays.length ? 'Total collected per day, ' + ZD.date(postingDays[0]) + ' to ' + ZD.date(postingDays[postingDays.length - 1]) : 'Nothing collected yet',
      mk: markify('remit-' + s.rmCol, rmWave.pctPts, dayLabels, rmVals, (v) => ng(v) + ' collected'), title: rmSel ? rmSel[0] + '’s collections' : 'All collectors’ collections',
      trend: (rmTrend >= 0 ? '↗ Up ' : '↘ Down ') + Math.abs(rmTrend) + '% over this period', trendBg: rmTrend >= 0 ? '#FBF3D9' : '#FDECEA', trendFg: rmTrend >= 0 ? '#9A7410' : '#B42318',
      aria: (rmSel ? rmSel[0] : 'All collectors') + ' collections per day, ' + (rmTrend >= 0 ? 'up ' : 'down ') + Math.abs(rmTrend) + ' percent',
      stats: [[kfmt(rmVals.reduce((a, v) => a + v, 0)), 'collected in this period', '#9A7410'], [kfmt(avgOf(rmVals)), 'average per day'], [kfmt(Math.max(...rmVals)), 'best day']].map(([v, l, fg]) => ({ v, l, fg: fg || '#1A1205' })) };

    // ---- communication (sms + email share one composer)
    const chn = view === 'email' ? 'email' : 'sms'; const isEmail = chn === 'email';
    const mkCounts = {};
    (s.api.markets || []).forEach((m) => { mkCounts[m.name] = custs.filter((c) => c.market === m.name && c.key === 'active').length; });
    const activeSavers = s.api.custCounts.active || 0;
    const audDefs = [['one', 'One saver', 1], ['market', 'A market', mkCounts[s.cmMarket || (((s.api.markets || [])[0] || {}).name)] || 0], ['all', 'All savers', activeSavers], ['staff', 'All staff', (s.api.staff || []).length]];
    const audN = (audDefs.find((a) => a[0] === s.cmAud) || audDefs[0])[2];
    const cmMarketName = s.cmMarket || ((s.api.markets || [])[0] || {}).name || '';
    const cmOneSaver = custs.find((c) => c.key === 'active') || null;
    const audLabel = { one: cmOneSaver ? cmOneSaver.name : 'No saver chosen', market: cmMarketName, all: 'All savers', pkg: 'Food package ready', staff: 'All staff' }[s.cmAud];
    // 'customer:142', 'market:3' or 'all_savers' — what POST /api/messages expects.
    const cmAudience = () => {
      if (s.cmAud === 'one') return cmOneSaver ? 'customer:' + cmOneSaver.id : null;
      if (s.cmAud === 'market') {
        const m = (s.api.markets || []).find((x) => x.name === cmMarketName);
        return m ? 'market:' + m.id : null;
      }
      return 'all_savers';
    };
    const smsT = {
      received: ['Payment received', 'Business Growers: We received your {amount} today. Your balance is {balance}. Thank you!', 'Business Growers: We don collect your {amount} today. Your balance na {balance}. Thank you!'],
      nudge: ['Nothing paid in a while', 'Business Growers: No wahala if you have not saved in a while — pay whenever you’re ready. {collector} will pass by soon.', 'Business Growers: No wahala if you never save in a while — pay anytime you ready. {collector} go pass soon.'],
      matured: ['Account matured', 'Business Growers: Your {product} is ready. Your {balance} is waiting, no fee taken off.', 'Business Growers: Your {product} don ready. Your {balance} dey wait, no fee at all.'],
      pkgready: ['Basket complete', 'Business Growers: Congratulations! You have completed your {package}. Come to the office to collect your items, or cash out in full.', 'Business Growers: Congrats! You don finish your {package}. Come office collect am, or cash out, full money, no fee.']
    };
    const emailT = {
      statement: ['Monthly statement', 'Your October statement', 'Hello {name},\n\nHere is your account summary for October.\nBalance: {balance}\n\nThank you for saving with Business Growers.'],
      wdapproved: ['Withdrawal approved', 'Your withdrawal is approved', 'Hello {name},\n\nYour withdrawal of {balance} has been approved, with no fee taken off. Your collector {collector} will bring it, or you can collect it at the office.\n\nBusiness Growers'],
      pkgready: ['Basket complete', 'Your food basket is ready', 'Hello {name},\n\nCongratulations! You have completed your {package}. Please come to the office with your ID to collect your items, or cash out in full \u2014 there is no cash-out fee.\n\nBusiness Growers'],
      staff: ['Notice to staff', 'Notice: month-end remittance', 'Hello team,\n\nPlease hand in all collections by 5pm on {date} so we can close the month on time.\n\nThanks,\nAdmin']
    };
    const T = isEmail ? emailT : smsT;
    const tplK = T[s.cmTpl[chn]] ? s.cmTpl[chn] : Object.keys(T)[0];
    const editKey = chn + ':' + tplK + ':' + (isEmail ? 'en' : s.cmLang);
    const baseText = isEmail ? T[tplK][2] : T[tplK][s.cmLang === 'pcm' ? 2 : 1];
    const cmText = s.cmEdit[editKey] != null ? s.cmEdit[editKey] : baseText;
    const subjKey = 'subj:' + tplK; const cmSubject = isEmail ? (s.cmEdit[subjKey] != null ? s.cmEdit[subjKey] : T[tplK][1]) : '';
    const fill = (t) => t.replace(/\{name\}/g, 'Grace').replace(/\{amount\}/g, '₦1,000').replace(/\{balance\}/g, '₦45,200').replace(/\{collector\}/g, 'Ifunanya').replace(/\{date\}/g, '31 Oct').replace(/\{package\}/g, '₦500 food package');
    const chars = fill(cmText).length; const parts = Math.max(1, Math.ceil(chars / 160));
    const seg = (on) => ({ pressed: on ? 'true' : 'false', bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#1A1205' : '#64748B' });
    // What has actually been queued or sent, from GET /api/messages.
    const hist = (s.api.messages || [])
      .filter((m) => (isEmail ? m.channel === 'in_app' : m.channel === 'sms'))
      .map((m) => {
        const who = m.audience === 'all_savers' ? 'All savers'
          : m.audience.indexOf('market:') === 0
            ? (((s.api.markets || []).find((x) => x.id === +m.audience.slice(7)) || {}).name || m.audience)
            : (((s.api.customers || []).find((c) => c.id === +m.audience.slice(9)) || {}).name || m.audience);
        const delivered = m.status === 'delivered' || m.status === 'sent';
        return { to: who, msg: m.body.length > 52 ? m.body.slice(0, 52) + '\u2026' : m.body,
          n: String(m.units), when: ZD.date(m.created_at),
          status: m.status[0].toUpperCase() + m.status.slice(1),
          sBg: delivered ? '#FBF3D9' : '#FFF4E5', sFg: delivered ? '#9A7410' : '#C2410C' };
      });

    // ---- roles & permissions
    // The grid mirrors the role_permissions table: one row per permission, a column per role.
    const permGroups = [
      ['Customers', [['verify_savers', 'Verify new customers', 'Check phone and ID before activating'],
        ['request_new_saver', 'Request a new saver', 'Send a saver to the office for verification']]],
      ['Money', [['post_collections', 'Post collections', 'Record a daily contribution from the market'],
        ['approve_postings', 'Approve postings', 'Approve, decline or reverse what collectors posted'],
        ['request_withdrawals', 'Request a withdrawal', 'Raise a payout request for a saver, for the office to approve'],
        ['approve_withdrawals', 'Approve withdrawals', 'Month-end payouts and early requests'],
        ['approve_loans', 'Approve loans', 'Set the rate and pay the loan out'],
        ['confirm_remittance', 'Confirm remittance', 'Mark cash or transfers from collectors as received'],
        ['hand_in_cash', 'Hand in cash', 'Close a round and send the cash to the office']]],
      ['Communication', [['send_messages', 'Send SMS and email', 'To one saver, a market or everyone']]],
      ['Administration', [['manage_staff', 'Manage staff accounts', 'Add, suspend, reset passwords'],
        ['edit_settings', 'Edit settings', 'Cycle length, fees and the package list']]]
    ];
    const permDefs = [];
    permGroups.forEach(([group, rows]) => {
      permDefs.push([group]);
      rows.forEach(([k, label, desc]) => permDefs.push([k, label, desc]));
    });
    const serverPerms = s.api.permissions || {};
    const permInit = {};
    permDefs.forEach((d) => {
      if (d.length === 1) return;
      permInit[d[0]] = [!!(serverPerms.admin || {})[d[0]], !!(serverPerms.collector || {})[d[0]]];
    });
    const rp = { ...permInit, ...(s.rp || {}) };
    const rpSaved = { ...permInit, ...(s.rpSaved || {}) };
    const rpDirty = JSON.stringify(rp) !== JSON.stringify(rpSaved);
    const flip = (k, i) => () => { const cur = rp[k].slice(); cur[i] = !cur[i]; this.setState({ rp: { ...rp, [k]: cur }, rpMsg: '' }); };
    const sw = (on) => ({ track: on ? '#E3B93C' : '#CBD5E1', just: on ? 'flex-end' : 'flex-start', on: on ? 'true' : 'false' });

    // ---- staff management (Settings). Suspending or deleting goes through PHP.
    const smAll = staffAll.map((x) => {
      const off = x.susp;
      const mkSel = x.markets === 'All markets' ? obMk.slice() : obMk.filter((m) => x.markets.indexOf(m) !== -1);
      return { ...x, idCode: x.code, last: x.leave ? 'On leave' : ZD.date(x.lastLogin) || 'Not yet', off,
        mkText: mkSel.length === obMk.length ? 'All markets' : (mkSel.map((m) => m.replace(' Market', '')).join(', ') || 'None'),
        acct: off ? 'Suspended' : (x.leave ? 'Active \u00b7 on leave' : 'Active'),
        aBg: off ? '#EEF1F4' : '#FBF3D9', aFg: off ? '#475569' : '#9A7410',
        editable: x.id !== (s.api.me || {}).id, isYou: x.id === (s.api.me || {}).id,
        rowBg: s.smSel === x.i ? '#FAF7EE' : 'transparent',
        open: () => this.setState({ smSel: x.i, smConf: null }),
        mks: obMk.map((m) => { const on = mkSel.indexOf(m) !== -1; return { label: m.replace(' Market', ''),
          pressed: on ? 'true' : 'false', bd: on ? '#E3B93C' : '#DDE3EA', bg: on ? '#FBF3D9' : '#FFFFFF', fg: on ? '#9A7410' : '#334155',
          // A collector works one market, so picking one moves them to it.
          pick: () => { const market = (s.api.markets || []).find((q) => q.name === m); if (market && x.isCol) {
            this.act('staff' + x.id, () => ZD.patch('/api/staff/' + x.id, { market_id: market.id }), x.name + ' now works ' + m + '.'); } } }; }),
        resetLabel: 'Reset password',
        resetNote: 'Type a new password: 8+ characters, upper and lower case, a number and a special character.',
        reset: () => {
            const secret = window.prompt('New password for ' + x.name);
            if (!secret) return;
            this.act('staff' + x.id, () => ZD.post('/api/staff/' + x.id + '/credential', { secret: secret }), 'Password reset for ' + x.name + '.');
          },
        canDeact: !off && s.smConf !== x.name, confirming: !off && s.smConf === x.name, isOff: off,
        askDeact: () => this.setState({ smConf: x.name }), cancelDeact: () => this.setState({ smConf: null }),
        deact: x.suspendFn, react: x.suspendFn };
    });
    const smSelO = s.smSel == null ? null : (smAll.find((x) => x.i === s.smSel) || null);

    // ---- package setup (Settings). The office defines the packages; savers never do.

    // ---- overview cards
    const TONE = { green: ['#FBF3D9', '#9A7410'], navy: ['#FBF3D9', '#9A7410'], amber: ['#FBF3D9', '#9A7410'], teal: ['#FBF3D9', '#9A7410'] };
    const IC = {
      users: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M17 11a2.5 2.5 0 1 0 0-5M16 14.2a5 5 0 0 1 5.5 5.3',
      badge: 'M4 5h16v14H4zM9 11.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 16a3 3 0 0 1 6 0M14 9h4M14 13h4',
      plus: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6',
      wallet: 'M3 7h15a3 3 0 0 1 3 3v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l3-3h10M16 13h2',
      ledger: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
      out: 'M12 3v12M7 10l5 5 5-5M4 21h16',
      loan: 'M12 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 6v4M3 21v-3l4-2h5l3 2h4a2 2 0 0 1 2 2v1',
      swap: 'M17 3l4 4-4 4M3 7h18M7 21l-4-4 4-4M21 17H3',
      basket: 'M5 8h14l-1.5 12h-11zM9 8V6a3 3 0 0 1 6 0v2',
      sms: 'M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z',
      mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
      shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
      key: 'M14.5 4a5.5 5.5 0 1 1-3.9 9.4L4 20v-3h3v-3h3l.6-.6A5.5 5.5 0 0 1 14.5 4z',
      sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M14 4v4M8 10v4M16 16v4'
    };
    const H = (o) => ({ title: o.title, desc: o.desc, stat: o.stat, statLabel: o.statLabel, cta: o.cta, open: go[o.key], icon: IC[o.icon], tint: TONE[o.tone][0], ink: TONE[o.tone][1],
      hasTrend: !!o.trend, trend: o.trend || '', trendBg: o.trendBad ? '#FDECEA' : '#FBF3D9', trendFg: o.trendBad ? '#B42318' : '#9A7410',
      facts: o.facts.map(([v, l, bad], i) => ({ v, l, fg: bad ? '#B42318' : '#1A1205', sep: i ? '1px solid #E8ECEF' : '0' })),
      segs: o.segs.map(([label, w, c]) => ({ label, w: String(w), c })), barAria: o.segs.map(([label, w]) => label + ' ' + w).join(', '),
      hasQuick: !!o.quick, quick: o.quick ? o.quick[0] : '', quickGo: o.quick ? o.quick[1] : null });
    const pendN = pend.length;
    const hubs = {
      people: [
        H({ title: 'Customers', desc: 'Everyone saving with Business Growers, by market and collector.', stat: String(s.api.custCounts.active || 0), statLabel: 'active savers', trend: (s.api.custCounts.pending || 0) + ' waiting to be verified', key: 'customers', cta: 'Open customers', icon: 'users', tone: 'green',
          segs: [['Active', Math.max(1, s.api.custCounts.active || 0), '#9A7410'], ['Waiting', Math.max(0.01, s.api.custCounts.pending || 0), '#F0C94D'], ['Dormant', Math.max(0.01, s.api.custCounts.paused || 0), '#CBD5E1']], facts: [[String((s.api.markets || []).length), 'markets'], [String(s.api.custCounts.pending || 0), 'need verification'], [String((s.api.cards || []).filter((c) => c.status === 'active').length), 'cards running']], quick: ['+ Add customer', go.onboarding] }),
        H({ title: 'Staff', desc: 'Admins and collectors, their markets and today’s round.', stat: String(staffAll.length), statLabel: 'staff', trend: staffAll.filter((x) => x.leave).length + ' on leave', trendBad: true, key: 'team', cta: 'Open staff', icon: 'badge', tone: 'navy',
          segs: [['Collectors', Math.max(1, staffAll.filter((x) => x.isCol).length), '#9A7410'], ['Admins', Math.max(0.01, staffAll.filter((x) => !x.isCol).length), '#F0C94D']], facts: [[String(staffAll.filter((x) => !x.leave && !x.susp).length), 'on duty today'], [ZD.shortMoney(dashTotals.collected_today), 'collected today'], [(collectors.reduce((a, c) => a + c.expRaw, 0) ? Math.round(collectors.reduce((a, c) => a + c.gotRaw, 0) / collectors.reduce((a, c) => a + c.expRaw, 0) * 100) : 0) + '%', 'of today’s target']], quick: ['+ Add staff', (() => this.setState({ sec: 'people', sub: 'onboarding', ob: { step: 1, type: 'staff', pkg: 'none', mk: {} } }))] }),
        H({ title: 'Onboarding', desc: 'Add a new customer or staff member in three steps.', stat: String(vqRaw.length), statLabel: 'waiting for verification', key: 'onboarding', cta: 'Start onboarding', icon: 'plus', tone: 'amber',
          segs: [['Waiting', Math.max(0.01, s.api.custCounts.pending || 0), '#F2B233'], ['Active', Math.max(1, s.api.custCounts.active || 0), '#CBD5E1']], facts: [[String(custs.length), 'savers in total'], ['Generated', 'customer IDs'], ['2 min', 'average to add']] })
      ],
      tx: [
        H({ title: 'Posting ledger', desc: 'Every daily contribution posted by collectors.', stat: String(lAll.filter((r) => r.date === ZD.date(ZD.today())).length), statLabel: 'postings today', trend: ZD.shortMoney(dashTotals.collected_today), key: 'ledger', cta: 'Open ledger', icon: 'ledger', tone: 'green',
          segs: [['Approved', Math.max(1, lAll.filter((r) => r.isApproved).length), '#9A7410'], ['Pending', Math.max(0.01, lAll.filter((r) => r.isPending).length), '#F2B233'], ['Taken off', Math.max(0.01, lAll.filter((r) => r.isOff).length), '#E2533B']], facts: [[String(lAll.filter((r) => r.isApproved).length), 'approved'], [String(lAll.filter((r) => r.isPending).length), 'pending'], [String(lAll.filter((r) => r.isOff).length), 'declined or reversed', true]] }),
        H({ title: 'Withdrawals', desc: 'Month-end payouts and early requests with one week notice.', stat: String(pendN), statLabel: 'requests waiting', trend: ng(pend.reduce((a, w) => a + w.raw, 0)), key: 'withdrawals', cta: 'Review withdrawals', icon: 'out', tone: 'navy',
          segs: [['Month-end', ws.filter((w) => !w.early).length, '#9A7410'], ['Early', ws.filter((w) => w.early).length, '#F2B233']], facts: [[String(ws.filter((w) => !w.early && w.st === 'pending').length), 'ready to pay'], [String(ws.filter((w) => w.early && w.st === 'pending').length), 'in notice period'], [ng(appr.reduce((a, w) => a + w.raw, 0)), 'approved today']] }),
        H({ title: 'Marketer remittance', desc: 'What collectors collected versus handed in.', stat: String(rmRows.filter((r) => r.open).length), statLabel: 'collectors to check', key: 'remittance', cta: 'Open remittance', icon: 'swap', tone: 'teal',
          segs: [['Handed in', Math.max(1, rmBase.reduce((a, r) => a + r.handed, 0)), '#9A7410'], ['Outstanding', Math.max(0.01, rmBase.reduce((a, r) => a + Math.max(0, r.got - r.handed), 0)), '#E2533B']], facts: [[ZD.shortMoney(rmBase.reduce((a, r) => a + r.got, 0)), 'collected'], [ZD.shortMoney(rmBase.reduce((a, r) => a + r.handed, 0)), 'handed in'], [ZD.shortMoney(rmBase.reduce((a, r) => a + Math.max(0, r.got - r.handed), 0)), 'outstanding', true]] })
      ],
      comm: [
        H({ title: 'SMS', desc: 'Quick alerts and reminders to savers’ phones.', stat: String(s.api.msgStats.units_this_month || 0), statLabel: 'SMS units this month', trend: ((s.api.msgStats.counts || {}).queued || 0) + ' queued', key: 'sms', cta: 'Send SMS', icon: 'sms', tone: 'green',
          segs: [['Delivered', Math.max(1, (s.api.msgStats.counts || {}).delivered || 0), '#9A7410'], ['Failed', Math.max(0.01, (s.api.msgStats.counts || {}).failed || 0), '#E2533B']], facts: [[String(((s.api.msgStats.counts || {}).delivered || 0)), 'delivered'], [String(((s.api.msgStats.counts || {}).queued || 0)), 'queued'], [String(((s.api.msgStats.counts || {}).failed || 0)), 'failed', true]] }),
        H({ title: 'Email', desc: 'Statements and notices to savers and staff.', stat: String((s.api.messages || []).filter((m) => m.channel === 'in_app').length), statLabel: 'notices sent', trend: 'Email provider not set up yet', key: 'email', cta: 'Send email', icon: 'mail', tone: 'navy',
          segs: [['Sent', Math.max(1, (s.api.messages || []).filter((m) => m.channel === 'in_app' && m.status !== 'queued').length), '#9A7410'], ['Queued', Math.max(0.01, (s.api.messages || []).filter((m) => m.channel === 'in_app' && m.status === 'queued').length), '#CBD5E1']], facts: [['Monthly', 'statements'], [String((s.api.completing || []).length), 'cards finishing'], [String(staffAll.length), 'staff on the list']] })
      ],
      settings: [
        H({ title: 'Roles & permissions', desc: 'Decide what each role can see and do.', stat: '3', statLabel: 'roles', key: 'roles', cta: 'Edit roles', icon: 'shield', tone: 'navy',
          segs: [['Admin', Object.values(rpSaved).filter((x) => x[0]).length, '#9A7410'], ['Agent', Object.values(rpSaved).filter((x) => x[1]).length, '#F0C94D']], facts: [[String(Object.keys(rpSaved).length), 'permissions'], [Object.values(rpSaved).filter((x) => x[0]).length + ' on', 'for Admin'], [Object.values(rpSaved).filter((x) => x[1]).length + ' on', 'for Agent']] }),
        H({ title: 'Staff management', desc: 'Staff accounts, markets and sign-in.', stat: String(staffAll.length), statLabel: 'staff accounts', key: 'staff', cta: 'Manage staff', icon: 'key', tone: 'teal',
          segs: [['Active', Math.max(1, staffAll.filter((x) => !x.susp).length), '#9A7410'], ['Suspended', Math.max(0.01, staffAll.filter((x) => x.susp).length), '#CBD5E1']], facts: [[String(staffAll.filter((x) => !x.susp).length), 'active'], [String(staffAll.filter((x) => x.susp).length), 'suspended'], [String(staffAll.filter((x) => x.leave).length), 'on leave']] }),
        H({ title: 'Markets setup', desc: 'The markets collectors and savers belong to.', stat: String((s.api.markets || []).length), statLabel: 'markets', key: 'markets', cta: 'Edit markets', icon: 'flag', tone: 'teal',
          segs: (s.api.markets || []).map((m, i) => [m.name, 1, ['#9A7410', '#E3B93C', '#F0C94D', '#CBD5E1'][i % 4]]), facts: [[String((s.api.markets || []).length), 'markets'], [String(staffAll.filter((x) => x.market).length), 'staff assigned'], [String(custs.length), 'savers covered']] })
      ]
    };

    // ---- loans: KYC application
    // Only existing savers can apply, so the picker is the customers list itself.
    const saverPool = custs.filter((c) => c.key === 'active').map((c) => ({ ...c, id: c.code, cid: c.id }));
    const K = s.kyc; const kCust = saverPool.find((c) => c.name === K.cust);
    const kq = s.kycQ.trim().toLowerCase();
    const kycM = saverPool.filter((c) => !kq || (c.name + ' ' + c.id + ' ' + c.market).toLowerCase().includes(kq));
    const filled = (k) => K[k] != null && String(K[k]).trim() !== '';
    const digits = (k, n) => filled(k) && new RegExp('^\\d{' + n + '}$').test(String(K[k]));
    const months = +(K.months || 6); const amt = +(K.amount || 0);
    // Next of kin and guarantor: entered in three parts, saved as the one name the record holds.
    const nmOf = (who) => ({ first: K[who + 'First'] || '', middle: K[who + 'Middle'] || '', surname: K[who + 'Surname'] || '' });
    const nokNm = nmOf('nok'), gNm = nmOf('g');
    const kycNm = (who) => (part, text) => this.setState((st) => ({ kyc: { ...st.kyc, [who + part[0].toUpperCase() + part.slice(1)]: text } }));
    const secDone = { who: !!kCust, personal: ['dob', 'gender', 'address', 'state', 'nokFirst', 'nokSurname', 'nokPhone'].every(filled), identity: digits('bvn', 11) && digits('nin', 11) && filled('idType') && filled('idFile') && filled('photo'),
      business: ['bizType', 'stall', 'years', 'income'].every(filled), guarantor: ['gFirst', 'gSurname', 'gPhone', 'gRel', 'gAddress', 'gId'].every(filled), loan: amt > 0 && filled('purpose') && filled('payout') && filled('frequency') && (K.payout !== 'Bank transfer' || (filled('bank') && digits('acct', 10))) };
    const secNames = [['who', 'Applicant'], ['personal', 'Personal details'], ['identity', 'Identity check'], ['business', 'Business'], ['guarantor', 'Guarantor'], ['loan', 'Loan request']];
    const kycS = {}; secNames.forEach(([k], i) => { const d = secDone[k]; kycS[k] = { mark: d ? '✓' : String(i + 1), bg: d ? '#E3B93C' : '#FFFFFF', fg: d ? '#1A1205' : '#64748B', bd: d ? '#E3B93C' : '#DDE3EA' }; });
    const doneN = secNames.filter(([k]) => secDone[k]).length + (K.consent ? 1 : 0);
    const kycReady = doneN === secNames.length + 1;
    const fileF = {}; ['idFile', 'photo', 'gId'].forEach((k) => { fileF[k + 'Text'] = filled(k) ? K[k] : 'Choose a file'; fileF[k + 'Fg'] = filled(k) ? '#9A7410' : '#64748B'; });
    const idBad = (filled('bvn') && !digits('bvn', 11)) || (filled('nin') && !digits('nin', 11));

    // ---- post a collection (modal)
    const pcPool = saverPool.map((c) => ({ ...c, dailyRaw: c.dailyRaw, col: c.col }));
    const P = s.pc; const pcC = pcPool.find((c) => c.name === P.cust);
    const pcq = s.pcQ.trim().toLowerCase(); const pcM = pcPool.filter((c) => !pcq || (c.name + ' ' + c.id + ' ' + c.market).toLowerCase().includes(pcq));
    // Which of the saver's cards the boxes are being marked on. A saver may run several,
    // so this is chosen, never inferred. The office says how many DAYS; the amount follows
    // from the card's daily amount, and the server works it out again from the same figures.
    const pcCards = pcC ? cards.filter((c) => c.customer_id === pcC.cid && c.status === 'active') : [];
    const pcCard = pcCards.find((c) => c.id === P.card) || pcCards[0] || null;
    const pcDays = P.days != null && P.days !== '' ? +P.days : 0;
    const pcAmt = pcCard ? pcDays * pcCard.daily_amount : 0;
    const pcTooMany = !!pcCard && pcDays > pcCard.cycle_days;
    const pcMethod = P.method || 'Cash'; const pcColName = P.col || (pcC ? pcC.col : '');
    const segBtn = (on) => ({ pressed: on ? 'true' : 'false', bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#9A7410' : '#475569', sh: on ? '0 1px 3px rgba(13,13,13,0.12)' : 'none' });
    const setPc = (o) => this.setState((st) => ({ pc: { ...st.pc, ...o } }));
    // ---- charts on overview cards
    // How the number of savers grew over the days we have postings for.
    const growthDays = postingDays.length ? postingDays : [ZD.today()];
    const custGrowthSeries = growthDays.map((day) => custs.filter((c) => String(c.joinedRaw) <= day).length);
    const CH0 = ZD.charts.CH0; // shared with public/assets/js/zd-charts.js
    const chArea = (d, c, cap, from, to, opt) => { opt = opt || {}; const g = ZD.charts.series(d); const dd = g.d; const mx = g.max, mn = g.min, r = mx - mn || 1; const pt = dd.map((v, i) => [(i / g.span) * 300, 8 + (1 - (v - mn) / r) * 64]); const line = pt.map((q, i) => { if (!i) return 'M' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); const pv = pt[i - 1]; const m = ((pv[0] + q[0]) / 2).toFixed(1); return 'C' + m + ' ' + pv[1].toFixed(1) + ' ' + m + ' ' + q[1].toFixed(1) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' '); return { ...CH0, isArea: true, cap, c, from, to, line, area: line + ' L300 80 L0 80 Z', aria: cap + ', from ' + dd[0] + ' to ' + dd[dd.length - 1], mk: markify(opt.key || cap, pt.map((q) => [q[0] / 3, (q[1] / 80) * 100]), opt.labels || dd.map((_, i) => String(i + 1)), dd, opt.fmt || ((v) => String(v))) }; };
    const chBars = ZD.charts.bars; // shared with public/assets/js/zd-charts.js
    const chFancy = (vals, labels, cap, hi0, fmt, key) => { key = key || cap; const mx = ZD.charts.series(vals).max || 1; const avg = vals.reduce((a, v) => a + v, 0) / Math.max(1, vals.length); const sc = (v) => (v / mx) * 92;
      const hv = s.hov[key]; const hi = hv != null && hv < vals.length ? hv : hi0;
      return { ...CH0, isFancy: true, cap, avg: fmt(avg), avgPos: (sc(avg) * 118 / 126).toFixed(1) + '%',
        reset: () => { const h = { ...this.state.hov }; delete h[key]; this.setState({ hov: h }); },
        fcols: vals.map((v, i) => ({ label: labels[i], val: fmt(v), hi: i === hi, pressed: i === hi ? 'true' : 'false', aria: labels[i] + ': ' + fmt(v), hp: sc(v).toFixed(1) + '%', bg: i === hi ? 'linear-gradient(180deg, #E3B93C, #9A7410)' : '#FBF3D9', sh: i === hi ? '0 10px 20px -8px rgba(154,116,16,0.6)' : 'none', lblFg: i === hi ? '#9A7410' : '#64748B', lblW: i === hi ? '700' : '500',
          hover: () => { if ((this.state.hov || {})[key] !== i) this.setState({ hov: { ...this.state.hov, [key]: i } }); } })),
        aria: cap + ': ' + vals.map((v, i) => labels[i] + ' ' + fmt(v)).join(', ') + '. Average ' + fmt(avg) }; };
    const chPair = (rows, cap, fmt, key, names, opt) => { opt = opt || {}; const s1 = opt.s1 || 'Collected', s2 = opt.s2 || 'Handed in'; const avgIx = opt.avgIx || 1; key = key || cap; const mx = ZD.charts.series(rows.map((r) => Math.max(r[1], r[2]))).max || 1; const sc = (v) => (v / mx) * 92; const avg = rows.reduce((a, r) => a + r[avgIx], 0) / Math.max(1, rows.length);
      const hv = s.hov[key]; const has = hv != null && hv < rows.length;
      return { ...CH0, isPair: true, cap, s1, s2, perf: !!opt.perf, avg: fmt(avg), avgPos: (sc(avg) * 118 / 126).toFixed(1) + '%',
        reset: () => { const h = { ...this.state.hov }; delete h[key]; this.setState({ hov: h }); },
        hasPairTip: has, pairTipL: has ? Math.min(78, Math.max(22, ((hv + 0.5) / rows.length) * 100)).toFixed(1) + '%' : '0%', pairTipName: has ? (names ? names[hv] : rows[hv][0]) : '', pairTip: has ? fmt(rows[hv][1]) + ' ' + s1.toLowerCase() + ' · ' + fmt(rows[hv][2]) + ' ' + s2.toLowerCase() + (opt.pct ? ' · ' + Math.round((rows[hv][2] / rows[hv][1]) * 100) + '%' : '') : '',
        groups: rows.map(([label, a, b, c2], gi) => ({ label, op: has && gi !== hv ? '0.4' : '1', aria: (names ? names[gi] : label) + ': ' + s1.toLowerCase() + ' ' + fmt(a) + ', ' + s2.toLowerCase() + ' ' + fmt(b),
          hover: () => { if ((this.state.hov || {})[key] !== gi) this.setState({ hov: { ...this.state.hov, [key]: gi } }); },
          bars: [{ hp: sc(a).toFixed(1) + '%', bg: '#EBD99A', fg: '#9A7410', val: fmt(a), show: sc(a) > 22 }, { hp: sc(b).toFixed(1) + '%', bg: c2 || 'linear-gradient(180deg, #9A7410, #9A7410)', fg: c2 === '#F2B233' ? '#1A1205' : '#FFFFFF', val: fmt(b), show: sc(b) > 22 }] })),
        aria: cap + ': ' + rows.map(([l, a, b]) => l + ' collected ' + fmt(a) + ', handed in ' + fmt(b)).join('; ') + '. Average collected ' + fmt(avg) }; };
    const chDonut = ZD.charts.donut; // shared with public/assets/js/zd-charts.js
    const chRings = ZD.charts.rings; // shared with public/assets/js/zd-charts.js
    const vqOpen = vqRaw;
    const permOn = (i) => (Object.values(rpSaved).filter((x) => x[i]).length / Object.keys(rpSaved).length) * 100;
    const CHS = {
      Customers: (() => { const g = custGrowthSeries; return chArea(g, '#9A7410', 'Active savers, October', '1 Oct', '29 Oct', { key: 'custcard', labels: g.map((_, i) => (i + 1) + ' Oct'), fmt: (v) => v + ' active savers' }); })(),
      Staff: chPair(collectors.map((c) => [c.ini, +c.exp.replace(/\D/g, ''), +c.got.replace(/\D/g, ''), c.bar === '#E3B93C' ? 'linear-gradient(180deg, #9A7410, #9A7410)' : c.bar]), 'Today’s round: target and collected so far', (v) => '₦' + Math.round(v / 1000) + 'k', 'staffcard', collectors.map((c) => c.name), { s1: 'Target', s2: 'Collected', avgIx: 2, pct: true, perf: true }),
      Onboarding: chDonut([['ID not uploaded', vqOpen.filter((q) => q[3] === 'ID not uploaded').length, '#F2B233'], ['Phone not verified', vqOpen.filter((q) => q[3] === 'Phone not verified').length, '#9A7410'], ['Admin check', vqOpen.filter((q) => q[3] === 'Admin check').length, '#F0C94D']], String(vqOpen.length), 'waiting', 'Why they’re waiting'),
      'Manage savings': chBars([10.6, 10.9, 11.2, 11.0, 11.6, 11.9, 12.1, 12.4], ['#EBD99A', '#EBD99A', '#EBD99A', '#EBD99A', '#EBD99A', '#EBD99A', '#EBD99A', '#9A7410'], ['7 Sep', '', '', '', '', '', '', '26 Oct'], 'Money held in daily savings, weekly (₦m)'),
      'Posting ledger': chArea([196, 204, 188, 171, 209, 201, 193, 198, 207, 214], '#9A7410', 'Postings per day, 20 to 29 Oct', '20 Oct', '29 Oct', { key: 'ledcard', labels: ['20 Oct', '21 Oct', '22 Oct', '23 Oct', '24 Oct', '25 Oct', '26 Oct', '27 Oct', '28 Oct', '29 Oct'], fmt: (v) => v + ' postings' }),
      Withdrawals: chDonut([['Month-end', ws.filter((w) => !w.early && w.st === 'pending').length, '#9A7410'], ['Early, in notice', ws.filter((w) => w.early && w.st === 'pending').length, '#F2B233'], ['Done', ws.filter((w) => w.st !== 'pending').length, '#EBD99A']], String(pendN), 'waiting', 'Requests by type'),
      Loans: chDonut([['On track', lnActive.filter((l) => !l.missedN).length, '#9A7410'], ['Missed a payment', lnActive.filter((l) => l.missedN).length, '#E2533B']], String(lnActive.length), 'active', 'Repayment health'),
      'Marketer remittance': chPair(rmBase.map((r) => [ZD.initials(r.name), r.got, r.handed]), 'Collected and handed in per collector, today', (v) => '₦' + Math.round(v / 1000) + 'k', 'remcard', rmBase.map((r) => r.name)),
      SMS: chArea([182, 205, 196, 231, 210, 264, 238, 297, 231], '#9A7410', 'SMS sent per week', '1 Sep', '27 Oct', { key: 'sms', labels: ['Week of 1 Sep', 'Week of 8 Sep', 'Week of 15 Sep', 'Week of 22 Sep', 'Week of 29 Sep', 'Week of 6 Oct', 'Week of 13 Oct', 'Week of 20 Oct', 'Week of 27 Oct'], fmt: (v) => v + ' SMS sent' }),
      Email: chDonut([['Opened', 189, '#9A7410'], ['Not opened', 121, '#CBD5E1']], '61%', 'opened', 'October emails'),
      'Roles & permissions': chRings([['Super Admin', 100, '#9A7410'], ['Admin', permOn(0), '#9A7410'], ['Agent', permOn(1), '#9A7410']], 'Share of permissions switched on'),
      'Staff management': chFancy([17, 18, 16, 18, 17, 9, 4], ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], 'Staff who signed in, this week · today is Thursday', 3, (v) => String(Math.round(v * 10) / 10), 'signins')
    };
    Object.keys(hubs).forEach((k) => hubs[k].forEach((h) => { h.ch = CHS[h.title] || CH0; }));
    const BANNERS = {
      people: { img: '/assets/img/market-woman-stall.jpg', alt: 'Market woman arranging pepper and tomatoes at her stall', pos: 'center 35%', note: 'Every saver, every collector', title: 'Users', chips: [[String(s.api.custCounts.active || 0), 'active savers'], [String(staffAll.length), 'staff'], [String(vqOpen.length), 'to verify']] },
      cards: { img: '/assets/img/plantain-seller.jpg', alt: 'Plantain seller counting out her bunches', pos: 'center 40%', note: 'Small small, e go gather', title: 'Cards', chips: [[String(cardCounts.active || 0), 'running'], [String(cardCounts.completed || 0), 'to collect'], [ZD.shortMoney(s.api.cardHeld || 0), 'held']] },
      finance: { img: '/assets/img/calabash-woman.jpg', alt: 'Trader counting her takings into a calabash at the end of the day', pos: 'center 40%', note: 'Every naira, on record', title: 'Finance', chips: fin.ready
        ? [[ZD.shortMoney(fin.d.officeCash), 'office cash'], [ZD.shortMoney(fin.d.profit), fin.d.profit < 0 ? 'lost this period' : 'profit this period'], [String(fin.d.entries), 'entries']]
        : [['—', 'office cash'], ['—', 'profit'], ['—', 'entries']] },
      tx: { img: '/assets/img/fruit-seller-naira.jpg', alt: 'Fruit seller counting naira notes at his stall', pos: 'center 40%', note: 'Money in, money out', title: 'Transactions', chips: [[ZD.shortMoney(dashTotals.collected_today), 'collected today'], [String(pendN), 'withdrawals waiting'], [String((s.api.completing || []).length), 'cards finishing']] },
      history: { img: '/assets/img/market-woman-stall.jpg', alt: '', pos: 'center 35%', note: 'Who did what, and when', title: 'History', chips: [[String(s.api.custCounts.active || 0), 'active savers'], [String(cardCounts.active || 0), 'cards running'], [String(staffAll.length), 'staff']] },
      credit: { img: '/assets/img/food-seller-grill.jpg', alt: 'Food seller turning grilled meat at a roadside stall', pos: 'center 40%', note: 'Lend with care', title: 'Loans', chips: [[String(lnActive.length), 'active loans'], [ng(lnActive.reduce((a, l) => a + l.owedRaw, 0)), 'still owed'], [String(lnReqs.filter((q) => q.pending).length), 'waiting for approval']] },
      comm: { img: '/assets/img/mother-daughter-shop.jpg', alt: 'Mother at her shop front with her daughter', pos: 'center 30%', note: 'Talk to them like family', title: 'Communication', chips: [[String(s.api.msgStats.units_this_month || 0), 'SMS units this month'], [String((s.api.messages || []).length), 'messages'], [String(s.api.custCounts.active || 0), 'savers reachable']] },
      settings: { img: '/assets/img/tailor.jpg', alt: 'Tailor cutting thread at his worktable', pos: 'center 35%', note: 'Only Super Admins see this', title: 'Settings', chips: [['3', 'roles'], [String(staffAll.filter((x) => !x.susp).length), 'active staff'], [String((s.api.markets || []).length), 'markets']] }
    };

    // ---- charts on inner screens
    const colRaw = collectors.map((c) => [c.name.split(' ')[0], +c.got.replace(/\D/g, ''), +c.exp.replace(/\D/g, '')]);
    const gotSum = colRaw.reduce((a, c) => a + c[1], 0), expSum = colRaw.reduce((a, c) => a + c[2], 0);
    // Nothing collected yet is the normal state first thing in the morning; divide by
    // these so a quiet day reads 0%, never NaN.
    const gotDiv = gotSum || 1, expDiv = expSum || 1;
    const st3 = (arr) => arr.map(([v, l, fg]) => ({ v, l, fg: fg || '#1A1205' }));
    const custGrowth = custGrowthSeries;
    const custWave = mkWave(custGrowth);
    const pgCust = { ...custWave, mk: markify('cust', custWave.pctPts, dayLabels, custGrowth, (v) => v + ' active savers'), cap: 'Active savers over this period', aria: 'Active savers grew from ' + custGrowth[0] + ' to ' + custGrowth[custGrowth.length - 1] + ' in October', legend: [], hasLegend: false,
      stats: st3([['+' + custs.filter((c) => c.joinedRaw >= String(new Date().toISOString().slice(0, 8)) + '01').length, 'joined this month', '#9A7410'], [String(s.api.custCounts.active || 0), 'active savers'], [String(s.api.custCounts.paused || 0), 'dormant savers']]) };
    const pieC = ['#9A7410', '#9A7410', '#E3B93C', '#F0C94D', '#EBD99A'];
    const pieCirc = 2 * Math.PI * 45; let pieAcc = 0; const pieCuts = [];
    const pieSlices = colRaw.map((c, k) => { const frac = c[1] / gotDiv; const o = { c: pieC[k % 5], dash: (frac * pieCirc).toFixed(2) + ' ' + pieCirc.toFixed(2), off: (-pieAcc * pieCirc).toFixed(2) }; const ang = pieAcc * 2 * Math.PI - Math.PI / 2; pieCuts.push({ x: (100 + 91 * Math.cos(ang)).toFixed(1), y: (100 + 91 * Math.sin(ang)).toFixed(1) }); pieAcc += frac; return o; });
    const pgStaff = { cap: 'Share of today’s collections by collector', slices: pieSlices, cuts: pieCuts, legend: [], hasLegend: false,
      rows: colRaw.map((c, k) => ({ c: pieC[k % 5], name: collectors[k].name, got: ng(c[1]), share: Math.round((c[1] / gotDiv) * 100) + '%', target: Math.round((c[1] / (c[2] || 1)) * 100) + '% of target' })),
      aria: 'Pie chart of today’s collections: ' + colRaw.map((c) => c[0] + ' ' + Math.round((c[1] / gotDiv) * 100) + ' percent').join(', '),
      stats: st3([[ng(gotSum), 'collected today', '#9A7410'], [ng(expSum), 'today’s target'], [Math.round((gotSum / expDiv) * 100) + '%', 'of target reached']]) };
    const ledDays = postingDays.length ? postingDays.map((d, i) => colSeries.reduce((a, c) => a + c[1][i], 0)) : [0, 0];
    const ledLab = dayLabels.map((l, i) => (i % 5 === 0 || i === dayLabels.length - 1 ? l.split(' ')[0] : ''));
    const ledMin = Math.min(...ledDays) * 0.8, ledMax = Math.max(...ledDays) * 1.05 || 1;
    const ledSpan = (ledMax - ledMin) || 1;
    const ledPts = ledDays.map((v, i) => [(i / Math.max(1, ledDays.length - 1)) * 600, 140 - ((v - ledMin) / ledSpan) * 125]);
    const ledLine = ledPts.map((q, i) => { if (!i) return 'M' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); const pv = ledPts[i - 1]; const mxp = ((pv[0] + q[0]) / 2).toFixed(1); return 'C' + mxp + ' ' + pv[1].toFixed(1) + ' ' + mxp + ' ' + q[1].toFixed(1) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ');
    const ledTotal = ledDays.reduce((a, v) => a + v, 0);
    const pgLedger = { mk: markify('ledger', ledPts.map((q) => [q[0] / 6, (q[1] / 150) * 100]), dayLabels, ledDays, (v) => ng(v) + ' posted'),
      cap: 'Amount posted per market day', line: ledLine, area: ledLine + ' L600 150 L0 150 Z', ticks: ledLab.filter(Boolean).map((t) => ({ t })),
      aria: 'Amount posted per market day, ' + ng(ledTotal) + ' in total',
      stats: st3([[ZD.shortMoney(ledTotal), 'posted in this period', '#9A7410'],
        [ZD.shortMoney(Math.round(ledTotal / Math.max(1, ledDays.length))), 'average per day'],
        [String(lAll.filter((r) => r.status === 'pending').length), 'waiting for approval', '#C2410C']]) };
    const pgRemit = chBars(rmBase.reduce((a, r) => a.concat([r.got, r.handed]), []), ['#EBD99A', '#9A7410'], rmBase.map((r) => r.name.split(' ')[0]), 'What each collector collected today and what they handed in', 2, { stats: st3([[ng(rmBase.reduce((a, r) => a + r.got, 0)), 'collected today'], [ng(rmBase.reduce((a, r) => a + r.handed, 0)), 'handed in', '#9A7410'], [ng(rmBase.reduce((a, r) => a + r.got - r.handed, 0)), 'not yet handed in', '#B42318']]), legend: [{ label: 'Collected', c: '#EBD99A' }, { label: 'Handed in', c: '#9A7410' }], hasLegend: true });

    // ---- posting ledger screen: filter by collector and status, then act on a row
    const allCols = colNames;
    const lgBase = lAll;
    const lgByCol = lgBase.filter((r) => s.lgCol === 'all' || r.col === s.lgCol);
    const lgRows = lgByCol.filter((r) => s.lgStat === 'all' || r.status === s.lgStat).map((r) => {
      const open = s.lgMenu === r.ref;
      const run = (action, note) => () => { this.setState({ lgMenu: null }); this.act('post' + r.id, () => ZD.post('/api/postings/' + r.id + '/' + action), note); };
      return { ...r, menuOpen: open, expanded: open ? 'true' : 'false', menuLabel: 'Actions for ' + r.ref,
        dotBg: open ? '#FBF3D9' : '#FFFFFF', dotBd: open ? '#E3B93C' : '#E5E9EF',
        toggle: () => this.setState({ lgMenu: open ? null : r.ref }),
        // "Flag for review" promised a reversibility the button never had. The action that
        // turns a payment down reads Decline, matching Approve beside it.
        canApprove: r.isPending || r.isDeclined, canFlag: r.isPending || r.isApproved,
        flagLabel: r.isApproved ? 'Reverse' : 'Decline',
        canRestore: r.isReversed, canPend: false,
        approve: run('approve', 'Posting ' + r.ref + ' approved.'),
        restore: run('restore', ng(r.raw) + ' put back on ' + r.cust + "'s card."),
        flag: run(r.isApproved ? 'reverse' : 'decline',
          'Posting ' + r.ref + (r.isApproved ? ' reversed.' : ' declined.')),
        pend: null };
    });

    // ---- correcting what the collector marked, on the way to approving it.
    // The spec this came from corrects an amount; here the amount is never typed — it is days
    // x the card's daily amount — so the days are what gets corrected and the money follows.
    const AM = s.am;
    const amDays = AM && AM.days !== '' ? +AM.days : 0;
    const amOk = !!AM && amDays >= 1 && amDays <= 31;

    // ---- counting the cash in hand, and money that comes back afterwards.
    // The verdict is always a deliberate choice: two buttons, never a subtraction.
    const CN = s.cnt;
    const cnAmt = CN && CN.amount !== '' ? +CN.amount : null;
    const cnDiff = CN && cnAmt !== null ? cnAmt - CN.expected : null;
    // ---- giving up on what a round still owes. The amount is read-only: the office is not
    // choosing a figure here, it is giving up on a known one.
    const WO = s.wo;

    const PB = s.pb;
    const pbAmt = PB && PB.amount !== '' ? +PB.amount : 0;
    const pbLeft = PB ? PB.outstanding - pbAmt : 0;
    const pbOk = !!PB && pbAmt >= 1 && pbAmt <= PB.outstanding;

    // ---- finishing the onboarding of a saver a collector sent in.
    // Whatever the collector captured arrives pre-filled; the office adds what is missing.
    const F = s.finish;
    const setFin = (o) => this.setState((st) => ({ finish: { ...st.finish, ...o } }));
    const finNameNew = !!F && JSON.stringify(nameBody(F.parts)) !== JSON.stringify(nameBody(F.was));
    const finBlank = F ? ['email', 'stall', 'trade'].filter((k) => !String(F[k] || '').trim()) : [];
    const finDaily = F && F.daily !== '' ? +F.daily : 0;
    const finMin = +(s.api.settings.min_daily_amount || 200);
    const finDailyBad = finDaily > 0 && finDaily < finMin;
    // A name left as it was sent in is fine, even one from before names were split.
    const finNameOk = !!F && (!finNameNew || nameComplete(F.parts));
    const finOk = finNameOk
      && String(F.phone).replace(/\D/g, '').length >= 10 && !finDailyBad;

    const bn = BANNERS[sec] || BANNERS.people;
    return {
      finOpen: !!F,
      finName: F ? F.name : '', finCode: F ? F.code : '',
      finSentBy: F && F.sentBy ? 'Sent in by ' + F.sentBy : 'Added at the office',
      // Where the record came from, said in the byline rather than left to be guessed.
      finByline: F && F.capturedBy ? 'Taken down by ' + F.capturedBy + ' in the market' : 'Filled in at the office',
      finHasKyc: !!(F && F.capturedBy),
      finKycLoading: !!(F && F.capturedBy) && s.finKyc === null,
      finKycRows: (() => {
        const k = s.finKyc;
        if (!k) return [];
        return [['BVN', k.bvn], ['NIN', k.nin], ['State of origin', k.state_of_origin],
          ['LGA of origin', k.lga_of_origin], ['State of residence', k.state_of_residence],
          ['Home address', k.home_address]]
          .map(([label, value]) => ({ label, value: String(value || '').trim() || 'Not given',
            fg: String(value || '').trim() ? '#1A1205' : '#94A3B8' }));
      })(),
      finMarket: F ? F.market : '',
      finParts: F ? F.parts : {}, onFinPart: (part, text) => this.setState((st) => ({ finish: { ...st.finish, parts: { ...st.finish.parts, [part]: text } } })),
      finNameBad: !!F && !finNameOk,
      finPhone: F ? F.phone : '', onFinPhone: (e) => setFin({ phone: e.target.value }),
      finEmail: F ? F.email : '', onFinEmail: (e) => setFin({ email: e.target.value }),
      finStall: F ? F.stall : '', onFinStall: (e) => setFin({ stall: e.target.value }),
      finTrade: F ? F.trade : '', onFinTrade: (e) => setFin({ trade: e.target.value }),
      finDaily: F ? F.daily : '', onFinDaily: (e) => setFin({ daily: e.target.value.replace(/\D/g, '') }),
      // Says what is still blank, and says plainly that it does not block anything.
      finHasBlank: finBlank.length > 0,
      finBlank: 'Still blank: ' + finBlank.join(', ') + '. You can verify without them and add them later.',
      finDailyBad, finDailyNote: 'The smallest daily amount is ' + ng(finMin) + '.',
      finCardNote: finDaily >= finMin
        ? 'Opens their first card at ' + ng(finDaily) + ' a day, in the same breath.'
        : 'Leave this blank to verify them now and open a card later.',
      finOk, finNotOk: !finOk,
      finClose: () => this.setState({ finish: null }),
      finVerify: () => {
        if (!finOk) return;
        const { id } = F; const name = finNameNew ? joinName(F.parts) : F.name;
        const body = { ...(finNameNew ? nameBody(F.parts) : {}), phone: F.phone, email: F.email,
          stall: F.stall, trade: F.trade };
        if (finDaily >= finMin) body.daily_amount = finDaily;
        this.setState({ finish: null });
        this.act('cust' + id, () => ZD.post('/api/customers/' + id + '/verify', body),
          name + ' is verified and can start saving.'
          + (finDaily >= finMin ? ' Their first card is open at ' + ng(finDaily) + ' a day.' : ''));
      },
      finDecline: () => {
        const { id, name } = F;
        this.setState({ finish: null });
        this.act('cust' + id, () => ZD.post('/api/customers/' + id + '/decline'), name + "'s request was declined.");
      },
      // the count
      cntOpen: !!CN,
      cntName: CN ? CN.name : '', cntMarket: CN ? CN.market : '',
      cntExpected: CN ? ng(CN.expected) : '', cntDeclared: CN ? ng(CN.declared) : '',
      cntAmount: CN ? CN.amount : '', cntPlaceholder: CN ? String(CN.expected) : '',
      onCntAmount: (e) => this.setState({ cnt: { ...s.cnt, amount: e.target.value.replace(/\D/g, '') } }),
      cntNote: CN ? CN.note : '', onCntNote: (e) => this.setState({ cnt: { ...s.cnt, note: e.target.value } }),
      cntTitle: CN && CN.recount ? 'Re-count the cash in hand' : 'Count the cash in hand',
      cntHasDiff: cnDiff !== null,
      cntDiff: cnDiff === null ? ''
        : cnDiff === 0 ? 'It matches the ' + ng(CN.expected) + ' the round expected.'
        : cnDiff < 0 ? ng(-cnDiff) + ' short of the ' + ng(CN.expected) + ' expected.'
        : ng(cnDiff) + ' more than the ' + ng(CN.expected) + ' expected.',
      cntDiffFg: cnDiff === null || cnDiff === 0 ? '#9A7410' : (cnDiff < 0 ? '#B42318' : '#9A7410'),
      cntOk: cnAmt !== null, cntNotOk: cnAmt === null,
      cntClose: () => this.setState({ cnt: null }),
      cntSave: (status) => () => {
        if (cnAmt === null || this.state.busy) return;
        const { id, name } = CN;
        this.setState({ cnt: null, busy: 'rm' + id, apiError: '', rowMenu: null });
        ZD.post('/api/remittances/' + id + '/count', { counted: cnAmt, status, note: CN.note })
          .then(() => {
            this.setState({ busy: '', toast: status === 'approved'
              ? ng(cnAmt) + ' counted and ' + name + "'s round approved."
              : ng(cnAmt) + ' counted. ' + name + "'s round is disputed." });
            // Not this.act/this.reload: the day's own read (what each collector handed in
            // and the payments their total is made of) is separate from the bulk api.
            return Promise.all([this.loadDay(), this.reload()]);
          })
          .catch((e) => this.setState({ busy: '', apiError: e.message }));
      },
      // the write-off
      woOpen: !!WO,
      woName: WO ? WO.name : '',
      woAmount: WO ? ng(WO.outstanding) : '',
      woFacts: WO ? [
        ['The round came to', ng(WO.expected)],
        ['Counted in the office', ng(WO.counted)],
        ['Brought back since', WO.paidBack > 0 ? ng(WO.paidBack) : '\u2014'],
      ].map(([label, value]) => ({ label, value })) : [],
      woNote: WO ? WO.note : '', onWoNote: (e) => this.setState({ wo: { ...s.wo, note: e.target.value } }),
      woWarn: WO
        ? 'Until now this has been money ' + WO.name.split(' ')[0] + ' owes. Writing it off makes it a loss, '
          + 'and it comes off the profit for today. Only a re-count can undo it.'
        : '',
      woClose: () => this.setState({ wo: null }),
      woSave: () => {
        if (!WO) return;
        const { id, name, outstanding } = WO;
        this.setState({ wo: null });
        this.act('rm' + id, () => ZD.post('/api/remittances/' + id + '/write-off', { note: WO.note }),
          ng(outstanding) + " written off against " + name + '. It is a loss now, not a debt.');
      },
      // the payback
      pbOpen: !!PB, pbName: PB ? PB.name : '', pbOutstanding: PB ? ng(PB.outstanding) : '',
      pbAmount: PB ? PB.amount : '', onPbAmount: (e) => this.setState({ pb: { ...s.pb, amount: e.target.value.replace(/\D/g, '') } }),
      pbDate: PB ? PB.paidOn : '', onPbDate: (e) => this.setState({ pb: { ...s.pb, paidOn: e.target.value } }),
      pbNote: PB ? PB.note : '', onPbNote: (e) => this.setState({ pb: { ...s.pb, note: e.target.value } }),
      pbMethods: ['Cash', 'Transfer'].map((m) => ({ label: m, ...segBtn(PB && PB.method === m), pick: () => this.setState({ pb: { ...s.pb, method: m } }) })),
      // The footer says what happens next, in so many words.
      pbNote2: !PB ? ''
        : pbAmt < 1 ? 'Enter what the collector paid back.'
        : pbAmt > PB.outstanding ? 'That is more than the ' + ng(PB.outstanding) + ' outstanding.'
        : pbLeft > 0 ? ng(pbLeft) + ' will still be outstanding.'
        : 'This clears the balance \u2014 the day is reconciled and the round is approved.',
      pbOk, pbNotOk: !pbOk,
      pbClose: () => this.setState({ pb: null }),
      pbSave: () => {
        if (!pbOk || this.state.busy) return;
        const { id, name } = PB;
        const clears = pbLeft === 0;
        this.setState({ pb: null, busy: 'rm' + id, apiError: '', rowMenu: null });
        ZD.post('/api/remittances/' + id + '/payback',
          { amount: pbAmt, method: PB.method === 'Transfer' ? 'transfer' : 'cash', paid_on: PB.paidOn, note: PB.note })
          .then(() => {
            this.setState({ busy: '', toast: clears ? ng(pbAmt) + ' from ' + name + ' clears the round. It is approved.'
              : ng(pbAmt) + ' recorded. ' + ng(pbLeft) + ' still outstanding.' });
            // Not this.act/this.reload: see cntSave above.
            return Promise.all([this.loadDay(), this.reload()]);
          })
          .catch((e) => this.setState({ busy: '', apiError: e.message }));
      },
      amOpen: !!AM,
      amCust: AM ? AM.cust : '', amRef: AM ? AM.ref : '',
      amWas: AM ? AM.was + (AM.was === 1 ? ' day' : ' days') : '',
      amWasMoney: AM ? ng(AM.was * AM.daily) : '',
      amDays: AM ? AM.days : '',
      onAmDays: (e) => this.setState({ am: { ...s.am, days: e.target.value.replace(/\D/g, '').slice(0, 2) } }),
      amNote: AM ? AM.note : '', onAmNote: (e) => this.setState({ am: { ...s.am, note: e.target.value } }),
      amMoney: AM ? ng(amDays * AM.daily) : '',
      amDaily: AM ? ng(AM.daily) + ' a day' : '',
      amSame: !!AM && amDays === AM.was,
      amTooMany: amDays > 31,
      amClose: () => this.setState({ am: null }),
      amOk, amNotOk: !amOk,
      amSubmit: () => {
        if (!amOk) return;
        const { id, ref, cust } = AM;
        this.setState({ am: null });
        this.act('post' + id, () => ZD.post('/api/postings/' + id + '/approve', { days: amDays, note: AM.note }),
          ref + ' approved for ' + cust + ' at ' + ng(amDays * AM.daily) + '.');
      },
      pgCust, pgStaff, pgLedger, pgRemit, lgRows, lgCount: lgRows.length + ' postings', lgTotal: ng(lgRows.reduce((a, r) => a + r.raw, 0)), lgCol: s.lgCol,
      lgCols: [{ v: 'all', label: 'All collectors (' + allCols.length + ')' }].concat(allCols.map((n) => ({ v: n, label: n }))), lgPickCol: (e) => this.setState({ lgCol: e.target.value, lgMenu: null }),
      // One tab per real state. The 'declined' tab used to be labelled "Reversed", so two
      // different events shared one filter and neither could be looked at on its own.
      lgFrom: s.lgFrom, onLgFrom: (e) => this.setState({ lgFrom: e.target.value, lgMenu: null }),
      lgTo: s.lgTo, onLgTo: (e) => this.setState({ lgTo: e.target.value, lgMenu: null }),
      lgRanged: !!(s.lgFrom || s.lgTo), lgBusy: !!s.lgBusy,
      lgClearRange: () => this.setState({ lgFrom: '', lgTo: '', lgMenu: null }),
      lgTabs: [['all', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['declined', 'Declined'], ['reversed', 'Reversed']].map(([k, label]) => ({ label, count: String(lgByCol.filter((r) => k === 'all' || r.status === k).length), on: s.lgStat === k, off: s.lgStat !== k, pick: () => this.setState({ lgStat: k, lgMenu: null }) })),
      // The console keeps itself up to date; this is how anyone can tell, so they stop
      // reaching for the browser's refresh on spec.
      freshAt: s.freshAt
        ? 'Updated ' + s.freshAt.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })
        : '',
      hasFreshAt: !!s.freshAt,
      banner: { ...bn, chips: bn.chips.map(([v, l]) => ({ v, l })) }, showRibbon: sec !== 'dashboard' && view !== 'overview', completingCount: String((s.api.completing || []).length),
      loanReqCount: String(lnReqs.filter((q) => q.pending).length),
      kyc: { ...['cust', 'howHeard', 'dob', 'gender', 'address', 'state', 'nokPhone', 'bvn', 'nin', 'idType', 'bizType', 'stall', 'years', 'income', 'gPhone', 'gRel', 'gAddress', 'amount', 'purpose', 'payout', 'bank', 'acct'].reduce((o, k) => { o[k] = ''; return o; }, {}), months: '6', frequency: 'weekly', ...K }, nokNm, gNm, nokOn: kycNm('nok'), gOn: kycNm('g'), kycOn: (e) => this.setState({ kyc: { ...s.kyc, [e.target.name]: e.target.value } }), kycFile: (e) => { const f = e.target.files && e.target.files[0]; this.setState({ kyc: { ...s.kyc, [e.target.name]: f ? f.name : '' } }); },
      kycConsent: !!K.consent, kycToggleConsent: () => this.setState({ kyc: { ...s.kyc, consent: !K.consent } }), kycReset: () => this.setState({ kyc: {}, kycQ: '', kycOpen: false, stQ: '', stOpenS: false }),
      kycS, kycF: fileF, kycBank: K.payout === 'Bank transfer', kycMonthly: amt > 0 ? ng(amt / months) : '₦0',
      kycQ: s.kycQ, kycListOpen: s.kycOpen, kycListExp: s.kycOpen ? 'true' : 'false', kycChevron: s.kycOpen ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6', kycQBd: kCust ? '#E3B93C' : '#DDE3EA',
      kycOnQ: (e) => this.setState({ kycQ: e.target.value, kycOpen: true, kyc: { ...s.kyc, cust: '' } }), kycOpenList: () => this.setState({ kycOpen: true }), kycToggleList: () => this.setState({ kycOpen: !s.kycOpen }),
      kycMatches: kycM.map((c) => ({ ini: c.ini, name: c.name, id: c.id, market: c.market, bal: c.bal, sel: K.cust === c.name ? 'true' : 'false', bg: K.cust === c.name ? '#FBF3D9' : 'transparent', pick: () => this.setState({ kyc: { ...s.kyc, cust: c.name }, kycQ: c.name, kycOpen: false }) })),
      kycNoMatch: kycM.length === 0, kycCountText: kq ? kycM.length + ' of ' + saverPool.length + ' savers match' : 'Showing all ' + saverPool.length + ' savers · scroll or type to search',
      ...(() => { const all = ZD.geo.states;
        const q = s.stQ.trim().toLowerCase(); const shown = all.filter((x) => !q || x.name.toLowerCase().includes(q) || (K.state && q === K.state.toLowerCase()));
        return { stQ: s.stQ, stOpen: s.stOpenS, stExp: s.stOpenS ? 'true' : 'false', stZ: s.stOpenS ? '34' : '1', stChevron: s.stOpenS ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6', stBd: K.state ? '#E3B93C' : '#DDE3EA',
          stOnQ: (e) => this.setState({ stQ: e.target.value, stOpenS: true, kyc: { ...s.kyc, state: '' } }), stOpenList: () => this.setState({ stOpenS: true, kycOpen: false }), stToggle: () => this.setState({ stOpenS: !s.stOpenS, kycOpen: false }),
          stMatches: shown.map((x) => { const on = K.state === x.name; return { name: x.name, zone: x.zone, sel: on ? 'true' : 'false', bg: on ? '#FBF3D9' : 'transparent', fw: on ? '700' : '500', pick: () => this.setState({ kyc: { ...s.kyc, state: x.name }, stQ: x.name, stOpenS: false }) }; }), stNone: shown.length === 0 }; })(),
      kycHasCust: !!kCust,
      kycCustFacts: kCust ? [[kCust.bal, 'savings'], [kCust.plan, 'plan'], [kCust.joined, 'joined']].map(([v, l]) => ({ v, l })) : [],
      kycIdNote: idBad ? 'BVN and NIN must be exactly 11 digits.' : 'We check BVN and NIN with the bank and NIMC before approval.', kycIdNoteFg: idBad ? '#B42318' : '#64748B',
      kycPct: Math.round((doneN / (secNames.length + 1)) * 100) + '%',
      kycList: secNames.map(([k, label]) => ({ label, mark: secDone[k] ? '✓' : '', bg: secDone[k] ? '#F0C94D' : 'rgba(255,255,255,0.18)', op: secDone[k] ? '1' : '0.75', note: secDone[k] ? 'Done' : 'To do' })).concat([{ label: 'Saver’s consent', mark: K.consent ? '✓' : '', bg: K.consent ? '#F0C94D' : 'rgba(255,255,255,0.18)', op: K.consent ? '1' : '0.75', note: K.consent ? 'Done' : 'To do' }]),
      kycSummary: [['Saver', kCust ? kCust.name : 'Not chosen'], ['Amount', amt > 0 ? ng(amt) : '—'], ['Repay over', months + ' months'], ['Monthly', amt > 0 ? ng(amt / months) : '—'], ['Repayment', K.frequency === 'monthly' ? 'Monthly' : 'Weekly'], ['Pay out by', K.payout || '—']].map(([l, v]) => ({ l, v })),
      kycReady, kycNotReady: !kycReady, kycWaitText: 'Finish ' + (secNames.length + 1 - doneN) + ' more ' + (secNames.length + 1 - doneN === 1 ? 'step' : 'steps') + ' to send',
      kycSubmit: () => {
        if (!kycReady || !kCust) return;
        const kycBody = { how_heard: K.howHeard, date_of_birth: K.dob, gender: String(K.gender || '').toLowerCase(), home_address: K.address,
          state_of_residence: K.state, next_of_kin_name: joinName(nokNm), next_of_kin_phone: K.nokPhone,
          id_type: { NIN: 'nin', 'Voter\u2019s card': 'voters_card', 'Driver\u2019s licence': 'drivers_licence', Passport: 'passport' }[K.idType] || 'nin',
          id_number: K.nin, bvn: K.bvn, business_name: K.bizType, business_address: K.stall,
          monthly_income: +(K.income || 0), guarantor_name: joinName(gNm), guarantor_phone: K.gPhone,
          guarantor_address: K.gAddress, guarantor_relation: K.gRel, consent_given: !!K.consent };
        this.act('loan', () => ZD.post('/api/loans', { customer_id: kCust.cid, amount: amt, term_months: months,
          repayment_frequency: K.frequency || 'weekly', purpose: K.purpose, status: 'pending', kyc: kycBody }),
          kCust.name + '\u2019s application for ' + ng(amt) + ' was sent for approval.');
        this.setState({ kyc: {}, kycQ: '', kycOpen: false, stQ: '', stOpenS: false, sec: 'credit', sub: 'loans', lnTab: 'req' });
      },
      lnToastOn: !!(s.toast || s.lnToast), lnToast: s.toast || s.lnToast, lnCloseToast: () => this.setState({ lnToast: '', toast: '' }),
      pcIsOpen: s.pcOpenS, pcOpenFn: () => this.setState({ pcOpenS: true, pc: {}, pcQ: '', pcList: false }), pcClose: () => this.setState({ pcOpenS: false, pcList: false }),
      pcQ: s.pcQ, pcListOpen: s.pcList, pcListExp: s.pcList ? 'true' : 'false', pcChevron: s.pcList ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6', pcQBd: pcC ? '#E3B93C' : '#DDE3EA',
      pcOnQ: (e) => this.setState({ pcQ: e.target.value, pcList: true, pc: { ...s.pc, cust: '' } }), pcOpenList: () => this.setState({ pcList: true }), pcToggleList: () => this.setState({ pcList: !s.pcList }),
      pcMatches: pcM.map((c) => ({ ini: c.ini, name: c.name, id: c.id, market: c.market, daily: c.bal, sel: P.cust === c.name ? 'true' : 'false', bg: P.cust === c.name ? '#FBF3D9' : 'transparent', pick: () => this.setState({ pc: { cust: c.name }, pcQ: c.name, pcList: false }) })), pcNoMatch: pcM.length === 0,
      pcHas: !!pcC, pcEmpty: !pcC && !s.pcList,
      // More than one card means the office has to say which one.
      pcHasPkg: pcCards.length > 1,
      pcFacts: pcC ? [[pcC.plan, 'held'], [pcC.daily, 'a day'], [pcC.lastPaid, 'last paid']].map(([v, l]) => ({ v, l })) : [],
      pcTargets: pcCards.map((c) => ({
        label: c.card_no + ' \u00b7 ' + ng(c.daily_amount) + ' a day \u00b7 ' + c.days_left + ' left',
        ...segBtn(pcCard && c.id === pcCard.id),
        pick: () => setPc({ card: c.id }),
      })),
      // How many days the saver is paying for. Paying ahead is normal; more days than the
      // card has left spills onto the next card, which the server opens.
      pcChips: [1, 2, 5, 7, 14].map((d) => ({ label: d === 1 ? '1 day' : d + ' days', ...segBtn(pcDays === d), pick: () => setPc({ days: String(d) }) })),
      pcAmount: String(P.days == null ? '' : P.days), pcOnAmount: (e) => setPc({ days: e.target.value.replace(/\D/g, '') }),
      pcDaysLeft: pcCard ? String(pcCard.days_left) : '', pcWillSpill: !!pcCard && pcDays > pcCard.days_left && !pcTooMany,
      pcTooMany, pcTooManyNote: pcCard ? 'A saver can pay up to ' + pcCard.cycle_days + ' days at a time.' : '',
      pcMethods: ['Cash', 'Bank transfer', 'At office'].map((m) => ({ label: m, ...segBtn(pcMethod === m), pick: () => setPc({ method: m }) })),
      pcCol: pcColName, pcCols: collectors.map((c) => ({ v: c.name })).concat([{ v: 'Rasheed Afolabi' }]), pcOnCol: (e) => setPc({ col: e.target.value }),
      // The day the money was taken, which is not always the day it is keyed in.
      pcDate: P.date || ZD.today(), pcOnDate: (e) => setPc({ date: e.target.value }),
      pcReady: !!pcCard && pcDays > 0 && !pcTooMany, pcNotReady: !(pcCard && pcDays > 0 && !pcTooMany),
      pcSummary: pcC
        ? (pcCard
            ? pcDays + (pcDays === 1 ? ' day' : ' days') + ' on ' + pcCard.card_no + ' \u00b7 ' + ng(pcAmt)
              + ' \u00b7 ' + pcMethod.toLowerCase()
            : pcC.name.split(' ')[0] + ' has no card running yet. Open one first.')
        : 'Choose a saver to start.',
      pcSubmit: () => {
        if (!pcCard || !(pcDays > 0) || pcTooMany) return;
        const collector = (s.api.staff || []).find((x) => x.name === pcColName && x.role === 'collector');
        const body = { card_id: pcCard.id, days: pcDays,
          method: pcMethod === 'Bank transfer' ? 'transfer' : 'cash',
          channel: pcMethod === 'Bank transfer' ? 'transfer' : pcMethod === 'At office' ? 'office' : 'collector',
          collector_id: collector ? collector.id : null,
          posted_at: P.date && P.date !== ZD.today() ? P.date + ' 12:00:00' : null,
          note: pcMethod === 'At office' ? 'Paid at the office' : null };
        this.setState({ pcOpenS: false, pcList: false, pc: {}, pcQ: '' });
        this.act('pc', () => ZD.post('/api/postings', body),
          pcDays + (pcDays === 1 ? ' day' : ' days') + ' marked for ' + pcC.name
          + ' (' + ng(pcAmt) + '). It is waiting for approval in the ledger.');
      },
      lgToastOn: !!(s.toast || s.lgToast), lgToast: s.toast || s.lgToast, lgCloseToast: () => this.setState({ lgToast: '', toast: '' }),
      // settings: roles
      rpRows: permDefs.map((d) => {
        if (d.length === 1) return { head: true, row: false, label: d[0].toUpperCase() };
        const [k, label, desc] = d; const a = sw(rp[k][0]); const g = sw(rp[k][1]);
        return { head: false, row: true, label, desc, aOn: a.on, aTrack: a.track, aJust: a.just, aLabel: label + ' for Admin', aToggle: flip(k, 0), gOn: g.on, gTrack: g.track, gJust: g.just, gLabel: label + ' for Agent', gToggle: flip(k, 1) };
      }),
      rpDirty, rpBar: rpDirty || !!s.rpMsg, rpBarText: rpDirty ? 'You have unsaved changes.' : s.rpMsg,
      rpBarBg: rpDirty ? '#FFF8EE' : '#FBF3D9', rpBarBd: rpDirty ? '#FFD8A8' : '#EBD99A', rpBarFg: rpDirty ? '#7A3E00' : '#9A7410',
      rpSave: () => {
        const payload = { admin: {}, collector: {} };
        Object.keys(rp).forEach((k) => { payload.admin[k] = rp[k][0]; payload.collector[k] = rp[k][1]; });
        this.setState({ busy: 'rp', apiError: '' });
        ZD.patch('/api/permissions', { permissions: payload })
          .then(() => this.reload())
          .then(() => this.setState({ busy: '', rp: null, rpSaved: null, rpMsg: 'Saved. Admins and Agents get the new permissions straight away.' }))
          .catch((e) => this.setState({ busy: '', apiError: e.message }));
      },
      rpDiscard: () => this.setState({ rp: rpSaved }),
      // settings: staff management
      smList: smAll, smHasSel: !!smSelO, smSel: smSelO || { ini: '', name: '', role: '', idCode: '', mks: [], resetLabel: '', resetNote: '', reset: null, canDeact: false, confirming: false, isOff: false, askDeact: null, cancelDeact: null, deact: null, react: null },
      smClose: () => this.setState({ smSel: null, smConf: null }), smToastOn: !!(s.toast || s.smToast), smToast: s.toast || s.smToast, smCloseToast: () => this.setState({ smToast: '', toast: '' }),
      // Markets setup — add or remove a market. A market can only go once no staff or savers are on it (StaffService::deleteMarket).
      mktList: (s.api.markets || []).map((m) => ({
        name: m.name, sub: [m.lga, m.state].filter(Boolean).join(', '), removeLabel: 'Remove ' + m.name,
        remove: () => this.act('mkt' + m.id, () => ZD.del('/api/markets/' + m.id), m.name + ' removed.')
      })),
      mktCount: (s.api.markets || []).length,
      mktOpenModal: () => this.setState({ mktModalOpen: true, mktState: '', mktStQ: '', mktStOpenS: false, mktLga: '', mktLgQ: '', mktLgOpenS: false, mktName: '' }),
      mktCloseModal: () => this.setState({ mktModalOpen: false }),
      mktModalOpen: !!s.mktModalOpen,
      ...((() => {
        const stQ = (s.mktStQ || '').trim().toLowerCase();
        const stShown = ZD.geo.states.filter((x) => !stQ || x.name.toLowerCase().includes(stQ) || (s.mktState && stQ === s.mktState.toLowerCase()));
        const lgas = s.mktState ? (ZD.geo.lgasByState[s.mktState] || []) : [];
        const lgQ = (s.mktLgQ || '').trim().toLowerCase();
        const lgShown = lgas.filter((n) => !lgQ || n.toLowerCase().includes(lgQ) || (s.mktLga && lgQ === s.mktLga.toLowerCase()));
        const name = (s.mktName || '').trim();
        const ready = !!s.mktState && !!s.mktLga && name !== '';
        return {
          mktStQ: s.mktStQ || '', mktStOpen: !!s.mktStOpenS, mktStExp: s.mktStOpenS ? 'true' : 'false', mktStZ: s.mktStOpenS ? '34' : '1',
          mktStBd: s.mktState ? '#E3B93C' : '#DDE3EA', mktStChevron: s.mktStOpenS ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6',
          mktStToggle: () => this.setState({ mktStOpenS: !s.mktStOpenS, mktLgOpenS: false }),
          mktStOpenList: () => this.setState({ mktStOpenS: true, mktLgOpenS: false }),
          mktStOnQ: (e) => this.setState({ mktStQ: e.target.value, mktStOpenS: true, mktState: '', mktLga: '', mktLgQ: '' }),
          mktStMatches: stShown.map((x) => { const on = s.mktState === x.name; return { name: x.name, sel: on ? 'true' : 'false', bg: on ? '#FBF3D9' : 'transparent', fw: on ? '700' : '500',
            pick: () => this.setState({ mktState: x.name, mktStQ: x.name, mktStOpenS: false, mktLga: '', mktLgQ: '' }) }; }),
          mktStNone: stShown.length === 0,
          mktLgQ: s.mktLgQ || '', mktLgOpen: !!s.mktLgOpenS, mktLgExp: s.mktLgOpenS ? 'true' : 'false', mktLgZ: s.mktLgOpenS ? '34' : '1',
          mktLgBd: s.mktLga ? '#E3B93C' : '#DDE3EA', mktLgChevron: s.mktLgOpenS ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6',
          mktLgDisabled: !s.mktState, mktLgPlaceholder: s.mktState ? 'Choose or type a local government' : 'Choose a state first',
          mktLgToggle: () => { if (s.mktState) this.setState({ mktLgOpenS: !s.mktLgOpenS, mktStOpenS: false }); },
          mktLgOpenList: () => { if (s.mktState) this.setState({ mktLgOpenS: true, mktStOpenS: false }); },
          mktLgOnQ: (e) => this.setState({ mktLgQ: e.target.value, mktLgOpenS: true, mktLga: '' }),
          mktLgMatches: lgShown.map((n) => { const on = s.mktLga === n; return { name: n, sel: on ? 'true' : 'false', bg: on ? '#FBF3D9' : 'transparent', fw: on ? '700' : '500',
            pick: () => this.setState({ mktLga: n, mktLgQ: n, mktLgOpenS: false }) }; }),
          mktLgNone: lgShown.length === 0,
          mktName: s.mktName || '', mktNameDisabled: !s.mktLga, mktNamePlaceholder: s.mktLga ? 'e.g. Mushin Market' : 'Choose a local government first',
          mktOnName: (e) => this.setState({ mktName: e.target.value }),
          mktSummary: ready ? name + ', ' + s.mktLga + ', ' + s.mktState : 'Choose a state, a local government, then name the market.',
          mktReady: ready, mktNotReady: !ready,
          mktAdd: () => {
            if (!ready) return;
            this.setState({ mktModalOpen: false });
            this.act('mktnew', () => ZD.post('/api/markets', { name: name, lga: s.mktLga, state: s.mktState }), name + ' added. Assign staff and savers to it from Staff management.');
          },
        };
      })()),
      mktToastOn: !!(s.toast || s.mktToast), mktToast: s.toast || s.mktToast, mktCloseToast: () => this.setState({ mktToast: '', toast: '' }),
      // The cash-out fee is still open with the client, so it is a setting, not a constant.
      // communication
      cmOn: v.sms || v.email, cmIsSms: !isEmail, cmIsEmail: isEmail,
      cmTitle: isEmail ? 'Email' : 'SMS', cmSub: isEmail ? 'Statements and notices to savers and staff' : 'Quick alerts and reminders to savers’ phones, in English or Pidgin', cmMonth: isEmail ? String((s.api.messages || []).filter((m) => m.channel === 'in_app').length) : String(s.api.msgStats.units_this_month || 0),
      cmToastOn: !!(s.toast || s.cmToast), cmToast: s.toast || s.cmToast, cmCloseToast: () => this.setState({ cmToast: '', toast: '' }),
      cmAuds: audDefs.map(([k, label, n]) => { const on = s.cmAud === k; return { label, count: String(n), pressed: on ? 'true' : 'false', bd: on ? '#1A1205' : '#DDE3EA', bg: on ? '#1A1205' : '#FFFFFF', fg: on ? '#FAF7EE' : '#334155', pick: () => this.setState({ cmAud: k }) }; }),
      cmAudOne: s.cmAud === 'one', cmAudMarket: s.cmAud === 'market', cmMarket: cmMarketName,
      cmMarkets: Object.keys(mkCounts).map((m) => ({ v: m, label: m + ' · ' + mkCounts[m] + ' savers' })), cmPickMarket: (e) => this.setState({ cmMarket: e.target.value }),
      cmTpls: Object.keys(T).map((k) => { const on = k === tplK; return { label: T[k][0], pressed: on ? 'true' : 'false', bd: on ? '#E3B93C' : '#E5E9EF', bg: on ? '#FAF7EE' : '#FFFFFF', pick: () => this.setState({ cmTpl: { ...s.cmTpl, [chn]: k } }) }; }),
      cmLangs: [['en', 'English'], ['pcm', 'Pidgin']].map(([k, label]) => ({ label, ...seg(s.cmLang === k), pick: () => this.setState({ cmLang: k }) })),
      cmSubject, cmOnSubject: (e) => this.setState({ cmEdit: { ...s.cmEdit, [subjKey]: e.target.value } }),
      cmText, cmOnText: (e) => this.setState({ cmEdit: { ...s.cmEdit, [editKey]: e.target.value } }), cmRows: isEmail ? '8' : '4',
      cmChars: String(chars), cmParts: parts === 1 ? '1 SMS per person' : parts + ' SMS per person', cmCountFg: parts > 1 ? '#C2410C' : '#64748B',
      cmWhens: [['now', 'Send now'], ['later', 'Schedule']].map(([k, label]) => ({ label, ...seg(s.cmWhen === k), pick: () => this.setState({ cmWhen: k }) })), cmLater: s.cmWhen === 'later',
      cmSendLabel: (s.cmWhen === 'later' ? 'Schedule for ' : 'Send to ') + audN + (audN === 1 ? ' person' : ' people'),
      // The control said 30 Oct whatever you picked. It says what you picked now — though
      // scheduling itself still waits on the SMS provider, which cmSend says plainly.
      cmAt: s.cmAt, onCmAt: (e) => this.setState({ cmAt: e.target.value }),
      cmPreview: fill(cmText), cmPreviewSubj: fill(cmSubject),
      cmPreviewWhen: s.cmWhen !== 'later' ? 'Now'
        : (s.cmAt ? 'Scheduled \u00b7 ' + ZD.date(s.cmAt.slice(0, 10)) + ', ' + s.cmAt.slice(11) : 'Pick a day and time'),
      cmSend: () => {
        const audience = cmAudience();
        if (!audience) { this.setState({ apiError: 'Pick who the message is going to.' }); return; }
        // Scheduling needs the SMS provider, which is not chosen yet, so only "now" sends.
        if (s.cmWhen === 'later') { this.setState({ cmToast: 'Scheduling needs the SMS provider to be set up first.' }); return; }
        const body = isEmail ? cmSubject + '\\n\\n' + cmText : cmText;
        this.act('msg', () => ZD.post('/api/messages', { channel: isEmail ? 'in_app' : 'sms', audience: audience, body: body }),
          'Queued for ' + audN + (audN === 1 ? ' person.' : ' people.'));
      },
      cmHistory: hist,
      // transactions: loans
      lnTabs: [['req', 'Requests', lnReqs.filter((q) => q.pending).length], ['active', 'Active', lnActive.length], ['repaid', 'Repaid', lnRepaid.length]].map(([k, label, c]) => ({ label, count: String(c), on: s.lnTab === k, off: s.lnTab !== k, pick: () => this.setState({ lnTab: k }) })),
      lnIsReq: s.lnTab === 'req', lnIsActive: s.lnTab === 'active', lnIsRepaid: s.lnTab === 'repaid', lnReqs, lnActive, lnRepaid,
      lnOwed: ng(lnActive.reduce((a, l) => a + l.owedRaw, 0)), lnMissed: String(lnActive.reduce((a, l) => a + l.missedN, 0)),
      // transactions: remittance
      rmDays, rmChart, rmCol: s.rmCol, rmCols: [{ v: 'all', label: 'All collectors (' + rmNames.length + ')' }].concat(rmNames.map((name) => ({ v: name, label: name }))), rmPickCol: (e) => this.setState({ rmCol: e.target.value, rowMenu: null }),
      wFoot: 'Showing ' + wList.length + ' of ' + wList.length + ' requests', lnFoot: 'Showing ' + lnReqs.length + ' of ' + lnReqs.length + ' requests',
      // the Day control, bound to a real refetch
      rmDate: s.rmDate,
      onRmDate: (e) => this.setState({ rmDate: e.target.value || ZD.today(), rowMenu: null, rmOpenCol: null }),
      rmIsToday: s.rmDate === today, rmNotToday: s.rmDate !== today,
      rmBackToToday: () => this.setState({ rmDate: ZD.today(), rowMenu: null, rmOpenCol: null }),
      rmCanOlder: !!(rmPast && rmPast.more), rmPastBusy: !!s.rmPastBusy,
      rmOlderLabel: s.rmPastBusy ? 'Loading\u2026' : 'Show older days',
      rmOlder: () => this.loadPastDays(true),
      rmNoOlder: !!(rmPast && !rmPast.more && !s.rmPastBusy && !s.rmPastError),
      rmPastFailed: !!s.rmPastError, rmPastError: 'Could not load earlier days. ' + s.rmPastError,
      rmPastRetry: () => this.loadPastDays(),
      // users: staff
      staffTabs: [['all', 'All'], ['col', 'Collectors'], ['admin', 'Admins'], ['leave', 'On leave'], ['susp', 'Suspended']].map(([k, label]) => ({ label, count: String(staffAll.filter(staffF[k]).length), on: s.staffTab === k, off: s.staffTab !== k, pick: () => this.setState({ staffTab: k, staffSel: null }) })),
      staffList: staffAll.filter(staffF[s.staffTab]), staffOnDuty: String(staffAll.filter((x) => !x.leave).length), staffLeave: String(staffAll.filter((x) => x.leave).length),
      staffViewing: !!stSel && !s.stEditing, staffEditing: !!stSel && s.stEditing, staffConfirming: !!stSel && s.stConfirm, staffDraft: stDraft,
      staffEdit: () => stSel && this.setState({ stEditing: true, stConfirm: false, stDraft: { nm: partsOf(stSel), phone: stSel.phone, role: stSel.role, markets: stSel.markets } }),
      staffOnNm: (part, text) => this.setState((st) => { const d = st.stDraft || stDraft; return { stDraft: { ...d, nm: { ...d.nm, [part]: text } } }; }),
      staffNmBad: !stNameOk, staffNmOk: stNameOk,
      staffOnPhone: setDraft('phone'), staffOnRole: setDraft('role'), staffOnMarkets: setDraft('markets'),
      staffCancelEdit: () => this.setState({ stEditing: false, stDraft: null }),
      staffSaveEdit: () => {
        if (!stSel || !stNameOk) return;
        const market = (s.api.markets || []).find((m) => stDraft.markets.indexOf(m.name) !== -1);
        const body = { phone: stDraft.phone };
        // Sent only when somebody changed it, so a guessed split is never saved unread.
        if (stNameNew) Object.assign(body, nameBody(stDraft.nm));
        if (market) body.market_id = market.id;
        this.setState({ stEditing: false, stDraft: null });
        this.act('staff' + stSel.id, () => ZD.patch('/api/staff/' + stSel.id, body), 'Saved changes to ' + (stNameNew ? joinName(stDraft.nm) : stSel.name) + '.');
      },
      staffAskDel: () => this.setState({ stConfirm: true, stDelTo: null }), staffCancelDel: () => this.setState({ stConfirm: false }),
      // Every role resets the same way now: the office types a new password for them, or the
      // person uses the self-service "Forgot password?" link on their own sign-in page.
      // window.prompt() for a password: unstyled, unmaskable, and killed outright by some
      // browsers. A field in the drawer instead, with the rule stated before it is broken.
      stPw: s.stPw || '', onStPw: (e) => this.setState({ stPw: e.target.value }),
      stPwOpen: !!s.stPwOpen,
      stPwShort: (s.stPw || '').length > 0 && (s.stPw || '').length < 8,
      stPwOk: (s.stPw || '').length >= 8, stPwNotOk: (s.stPw || '').length < 8,
      staffSendCode: () => this.setState({ stPwOpen: !s.stPwOpen, stPw: '' }),
      stPwCancel: () => this.setState({ stPwOpen: false, stPw: '' }),
      stPwSave: () => {
        if (!stSel || (s.stPw || '').length < 8) return;
        const secret = s.stPw;
        this.setState({ stPwOpen: false, stPw: '' });
        this.act('staff' + stSel.id, () => ZD.post('/api/staff/' + stSel.id + '/credential', { secret }),
          'Password reset for ' + stSel.name + '. Every session of theirs has ended.');
      },
      staffSendCodeLabel: 'Reset password',
      // Removing someone who has left. The account goes out of the system; their postings,
      // remittances and day totals stay exactly as they are, under their name.
      staffDelName: stSel ? stSel.name : '',
      staffDelPosition: stSel
        ? stSel.name + ' holds ' + stSel.savers + (stSel.savers === '1' ? ' saver' : ' savers')
          + ', with ' + stSel.postCount + (stSel.postCount === 1 ? ' posting' : ' postings') + ' on record. '
          + 'Removing them takes the account out of the system \u2014 they cannot sign in and will not '
          + 'appear anywhere you pick a collector.'
        : '',
      // One question, and Decide later comes first: an urgent removal must never be held up
      // by an org-chart decision.
      staffDelTo: s.stDelTo ?? null,
      staffDelOptions: [{ id: null, label: 'Decide later' }].concat(
        (s.api.staff || [])
          .filter((x) => x.role === 'collector' && x.status === 'active' && (!stSel || x.id !== stSel.id))
          .map((x) => ({ id: x.id, label: x.name })))
        .map((o) => ({ label: o.label, ...segBtn((s.stDelTo ?? null) === o.id), pick: () => this.setState({ stDelTo: o.id }) })),
      staffDelNote: (s.stDelTo ?? null) === null
        ? "Leave this on \u2018Decide later\u2019 and their savers show as having no collector, ready to assign from Users \u2192 Customers."
        : 'Their savers and accounts move across as soon as you confirm.',
      staffDelKeep: 'Their postings, remittances and day totals stay exactly as they are, under their name.',
      staffDoDel: () => {
        if (!stSel) return;
        const to = s.stDelTo ?? null;
        this.setState({ staffSel: null, stConfirm: false, stDelTo: null });
        this.act('staff' + stSel.id, () => ZD.post('/api/staff/' + stSel.id + '/offboard', { to }),
          stSel.name + ' was removed.'
          + (to === null ? ' Their savers are waiting to be assigned.' : ' Their savers moved across.'));
      },
      staffToastOn: !!(s.toast || s.stToast), staffToast: s.toast || s.stToast, staffCanUndo: false,
      staffCloseToast: () => this.setState({ stToast: '', toast: '' }), staffUndo: null,
      noStaffSel: !stSel, staffFlow: (() => { const pc = Math.round((gotSum / expDiv) * 100); return { got: kfmt(gotSum), exp: kfmt(expSum), pct: pc + '%', left: (100 - pc) + '%', ring: 'conic-gradient(#E3B93C 0 ' + pc + '%, #FFFFFF ' + pc + '% ' + (pc + 0.6) + '%, #9A7410 ' + (pc + 0.6) + '% 100%)', aria: 'Collected ' + ng(gotSum) + ' of ' + ng(expSum) + ' target, ' + pc + ' percent' }; })(),
      // ---- the record on one dialog: what is on file, then who they are, then the edit.
      staffOnFile: stSel ? [
        ['Staff ID', stSel.code], ['Role', stSel.role], ['Market', stSel.markets],
        ['Phone', stSel.phone], ['Email', stSel.email], ['Joined', stSel.since],
        ['Status', stSel.status],
        ['Last signed in', stSel.lastLogin ? ZD.date(stSel.lastLogin) : 'Never'],
      ].map(([label, value]) => ({ label, value: String(value || '').trim() || '\u2014' })) : [],
      // Three states, each said in so many words rather than all rendering as nothing.
      stKycBusy: !!s.stKycBusy,
      stKycFailed: !!s.stKycError, stKycError: s.stKycError,
      stKycNone: !s.stKycBusy && !s.stKycError && !!s.stKyc
        && !['nin', 'state_of_origin', 'lga_of_origin', 'state_of_residence', 'home_address'].some((k) => s.stKyc[k]),
      stKycRows: (() => {
        const k = s.stKyc;
        if (!k || s.stKycBusy || s.stKycError) return [];
        const rows = [['NIN', k.nin], ['State of origin', k.state_of_origin], ['LGA of origin', k.lga_of_origin],
          ['State of residence', k.state_of_residence], ['Home address', k.home_address]];
        return rows.some(([, v]) => v)
          ? rows.map(([label, value]) => ({ label, value: String(value || '').trim() || 'Not given',
              fg: String(value || '').trim() ? '#1A1205' : '#94A3B8' }))
          : [];
      })(),
      stPhoto: stSel ? '/api/photos/staff/' + stSel.id : '',
      hasStaffSel: !!stSel, staffSel: stSel || { ini: '', name: '', role: '', since: '', markets: '', phone: '', status: '', sBg: '', sFg: '', hasRound: false, got: '', exp: '', pct: '0%', bar: '', posts: [], noPosts: true, isCol: false },
      closeStaff: () => this.setState({ staffSel: null }),
      goStaffOnboard: () => this.setState({ sec: 'people', sub: 'onboarding', ob: { step: 1, type: 'staff', pkg: 'none', mk: {} } }),
      // users: onboarding
      obSteps: ['Customer or staff', 'Details', 'Verify & activate'].map((label, i) => { const n = i + 1; const done = ob.step > n; const on = ob.step === n; return { n: done ? '✓' : String(n), label, circBg: done || on ? '#E3B93C' : '#FFFFFF', circFg: done || on ? '#1A1205' : '#64748B', circBd: done || on ? '#E3B93C' : '#DDE3EA', lblFg: on ? '#1A1205' : '#64748B', lblW: on ? '700' : '500' }; }),
      ob1: ob.step === 1, ob2: ob.step === 2, ob3: ob.step === 3, ob4: ob.step === 4, obCust: obIsCust, obStaff: !obIsCust,
      obIsCollector, obIsAdmin,
      obTypes: [['customer', 'Customer', 'A saver who contributes daily through a collector, with an optional food package.'], ['staff', 'Staff member', 'An admin who uses this dashboard, or a collector who uses the collector app.']].map(([k, label, sub]) => ({ label, sub, ...pickBox(ob.type === k), pick: () => setOb({ type: k }) })),
      obTypeLabel: obIsCust ? 'Customer' : 'Staff member',
      obRole: ob.role || 'agent', obOnRole: (e) => setOb({ role: e.target.value, mk: {} }),
      obName: obFull, obNm, obOnNm: (part, text) => this.setState((st) => ({ ob: { ...st.ob, nm: { ...st.ob.nm, [part]: text }, error: '' } })),
      obNickname: ob.nickname || '', obOnNickname: (e) => setOb({ nickname: e.target.value }),
      obPhone: ob.phone || '', obOnPhone: (e) => setOb({ phone: e.target.value, error: '' }),
      obCustEmail: ob.custEmail || '', obOnCustEmail: (e) => setOb({ custEmail: e.target.value, error: '' }),
      obEmail: ob.email || '', obOnEmail: (e) => setOb({ email: e.target.value, error: '' }),
      obPassword: ob.password || '', obOnPassword: (e) => setOb({ password: e.target.value, error: '' }),
      obPasswordHasValue: !!ob.password,
      ...(() => {
        const strength = ZD.passwordStrength(ob.password);
        const color = strength.score <= 1 ? '#E2533B' : strength.score <= 3 ? '#F2B233' : '#1F8A3B';
        return {
          obPwSegs: [0, 1, 2, 3, 4].map((i) => ({ bg: i < strength.score ? color : '#E5E9EF' })),
          obPwLabelText: strength.label, obPwLabelColor: color,
          obPwMissing: strength.missing.length ? 'Needs ' + strength.missing.join(', ') + '.' : 'Strong enough to use.',
        };
      })(),
      obNin: ob.nin || '', obOnNin: (e) => setOb({ nin: e.target.value.replace(/\D/g, '').slice(0, 11) }),
      obAddress: ob.address || '', obOnAddress: (e) => setOb({ address: e.target.value }),
      obOnPhoto: (e) => setOb({ photo: (e.target.files && e.target.files[0]) || null }),
      ...obOrPicker, ...obLgPicker, ...obRsPicker,
      obId: obIsCust ? (ob.custCode || '—') : (ob.staffCode || '—'), obIdLabel: obIsCust ? 'Customer ID' : 'Staff ID',
      obMkEmpty, obMkHasFix: obMkEmpty && obMkCanFix, obMkFix: go.markets,
      obMkNote: obMkCanFix
        ? 'No markets have been set up yet. Add one in Settings \u203a Markets setup, then come back \u2014 a collector works one market, and a saver belongs to one.'
        : 'No markets have been set up yet. Ask a super admin to add one in Settings \u203a Markets setup \u2014 a collector works one market, and a saver belongs to one.',
      obMarkets: obMk.map((m) => { const on = !!(ob.mk || {})[m]; return { label: m, pressed: on ? 'true' : 'false', bd: on ? '#E3B93C' : '#DDE3EA', bg: on ? '#FBF3D9' : '#FFFFFF', fg: on ? '#9A7410' : '#334155', pick: () => setOb({ mk: { [m]: true } }) }; }),
      obHasError: !!ob.error, obError: ob.error || '',
      obBusy: !!ob.busy, obIdle: !ob.busy,
      // Step 2's Continue now has a disabled twin and says what it is waiting for,
      // the way the KYC and Add-market forms already do. Step 1 asks for nothing,
      // so it stays a plain button.
      ...(() => {
        const miss = [];
        if (!String(obNm.first || '').trim()) miss.push('their first name');
        if (!String(obNm.surname || '').trim()) miss.push('their surname');
        if (!ob.phone) miss.push('a phone number');
        // customers.market_id is NOT NULL, and the API falls back to the actor's
        // own market — which a super admin does not have — so ask for it here.
        if (obIsCust && !ob.marketId) miss.push(obMkEmpty ? 'a market to exist \u2014 none are set up yet' : 'the market they trade in');
        if (!obIsCust) {
          if (!ob.email) miss.push('an email');
          if (obIsAdmin && ZD.passwordStrength(ob.password).missing.length) miss.push('a strong password');
          if (obIsCollector) {
            if (obMkEmpty) miss.push('a market to exist \u2014 none are set up yet');
            else if (!Object.keys(ob.mk || {}).some((m) => (ob.mk || {})[m])) miss.push('the market they work');
          }
        }
        const ready = miss.length === 0 && !ob.busy;
        return {
          obReady: ready, obNotReady: !ready,
          obNextLabel: ob.busy ? 'Saving\u2026' : 'Continue \u2192',
          obWaitText: ob.busy ? 'Saving\u2026'
            : 'Still needs ' + miss.slice(0, 2).join(' and ') + (miss.length > 2 ? ', and more below' : '') + '.'
        };
      })(),
      obMarketId: ob.marketId || '', obOnMarket: (e) => setOb({ marketId: e.target.value }),
      obMarketOptions: [{ v: '', label: obMkEmpty ? 'No markets set up yet' : 'Choose a market' }]
        .concat((s.api.markets || []).map((m) => ({ v: String(m.id), label: m.name }))),
      obCollectorId: ob.collectorId || '', obOnCollector: (e) => setOb({ collectorId: e.target.value }),
      obCollectorOptions: [{ v: '', label: 'No collector yet' }]
        .concat((s.api.collectors || []).map((c) => ({ v: String(c.id), label: c.name }))),
      // A card is one number: what the saver puts in each day, fixed for that card.
      obDaily, obOnDaily: (e) => setOb({ daily: e.target.value.replace(/\D/g, '') }),
      obDailyHint: 'The smallest is ' + ng(obMinDaily) + ' a day. Leave it blank to open the card later.',
      obDailyLow, obDailyLowNote: 'That is under the smallest daily amount of ' + ng(obMinDaily) + '.',
      obPkgSummary: obDailyNum >= obMinDaily ? ng(obDailyNum) + ' a day \u00b7 31 days' : 'No card yet',
      obDoneNote: obIsCust ? (obDailyNum >= obMinDaily ? 'Their card is open at ' + ng(obDailyNum) + ' a day. The collector can start marking it.' : 'They are signed up. Open a card for them whenever they are ready.') : 'A welcome email has been queued with their sign-in details.',
      obDoneCta: obIsCust ? 'Go to customers' : 'Go to staff', obDoneGo: go[obIsCust ? 'customers' : 'team'],
      obNext: () => {
        if (ob.busy) return;
        if (obIsCust && ob.step === 2) { obSubmitCustomer(); return; }
        if (!obIsCust && ob.step === 2) { obSubmitStaff(); return; }
        if (!obIsCust && ob.step === 3) { obActivateStaff(); return; }
        setOb({ step: Math.min(4, ob.step + 1) });
      },
      // busy is cleared going back and on reset: a request that never settles
      // must not be able to strand the wizard, since obNext bails while busy.
      obBack: () => setOb({ step: Math.max(1, ob.step - 1), error: '', busy: false }),
      obReset: () => this.setState({ ob: { step: 1, type: 'customer', pkg: 'none', mk: {} } }),
      // This used to flip a local flag keyed by NAME, paint the word "Verified" and stop —
      // reload and the request was pending again, which is how every request anyone ever sent
      // in came to be sitting here untouched. It opens the real thing now.
      vq: vqRaw.map(([ini, name, sub, why, id]) => {
        const c = custs.find((x) => x.id === id);
        return { ini, name, sub, why, done: false, todo: true, verify: c ? c.finish : null };
      }),
      vqLeft: String(vqRaw.length),
      // users: cards
      cardToastOn: !!(s.toast || s.cardToast), cardToast: s.toast || s.cardToast,
      cardCloseToast: () => this.setState({ cardToast: '', toast: '' }),
      cardChips, cardOptions, cardFilterValue: s.cardFilter, cardFilterPick, cardList: cardFiltered,
      cardHeld: ng(s.api.cardHeld || 0), cardCount: String(cards.length),
      cardRunning: String(cardCounts.active || 0),
      cardCommission: ng((s.api.commission || {}).amount || 0),
      completingSoon, hasCompleting: completingSoon.length > 0, noCompleting: completingSoon.length === 0,
      noCards: cards.length === 0,
      // the 31 boxes
      boxOpen: !!s.cardSel, boxLoading: !!s.cardSel && !boxReady, boxReady,
      boxCardNo: boxReady ? boxCard.card_no : '', boxHolder: boxReady ? (boxCard.holder || '') : '',
      boxDaily: boxReady ? ng(boxCard.daily_amount) : '',
      boxDays: boxReady ? boxCard.days_paid + ' of ' + boxCard.cycle_days : '',
      boxAvailable: boxReady ? ng(boxCard.available) : '',
      boxCommission: boxReady ? ng(boxCard.commission) : '',
      // What the office asks about a card: how much is on it, how far it has to go, and
      // whether anything is sitting there waiting on them.
      boxPaidIn: boxReady ? ng(boxCard.paid_in) : '',
      boxLeft: boxReady ? String(boxCard.days_left) : '',
      boxOpened: boxReady ? ZD.date(boxCard.opened_on) : '',
      boxLastPaid: boxReady ? (boxCard.last_paid ? ZD.date(boxCard.last_paid) : 'Nothing yet') : '',
      boxStatus: boxReady ? boxCard.status : '',
      boxWaitingCount: String(boxWaiting),
      boxHasWaiting: boxWaiting > 0,
      boxWaitingNote: boxWaiting === 1 ? '1 collection is waiting on you' : boxWaiting + ' collections are waiting on you',
      boxes, boxPostings, boxNoPostings: boxReady && boxPostings.length === 0,
      closeBoxes: () => this.closeCard(),
      // Only when the click is on the surround itself, never on something inside the card.
      closeIfOutside: (e) => { if (e.target === e.currentTarget) this.closeCard(); },
      // opening a card
      ncOpen: nc.open, ncAmount, ncOk, ncNotOk: !ncOk,
      openNewCard: () => this.setState({ newCard: { open: true, customerId: null, q: '', listOpen: false, amount: '' } }),
      closeNewCard: () => this.setState({ newCard: { ...nc, open: false } }),
      ncQ: nc.q || '', ncListOpen: !!nc.listOpen,
      // Typing again drops the saver picked before, so a card never opens for a name no longer shown.
      ncOnQ: (e) => this.setState({ newCard: { ...nc, customerId: null, q: e.target.value, listOpen: true } }),
      ncOpenList: () => this.setState({ newCard: { ...nc, listOpen: true } }),
      ncNeedsPick: !ncSaver && (!!ncQ || ncNum > 0),
      ncMatches: ncMatches.map((c) => ({ ini: c.ini, name: c.name, sub: c.code + ' \u00b7 ' + c.market, held: c.plan,
        pick: () => this.setState({ newCard: { ...nc, customerId: c.id, q: c.name, listOpen: false } }) })),
      ncNoMatch: ncMatches.length === 0,
      ncSaverName: ncSaver ? ncSaver.name : '', ncHasSaver: !!ncSaver,
      ncMin: ng(minDaily), ncLow: ncNum > 0 && ncNum < minDaily,
      ncOnAmount: (e) => this.setState({ newCard: { ...nc, amount: e.target.value.replace(/\D/g, '') } }),
      ncSummary: ncOk ? ng(ncNum) + ' a day \u00b7 31 days \u00b7 collects ' + ng(ncNum * 30) : '',
      ncSave: () => {
        if (!ncOk) return;
        this.setState({ newCard: { ...nc, open: false } });
        this.act('newcard', () => ZD.post('/api/cards', { customer_id: ncSaver.id, daily_amount: ncNum }),
          'Card opened for ' + ncSaver.name + ' at ' + ng(ncNum) + ' a day.');
      },
      // ---- History: one section a day, newest first
      hsQ: s.hs.q, hsOnQ: (e) => this.askHistory({ q: e.target.value }, 350),
      hsDay: s.hs.day, hsOnDay: (e) => this.askHistory({ day: e.target.value }),
      hsWho: s.hs.who, hsOnWho: (e) => this.askHistory({ who: e.target.value }),
      hsPeople: [{ v: '', label: 'Everyone' }].concat(((s.hsData && s.hsData.people) || []).map((p) => ({ v: String(p.id), label: p.name }))),
      hsKinds: ['', ...((s.hsData && s.hsData.kinds) || [])].map((k) => ({ label: k || 'All', on: s.hs.kind === k,
        pressed: s.hs.kind === k ? 'true' : 'false', pick: () => this.askHistory({ kind: k }) })),
      hsFiltered: !!(s.hs.q || s.hs.day || s.hs.who || s.hs.kind),
      hsClear: () => this.askHistory({ q: '', day: '', who: '', kind: '' }),
      hsDays: (() => {
        const days = [];
        ((s.hsData && s.hsData.entries) || []).forEach((e) => {
          const date = e.at.slice(0, 10);
          if (!days.length || days[days.length - 1].date !== date) days.push({ date, rows: [] });
          const h = +e.at.slice(11, 13);
          days[days.length - 1].rows.push({ id: e.id, kind: e.kind, what: e.what, who: e.who, note: e.note || '',
            time: ((h % 12) || 12) + ':' + e.at.slice(14, 16) + (h < 12 ? 'am' : 'pm'),
            amount: e.amount ? ng(e.amount) : '', cls: 'zd-hist-kind zd-hist-' + e.kind.toLowerCase() });
        });
        const back = new Date(ZD.today() + 'T12:00:00'); back.setDate(back.getDate() - 1);
        const before = back.getFullYear() + '-' + String(back.getMonth() + 1).padStart(2, '0') + '-' + String(back.getDate()).padStart(2, '0');
        return days.map((d, i) => {
          const near = d.date === ZD.today() ? 'Today' : d.date === before ? 'Yesterday' : '';
          // A day still being read has no honest count yet.
          const partial = s.hsData.split && i === days.length - 1;
          const n = d.rows.length + (d.rows.length === 1 ? ' activity' : ' activities');
          return { ...d, note: [near, partial ? '' : n].filter(Boolean).join(' \u00b7 '),
            label: new Date(d.date + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) };
        });
      })(),
      hsFirst: !s.hsData && !s.hsError, hsBusy: !!s.hsBusy,
      hsEmpty: !!s.hsData && !s.hsBusy && !s.hsError && s.hsData.entries.length === 0,
      hsEmptyNote: s.hsData && s.hsData.next ? 'Nothing found yet. There is older history still to look through.' : 'Nothing matches that.',
      hsCanOlder: !!(s.hsData && s.hsData.next) && !s.hsError, hsOlder: () => this.loadHistory(true),
      hsOlderLabel: s.hsBusy ? 'Loading\u2026' : 'Show older days',
      hsEnd: !!s.hsData && !s.hsData.next && !s.hsBusy && !s.hsError && s.hsData.entries.length > 0,
      hsFailed: !!s.hsError, hsError: 'Could not load the history. ' + s.hsError, hsRetry: () => this.loadHistory(),
      // ---- Finance: the period filter, the strip, and the overview ----------------------
      finPeriods: [
        ['this_week', 'This week'], ['last_week', 'Last week'], ['this_month', 'This month'],
        ['last_month', 'Last month'], ['last_3_months', 'Last 3 months'],
        ['this_year', 'This year'], ['last_year', 'Last year'], ['custom', 'Pick the dates\u2026'],
      ].map(([v2, label]) => ({ v: v2, label })),
      finPeriod: s.fin.period,
      finPickPeriod: (e) => this.setState({ fin: { ...s.fin, period: e.target.value } }),
      finCustom: s.fin.period === 'custom',
      finFrom: s.fin.from, finTo: s.fin.to,
      finOnFrom: (e) => this.setState({ fin: { ...s.fin, from: e.target.value } }),
      finOnTo: (e) => this.setState({ fin: { ...s.fin, to: e.target.value } }),
      finRange: fin.ready ? `${ZD.date(fin.range.from)} \u2013 ${ZD.date(fin.range.to)}` : '',
      finCount: fin.ready ? `${fin.d.entries.toLocaleString('en-NG')} ${fin.d.entries === 1 ? 'entry' : 'entries'}` : '',
      finBusy: s.finBusy, finReady: fin.ready, finError: s.finError,
      finRetry: () => this.loadFinance(),

      // The strip that has to move when money does. One set of figures, read by every screen
      // in the section, so paying a salary cannot leave the cash where it was.
      finStrip: [
        { k: 'Office cash', v: fmoney(fin.d.officeCash), s: 'safe and bank', neg: fin.d.officeCash < 0 },
        { k: 'Collector float', v: fmoney(fin.d.collectorFloat), s: 'rounds not yet handed in', neg: false },
        { k: 'Spent this period', v: fin.ready ? '\u2212' + ng(fin.d.spent) : '\u2014', s: 'what has gone out', neg: fin.ready && fin.d.spent > 0 },
        { k: 'Profit this period', v: fmoney(fin.d.profit), s: fin.ready ? ng(fin.d.earned) + ' earned, less what was spent' : '', neg: fin.d.profit < 0 },
      ],

      finBands: !fin.ready ? [] : [
        { title: 'What the co-op earned', note: 'Against the same length of time before it.', figs: [
          { k: 'Day kept on cards', v: ng(fin.d.byKind.commission ? fin.d.byKind.commission.amount : 0),
            s: (fin.d.byKind.commission ? fin.d.byKind.commission.count : 0) + ' cards completed', dir: 'flat' },
          { k: 'Interest charged on loans', v: ng(fin.d.byKind.interest ? fin.d.byKind.interest.amount : 0),
            s: (fin.d.byKind.interest ? fin.d.byKind.interest.count : 0) + ' loans given out', dir: 'flat' },
          { k: 'Spent', v: '\u2212' + ng(fin.d.spent), ...against(fin.d.spent, fin.d.before.spent), neg: true },
          { k: 'Profit', v: ng(fin.d.profit), ...against(fin.d.profit, fin.d.before.profit), lead: true, neg: fin.d.profit < 0 },
        ] },
        { title: 'Where the money is', note: 'As things stand now, not just for this period.', figs: [
          { k: 'Held for savers', v: ng(fin.d.heldForSavers), s: 'on running cards \u2014 never the co-op\u2019s', dir: 'flat' },
          { k: 'Loans still owed to us', v: ng(fin.d.loansOutstanding), s: 'principal and interest together', dir: 'flat' },
          { k: 'Collector float', v: ng(fin.d.collectorFloat), s: 'in pockets, not yet handed in', dir: 'flat' },
          { k: 'Office cash', v: ng(fin.d.officeCash), s: 'safe and bank', dir: 'flat', neg: fin.d.officeCash < 0 },
          // Money that is nowhere: counted short and not yet brought back. It is owed, not lost,
          // which is why it has a line of its own rather than disappearing into profit.
          { k: 'Owed by collectors', v: ng(fin.d.owedByCollectors ? fin.d.owedByCollectors.amount : 0),
            s: !fin.d.owedByCollectors || fin.d.owedByCollectors.count === 0
              ? 'every round settled'
              : fin.d.owedByCollectors.count + (fin.d.owedByCollectors.count === 1 ? ' round short' : ' rounds short')
                + ', oldest ' + fin.d.owedByCollectors.oldestDays + ' days',
            dir: 'flat', neg: !!fin.d.owedByCollectors && fin.d.owedByCollectors.amount > 0 },
        ] },
        { title: 'What actually moved', note: 'Only money that changed hands. The day kept and a hand-in move none.', figs: [
          { k: 'Cash in', v: ng(fin.d.cashIn), ...against(fin.d.cashIn, fin.d.before.cashIn) },
          { k: 'Cash out', v: ng(fin.d.cashOut), ...against(fin.d.cashOut, fin.d.before.cashOut) },
          { k: 'Net', v: ng(fin.d.net), ...against(fin.d.net, fin.d.before.net), lead: true, neg: fin.d.net < 0 },
        ] },
        { title: 'Loans past their date', note: 'From the term on each loan — nothing else in the console shows this.', figs:
          fin.d.loanAging.map((b) => ({ k: b.label, v: ng(b.amount),
            s: b.count + (b.count === 1 ? ' loan' : ' loans'), dir: 'flat',
            neg: (b.key === 'due_60' || b.key === 'due_over') && b.amount > 0 })) },
        { title: 'Money nobody has come back for', note: 'No rule changes here — the figures just stop being invisible.', figs: [
          { k: 'Dormant savings', v: ng(fin.d.dormant.amount),
            s: fin.d.dormant.count + (fin.d.dormant.count === 1 ? ' card' : ' cards')
              + (fin.d.dormant.count ? ' · untouched 90+ days' : ''), dir: 'flat' },
          { k: 'SMS, if it were sent', v: ng(fin.d.sms.estimate),
            s: fin.d.sms.units.toLocaleString('en-NG') + ' units × ' + ng(fin.d.sms.unitCost) + ' — an estimate, no provider wired', dir: 'flat' },
        ] },
        ...(fin.d.byMarket.length ? [{ title: 'Which markets pay their way', note: 'What was earned there, less what it cost to run.', figs:
          fin.d.byMarket.map((m) => ({ k: m.market, v: ng(m.profit),
            s: ng(m.earned) + ' earned − ' + ng(m.spent) + ' cost', dir: 'flat', neg: m.profit < 0 })) }] : []),
      ],

      finKinds: !fin.ready ? [] : Object.entries(fin.d.byKind)
        .map(([k, row]) => ({ k, label: FIN_LABELS[k] || k, count: String(row.count), amount: ng(row.amount) }))
        .sort((a, b) => Number(b.count) - Number(a.count)),
      finHasKinds: fin.ready && Object.keys(fin.d.byKind).length > 0,
      finNote: FIN_NOTE,

      // ---- what the co-op spends --------------------------------------------------------
      ...(() => {
        const sp = fin.spend;
        const form = s.spendForm;
        const rows = (sp ? sp.expenses : []).filter((e) => s.spendCat === 'all' || e.category === s.spendCat);
        const amount = Number(String(form.amount).replace(/\D/g, '')) || 0;
        const counts = {};
        (sp ? sp.expenses : []).forEach((e) => { if (!e.voided) counts[e.category] = (counts[e.category] || 0) + 1; });
        const most = sp && sp.by_category.length ? sp.by_category[0].amount : 0;
        const set = (patch) => this.setState({ spendForm: { ...form, ...patch } });
        return {
          spendReady: !!sp,
          spendRows: rows.map((e) => ({
            when: ZD.date(e.spent_at),
            ref: e.reference,
            // A voided row says so in the category slot, the way the ledger reads "Declined"
            // rather than still naming what the posting was for — the thing that matters
            // once it is voided is that it no longer counts.
            cat: e.voided ? 'Voided' : e.category_name,
            payee: e.voided ? e.note || e.payee || '\u2014' : (e.payee || '\u2014'),
            // Whichever of the two was given; both are optional and both feed the per-market figures.
            tag: e.voided ? '\u2014' : (e.staff || e.market || '\u2014'),
            amount: e.voided ? '\u2014' : ng(e.amount),
            method: e.voided ? '\u2014' : (e.method === 'transfer' ? 'Transfer' : 'Cash'),
            voided: e.voided,
            ...(() => { const [b, f] = pill(e.voided ? 'dormant' : 'approved'); return { sBg: b, sFg: f }; })(),
            ...rowMenu('ex' + e.id, e.reference, e.voided
              ? [['Already voided', {}, 'n', 'check', null]]
              : [['Void this expense', {}, 'r', 'x', () => this.voidExpense(e.id, e.reference)]]),
          })),
          spendCount: sp ? `${sp.count} ${sp.count === 1 ? 'expense' : 'expenses'} in this period` : '',
          spendTotal: sp ? ng(sp.total) : '',
          spendEmpty: !!sp && sp.expenses.length === 0,
          spendChips: [{ k: 'all', label: 'All', count: String((sp ? sp.expenses : []).length) }]
            .concat(Object.keys(counts).sort().map((k) => ({ k, label: SPEND_LABELS[k] || k, count: String(counts[k]) })))
            .map((c) => ({ ...c, on: s.spendCat === c.k, off: s.spendCat !== c.k,
              pick: () => this.setState({ spendCat: c.k }) })),
          spendBars: sp ? sp.by_category.map((c) => ({ label: c.label, amount: ng(c.amount),
            width: (most ? Math.max(3, Math.round((c.amount / most) * 100)) : 0) + '%' })) : [],
          spendToast: s.spendToast,

          // the form
          spCats: SPEND_CATS.map(([k, label]) => ({ v: k, label })),
          spCat: form.category, spOnCat: (e) => set({ category: e.target.value }),
          spAmount: form.amount, spOnAmount: (e) => set({ amount: e.target.value.replace(/\D/g, '') }),
          spAmountNote: amount > 0 ? ng(amount) : 'Whole naira',
          spDate: form.spentAt || ZD.today(), spOnDate: (e) => set({ spentAt: e.target.value }),
          spMethod: form.method, spOnMethod: (e) => set({ method: e.target.value }),
          spMethods: [{ v: 'cash', label: 'Cash' }, { v: 'transfer', label: 'Transfer' }],
          spPayee: form.payee, spOnPayee: (e) => set({ payee: e.target.value }),
          spNote: form.note, spOnNote: (e) => set({ note: e.target.value }),
          spMarket: form.marketId, spOnMarket: (e) => set({ marketId: e.target.value }),
          spMarkets: [{ v: '', label: '\u2014 none \u2014' }].concat((s.api.markets || []).map((m) => ({ v: String(m.id), label: m.name }))),
          spStaff: form.staffId, spOnStaff: (e) => set({ staffId: e.target.value }),
          spStaffList: [{ v: '', label: '\u2014 none \u2014' }].concat(staffAll.map((x) => ({ v: String(x.id), label: x.name }))),
          spCanSave: amount > 0 && !s.busy,
          spSaving: s.busy === 'spend',
          spSave: () => this.recordExpense(),
        };
      })(),

      // ---- the payroll: who is paid what, and who has been paid this month --------------
      ...(() => {
        const pr = s.payroll;
        const ready = !!pr;
        const rows = ready ? pr.rows : [];
        const due = rows.filter((r) => !r.paid);
        const dueTotal = due.reduce((a, r) => a + r.monthly_salary, 0);
        const monthLabel = (m) => new Date(m + '-02').toLocaleDateString('en-NG', { month: 'long', year: 'numeric' });
        // The last 6 months, newest first, so the office can look back at what was paid.
        const months = Array.from({ length: 6 }, (_, i) => {
          const d = new Date(s.payMonth + '-02'); d.setMonth(d.getMonth() - i);
          const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
          return { v: key, label: monthLabel(key) };
        });
        if (!months.find((m) => m.v === s.payMonth)) months.unshift({ v: s.payMonth, label: monthLabel(s.payMonth) });
        const add = s.addStaff;
        const addAmount = Number(String(add.amount).replace(/\D/g, '')) || 0;
        return {
          payReady: ready,
          payBusyLoad: s.payBusy,
          payMonthValue: s.payMonth,
          payMonthLabel: monthLabel(s.payMonth),
          payMonths: months,
          payOnMonth: (e) => this.setState({ payMonth: e.target.value }),
          payToast: s.payToast,
          payRows: rows.map((r) => ({
            name: r.name,
            role: roleLabel[r.role] || r.role,
            market: r.market || '\u2014',
            monthly: ng(r.monthly_salary),
            paid: r.paid,
            paidLabel: r.paid ? ('Paid ' + ZD.date(r.paid_at)) : 'Not yet paid',
            amountPaid: r.paid ? ng(r.amount_paid) : '\u2014',
            ref: r.paid ? r.reference : '\u2014',
            payLabel: 'Pay ' + ng(r.monthly_salary),
            busy: s.busy === 'pay' + r.id,
            canPay: !r.paid && !s.busy,
            pay: () => this.paySalary(r.id),
            ...(() => { const [b, f] = pill(r.paid ? 'approved' : 'pending'); return { sBg: b, sFg: f }; })(),
          })),
          payCount: ready ? (rows.length + ' staff on the payroll') : '',
          payGrandTotal: ready ? ng(rows.reduce((a, r) => a + r.monthly_salary, 0)) : '',
          payState: ready ? ((rows.length - due.length) + ' paid \u00b7 ' + due.length + ' waiting') : '',
          payPaidTotal: ready ? ng(rows.reduce((a, r) => a + (r.paid ? r.amount_paid : 0), 0)) : '',
          payAllLabel: due.length === 0 ? 'Everyone is paid for ' + monthLabel(s.payMonth)
            : 'Pay everyone not yet paid \u00b7 ' + ng(dueTotal),
          payAllDisabled: !ready || due.length === 0 || !!s.busy,
          payAllBusy: s.busy === 'payall',
          payAll: () => this.payAllDue(),
          payEmpty: ready && rows.length === 0,

          // put someone on the payroll
          benchEmpty: ready && pr.offPayroll.length === 0,
          benchList: ready ? [{ v: '', label: '\u2014 pick someone \u2014' }].concat(
            pr.offPayroll.map((p) => ({ v: String(p.id), label: p.name + ' \u00b7 ' + (roleLabel[p.role] || p.role) }))) : [],
          addStaffId: add.staffId, addOnStaffId: (e) => this.setState({ addStaff: { ...add, staffId: e.target.value } }),
          addAmount: add.amount, addOnAmount: (e) => this.setState({ addStaff: { ...add, amount: e.target.value.replace(/\D/g, '') } }),
          addCanSave: ready && pr.offPayroll.length > 0 && !!add.staffId && addAmount > 0 && !s.busy,
          addSaving: s.busy === 'addstaff',
          addSave: () => this.addToPayroll(),
        };
      })(),

      // ---- the cash book: one row a day, each opening where the last one closed ---------
      ...(() => {
        const cb = s.cashBook;
        const days = cb ? cb.days : [];
        return {
          cashBookReady: !!cb,
          cashBookBusy: s.cashBookBusy,
          cashBookEmpty: !!cb && days.length === 0,
          cashBookRows: days.map((d) => ({
            day: ZD.date(d.day),
            opening: ng(d.opening),
            in: ng(d.in),
            out: ng(d.out),
            closing: ng(d.closing),
            entries: String(d.entries),
          })),
          cashBookIn: cb ? ng(days.reduce((a, d) => a + d.in, 0)) : '',
          cashBookOut: cb ? ng(days.reduce((a, d) => a + d.out, 0)) : '',
          cashBookClosing: cb ? ng(cb.closing) : '',
          cashBookNote: 'Each day opens where the one before it closed. The last row is the figure to check against what is actually in the safe right now.',
        };
      })(),

      // ---- reconciliation: what a collector marked beside what they handed in -----------
      ...(() => {
        const rc = s.recon;
        const rounds = rc ? rc.rounds : [];
        // Three statuses, and a shortfall is not one of them — it is the outstanding figure.
        const STATUS_LABEL = { approved: 'Approved', disputed: 'Disputed', pending: 'Not counted yet', not_handed_in: 'Not handed in' };
        const STATUS_TONE = { approved: 'approved', disputed: 'declined', pending: 'pending', not_handed_in: 'pending' };
        const short = rounds.filter((r) => (r.outstanding ?? 0) > 0 || r.status === 'not_handed_in');
        return {
          reconReady: !!rc,
          reconBusy: s.reconBusy,
          reconEmpty: !!rc && rounds.length === 0,
          reconRows: rounds.map((r) => {
            const [b, f] = pill(STATUS_TONE[r.status] || 'dormant');
            return {
              collector: r.collector || '—',
              market: r.market || '—',
              day: ZD.date(r.day),
              collected: ng(r.collected),
              // A dash, not a zero: nobody has counted it, so there is no figure to show.
              counted: r.counted === null ? '—' : ng(r.counted),
              difference: r.difference === null ? '—' : (r.difference === 0 ? '—' : ng(r.difference)),
              outstanding: r.outstanding === null ? '—' : (r.outstanding === 0 ? '—' : ng(r.outstanding)),
              paidBack: r.paidBack > 0 ? ng(r.paidBack) : '',
              short: (r.difference ?? 0) < 0,
              status: STATUS_LABEL[r.status] || r.status,
              sBg: b, sFg: f,
            };
          }),
          reconCount: rc ? (rounds.length + (rounds.length === 1 ? ' round' : ' rounds') + ' in this period') : '',
          reconCollected: rc ? ng(rounds.reduce((a, r) => a + r.collected, 0)) : '',
          reconHanded: rc ? ng(rounds.reduce((a, r) => a + (r.counted || 0), 0)) : '',
          reconShortTotal: rc ? ng(short.reduce((a, r) => a + (r.outstanding ?? 0), 0)) : '',
          reconShortCount: short.length,
          reconHasShort: short.length > 0,
          reconNote: 'What a collector marked, beside what the office actually counted. A round nobody has counted shows no difference at all — the question to ask the same day is an outstanding figure, not an arithmetic one.',
        };
      })(),

      // ---- the stream: every money event in the period, newest first ---------------------
      ...(() => {
        const st = s.stream;
        const all = st ? st.entries : [];
        // Filtering is in the browser: the page is already here, and a round trip to narrow
        // a hundred rows would be slower than the eye.
        const rows = all.filter((e) => (s.streamKind === 'all' || e.kind === s.streamKind)
          && (s.streamWho === 'all' || String(e.staffId) === s.streamWho));
        const counts = {};
        all.forEach((e) => { counts[e.kind] = (counts[e.kind] || 0) + 1; });
        const whoNames = {};
        all.forEach((e) => { if (e.staffId !== null && e.staff) whoNames[e.staffId] = e.staff; });
        return {
          streamReady: !!st,
          streamBusy: s.streamBusy,
          streamRows: rows.map((e) => ({
            when: ZD.date(e.at) + ', ' + e.at.slice(11, 16),
            ref: e.reference || '\u2014',
            kind: FIN_LABELS[e.kind] || e.kind,
            who: e.party || '\u2014',
            staff: e.staff || '\u2014',
            // Only cash moves the balance. The day kept and a hand-in show a dash on purpose:
            // counting either as money in would count the same naira twice.
            inAmt: e.cash > 0 ? ng(e.cash) : '\u2014',
            outAmt: e.cash < 0 ? ng(-e.cash) : '\u2014',
            isIn: e.cash > 0, isOut: e.cash < 0,
            balance: ng(e.balance),
            status: e.status,
            ...(() => { const [b, f] = pill(STREAM_PILL[e.kind] || 'dormant'); return { sBg: b, sFg: f }; })(),
          })),
          streamChips: [['all', 'All', all.length]].concat(
            Object.keys(counts).sort((a, b) => counts[b] - counts[a])
              .map((k) => [k, FIN_LABELS[k] || k, counts[k]]))
            .map(([k, label, n]) => ({ k, label, count: String(n),
              on: s.streamKind === k, off: s.streamKind !== k,
              pick: () => this.setState({ streamKind: k }) })),
          streamWho: s.streamWho,
          streamWhoList: [{ v: 'all', label: 'Everyone' }].concat(
            Object.keys(whoNames).sort((a, b) => whoNames[a].localeCompare(whoNames[b]))
              .map((id) => ({ v: id, label: whoNames[id] }))),
          streamPickWho: (e) => this.setState({ streamWho: e.target.value }),
          streamShowing: st ? (rows.length === all.length
            ? `${all.length} of ${st.total.toLocaleString('en-NG')} entries`
            : `${rows.length} of ${all.length} on this page \u00b7 ${st.total.toLocaleString('en-NG')} in the period`) : '',
          streamIn: st ? ng(st.totals.cashIn) : '',
          streamOut: st ? ng(st.totals.cashOut) : '',
          streamNet: st ? ng(st.totals.net) : '',
          streamPage: st ? `Page ${st.page} of ${st.pages}` : '',
          streamBack: st && st.page > 1 ? () => this.loadStream(st.page - 1) : null,
          streamNext: st && st.page < st.pages ? () => this.loadStream(st.page + 1) : null,
          streamHasBack: !!(st && st.page > 1),
          streamHasNext: !!(st && st.page < st.pages),
          streamEmpty: !!st && all.length === 0,
          // A plain link, not a fetch: the session cookie goes with it and a GET needs no
          // CSRF token, so the browser downloads the file itself.
          streamCsv: '/api/finance/export?' + new URLSearchParams(this.finQuery()).toString(),
          streamNote: FIN_NOTE,
        };
      })(),

      go, bg, fg, fw, cur, v, sh,
      hub: hubs[sec] || [], hubIntro: intros[sec] ? { title: intros[sec][0], sub: intros[sec][1] } : { title: '', sub: '' },
      signOut: () => ZD.logout(),
      // Drawer visibility only — the structural classes stay static in the markup and the
      // 900px media block neutralises both of these, so layout never depends on state.
      ...navSubs,
      navOpen: s.navOpen, navCls: 'zd-he4e9c03 zd-adm-side' + (s.navOpen ? ' zd-adm-side-open' : ''),
      navLabel: s.navOpen ? 'Close menu' : 'Open menu',
      toggleNav: () => this.toggleNav(), closeNav: () => this.closeNav(),
      // There used to be a "View as" segmented control here that flipped `this.state.role` and
      // nothing else — the server never saw it, so it previewed panels rather than showing
      // anyone's app. Viewing for real is on the staff record: see `viewApp`.
      canSwitchRole: false,
      hasApiError: !!s.apiError, apiError: s.apiError,
      greeting: (new Date().getHours() < 12 ? 'Good morning, ' : new Date().getHours() < 17 ? 'Good afternoon, ' : 'Good evening, ')
        + ((s.api.me || {}).name || 'Admin'),
      heldTotal: ng(dashTotals.held), heldAsAt: 'As at ' + ZD.date(ZD.today()),
      todayTotal: ng(dashTotals.collected_today),
      todayCount: String(lAll.filter((r) => r.date === ZD.date(ZD.today())).length),
      activeCustomers: String(s.api.custCounts.active || 0),
      customersNote: (s.api.custCounts.pending || 0) + ' waiting to be verified',
      // What the co-op has earned this month — one day for each card finished or collected.
      commissionMonth: ng(dashTotals.commission_month || 0),
      commissionNote: (s.api.commission || {}).cards
        ? (s.api.commission.cards === 1 ? '1 card in all' : s.api.commission.cards + ' cards in all')
        : 'no cards charged yet',
      owedToSavers: ng(s.api.owedToSavers || 0),
      // ---- the books. Grouped by whose money it is, because that is the distinction that
      // matters and the one a tile grid usually blurs.
      ...(() => {
        const b = (dash && dash.books) || null;
        const L = b ? b.lending : null;
        const money = (n) => ng(n || 0);
        const group = (title, note, rows) => ({ title, note, rows: rows.map(([l, v, sub]) => ({ l, v, sub: sub || '' })) });
        return {
          hasBooks: !!b,
          bookGroups: !b ? [] : [
            group('What the co-op has earned', 'The day kept on each card. This is the whole of the income from savings.', [
              ['Kept this month', money(b.kept_month.amount), b.kept_month.cards + (b.kept_month.cards === 1 ? ' card' : ' cards')],
              ['Kept all time', money(b.kept_all.amount), b.kept_all.cards + (b.kept_all.cards === 1 ? ' card' : ' cards')],
              ['Interest charged on loans', money(L.charged), 'over ' + L.lent_count + (L.lent_count === 1 ? ' loan' : ' loans')],
            ]),
            group('Money the co-op is holding', 'Savers\u2019 money, not the co-op\u2019s.', [
              ['Held for savers', money(b.held_for_savers), 'across every running card'],
              ['Waiting to go out', money(b.owed_to_savers), 'approved, not yet paid'],
              ['Cards waiting to collect', String(b.waiting_to_collect), 'finished, saver not yet paid'],
            ]),
            group('Lending', 'What went out, and what has come back.', [
              ['Lent out', money(L.lent), L.lent_count + (L.lent_count === 1 ? ' loan' : ' loans')],
              ['Come back so far', money(L.repaid_back), L.repaid_count + ' fully repaid'],
              ['Still owed', money(L.outstanding), L.active_count + ' running' + (L.defaulted_count ? ' \u00b7 ' + L.defaulted_count + ' defaulted' : '')],
            ]),
            group('This month', 'Money in and money out, so far.', [
              ['Collected', money(b.collected_month), 'from savers'],
              ['Paid out', money(b.paid_out_month), 'to savers'],
              ['Net', money(b.collected_month - b.paid_out_month), 'in, less out'],
            ]),
          ],
          booksNote: 'No profit figure: nothing here records an expense, so one would only be income under another name.',
        };
      })(),
      // A leaf section is its own view, so "Cards / Cards" would just repeat itself.
      crumb: sec === 'dashboard'
        ? new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        : view === sec ? secs[sec].title : secs[sec].title + ' / ' + titles[view],
      isSuper, roleLabel: isSuper ? 'Super Admin' : 'Admin',
      roles: [['super', 'Super Admin'], ['admin', 'Admin']].map(([k, label]) => ({ label, on: s.role === k, off: s.role !== k, pick: () => this.setState({ role: k }) })),
      viewTitle: secs[sec].title,
      other: others[view] ? { title: titles[view], group: others[view][0], desc: others[view][1] } : { title: '', group: '', desc: '' },
      chartTabs: [['days', 'Days'], ['month', 'Month'], ['year', 'Year']].map(([k, label]) => ({ label, on: s.chart === k, off: s.chart !== k, pick: () => this.setState({ chart: k }) })),
      homeMk, linePath, areaPath, chartBig: ch.big, chartIn: ch.inn, chartOut: ch.out, chartLabels: ch.labels.map((t) => ({ t })), chartAria: 'Collections trend, ' + ch.big,
      saveTabs: [['all', 'All'], ['approved', 'Approved'], ['pending', 'Pending']].map(([k, label]) => ({ label, on: s.saveTab === k, off: s.saveTab !== k, pick: () => this.setState({ saveTab: k }) })),
      collectors, recent,
      remits: (s.api.remittances || []).slice(0, 4).map((r) => ({ name: r.collector, date: ZD.date(r.round_date), amt: ng(r.handed_in) })),
      alerts: [['New device sign-in', 'Collector NiceZ Brad · 2h ago'], ['New device sign-in', 'Admin account · yesterday'], ['3 failed sign-in attempts', 'Agent BG-COL-0107 · yesterday']].map(([title, sub]) => ({ title, sub })),
      custTabs: ctabs.map(([k, label]) => ({ label, count: String(k === 'all' ? custs.length : k === 'loose' ? looseC.length : custs.filter((c) => c.key === k).length), on: s.custTab === k, off: s.custTab !== k, pick: () => this.setState({ custTab: k, sel: null }) })),
      customers: shownC.map((c) => ({ ...c, rowBg: s.sel === c.i ? '#FAF7EE' : 'transparent', open: () => this.setState({ sel: c.i }),
        ...rowMenu('cust' + c.id, c.name, [
          c.isPending ? ['Approve', {}, 'g', 'check', c.verify] : null,
          c.isPending ? ['Decline', {}, 'r', 'x', c.decline] : null,
          c.key === 'active' ? ['Suspend', {}, 'n', 'flag', c.pause] : null,
          c.key === 'dormant' ? ['Reactivate', {}, 'g', 'undo', c.activate] : null,
        ]) })),
      hasSel: !!sel, sel: sel || { ini: '', name: '', id: '', market: '', bal: '', daily: '', plan: '', day: '', pct: '0%', phone: '', col: '', joined: '', status: '', sBg: '', sFg: '', pays: [] },
      closeSel: () => this.setState({ sel: null }),
      // "See full details" — BVN/NIN/KYC + photo, loaded on demand and editable by the office.
      ...((() => {
        const cd = s.custDetails; const kyc = (cd || {}).kyc || {};
        const draft = s.custDraft || {};
        return {
          custOpenDetails: () => { if (sel) this.openCustDetails(sel.id); },
          custCloseDetails: () => this.setState({ custDetailsOpen: false, custDetails: null, custEditing: false }),
          custDetailsOpen: !!s.custDetailsOpen, custDetailsLoading: s.custDetailsOpen && !cd,
          custViewing: !!cd && !s.custEditing, custEditing: !!cd && s.custEditing,
          custHasPhoto: !!kyc.photo_path, custPhotoUrl: kyc.photo_path || '',
          custEmailView: (cd || {}).email || 'Not on file', custBvnView: kyc.bvn || 'Not on file', custNinView: kyc.nin || 'Not on file',
          custOriginView: kyc.state_of_origin || 'Not on file', custLgaView: kyc.lga_of_origin || 'Not on file',
          custResidenceView: kyc.state_of_residence || 'Not on file', custAddressView: kyc.home_address || 'Not on file',
          custNicknameView: (cd || {}).nickname || 'Not on file',
          custStartEdit: () => this.setState({ custEditing: true, custError: '', custDraft: {
            email: (cd || {}).email || '', nickname: (cd || {}).nickname || '', bvn: kyc.bvn || '', nin: kyc.nin || '', origin: kyc.state_of_origin || '',
            lga: kyc.lga_of_origin || '', residence: kyc.state_of_residence || '', address: kyc.home_address || '', photo: null,
          } }),
          custCancelEdit: () => this.setState({ custEditing: false, custError: '' }),
          custDraftEmail: draft.email || '', custOnEmail: (e) => this.setState({ custDraft: { ...draft, email: e.target.value } }),
          custDraftNickname: draft.nickname || '', custOnNickname: (e) => this.setState({ custDraft: { ...draft, nickname: e.target.value } }),
          custDraftBvn: draft.bvn || '', custOnBvn: (e) => this.setState({ custDraft: { ...draft, bvn: e.target.value.replace(/\D/g, '').slice(0, 11) } }),
          custDraftNin: draft.nin || '', custOnNin: (e) => this.setState({ custDraft: { ...draft, nin: e.target.value.replace(/\D/g, '').slice(0, 11) } }),
          custDraftOrigin: draft.origin || '', custOnOrigin: (e) => this.setState({ custDraft: { ...draft, origin: e.target.value } }),
          custDraftLga: draft.lga || '', custOnLga: (e) => this.setState({ custDraft: { ...draft, lga: e.target.value } }),
          custDraftResidence: draft.residence || '', custOnResidence: (e) => this.setState({ custDraft: { ...draft, residence: e.target.value } }),
          custDraftAddress: draft.address || '', custOnAddress: (e) => this.setState({ custDraft: { ...draft, address: e.target.value } }),
          custOnPhoto: (e) => this.setState({ custDraft: { ...draft, photo: (e.target.files && e.target.files[0]) || null } }),
          custHasError: !!s.custError, custError: s.custError || '',
          custSaveLabel: s.custBusy ? 'Saving…' : 'Save',
          custSave: () => { if (sel) this.custSave(sel.id); },
        };
      })()),
      pendingCount: String(pend.length), pendingTotal: ng(pend.reduce((a, w) => a + w.raw, 0)), approvedTotal: ng(appr.reduce((a, w) => a + w.raw, 0)),
      wTabs: wtabs.map(([k, label, c]) => ({ label, count: String(c), on: s.wTab === k, off: s.wTab !== k, pick: () => this.setState({ wTab: k }) })),
      wList, wEmpty: wList.length === 0,
      // raising a request from the office
      wnOpen: !!WN.open,
      wnOpenModal: () => this.setState({ wNew: { open: true, q: '', cid: null, amount: '', method: 'Cash', bank: '', acct: '' } }),
      wnClose: () => this.setState({ wNew: { open: false } }),
      wnQ: WN.q || '', onWnQ: (e) => setWN({ q: e.target.value, cid: null }),
      wnMatches: wnMatches.map((c) => ({
        name: c.holder || '—', card: c.card_no, avail: ng(c.available),
        sel: wnCard && c.id === wnCard.id ? 'true' : 'false',
        bg: wnCard && c.id === wnCard.id ? '#FBF3D9' : '#FFFFFF',
        fw: wnCard && c.id === wnCard.id ? '700' : '500',
        pick: () => setWN({ cid: c.id, amount: '' }) })),
      wnNone: wnMatches.length === 0,
      wnPicked: !!wnCard, wnCardName: wnCard ? wnCard.card_no : '', wnHolder: wnCard ? (wnCard.holder || '—') : '',
      wnAvail: ng(wnAvail),
      wnAmount: WN.amount || '', onWnAmount: (e) => setWN({ amount: e.target.value.replace(/\D/g, '') }),
      wnAll: () => setWN({ amount: String(wnAvail) }),
      wnOver: wnAmt > wnAvail, wnOverNote: 'That card has ' + ng(wnAvail) + ' on it to take.',
      wnMethods: ['Cash', 'Transfer'].map((m) => ({ label: m,
        bg: (WN.method || 'Cash') === m ? '#FFFFFF' : 'transparent',
        fg: (WN.method || 'Cash') === m ? '#9A7410' : '#475569',
        sh: (WN.method || 'Cash') === m ? '0 1px 3px rgba(13,13,13,0.12)' : 'none',
        pressed: (WN.method || 'Cash') === m ? 'true' : 'false',
        pick: () => setWN({ method: m }) })),
      wnTransfer, wnBank: WN.bank || '', onWnBank: (e) => setWN({ bank: e.target.value }),
      wnAcctNo: WN.acct || '', onWnAcctNo: (e) => setWN({ acct: e.target.value.replace(/\D/g, '').slice(0, 10) }),
      wnSummary: wnCard
        ? (wnAmt >= 1 ? ng(wnAmt) + ' off ' + wnCard.card_no + (wnAmt === wnAvail ? ' — closes the card' : ' — the card keeps running') : 'Say how much ' + (wnCard.holder || 'the saver') + ' wants.')
        : 'Pick the card the money comes off.',
      wnOk, wnNotOk: !wnOk,
      wnSubmit: () => {
        if (!wnOk) return;
        this.setState({ wNew: { open: false } });
        this.act('wnew', () => ZD.post('/api/withdrawals', { card_id: wnCard.id, amount: wnAmt,
          method: wnTransfer ? 'transfer' : 'cash', bank_name: wnTransfer ? WN.bank : '', account_no: wnTransfer ? WN.acct : '' }),
          'Request raised for ' + (wnCard.holder || 'the saver') + '. Approve it when you are ready.');
      },
      lTabs: [['all', 'All collectors']].concat(colNames.map((x) => [x, x])).map(([k, label]) => ({ label, on: s.lTab === k, off: s.lTab !== k, pick: () => this.setState({ lTab: k }) })),
      ledger, ledgerCount: ledger.length + ' postings', ledgerTotal: ng(ledger.reduce((a, r) => a + r.raw, 0))
    };
  }
}

export default createView(Component, (v) => (
<>
<div className="zd-h7914f75">{T(v.navOpen) ? (<><div className="zd-only-narrow zd-adm-scrim" onClick={E(v.closeNav)}></div></>) : null}
<aside className={A(v.navCls)}><div className="zd-h358cda1"><img className="zd-h2351638" src="/assets/img/site/logo.png" alt="Business Growers logo" />
{" "}
<span className="zd-h2ddde6b">{"Business Growers"}</span></div>
<label className="zd-hfa11101"><span className="zd-hbd1f1da"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle>
<path d="m20 20-3.5-3.5"></path></svg></span>
<input className="zd-h1ee6b44" type="search" placeholder="Search" aria-label="Search menu" />
<span className="zd-h973679b">{"⌘ K"}</span></label>
<nav className="zd-he799f88" aria-label="Admin"><button type="button" onClick={E(v.go?.dashboard)} aria-current={A(v.cur?.dashboard)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.dashboard)}; box-shadow: ${S(v.sh?.dashboard)}; color: ${S(v.fg?.dashboard)}; font-weight: ${S(v.fw?.dashboard)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="2"></rect>
<rect x="14" y="3" width="7" height="5" rx="2"></rect>
<rect x="14" y="12" width="7" height="9" rx="2"></rect>
<rect x="3" y="16" width="7" height="5" rx="2"></rect></svg>
{"Dashboard"}</button>
<button type="button" onClick={E(v.go?.people)} aria-current={A(v.cur?.people)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.people)}; box-shadow: ${S(v.sh?.people)}; color: ${S(v.fg?.people)}; font-weight: ${S(v.fw?.people)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"></circle>
<path d="M2.5 20a6.5 6.5 0 0 1 13 0"></path>
<circle cx="17" cy="9" r="2.5"></circle>
<path d="M16 14.2a5 5 0 0 1 5.5 5.3"></path></svg>
{"Users"}
<span className="zd-he102441">{`${S(v.activeCustomers)}`}</span>
<svg className="zd-adm-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg></button>
{T(v.openPeople) ? (<><div className="zd-adm-subnav">{L(v.subsPeople).map((_t, $index) => (<Fragment key={$index}><button className={A(_t?.cls)} type="button" onClick={E(_t?.pick)} aria-current={A(_t?.cur)}>{`${S(_t?.label)}`}</button></Fragment>))}</div></>) : null}
<button type="button" onClick={E(v.go?.cards)} aria-current={A(v.cur?.cards)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.cards)}; color: ${S(v.fg?.cards)}; font-weight: ${S(v.fw?.cards)}; box-shadow: ${S(v.sh?.cards)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5"></rect><path d="M2.5 10h19"></path><path d="M6.5 14.5h3M12.5 14.5h2"></path></svg>{"Cards"}<span className="zd-he102441">{`${S(v.cardRunning)}`}</span></button>
<button type="button" onClick={E(v.go?.tx)} aria-current={A(v.cur?.tx)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.tx)}; box-shadow: ${S(v.sh?.tx)}; color: ${S(v.fg?.tx)}; font-weight: ${S(v.fw?.tx)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 3l4 4-4 4"></path>
<path d="M3 7h18M7 21l-4-4 4-4"></path>
<path d="M21 17H3"></path></svg>
{"Transactions"}
<span className="zd-he82428e">{`${S(v.pendingCount)}`}</span>
<svg className="zd-adm-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg></button>
{T(v.openTx) ? (<><div className="zd-adm-subnav">{L(v.subsTx).map((_t, $index) => (<Fragment key={$index}><button className={A(_t?.cls)} type="button" onClick={E(_t?.pick)} aria-current={A(_t?.cur)}>{`${S(_t?.label)}`}</button></Fragment>))}</div></>) : null}
{T(v.isSuper) ? (<><button type="button" onClick={E(v.go?.history)} aria-current={A(v.cur?.history)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.history)}; color: ${S(v.fg?.history)}; font-weight: ${S(v.fw?.history)}; box-shadow: ${S(v.sh?.history)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.3"></path><path d="M3.5 3.5v4.8h4.8M12 7.5V12l3 2"></path></svg>{"History"}</button></>) : null}
{T(v.isSuper) ? (<><button type="button" onClick={E(v.go?.finance)} aria-current={A(v.cur?.finance)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.finance)}; box-shadow: ${S(v.sh?.finance)}; color: ${S(v.fg?.finance)}; font-weight: ${S(v.fw?.finance)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 19.5V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v14.5"></path>
<path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H19"></path>
<path d="M8 7h7M8 11h7M8 15h4"></path></svg>
{"Finance"}
<svg className="zd-adm-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg></button>
{T(v.openFinance) ? (<><div className="zd-adm-subnav">{L(v.subsFinance).map((_t, $index) => (<Fragment key={$index}><button className={A(_t?.cls)} type="button" onClick={E(_t?.pick)} aria-current={A(_t?.cur)}>{`${S(_t?.label)}`}</button></Fragment>))}</div></>) : null}</>) : null}
<button type="button" onClick={E(v.go?.credit)} aria-current={A(v.cur?.credit)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.credit)}; box-shadow: ${S(v.sh?.credit)}; color: ${S(v.fg?.credit)}; font-weight: ${S(v.fw?.credit)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="5"></circle>
<path d="M12 6v4M3 21v-3l4-2h5l3 2h4a2 2 0 0 1 2 2v1"></path></svg>
{"Loans"}
<span className="zd-h6b490c1">{`${S(v.loanReqCount)}`}</span>
<svg className="zd-adm-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg></button>
{T(v.openCredit) ? (<><div className="zd-adm-subnav">{L(v.subsCredit).map((_t, $index) => (<Fragment key={$index}><button className={A(_t?.cls)} type="button" onClick={E(_t?.pick)} aria-current={A(_t?.cur)}>{`${S(_t?.label)}`}</button></Fragment>))}</div></>) : null}
<button type="button" onClick={E(v.go?.comm)} aria-current={A(v.cur?.comm)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.comm)}; box-shadow: ${S(v.sh?.comm)}; color: ${S(v.fg?.comm)}; font-weight: ${S(v.fw?.comm)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z"></path></svg>
{"Communication"}
<svg className="zd-adm-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg></button>
{T(v.openComm) ? (<><div className="zd-adm-subnav">{L(v.subsComm).map((_t, $index) => (<Fragment key={$index}><button className={A(_t?.cls)} type="button" onClick={E(_t?.pick)} aria-current={A(_t?.cur)}>{`${S(_t?.label)}`}</button></Fragment>))}</div></>) : null}
{T(v.isSuper) ? (<><button type="button" onClick={E(v.go?.settings)} aria-current={A(v.cur?.settings)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.settings)}; box-shadow: ${S(v.sh?.settings)}; color: ${S(v.fg?.settings)}; font-weight: ${S(v.fw?.settings)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle>
<path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"></path></svg>
{"Settings"}
<svg className="zd-adm-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg></button>
{T(v.openSettings) ? (<><div className="zd-adm-subnav">{L(v.subsSettings).map((_t, $index) => (<Fragment key={$index}><button className={A(_t?.cls)} type="button" onClick={E(_t?.pick)} aria-current={A(_t?.cur)}>{`${S(_t?.label)}`}</button></Fragment>))}</div></>) : null}</>) : null}</nav>
<div className="zd-h869f816"></div>
<button className="zd-h3a13667" type="button"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"></path></svg>
{"Help & support"}</button>
<div className="zd-ha532492"><span className="zd-hf27de16">{"Small small, e go gather"}</span>
{" "}
<span className="zd-he70fe46">{"Every collection is checked before payouts move."}</span></div>
<div className="zd-hc8dc3ec"><span className="zd-h0793010">{"AS"}</span>
{" "}
<span className="zd-hd5803ef"><span className="zd-label-bold">{"Admin Super"}</span>
<span className="zd-label-sm">{`${S(v.roleLabel)}`}</span></span>
{" "}
<button className="zd-h559c0c2" type="button" onClick={E(v.signOut)} aria-label="Sign out"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"></path></svg></button></div></aside>
<div className="zd-h5388687"><div className="zd-ha4f557b"><header className="zd-h2aa6ee7"><button className="zd-only-narrow zd-adm-navtoggle" type="button" onClick={E(v.toggleNav)} aria-label={A(v.navLabel)} aria-expanded={A(v.navOpen)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg></button>
<div className="zd-h2cbb78c"><h1 className="zd-hf49681d">{`${S(v.viewTitle)}`}</h1>
<span className="zd-hbe2acbf">{`${S(v.crumb)}`}
{T(v.hasFreshAt) ? (<>{" · "}
<span className="zd-fresh-at" title="This screen keeps itself up to date">{`${S(v.freshAt)}`}</span></>) : null}
{T(v.hasApiError) ? (<>{" · "}
<span className="zd-h8613b0c">{`${S(v.apiError)}`}</span></>) : null}</span></div>
<label className="zd-h1b6a92a"><span className="zd-h62c78e6"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle>
<path d="m20 20-3.5-3.5"></path></svg></span>
<input className="zd-hb7cca86" type="search" placeholder="Search customers, references…" aria-label="Search" /></label>
{" "}
{T(v.canSwitchRole) ? (<><div className="zd-hb9f813d" role="group" aria-label="View as">{L(v.roles).map((_r, $index) => (<Fragment key={$index}>{T(_r?.on) ? (<><button className="zd-h229e147" type="button" onClick={E(_r?.pick)} aria-pressed="true">{`${S(_r?.label)}`}</button></>) : null}
{" "}
{T(_r?.off) ? (<><button className="zd-h4d2dda0" type="button" onClick={E(_r?.pick)} aria-pressed="false">{`${S(_r?.label)}`}</button></>) : null}</Fragment>))}</div></>) : null}
{" "}
<select className="zd-h067640d" aria-label="Period"><option>{"This month"}</option>
<option>{"This week"}</option>
<option>{"Today"}</option>
<option>{"This year"}</option></select>
{" "}
<button className="zd-h194ba20" type="button" aria-label="Notifications, 3 new"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1205" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"></path></svg>
<span className="zd-h4f649a5"></span></button>
{" "}
<button className="zd-haa8d0c4" type="button" onClick={E(v.go?.onboarding)}>{"+ Add customer"}</button></header>
<main className="zd-h35800ff">{T(v.showRibbon) ? (<><div className="zd-h5487db5"><img src={A(v.banner?.img)} alt="" style={css(`position: absolute; top: 0; right: 0; width: 55%; height: 100%; object-fit: cover; object-position: ${S(v.banner?.pos)}`)} />
<div className="zd-h46dc88f"></div>
<div className="zd-h2008321"><span className="zd-h80ebd54"><span className="zd-hand zd-h1387074">{`${S(v.banner?.note)}`}</span>
<span className="zd-serif zd-h7180e3c">{`${S(v.banner?.title)}`}</span></span>
{" "}
<span className="zd-hdc519df">{L(v.banner?.chips).map((_c, $index) => (<Fragment key={$index}><span className="zd-h5083bcb"><span className="zd-serif zd-h359600c">{`${S(_c?.v)}`}</span>
<span className="zd-hf6b8723">{`${S(_c?.l)}`}</span></span></Fragment>))}</span></div></div></>) : null}
{" "}

{" "}
{T(v.v?.overview) ? (<><div className="zd-h4fdf40a"><div className="zd-hd42f857"><img src={A(v.banner?.img)} alt={A(v.banner?.alt)} style={css(`position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: ${S(v.banner?.pos)}`)} />
<div className="zd-h62df04b"></div>
<div className="zd-ha68bd53"><span className="zd-h5cb86f5"><span className="zd-hand zd-hda21ce5">{`${S(v.banner?.note)}`}</span>
<span className="zd-serif zd-haa89dac">{`${S(v.hubIntro?.title)}`}</span>
<span className="zd-hab96213">{`${S(v.hubIntro?.sub)}`}</span></span>
{" "}
<span className="zd-h9e9b12d">{L(v.banner?.chips).map((_c, $index) => (<Fragment key={$index}><span className="zd-h6ab9dd5"><span className="zd-serif zd-h7180e3c">{`${S(_c?.v)}`}</span>
<span className="zd-hbf00a5a">{`${S(_c?.l)}`}</span></span></Fragment>))}</span></div></div>
<div className="zd-hd923648">{L(v.hub).map((_h, $index) => (<Fragment key={$index}><div className="zd-h606d683"><div className="zd-ha85eec9"><span style={css(`width: 48px; height: 48px; border-radius: 16px; background: ${S(_h?.tint)}; color: ${S(_h?.ink)}; display: flex; align-items: center; justify-content: center; flex: 0 0 auto`)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(_h?.icon)}></path></svg></span>
{" "}
<span className="zd-h0ecc296"><span className="zd-h04426a5">{`${S(_h?.title)}`}</span>
<span className="zd-h78dd0e1">{`${S(_h?.desc)}`}</span></span>
{" "}
{T(_h?.hasTrend) ? (<><span style={css(`font-size: 12px; font-weight: 700; padding: 5px 11px; border-radius: 999px; background: ${S(_h?.trendBg)}; color: ${S(_h?.trendFg)}; white-space: nowrap`)}>{`${S(_h?.trend)}`}</span></>) : null}</div>
<div className="zd-h613f1dc"><span className="zd-serif zd-h31315c7">{`${S(_h?.stat)}`}</span>
<span className="zd-h5cc15a5">{`${S(_h?.statLabel)}`}</span></div>
<div className="zd-h0f811f8"><span className="zd-hc9d43a4">{`${S(_h?.ch?.cap)}`}</span>
{" "}
{T(_h?.ch?.isArea) ? (<><div className="zd-h8180b0a" onMouseMove={E(_h?.ch?.mk?.onMove)} onClick={E(_h?.ch?.mk?.onMove)} onMouseLeave={E(_h?.ch?.mk?.onLeave)}><svg className="zd-h4514f85" viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label={A(_h?.ch?.aria)}><path d="M0 20H300M0 40H300M0 60H300" stroke="#F2EADA" strokeWidth="1" vectorEffect="non-scaling-stroke"></path>
<defs><linearGradient id="zdCardWave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E3B93C" stopOpacity="0.32"></stop>
<stop offset="1" stopColor="#E3B93C" stopOpacity="0"></stop></linearGradient></defs>
<path d={A(_h?.ch?.area)} fill="url(#zdCardWave)"></path>
<path d={A(_h?.ch?.line)} fill="none" stroke={A(_h?.ch?.c)} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"></path></svg>
{T(_h?.ch?.mk?.hasMark) ? (<><span aria-hidden="true" style={css(`position: absolute; top: 0; bottom: 0; left: ${S(_h?.ch?.mk?.mx)}; border-left: 1.5px dashed #9A7410; pointer-events: none`)}></span>
<span aria-hidden="true" style={css(`position: absolute; left: ${S(_h?.ch?.mk?.mx)}; top: ${S(_h?.ch?.mk?.my)}; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #FFFFFF; border: 3.5px solid #9A7410; box-sizing: border-box; box-shadow: 0 2px 6px rgba(26,18,5,0.35); pointer-events: none`)}></span>
<span role="status" style={css(`position: absolute; left: ${S(_h?.ch?.mk?.tipL)}; top: ${S(_h?.ch?.mk?.tipT)}; transform: translate(-50%, -100%); margin-top: -14px; background: #1A1205; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none; box-shadow: 0 8px 18px -8px rgba(13,13,13,0.5); z-index: 5`)}><span className="zd-he592cb0">{`${S(_h?.ch?.mk?.tipLabel)}`}</span>
{`${S(_h?.ch?.mk?.tipVal)}`}</span></>) : null}</div>
<span className="zd-he07a157"><span>{`${S(_h?.ch?.from)}`}</span>
<span>{`${S(_h?.ch?.to)}`}</span></span></>) : null}
{" "}
{T(_h?.ch?.isBars) ? (<><div role="img" aria-label={A(_h?.ch?.aria)} style={css(`display: flex; align-items: flex-end; justify-content: center; gap: ${S(_h?.ch?.gap)}; height: 92px; border-bottom: 1px solid #E6DCC7; padding: 0 4px`)}>{L(_h?.ch?.cols).map((_col, $index) => (<Fragment key={$index}><span style={css(`flex: 1 1 0; max-width: ${S(_h?.ch?.colMax)}; height: 100%; display: flex; align-items: flex-end; justify-content: center; gap: 3px`)}>{L(_col?.bars).map((_b, $index) => (<Fragment key={$index}><span style={css(`width: ${S(_h?.ch?.bw)}; height: ${S(_b?.hp)}; min-height: 3px; border-radius: 6px 6px 2px 2px; background: ${S(_b?.c)}`)}></span></Fragment>))}</span></Fragment>))}</div>
<div aria-hidden="true" style={css(`display: flex; justify-content: center; gap: ${S(_h?.ch?.gap)}; padding: 0 4px`)}>{L(_h?.ch?.cols).map((_col, $index) => (<Fragment key={$index}><span style={css(`flex: 1 1 0; max-width: ${S(_h?.ch?.colMax)}; text-align: center; font-size: 11px; color: #64748B; white-space: nowrap; overflow: visible`)}>{`${S(_col?.label)}`}</span></Fragment>))}</div></>) : null}
{" "}
{T(_h?.ch?.isFancy) ? (<><div className="zd-h6a4816e"><div className="zd-h86834f3" role="group" aria-label={A(_h?.ch?.aria)} onMouseLeave={E(_h?.ch?.reset)}>{L(_h?.ch?.fcols).map((_fc, $index) => (<Fragment key={$index}><button type="button" onMouseEnter={E(_fc?.hover)} onFocus={E(_fc?.hover)} onClick={E(_fc?.hover)} aria-label={A(_fc?.aria)} aria-pressed={A(_fc?.pressed)} style={css(`flex: 1 1 0; height: ${S(_fc?.hp)}; min-height: 10px; border: 0; padding: 7px 0 0; margin: 0; font: inherit; cursor: pointer; border-radius: 10px; background: ${S(_fc?.bg)}; box-shadow: ${S(_fc?.sh)}; display: flex; justify-content: center; align-items: flex-start; box-sizing: border-box; transition: background 0.15s`)}>{T(_fc?.hi) ? (<><span className="zd-h2b25d8c">{`${S(_fc?.val)}`}</span></>) : null}</button></Fragment>))}</div>
<span aria-hidden="true" style={css(`position: absolute; left: 0; right: 0; bottom: ${S(_h?.ch?.avgPos)}; border-top: 1.5px dashed #94A3B8; pointer-events: none`)}></span>
{" "}
<span aria-hidden="true" className="zd-adm-avgtag" style={css(`position: absolute; left: -2px; bottom: ${S(_h?.ch?.avgPos)}; display: flex; align-items: center; pointer-events: none`)}><span className="zd-h3b1e299">{`Avg ${S(_h?.ch?.avg)}`}</span>
<span className="zd-h8f11c79"></span></span></div>
<div className="zd-h8ac5517" aria-hidden="true">{L(_h?.ch?.fcols).map((_fc, $index) => (<Fragment key={$index}><span style={css(`flex: 1 1 0; text-align: center; font-size: 11.5px; color: ${S(_fc?.lblFg)}; font-weight: ${S(_fc?.lblW)}`)}>{`${S(_fc?.label)}`}</span></Fragment>))}</div></>) : null}
{" "}
{T(_h?.ch?.isPair) ? (<><div className="zd-h6a4816e"><div className="zd-h0763b62" role="group" aria-label={A(_h?.ch?.aria)} onMouseLeave={E(_h?.ch?.reset)}>{L(_h?.ch?.groups).map((_gp, $index) => (<Fragment key={$index}><button type="button" onMouseEnter={E(_gp?.hover)} onFocus={E(_gp?.hover)} onClick={E(_gp?.hover)} aria-label={A(_gp?.aria)} style={css(`flex: 1 1 0; height: 100%; display: flex; align-items: flex-end; gap: 4px; border: 0; padding: 0; margin: 0; background: transparent; cursor: pointer; font: inherit; opacity: ${S(_gp?.op)}; transition: opacity 0.15s`)}>{L(_gp?.bars).map((_pb, $index) => (<Fragment key={$index}><span className="zd-adm-pairbar" style={css(`flex: 1 1 0; height: ${S(_pb?.hp)}; min-height: 6px; border-radius: 9px; background: ${S(_pb?.bg)}; display: flex; justify-content: center; align-items: flex-start; padding-top: 6px; box-sizing: border-box`)}>{T(_pb?.show) ? (<><span className="zd-adm-pairval" style={css(`font-weight: 700; color: ${S(_pb?.fg)}; white-space: nowrap`)}>{`${S(_pb?.val)}`}</span></>) : null}</span></Fragment>))}</button></Fragment>))}</div>
{T(_h?.ch?.hasPairTip) ? (<><span role="status" style={css(`position: absolute; left: ${S(_h?.ch?.pairTipL)}; top: 0; transform: translate(-50%, -100%); background: #1A1205; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none; z-index: 5; box-shadow: 0 8px 18px -8px rgba(13,13,13,0.5)`)}><span className="zd-he592cb0">{`${S(_h?.ch?.pairTipName)}`}</span>
{`${S(_h?.ch?.pairTip)}`}</span></>) : null}
{" "}
<span aria-hidden="true" style={css(`position: absolute; left: 0; right: 0; bottom: ${S(_h?.ch?.avgPos)}; border-top: 1.5px dashed #94A3B8; pointer-events: none`)}></span>
{" "}
<span aria-hidden="true" className="zd-adm-avgtag" style={css(`position: absolute; left: -2px; bottom: ${S(_h?.ch?.avgPos)}; display: flex; align-items: center; pointer-events: none`)}><span className="zd-h3b1e299">{`Avg ${S(_h?.ch?.avg)}`}</span>
<span className="zd-h8f11c79"></span></span></div>
<div className="zd-hcf1604d" aria-hidden="true">{L(_h?.ch?.groups).map((_gp, $index) => (<Fragment key={$index}><span className="zd-h979bed4">{`${S(_gp?.label)}`}</span></Fragment>))}</div>
<div className="zd-h381a831" aria-hidden="true"><span className="zd-row-c-6"><span className="zd-hdcd9e88"></span>
{`${S(_h?.ch?.s1)}`}</span>
<span className="zd-row-c-6"><span className="zd-h5f82479"></span>
{`${S(_h?.ch?.s2)}`}</span>
{T(_h?.ch?.perf) ? (<><span className="zd-row-c-6"><span className="zd-hfe99012"></span>
{"Behind"}</span>
<span className="zd-row-c-6"><span className="zd-h0b49f46"></span>
{"Far behind"}</span></>) : null}</div></>) : null}
{" "}
{T(_h?.ch?.isDonut) ? (<><div className="zd-h44931ff"><span className="zd-hd5905d3"><svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label={A(_h?.ch?.aria)}><circle cx="48" cy="48" r="34" fill="none" stroke="#F2EADA" strokeWidth="12"></circle>
{L(_h?.ch?.arcs).map((_ar, $index) => (<Fragment key={$index}><circle cx="48" cy="48" r="34" fill="none" stroke={A(_ar?.c)} strokeWidth="12" strokeDasharray={A(_ar?.dash)} strokeDashoffset={A(_ar?.off)} transform="rotate(-90 48 48)"></circle></Fragment>))}</svg>
<span className="zd-hacf1181"><span className="zd-serif zd-he08a362">{`${S(_h?.ch?.center)}`}</span>
<span className="zd-hbbede81">{`${S(_h?.ch?.centerL)}`}</span></span></span>
{" "}
<span className="zd-h216624f">{L(_h?.ch?.legend).map((_lg, $index) => (<Fragment key={$index}><span className="zd-hda092f3"><span style={css(`width: 10px; height: 10px; border-radius: 3px; background: ${S(_lg?.c)}; flex: 0 0 auto`)}></span>
<span className="zd-hd2dc0a7">{`${S(_lg?.label)}`}</span>
<span className="zd-hbd84ebc">{`${S(_lg?.v)}`}</span></span></Fragment>))}</span></div></>) : null}
{" "}
{T(_h?.ch?.isRings) ? (<><div className="zd-h6552271">{L(_h?.ch?.rings).map((_rg, $index) => (<Fragment key={$index}><span className="zd-h8b03f4f"><span className="zd-hd2fd48b"><svg width="72" height="72" viewBox="0 0 72 72" role="img" aria-label={A(_rg?.aria)}><circle cx="36" cy="36" r="28" fill="none" stroke="#F2EADA" strokeWidth="8"></circle>
<circle cx="36" cy="36" r="28" fill="none" stroke={A(_rg?.c)} strokeWidth="8" strokeLinecap="round" strokeDasharray={A(_rg?.dash)} transform="rotate(-90 36 36)"></circle></svg>
<span className="zd-serif zd-h846fb4c">{`${S(_rg?.pct)}`}</span></span>
<span className="zd-hdfbf012">{`${S(_rg?.label)}`}</span></span></Fragment>))}</div></>) : null}</div>
<div className="zd-h2ab2265">{L(_h?.facts).map((_f, $index) => (<Fragment key={$index}><span style={css(`display: flex; flex-direction: column; gap: 2px; padding: 11px 14px; border-left: ${S(_f?.sep)}`)}><span style={css(`font-size: 16px; font-weight: 700; color: ${S(_f?.fg)}`)}>{`${S(_f?.v)}`}</span>
<span className="zd-label-sm">{`${S(_f?.l)}`}</span></span></Fragment>))}</div>
<div className="zd-h615c0ac"><button className="zd-h37dfe0b" type="button" onClick={E(_h?.open)}>{`${S(_h?.cta)}`}
<span className="zd-hce3a0a8"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg></span></button>
{" "}
{T(_h?.hasQuick) ? (<><button className="zd-ha68ab09" type="button" onClick={E(_h?.quickGo)}>{`${S(_h?.quick)}`}</button></>) : null}</div></div></Fragment>))}</div></div></>) : null}
{" "}
{T(v.v?.dashboard) ? (<><div className="zd-h4fdf40a"><div className="zd-h075ab16"><img className="zd-h262007e" src="/assets/img/pepper-seller.jpg" alt="Market woman behind baskets of fresh pepper and tomatoes" />
<div className="zd-he1c952b"></div>
<div className="zd-h9c79668"><span className="zd-h53cf389"><span className="zd-hand zd-hda21ce5">{"Small small, e go gather"}</span>
<span className="zd-serif zd-h4fde3c6">{`${S(v.greeting)}`}</span>
<span className="zd-h37b35f7">{`Collectors have posted ${S(v.todayTotal)} from ${S(v.todayCount)} payments so far today. ${S(v.pendingCount)} withdrawals are waiting on you, and ${S(v.completingCount)} cards are close to finishing.`}</span></span>
{" "}
<span className="zd-h9e9b12d"><button className="zd-h49e9051" type="button" onClick={E(v.go?.withdrawals)}>{"Review withdrawals"}
<span className="zd-h01100c0"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg></span></button>
{" "}
<button className="zd-he45798c" type="button" onClick={E(v.go?.cards)}>{"Cards"}</button></span></div></div>
<div className="zd-h6c8f9e4"><div className="zd-hce9f073"><span className="zd-hab9f819">{"Total savings held"}</span>
{" "}
<span className="zd-h8ce5991">{`${S(v.heldTotal)}`}</span>
{" "}
<span className="zd-h1ecf559">{`${S(v.heldAsAt)}`}
<button className="zd-h0847e88" type="button" onClick={E(v.go?.ledger)}>{"Ledger →"}</button></span></div>
<div className="zd-hc7b64f0"><span className="zd-hab9f819">{"Collected today"}</span>
{" "}
<span className="zd-h8ce5991">{`${S(v.todayTotal)}`}</span>
{" "}
<span className="zd-h1ecf559">{`${S(v.todayCount)} postings`}
<button className="zd-h0847e88" type="button" onClick={E(v.go?.ledger)}>{"Details →"}</button></span></div>
<div className="zd-hc7b64f0"><span className="zd-hab9f819">{"Pending withdrawals"}</span>
{" "}
<span className="zd-h8ce5991">{`${S(v.pendingTotal)}`}</span>
{" "}
<span className="zd-h1ecf559">{`${S(v.pendingCount)} requests`}
<button className="zd-h0847e88" type="button" onClick={E(v.go?.withdrawals)}>{"Review →"}</button></span></div>
<div className="zd-hc7b64f0"><span className="zd-hab9f819">{"Kept this month"}</span>
{" "}
<span className="zd-h8ce5991">{`${S(v.commissionMonth)}`}</span>
{" "}
<span className="zd-h1ecf559">{`${S(v.commissionNote)}`}
<button className="zd-h0847e88" type="button" onClick={E(v.go?.cards)}>{"Cards →"}</button></span></div>
<div className="zd-hc7b64f0"><span className="zd-hab9f819">{"Cards finishing soon"}</span>
{" "}
<span className="zd-h8ce5991">{`${S(v.completingCount)}`}</span>
{" "}
<span className="zd-h1ecf559">{"a box or two from the last"}
<button className="zd-h0847e88" type="button" onClick={E(v.go?.cards)}>{"See them →"}</button></span></div>
<div className="zd-hc7b64f0"><span className="zd-hab9f819">{"Waiting to go out"}</span>
{" "}
<span className="zd-h8ce5991">{`${S(v.owedToSavers)}`}</span>
{" "}
<span className="zd-h1ecf559">{"approved, not yet paid"}
<button className="zd-h0847e88" type="button" onClick={E(v.go?.withdrawals)}>{"Pay →"}</button></span></div></div>
{T(v.hasBooks) ? (<><section className="zd-books" aria-label="The books">{L(v.bookGroups).map((_g, $index) => (<Fragment key={$index}><div className="zd-books-card"><h3 className="zd-books-h">{`${S(_g?.title)}`}</h3>
<span className="zd-books-note">{`${S(_g?.note)}`}</span>
<dl className="zd-books-rows">{L(_g?.rows).map((_r, $index) => (<Fragment key={$index}><div className="zd-books-row"><dt><span className="zd-books-l">{`${S(_r?.l)}`}</span>
<span className="zd-books-sub">{`${S(_r?.sub)}`}</span></dt>
<dd className="zd-books-v">{`${S(_r?.v)}`}</dd></div></Fragment>))}</dl></div></Fragment>))}</section>
<p className="zd-books-foot">{`${S(v.booksNote)}`}</p></>) : null}
<div className="zd-hfa53f18"><div className="zd-ha3348f7"><div className="zd-h9ad1283"><span className="zd-hc4d1fb6">{"Collections"}</span>
<div className="zd-h410ae46" role="group">{L(v.chartTabs).map((_t, $index) => (<Fragment key={$index}>{T(_t?.on) ? (<><button className="zd-hdc26024" type="button" onClick={E(_t?.pick)} aria-pressed="true">{`${S(_t?.label)}`}</button></>) : null}
{" "}
{T(_t?.off) ? (<><button className="zd-ha490110" type="button" onClick={E(_t?.pick)} aria-pressed="false">{`${S(_t?.label)}`}</button></>) : null}</Fragment>))}</div></div>
<div className="zd-hd04fc8a"><span className="zd-hcbf318c">{`${S(v.chartBig)}`}</span>
{" "}
<span className="zd-h8d1ac8c"><span>{`${S(v.chartOut)} `}
<span className="zd-h8402103">{"↘"}</span></span>
<span className="zd-h6ab3123" aria-hidden="true">{"·"}</span>
<span>{`${S(v.chartIn)} `}
<span className="zd-ink-green">{"↗"}</span></span></span></div>
<div className="zd-h8180b0a" onMouseMove={E(v.homeMk?.onMove)} onClick={E(v.homeMk?.onMove)} onMouseLeave={E(v.homeMk?.onLeave)}><svg className="zd-h34c084d" viewBox="0 0 600 210" preserveAspectRatio="none" role="img" aria-label={A(v.chartAria)}><defs><linearGradient id="zdArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E3B93C" stopOpacity="0.32"></stop>
<stop offset="1" stopColor="#E3B93C" stopOpacity="0"></stop></linearGradient></defs>
<path d="M0 52.5H600M0 105H600M0 157.5H600" stroke="#EEF1F4" strokeWidth="1" vectorEffect="non-scaling-stroke"></path>
<path d={A(v.areaPath)} fill="url(#zdArea)"></path>
<path d={A(v.linePath)} fill="none" stroke="#9A7410" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"></path></svg>
{T(v.homeMk?.hasMark) ? (<><span aria-hidden="true" style={css(`position: absolute; top: 0; bottom: 0; left: ${S(v.homeMk?.mx)}; border-left: 1.5px dashed #9A7410; pointer-events: none`)}></span>
<span aria-hidden="true" style={css(`position: absolute; left: ${S(v.homeMk?.mx)}; top: ${S(v.homeMk?.my)}; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #FFFFFF; border: 3.5px solid #9A7410; box-sizing: border-box; box-shadow: 0 2px 6px rgba(26,18,5,0.35); pointer-events: none`)}></span>
<span role="status" style={css(`position: absolute; left: ${S(v.homeMk?.tipL)}; top: ${S(v.homeMk?.tipT)}; transform: translate(-50%, -100%); margin-top: -14px; background: #1A1205; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none; box-shadow: 0 8px 18px -8px rgba(13,13,13,0.5); z-index: 5`)}><span className="zd-he592cb0">{`${S(v.homeMk?.tipLabel)}`}</span>
{`${S(v.homeMk?.tipVal)}`}</span></>) : null}</div>
<div className="zd-h993831b">{L(v.chartLabels).map((_l, $index) => (<Fragment key={$index}><span>{`${S(_l?.t)}`}</span></Fragment>))}</div></div>
<div className="zd-h4a05898"><div className="zd-h3607c3b"><span className="zd-hc4d1fb6">{"Money flow"}</span>
<button className="zd-h0d847e1" type="button" onClick={E(v.go?.withdrawals)}>{"View more"}</button></div>
<div className="zd-h950c7e9"><div className="zd-h7d731fd"><span className="zd-label-sm">{"Paid out"}</span>
<span className="zd-he59cae4">{"₦1.2m "}
<span className="zd-h8402103">{"↘"}</span></span></div>
<div className="zd-hcb6213e"><span className="zd-label-sm">{"Collected"}</span>
<span className="zd-he59cae4">{"₦11.2m "}
<span className="zd-ink-green">{"↗"}</span></span></div></div>
<div className="zd-h2bbd445"><div className="zd-h9f083a3"><div className="zd-hd264a79"><div className="zd-h3a134d7"><span className="zd-label-sm">{"Net saved this month"}</span>
<span className="zd-h19eaa29">{"₦10.0m"}</span></div></div></div></div>
<div className="zd-hcf62965"><span className="zd-row-c-6"><span className="zd-h0f30af8"></span>
{"Kept (89%)"}</span>
<span className="zd-row-c-6"><span className="zd-h5f82479"></span>
{"Paid out (11%)"}</span></div></div></div>
<div className="zd-he36de96"><div className="zd-h4a05898"><div className="zd-h9ad1283"><span className="zd-hc4d1fb6">{"Recent daily savings"}</span>
<div className="zd-h410ae46" role="group">{L(v.saveTabs).map((_t, $index) => (<Fragment key={$index}>{T(_t?.on) ? (<><button className="zd-hdc26024" type="button" onClick={E(_t?.pick)} aria-pressed="true">{`${S(_t?.label)}`}</button></>) : null}
{" "}
{T(_t?.off) ? (<><button className="zd-ha490110" type="button" onClick={E(_t?.pick)} aria-pressed="false">{`${S(_t?.label)}`}</button></>) : null}</Fragment>))}</div></div>
<table className="zd-table"><thead><tr><th className="zd-h292002f">{"REFERENCE"}</th>
<th className="zd-hb834ffa">{"CUSTOMER"}</th>
<th className="zd-hb834ffa">{"DATE"}</th>
<th className="zd-hc1fcfec">{"AMOUNT"}</th>
<th className="zd-hb834ffa">{"CYCLE"}</th>
<th className="zd-haa07f0a">{"STATUS"}</th></tr></thead>
<tbody>{L(v.recent).map((_r, $index) => (<Fragment key={$index}><tr><td className="zd-h48c7ce3" data-l="REFERENCE">{`${S(_r?.ref)}`}</td>
<td className="zd-h9008b29" data-l="CUSTOMER"><span className="zd-col"><span className="zd-fw-600">{`${S(_r?.cust)}`}</span>
<span className="zd-label-sm">{`by ${S(_r?.col)}`}</span></span></td>
<td className="zd-h6f405c7" data-l="DATE">{`${S(_r?.date)}`}</td>
<td data-fig="" className="zd-hb11a56d" data-l="AMOUNT">{`${S(_r?.amt)}`}</td>
<td className="zd-h9008b29" data-l="CYCLE"><span className="zd-h5d235a6"><svg className="zd-hd98eae6" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#EEF1F4" strokeWidth="3.5"></circle>
<circle cx="12" cy="12" r="9" fill="none" stroke={A(_r?.ringC)} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={A(_r?.dash)}></circle></svg>
<span className="zd-h67ff961">{`Day ${S(_r?.day)}`}
<span className="zd-h6ce50fa">{"/30"}</span></span></span></td>
<td className="zd-h9008b29" data-l="STATUS"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}`)}>{`${S(_r?.status)}`}</span></td></tr></Fragment>))}</tbody></table></div>
<div className="zd-h4a05898"><div className="zd-h3607c3b"><span className="zd-he4c3d41">{"Collectors today"}</span>
<button className="zd-h27e219e" type="button" onClick={E(v.go?.remittance)}>{"Remittance →"}</button></div>
{L(v.collectors).map((_c, $index) => (<Fragment key={$index}><div className="zd-hbe81dad"><div className="zd-row-c-12"><span className="zd-h655aac2">{`${S(_c?.ini)}`}</span>
<span className="zd-h5a9b74f"><span className="zd-h48f8520">{`${S(_c?.name)}`}</span>
<span className="zd-label-sm">{`${S(_c?.market)}`}</span></span>
<span className="zd-label-bold">{`${S(_c?.got)}`}
<span className="zd-h6ce50fa">{` / ${S(_c?.exp)}`}</span></span></div>
<div className="zd-he740de4"><div style={css(`width: ${S(_c?.pct)}; height: 100%; border-radius: 999px; background: ${S(_c?.bar)}`)}></div></div></div></Fragment>))}</div></div></div></>) : null}
{" "}
{" "}
{T(v.v?.customers) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Users"}</span>
<h1 className="zd-hc2d679a">{"Customers"}</h1>
<span className="zd-ha5e900e">{"512 active savers across 15 markets"}</span></div>
<div className="zd-h2be0d8f"><button className="zd-h15b51cb" type="button">{"Import from Excel"}</button>
<button className="zd-h7978d49" type="button" onClick={E(v.go?.onboarding)}>{"+ Add customer"}</button></div></div>
<div className="zd-hdbdce6e"><div className="zd-h6d6dfea"><span className="zd-h80ebd54"><span className="zd-he4c3d41">{"New savers"}</span>
<span className="zd-hbe2acbf">{`${S(v.pgCust?.cap)}`}</span></span>
{" "}
<span className="zd-h20487c5">{L(v.pgCust?.stats).map((_st, $index) => (<Fragment key={$index}><span className="zd-col"><span className="zd-serif" style={css(`font-family: Fraunces, Georgia, serif; font-size: 22px; font-weight: 600; color: ${S(_st?.fg)}`)}>{`${S(_st?.v)}`}</span>
<span className="zd-label-sm">{`${S(_st?.l)}`}</span></span></Fragment>))}</span>
{" "}
{T(v.pgCust?.hasLegend) ? (<><span className="zd-hd42bc1e">{L(v.pgCust?.legend).map((_lg, $index) => (<Fragment key={$index}><span className="zd-row-c-6"><span style={css(`width: 10px; height: 10px; border-radius: 3px; background: ${S(_lg?.c)}`)}></span>
{`${S(_lg?.label)}`}</span></Fragment>))}</span></>) : null}</div>
<div className="zd-hca21df3"><div className="zd-h8180b0a" onMouseMove={E(v.pgCust?.mk?.onMove)} onClick={E(v.pgCust?.mk?.onMove)} onMouseLeave={E(v.pgCust?.mk?.onLeave)}><svg className="zd-h02a553c" viewBox="0 0 600 150" preserveAspectRatio="none" role="img" aria-label={A(v.pgCust?.aria)}><defs><linearGradient id="zdCustWave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E3B93C" stopOpacity="0.35"></stop>
<stop offset="1" stopColor="#E3B93C" stopOpacity="0"></stop></linearGradient></defs>
<path d="M0 37.5H600M0 75H600M0 112.5H600" stroke="#F2EADA" strokeWidth="1" vectorEffect="non-scaling-stroke"></path>
<path d={A(v.pgCust?.area)} fill="url(#zdCustWave)"></path>
<path d={A(v.pgCust?.line)} fill="none" stroke="#9A7410" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"></path></svg>
{T(v.pgCust?.mk?.hasMark) ? (<><span aria-hidden="true" style={css(`position: absolute; top: 0; bottom: 0; left: ${S(v.pgCust?.mk?.mx)}; border-left: 1.5px dashed #9A7410; pointer-events: none`)}></span>
<span aria-hidden="true" style={css(`position: absolute; left: ${S(v.pgCust?.mk?.mx)}; top: ${S(v.pgCust?.mk?.my)}; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #FFFFFF; border: 3.5px solid #9A7410; box-sizing: border-box; box-shadow: 0 2px 6px rgba(26,18,5,0.35); pointer-events: none`)}></span>
<span role="status" style={css(`position: absolute; left: ${S(v.pgCust?.mk?.tipL)}; top: ${S(v.pgCust?.mk?.tipT)}; transform: translate(-50%, -100%); margin-top: -14px; background: #1A1205; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none; box-shadow: 0 8px 18px -8px rgba(13,13,13,0.5); z-index: 5`)}><span className="zd-he592cb0">{`${S(v.pgCust?.mk?.tipLabel)}`}</span>
{`${S(v.pgCust?.mk?.tipVal)}`}</span></>) : null}</div>
<div className="zd-hbb6d887" aria-hidden="true"><span>{"1 Oct"}</span>
<span>{"8 Oct"}</span>
<span>{"15 Oct"}</span>
<span>{"22 Oct"}</span>
<span>{"29 Oct"}</span></div></div></div>
<div className="zd-h419152c"><div className="zd-adm-chiprow">{L(v.custTabs).map((_t, $index) => (<Fragment key={$index}>{T(_t?.on) ? (<><button className="zd-hb9933db" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-h96884bd">{`${S(_t?.count)}`}</span></button></>) : null}
{" "}
{T(_t?.off) ? (<><button className="zd-he83770c" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-hafa527d">{`${S(_t?.count)}`}</span></button></>) : null}</Fragment>))}</div>
<span className="zd-h0119e1b"><select className="zd-ha60731d" aria-label="Market"><option>{"All markets"}</option>
<option>{"Balogun Market"}</option>
<option>{"Oyingbo Market"}</option></select>
<select className="zd-ha60731d" aria-label="Collector"><option>{"All collectors"}</option>
<option>{"Ifunanya Ezieke"}</option>
<option>{"NiceZ Brad"}</option></select></span></div>
<div className="zd-h7841689"><div className="zd-h941d3a9"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"CUSTOMER"}</th>
<th className="zd-th">{"MARKET"}</th>
<th className="zd-th">{"COLLECTOR"}</th>
<th className="zd-th-right">{"DAILY"}</th>
<th className="zd-th-right">{"AMOUNT"}</th>
<th className="zd-th">{"STATUS"}</th>
<th className="zd-hed70e47"><span className="zd-sr-only">{"Open"}</span></th></tr></thead>
<tbody>{L(v.customers).map((_c, $index) => (<Fragment key={$index}><tr style={css(`background: ${S(_c?.rowBg)}`)}><td data-l="CUSTOMER" className="zd-td"><button type="button" onClick={E(_c?.open)} style={{"border":"0","background":"transparent","cursor":"pointer","font":"inherit","textAlign":"left","padding":"0"}}><span className="zd-row-c-10"><span className="zd-h655aac2">{`${S(_c?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_c?.name)}`}</span>
<span className="zd-label-sm">{`${S(_c?.id)} · ${S(_c?.phone)}`}</span></span></span></button></td>
<td data-l="MARKET" className="zd-h3821e53">{`${S(_c?.market)}`}</td>
<td data-l="COLLECTOR" className="zd-h3821e53">{`${S(_c?.col)}`}</td>
<td className="zd-td" data-l="HOLDS"><span className="zd-col"><span className="zd-fw-600">{`${S(_c?.plan)}`}</span>
<span className="zd-label-sm">{`${S(_c?.daily)}`}</span></span></td>
<td data-fig="" data-l="BALANCE" className="zd-h9a2819d">{`${S(_c?.bal)}`}</td>
<td data-l="STATUS" className="zd-td"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_c?.sBg)}; color: ${S(_c?.sFg)}`)}>{`${S(_c?.status)}`}</span></td>
<td className="zd-hfffd6c0"><button type="button" onClick={E(_c?.toggle)} aria-haspopup="menu" aria-expanded={A(_c?.expanded)} aria-label={A(_c?.menuLabel)} className="zd-adm-rowmenu" style={css(`border-color: ${S(_c?.dotBd)}; background: ${S(_c?.dotBg)}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"></circle>
<circle cx="12" cy="12" r="1.8"></circle>
<circle cx="12" cy="19" r="1.8"></circle></svg></button>
{" "}
{T(_c?.menuOpen) ? (<><div className="zd-h34eab25" role="menu">{L(_c?.acts).map((_ac, $index) => (<Fragment key={$index}><button type="button" role="menuitem" onClick={E(_ac?.fn)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; color: ${S(_ac?.fg)}; padding: 10px 12px; min-height: 40px; border-radius: 10px; display: flex; align-items: center; gap: 10px; text-align: left; white-space: nowrap`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(_ac?.icon)}></path></svg>
{`${S(_ac?.label)}`}</button></Fragment>))}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_c?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table></div>
{T(v.hasSel) ? (<><aside className="zd-h22b9d2c" aria-label="Customer profile"><div className="zd-hb811442"><div className="zd-hbcc9bfa"><span className="zd-h98bbf72">{`${S(v.sel?.ini)}`}</span>
<button className="zd-hb819752" type="button" onClick={E(v.closeSel)} aria-label="Close profile">{"×"}</button></div>
<div className="zd-col"><span className="zd-h1645841">{`${S(v.sel?.name)}`}</span>
<span className="zd-h645e823">{`${S(v.sel?.id)} · ${S(v.sel?.market)}`}</span></div></div>
<div className="zd-h4bcace5"><div className="zd-h3042955"><div className="zd-h3716bb1"><span className="zd-hea370ac">{"Balance"}</span>
<span className="zd-h1c7b083">{`${S(v.sel?.bal)}`}</span></div>
<div className="zd-h3716bb1"><span className="zd-hea370ac">{"Cards"}</span>
<span className="zd-h1c7b083">{`${S(v.sel?.cards)}`}</span></div></div>
<div className="zd-h60496a0"><div className="zd-h591f4eb"><span className="zd-fw-600">{`${S(v.sel?.plan)}`}</span>
<span className="zd-ink-muted">{`Last paid ${S(v.sel?.lastPaid)}`}</span></div>
<span className="zd-label-sm">{`${S(v.sel?.daily)}`}</span></div>
{T(v.hasSelPkg) ? (<><div className="zd-hbaaa1d9"><div className="zd-heff71d6"><span className="zd-col"><span className="zd-h50c6bbb">{"Food package"}</span>
<span className="zd-he4c3d41">{`${S(v.selPkg?.name)}`}</span></span>
<span style={css(`font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 999px; background: ${S(v.selPkg?.stBg)}; color: ${S(v.selPkg?.stFg)}`)}>{`${S(v.selPkg?.statusLabel)}`}</span></div>
<div className="zd-h591f4eb"><span className="zd-fw-600">{`${S(v.selPkg?.paid)} of ${S(v.selPkg?.days)} days`}</span>
<span className="zd-hb7262cf">{`${S(v.selPkg?.saved)} of ${S(v.selPkg?.total)}`}</span></div>
<div className="zd-hbc48aaa"><div style={css(`width: ${S(v.selPkg?.pct)}; height: 100%; background: #9A7410; border-radius: 999px`)}></div></div>
<span className="zd-heb64d35">{`Finishes about ${S(v.selPkg?.finish)} · ${S(v.selPkg?.missed)} days missed`}</span>
<details className="zd-h645e823"><summary className="zd-h8182ee4">{`See the ${S(v.selPkg?.count)} items`}</summary>
<ul className="zd-hc4752fe">{L(v.selPkg?.items).map((_it, $index) => (<Fragment key={$index}><li>{`${S(_it?.t)}`}</li></Fragment>))}</ul></details>
<button className="zd-hda6e2ab" type="button" onClick={E(v.removeSelPkg)}>{"Remove package"}</button></div></>) : null}
{" "}
{T(v.noSelPkg) ? (<><div className="zd-h889c1aa"><span className="zd-h80ebd54"><span className="zd-label-bold">{"Add a food package "}
<span className="zd-hc29afbe">{"· optional"}</span></span>
<span className="zd-heb64d35">{"Saved separately. They collect the items at the end."}</span></span>
<div className="zd-h6552271">{L(v.pkgChoices).map((_pc, $index) => (<Fragment key={$index}><button className="zd-hb91466d" type="button" onClick={E(_pc?.pick)}><span className="zd-label-bold">{`${S(_pc?.label)}`}</span>
<span className="zd-hbe93f99">{`${S(_pc?.sub)}`}</span></button></Fragment>))}</div></div></>) : null}
<div className="zd-h1bcb1d2"><div className="zd-h38d71a4"><span className="zd-ink-muted">{"Phone"}</span>
<span className="zd-fw-600">{`${S(v.sel?.phone)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Collector"}</span>
<span className="zd-fw-600">{`${S(v.sel?.col)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Joined"}</span>
<span className="zd-fw-600">{`${S(v.sel?.joined)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Status"}</span>
<span style={css(`font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 999px; background: ${S(v.sel?.sBg)}; color: ${S(v.sel?.sFg)}`)}>{`${S(v.sel?.status)}`}</span></div></div>
<div className="zd-h60496a0"><span className="zd-label-bold">{"Last payments"}</span>
{" "}
{L(v.sel?.pays).map((_p, $index) => (<Fragment key={$index}><div className="zd-hf2d44e0"><span className="zd-hb7262cf">{`${S(_p?.d)}`}</span>
<span className="zd-h64db568">{`+${S(_p?.a)}`}</span></div></Fragment>))}</div>
<div className="zd-hb6a1447"><button className="zd-h9bf1a13" type="button">{"Edit plan"}</button>
<button className="zd-h5545f2c" type="button" onClick={E(v.custOpenDetails)}>{"See full details"}</button></div></div></aside></>) : null}
{" "}
{T(v.custDetailsOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="custDetailsTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle>
<path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="custDetailsTitle" className="zd-serif zd-h7180e3c">{"Full details"}</span>
<span className="zd-he85b53a">{`${S(v.sel?.name)} · ${S(v.sel?.id)}`}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.custCloseDetails)} aria-label="Close">{"×"}</button></div>
<div className="zd-h0183573">{T(v.custDetailsLoading) ? (<><span className="zd-ink-muted">{"Loading…"}</span></>) : null}
{" "}
{T(v.custViewing) ? (<>{T(v.custHasPhoto) ? (<><img src={A(v.custPhotoUrl)} alt="" style={{"width":"96px","height":"96px","borderRadius":"14px","objectFit":"cover","margin":"0 0 16px"}} /></>) : null}
<div className="zd-h1bcb1d2"><div className="zd-h38d71a4"><span className="zd-ink-muted">{"Full name"}</span>
<span className="zd-fw-600">{`${S(v.sel?.name)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Phone"}</span>
<span className="zd-fw-600">{`${S(v.sel?.phone)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Email"}</span>
<span className="zd-fw-600">{`${S(v.custEmailView)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Market"}</span>
<span className="zd-fw-600">{`${S(v.sel?.market)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Collector"}</span>
<span className="zd-fw-600">{`${S(v.sel?.col)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Holds"}</span>
<span className="zd-fw-600">{`${S(v.sel?.daily)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Status"}</span>
<span className="zd-fw-600">{`${S(v.sel?.status)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Joined"}</span>
<span className="zd-fw-600">{`${S(v.sel?.joined)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"What people call them"}</span>
<span className="zd-fw-600">{`${S(v.custNicknameView)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"BVN"}</span>
<span className="zd-fw-600">{`${S(v.custBvnView)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"NIN"}</span>
<span className="zd-fw-600">{`${S(v.custNinView)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"State of origin"}</span>
<span className="zd-fw-600">{`${S(v.custOriginView)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"LGA of origin"}</span>
<span className="zd-fw-600">{`${S(v.custLgaView)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"State of residence"}</span>
<span className="zd-fw-600">{`${S(v.custResidenceView)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Home address"}</span>
<span className="zd-fw-600">{`${S(v.custAddressView)}`}</span></div></div></>) : null}
{" "}
{T(v.custEditing) ? (<><div className="zd-hd923648"><label className="zd-hd25955b">{"Email"}
<input className="zd-h064139a" type="email" value={V(v.custDraftEmail)} onChange={E(v.custOnEmail)} /></label>
{" "}
<label className="zd-hd25955b">{"What people call them"}
<input className="zd-h064139a" type="text" value={V(v.custDraftNickname)} onChange={E(v.custOnNickname)} /></label>
{" "}
<label className="zd-hd25955b">{"BVN"}
<input className="zd-h064139a" type="text" inputMode="numeric" maxLength="11" value={V(v.custDraftBvn)} onChange={E(v.custOnBvn)} /></label>
{" "}
<label className="zd-hd25955b">{"NIN"}
<input className="zd-h064139a" type="text" inputMode="numeric" maxLength="11" value={V(v.custDraftNin)} onChange={E(v.custOnNin)} /></label>
{" "}
<label className="zd-hd25955b">{"State of origin"}
<input className="zd-h064139a" type="text" value={V(v.custDraftOrigin)} onChange={E(v.custOnOrigin)} /></label>
{" "}
<label className="zd-hd25955b">{"LGA of origin"}
<input className="zd-h064139a" type="text" value={V(v.custDraftLga)} onChange={E(v.custOnLga)} /></label>
{" "}
<label className="zd-hd25955b">{"State of residence"}
<input className="zd-h064139a" type="text" value={V(v.custDraftResidence)} onChange={E(v.custOnResidence)} /></label>
{" "}
<label className="zd-hd25955b">{"Home address"}
<input className="zd-h064139a" type="text" value={V(v.custDraftAddress)} onChange={E(v.custOnAddress)} /></label>
{" "}
<label className="zd-hd25955b">{"Photo"}
<input className="zd-h064139a" type="file" accept="image/jpeg,image/png" onChange={E(v.custOnPhoto)} /></label></div>
{T(v.custHasError) ? (<><div className="zd-h029b413" role="alert">{`${S(v.custError)}`}</div></>) : null}</>) : null}</div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6"></span>
{" "}
<span className="zd-h2be0d8f">{T(v.custViewing) ? (<><button className="zd-h9988270" type="button" onClick={E(v.custStartEdit)}>{"Edit details"}</button></>) : null}
{" "}
{T(v.custEditing) ? (<><button className="zd-h9988270" type="button" onClick={E(v.custCancelEdit)}>{"Cancel"}</button>
<button className="zd-h250eedc" type="button" onClick={E(v.custSave)}>{`${S(v.custSaveLabel)}`}</button></>) : null}
{" "}
{T(v.custViewing) ? (<><button className="zd-h250eedc" type="button" onClick={E(v.custCloseDetails)}>{"Done"}</button></>) : null}</span></div></div></div></>) : null}</div></div></>) : null}
{" "}
{" "}
{T(v.v?.withdrawals) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Transactions"}</span>
<h1 className="zd-hc2d679a">{"Withdrawals"}</h1>
<span className="zd-ha5e900e">{"Payouts at maturity and at will. Notice is 48 hours, and nothing is deducted — the saver collects the balance plus any interest."}</span></div>
<div className="zd-hcf1604d"><button className="zd-h250eedc" type="button" onClick={E(v.wnOpenModal)}>{"New request"}</button>
<div className="zd-h44b5530"><span className="zd-label-sm">{"Waiting"}</span>
<span className="zd-h1c7b083">{`${S(v.pendingTotal)}`}</span></div>
<div className="zd-h44b5530"><span className="zd-label-sm">{"Approved today"}</span>
<span className="zd-hf09df1c">{`${S(v.approvedTotal)}`}</span></div></div></div>
<div className="zd-h9e9b12d">{L(v.wTabs).map((_t, $index) => (<Fragment key={$index}>{T(_t?.on) ? (<><button className="zd-hb9933db" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-h96884bd">{`${S(_t?.count)}`}</span></button></>) : null}
{" "}
{T(_t?.off) ? (<><button className="zd-he83770c" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-hafa527d">{`${S(_t?.count)}`}</span></button></>) : null}</Fragment>))}</div>
{T(v.wEmpty) ? (<><div className="zd-h49411b6">{"No requests here yet."}</div></>) : null}
<div className="zd-h1cb0073"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"CUSTOMER"}</th>
<th className="zd-th">{"CARD"}</th>
<th className="zd-th">{"TYPE"}</th>
<th className="zd-th-right">{"AMOUNT"}</th>
<th className="zd-th-right">{"CO-OP KEPT"}</th>
<th className="zd-th-right">{"PAYS OUT"}</th>
<th className="zd-th">{"PAYABLE FROM"}</th>
<th className="zd-hb720127">{"NOTICE"}</th>
<th className="zd-th">{"STATUS"}</th>
<th className="zd-h42cc44c"><span className="zd-sr-only">{"Actions"}</span></th></tr></thead>
<tbody>{L(v.wList).map((_w, $index) => (<Fragment key={$index}><tr><td data-l="CUSTOMER" className="zd-td"><span className="zd-row-c-10"><span className="zd-h655aac2">{`${S(_w?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_w?.name)}`}</span>
<span className="zd-label-sm">{`${S(_w?.market)}`}</span>
{T(_w?.hasAskedBy) ? (<><span className="zd-label-sm">{`${S(_w?.askedBy)}`}</span></>) : null}</span></span></td>
<td className="zd-td" data-l="CARD"><span className="zd-col"><span className="zd-mono-sm">{`${S(_w?.account)}`}</span>
<span className="zd-label-sm">{`${S(_w?.product)} · ${S(_w?.term)}`}</span></span></td>
<td className="zd-td" data-l="TYPE"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; white-space: nowrap; background: ${S(_w?.tBg)}; color: ${S(_w?.tFg)}`)}>{`${S(_w?.type)}`}</span></td>
<td className="zd-h9a2819d" data-l="AMOUNT">{`${S(_w?.amt)}`}</td>
<td className="zd-h9a2819d" data-l="CO-OP KEPT">{T(_w?.hasInterest) ? (<><span className="zd-acct-int">{`${S(_w?.interest)}`}</span></>) : null}
{T(_w?.noInterest) ? (<><span className="zd-label-sm">{"Already kept"}</span></>) : null}</td>
<td data-fig="" className="zd-h9a2819d" data-l="PAYS OUT">{`${S(_w?.payout)}`}</td>
<td className="zd-h4207759" data-l="PAYABLE FROM">{`${S(_w?.payableFrom)}`}</td>
<td data-l="NOTICE" className="zd-td"><span className="zd-h8e49db7"><span className="zd-h5437130"><span className="zd-fw-600">{`${S(_w?.noticeLabel)}`}</span>
<span className="zd-hc922065">{`${S(_w?.noticeRight)}`}</span></span>
<span className="zd-h3e8cb8b"><span style={css(`display: block; width: ${S(_w?.pct)}; height: 100%; border-radius: 999px; background: ${S(_w?.barC)}`)}></span></span></span></td>
<td data-l="STATUS" className="zd-td"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; white-space: nowrap; background: ${S(_w?.sBg)}; color: ${S(_w?.sFg)}`)}>{`${S(_w?.stLabel)}`}</span></td>
<td className="zd-hfffd6c0"><button type="button" onClick={E(_w?.toggle)} aria-haspopup="menu" aria-expanded={A(_w?.expanded)} aria-label={A(_w?.menuLabel)} className="zd-adm-rowmenu" style={css(`border-color: ${S(_w?.dotBd)}; background: ${S(_w?.dotBg)}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"></circle>
<circle cx="12" cy="12" r="1.8"></circle>
<circle cx="12" cy="19" r="1.8"></circle></svg></button>
{" "}
{T(_w?.menuOpen) ? (<><div className="zd-h34eab25" role="menu">{L(_w?.acts).map((_ac, $index) => (<Fragment key={$index}><button type="button" role="menuitem" onClick={E(_ac?.fn)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; color: ${S(_ac?.fg)}; padding: 10px 12px; min-height: 40px; border-radius: 10px; display: flex; align-items: center; gap: 10px; text-align: left; white-space: nowrap`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(_ac?.icon)}></path></svg>
{`${S(_ac?.label)}`}</button></Fragment>))}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_w?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table>
<div className="zd-h263d354"><span>{`${S(v.wFoot)}`}</span>
<span className="zd-h8ac5517"><button className="zd-hcad760c" type="button" disabled>{"Previous"}</button>
<button className="zd-hcad760c" type="button" disabled>{"Next"}</button></span></div></div></div></>) : null}
{" "}
{" "}
{T(v.v?.ledger) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Transactions"}</span>
<h1 className="zd-hc2d679a">{"Posting ledger"}</h1>
<span className="zd-ha5e900e">{"Every daily contribution posted by collectors"}</span></div>
<button className="zd-h7978d49" type="button" onClick={E(v.pcOpenFn)}>{"+ Post collection"}</button></div>
<div className="zd-hdbdce6e"><div className="zd-h6d6dfea"><span className="zd-h80ebd54"><span className="zd-he4c3d41">{"Posted per day"}</span>
<span className="zd-hbe2acbf">{`${S(v.pgLedger?.cap)}`}</span></span>
{" "}
<span className="zd-h20487c5">{L(v.pgLedger?.stats).map((_st, $index) => (<Fragment key={$index}><span className="zd-col"><span className="zd-serif" style={css(`font-family: Fraunces, Georgia, serif; font-size: 22px; font-weight: 600; color: ${S(_st?.fg)}`)}>{`${S(_st?.v)}`}</span>
<span className="zd-label-sm">{`${S(_st?.l)}`}</span></span></Fragment>))}</span>
{" "}
{T(v.pgLedger?.hasLegend) ? (<><span className="zd-hd42bc1e">{L(v.pgLedger?.legend).map((_lg, $index) => (<Fragment key={$index}><span className="zd-row-c-6"><span style={css(`width: 10px; height: 10px; border-radius: 3px; background: ${S(_lg?.c)}`)}></span>
{`${S(_lg?.label)}`}</span></Fragment>))}</span></>) : null}</div>
<div className="zd-hca21df3"><div className="zd-h8180b0a" onMouseMove={E(v.pgLedger?.mk?.onMove)} onClick={E(v.pgLedger?.mk?.onMove)} onMouseLeave={E(v.pgLedger?.mk?.onLeave)}><svg className="zd-h02a553c" viewBox="0 0 600 150" preserveAspectRatio="none" role="img" aria-label={A(v.pgLedger?.aria)}><defs><linearGradient id="zdLedgerWave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E3B93C" stopOpacity="0.35"></stop>
<stop offset="1" stopColor="#E3B93C" stopOpacity="0"></stop></linearGradient></defs>
<path d="M0 37.5H600M0 75H600M0 112.5H600" stroke="#F2EADA" strokeWidth="1" vectorEffect="non-scaling-stroke"></path>
<path d={A(v.pgLedger?.area)} fill="url(#zdLedgerWave)"></path>
<path d={A(v.pgLedger?.line)} fill="none" stroke="#9A7410" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"></path></svg>
{T(v.pgLedger?.mk?.hasMark) ? (<><span aria-hidden="true" style={css(`position: absolute; top: 0; bottom: 0; left: ${S(v.pgLedger?.mk?.mx)}; border-left: 1.5px dashed #9A7410; pointer-events: none`)}></span>
<span aria-hidden="true" style={css(`position: absolute; left: ${S(v.pgLedger?.mk?.mx)}; top: ${S(v.pgLedger?.mk?.my)}; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #FFFFFF; border: 3.5px solid #9A7410; box-sizing: border-box; box-shadow: 0 2px 6px rgba(26,18,5,0.35); pointer-events: none`)}></span>
<span role="status" style={css(`position: absolute; left: ${S(v.pgLedger?.mk?.tipL)}; top: ${S(v.pgLedger?.mk?.tipT)}; transform: translate(-50%, -100%); margin-top: -14px; background: #1A1205; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none; box-shadow: 0 8px 18px -8px rgba(13,13,13,0.5); z-index: 5`)}><span className="zd-he592cb0">{`${S(v.pgLedger?.mk?.tipLabel)}`}</span>
{`${S(v.pgLedger?.mk?.tipVal)}`}</span></>) : null}</div>
<div className="zd-hbb6d887" aria-hidden="true">{L(v.pgLedger?.ticks).map((_tk, $index) => (<Fragment key={$index}><span>{`${S(_tk?.t)}`}</span></Fragment>))}</div></div></div>
{T(v.lgToastOn) ? (<><div className="zd-h3771ab3" role="status"><span className="zd-hd2dc0a7">{`${S(v.lgToast)}`}</span>
<button className="zd-h2d45222" type="button" onClick={E(v.lgCloseToast)} aria-label="Dismiss">{"×"}</button></div></>) : null}
<div className="zd-h419152c"><div className="zd-adm-chiprow">{L(v.lgTabs).map((_t, $index) => (<Fragment key={$index}>{T(_t?.on) ? (<><button className="zd-hb9933db" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-h159f3ed">{`${S(_t?.count)}`}</span></button></>) : null}
{" "}
{T(_t?.off) ? (<><button className="zd-he83770c" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-hafa527d">{`${S(_t?.count)}`}</span></button></>) : null}</Fragment>))}</div>
<label className="zd-h849b96e"><span className="zd-sr-only">{"Collector"}</span>
<span className="zd-h2e46ab8"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4 2v-8z"></path></svg></span>
<select className="zd-h08a3314" value={V(v.lgCol)} onChange={E(v.lgPickCol)}>{L(v.lgCols).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
{" "}
<span className="zd-h051f95e"><label className="zd-h0c1bd22">{"From"}
<input className="zd-h23e40ee" type="date" value={V(v.lgFrom)} onChange={E(v.onLgFrom)} /></label>
<label className="zd-h0c1bd22">{"To"}
<input className="zd-h23e40ee" type="date" value={V(v.lgTo)} onChange={E(v.onLgTo)} /></label>
{T(v.lgRanged) ? (<><button className="zd-h9988270" type="button" onClick={E(v.lgClearRange)}>{"Clear"}</button></>) : null}</span></div>
<div className="zd-h215af94"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"REFERENCE"}</th>
<th className="zd-th">{"CUSTOMER"}</th>
<th className="zd-th">{"COLLECTOR"}</th>
<th className="zd-th">{"METHOD"}</th>
<th className="zd-th">{"DATE"}</th>
<th className="zd-th-right">{"AMOUNT"}</th>
<th className="zd-th">{"STATUS"}</th>
<th className="zd-ha9dd156"><span className="zd-sr-only">{"Actions"}</span></th></tr></thead>
<tbody>{L(v.lgRows).map((_r, $index) => (<Fragment key={$index}><tr><td className="zd-h24c5bdb" data-l="REFERENCE">{`${S(_r?.ref)}`}</td>
<td className="zd-h1dd1a4e" data-l="CUSTOMER">{`${S(_r?.cust)}`}</td>
<td className="zd-h6c912f5" data-l="COLLECTOR">{`${S(_r?.col)}`}</td>
<td className="zd-h6c912f5" data-l="METHOD">{`${S(_r?.method)}`}</td>
<td className="zd-h6c912f5" data-l="DATE">{`${S(_r?.date)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="AMOUNT">{`${S(_r?.amt)}`}</td>
<td className="zd-h5b11f53" data-l="STATUS"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}`)}>{`${S(_r?.status)}`}</span></td>
<td className="zd-h4eb4a38"><button type="button" onClick={E(_r?.toggle)} aria-haspopup="menu" aria-expanded={A(_r?.expanded)} aria-label={A(_r?.menuLabel)} className="zd-adm-rowmenu" style={css(`border-color: ${S(_r?.dotBd)}; background: ${S(_r?.dotBg)}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"></circle>
<circle cx="12" cy="12" r="1.8"></circle>
<circle cx="12" cy="19" r="1.8"></circle></svg></button>
{" "}
{T(_r?.menuOpen) ? (<><div className="zd-h4db961c" role="menu">{T(_r?.canApprove) ? (<><button className="zd-h22f275e" type="button" role="menuitem" onClick={E(_r?.approve)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>
{"Approve posting"}</button></>) : null}
{" "}
{T(_r?.canFlag) ? (<><button className="zd-h5881cf3" type="button" role="menuitem" onClick={E(_r?.flag)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>
{`${S(_r?.flagLabel)}`}</button></>) : null}
{" "}
{T(_r?.canRestore) ? (<><button className="zd-h22f275e" type="button" role="menuitem" onClick={E(_r?.restore)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3"></path></svg>
{"Restore — puts the money back"}</button></>) : null}
{" "}
{T(_r?.canPend) ? (<><button className="zd-ha5d336c" type="button" role="menuitem" onClick={E(_r?.pend)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="M12 7v5l3 2"></path></svg>
{"Set back to pending"}</button></>) : null}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_r?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table>
<div className="zd-h17deab1"><span className="zd-ink-muted">{`${S(v.lgCount)}`}</span>
<span className="zd-fw-700">{`Total ${S(v.lgTotal)}`}</span></div></div>

{" "}
{T(v.woOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="woTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="woTitle" className="zd-serif zd-h7180e3c">{"Write off the shortfall"}</span>
<span className="zd-he85b53a">{"Give up on what this round still owes."}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.woClose)} aria-label="Close">{"\u00d7"}</button></div>
<div className="zd-h0183573"><div className="zd-on-file"><span className="zd-on-file-title">{`${S(v.woName)}`}</span>
{L(v.woFacts).map((_f, $index) => (<Fragment key={$index}><div className="zd-kyc-row"><span className="zd-label-sm">{`${S(_f?.label)}`}</span>
<span className="zd-fw-600">{`${S(_f?.value)}`}</span></div></Fragment>))}</div>
<div className="zd-h3717111"><span className="zd-hab9f819">{"Being written off"}</span>
<span className="zd-h33e938d">{`${S(v.woAmount)}`}</span></div>
<span className="zd-days-bad">{`${S(v.woWarn)}`}</span>
<label className="zd-hd25955b">{"Why (optional)"}
<input className="zd-h064139a" type="text" value={V(v.woNote)} onChange={E(v.onWoNote)} placeholder="e.g. Three weeks, nothing back" /></label></div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6">{"Nothing is being decided about the figure \u2014 only about whether to keep chasing it."}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.woClose)}>{"Cancel"}</button>
{" "}
<button className="zd-hbb4fefb" type="button" onClick={E(v.woSave)}>{`Write off ${S(v.woAmount)}`}</button></span></div></div></div></>) : null}
{" "}
{T(v.amOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="amTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="amTitle" className="zd-serif zd-h7180e3c">{"Correct the days and approve"}</span>
<span className="zd-he85b53a">{"The collector marked the wrong number of boxes. Put it right here \u2014 the money follows the card\u2019s daily amount."}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.amClose)} aria-label="Close">{"\u00d7"}</button></div>
<div className="zd-h0183573"><div className="zd-facts-2"><div className="zd-h3717111"><span className="zd-hab9f819">{"Saver"}</span>
<span className="zd-h8ce5991">{`${S(v.amCust)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"On record"}</span>
<span className="zd-h8ce5991">{`${S(v.amWasMoney)}`}</span>
<span className="zd-label-sm">{`${S(v.amWas)} \u00b7 ${S(v.amDaily)}`}</span></div></div>
<label className="zd-hd25955b">{"How many days did they actually pay for?"}
<input className="zd-h064139a" type="text" inputMode="numeric" value={V(v.amDays)} onChange={E(v.onAmDays)} placeholder="0" /></label>
<span className="zd-label-sm">{`That comes to ${S(v.amMoney)}`}</span>
{T(v.amTooMany) ? (<><span className="zd-days-bad">{"A saver can pay up to 31 days at a time."}</span></>) : null}
{T(v.amSame) ? (<><span className="zd-label-sm">{"Same as the figure on record \u2014 approving leaves it as it is."}</span></>) : null}
<label className="zd-hd25955b">{"Why (optional)"}
<input className="zd-h064139a" type="text" value={V(v.amNote)} onChange={E(v.onAmNote)} placeholder="e.g. Saver paid 5 days, collector marked 2" /></label></div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6">{`${S(v.amRef)}`}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.amClose)}>{"Cancel"}</button>
{" "}
{T(v.amOk) ? (<><button className="zd-h250eedc" type="button" onClick={E(v.amSubmit)}>{`Approve ${S(v.amMoney)}`}</button></>) : null}
{" "}
{T(v.amNotOk) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Say how many days"}</button></>) : null}</span></div></div></div></>) : null}
{" "}
{T(v.pcIsOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="pcTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="pcTitle" className="zd-serif zd-h7180e3c">{"Post a collection"}</span>
<span className="zd-he85b53a">{"Record money a collector took from a saver. It goes to the ledger for approval."}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.pcClose)} aria-label="Close">{"×"}</button></div>
<div className="zd-h0183573"><div className="zd-col-6"><label className="zd-h3f82932" htmlFor="pcSaver">{"Saver"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle>
<path d="m20 20-3.5-3.5"></path></svg></span>
{" "}
<input id="pcSaver" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.pcListExp)} aria-controls="pcSaverList" autoComplete="off" value={V(v.pcQ)} onChange={E(v.pcOnQ)} onFocus={E(v.pcOpenList)} placeholder="Search by name, ID or market" style={css(`font: inherit; font-size: 14.5px; padding: 10px 12px; border-radius: 12px; border: 1px solid #DDE3EA; background: #FFFFFF; color: #1A1205; min-height: 44px; box-sizing: border-box; width: 100%; padding-left: 38px; padding-right: 44px; border: 1.5px solid ${S(v.pcQBd)}`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.pcToggleList)} aria-label="Show all savers"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.pcChevron)}></path></svg></button></div>
{T(v.pcListOpen) ? (<><div className="zd-h85e1f28" id="pcSaverList" role="listbox" aria-label="Savers"><div className="zd-h5ad0fc4">{L(v.pcMatches).map((_m, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_m?.sel)} onClick={E(_m?.pick)} style={css(`border: 0; background: ${S(_m?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; gap: 10px; padding: 8px 10px; min-height: 50px; border-radius: 12px; color: #1A1205`)}><span className="zd-h1864cb9">{`${S(_m?.ini)}`}</span>
<span className="zd-h00b13b9"><span className="zd-h48f8520">{`${S(_m?.name)}`}</span>
<span className="zd-label-sm">{`${S(_m?.id)} · ${S(_m?.market)}`}</span></span>
<span className="zd-h9015e24">{`${S(_m?.daily)}/day`}</span></button></Fragment>))}
{" "}
{T(v.pcNoMatch) ? (<><span className="zd-hd254da6">{`No saver matches “${S(v.pcQ)}”.`}</span></>) : null}</div></div></>) : null}</div>
{T(v.pcEmpty) ? (<><div className="zd-h6a6f5e5"><span className="zd-h0e8144e"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"></circle>
<path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6"></path></svg></span>
<span className="zd-h2031001">{"Pick a saver to start"}</span>
<span className="zd-h67a238c">{"Type a name, customer ID or market above. The cards they are running will show here."}</span></div></>) : null}
{" "}
{T(v.pcHas) ? (<><div className="zd-h4fdf40a"><div className="zd-hcf323d7">{L(v.pcFacts).map((_f, $index) => (<Fragment key={$index}><span className="zd-col"><span className="zd-h2031001">{`${S(_f?.v)}`}</span>
<span className="zd-label-sm">{`${S(_f?.l)}`}</span></span></Fragment>))}</div>
{T(v.pcHasPkg) ? (<><div className="zd-col-6"><span className="zd-h3f82932">{"Which card?"}</span>
<div className="zd-h87afb81" role="group" aria-label="Which card">{L(v.pcTargets).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 13.5px; font-weight: 600; padding: 9px 10px; min-height: 40px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div>
<span className="zd-label-sm">{"A saver may run more than one card, so pick which this payment marks."}</span></div></>) : null}
<div className="zd-h77a1770"><label className="zd-hd25955b">{"How many days?"}
<input className="zd-h1b49fda" type="number" min="1" id="pc-days" value={V(v.pcAmount)} onChange={E(v.pcOnAmount)} /></label></div>
{T(v.pcTooMany) ? (<><span className="zd-hd254da6">{`${S(v.pcTooManyNote)}`}</span></>) : null}
{T(v.pcWillSpill) ? (<><span className="zd-label-sm">{`Only ${S(v.pcDaysLeft)} left on this card — the rest goes on the next one.`}</span></>) : null}
<div className="zd-col-6"><span className="zd-h3f82932">{"Quick picks"}</span>
<div className="zd-h87afb81" role="group" aria-label="Quick day counts">{L(v.pcChips).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 13.5px; font-weight: 600; padding: 9px 10px; min-height: 40px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div>
<span className="zd-label-sm">{"The amount follows from the card’s daily figure. Paying ahead is normal."}</span></div>
<div className="zd-col-6"><span className="zd-h3f82932">{"How was it paid?"}</span>
<div className="zd-h87afb81" role="group" aria-label="Payment method">{L(v.pcMethods).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 13.5px; font-weight: 600; padding: 9px 10px; min-height: 40px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div></div>
<div className="zd-h77a1770"><label className="zd-hd25955b">{"Collector"}
<select className="zd-hb4ff84c" value={V(v.pcCol)} onChange={E(v.pcOnCol)}>{L(v.pcCols).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.v)}`}</option></Fragment>))}</select></label>
{" "}
<label className="zd-hd25955b">{"Date"}
<input className="zd-hb4ff84c" type="date" value={V(v.pcDate)} onChange={E(v.pcOnDate)} /></label></div>
<label className="zd-hd25955b">{"Note "}
<span className="zd-ha184580">{"(optional)"}</span>
<input className="zd-hb4ff84c" type="text" placeholder="e.g. Paid for Friday and Saturday" /></label></div></>) : null}</div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6">{`${S(v.pcSummary)}`}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.pcClose)}>{"Cancel"}</button>
{" "}
{T(v.pcReady) ? (<><button className="zd-h250eedc" type="button" onClick={E(v.pcSubmit)}>{"Post collection"}</button></>) : null}
{" "}
{T(v.pcNotReady) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Post collection"}</button></>) : null}</span></div></div></div></>) : null}</div></>) : null}
{" "}
{" "}
{T(v.v?.team) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Users"}</span>
<h1 className="zd-hc2d679a">{"Staff"}</h1>
<span className="zd-ha5e900e">{"Admins and collectors, their markets and today’s round"}</span></div>
<div className="zd-ha6482e8"><div className="zd-h44b5530"><span className="zd-label-sm">{"On duty today"}</span>
<span className="zd-hf09df1c">{`${S(v.staffOnDuty)}`}</span></div>
<div className="zd-h44b5530"><span className="zd-label-sm">{"On leave"}</span>
<span className="zd-h1c7b083">{`${S(v.staffLeave)}`}</span></div>
<button className="zd-h7978d49" type="button" onClick={E(v.goStaffOnboard)}>{"+ Add staff"}</button></div></div>
<div className="zd-h419152c"><div className="zd-adm-chiprow">{L(v.staffTabs).map((_t, $index) => (<Fragment key={$index}>{T(_t?.on) ? (<><button className="zd-hb9933db" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-h96884bd">{`${S(_t?.count)}`}</span></button></>) : null}
{" "}
{T(_t?.off) ? (<><button className="zd-he83770c" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-hafa527d">{`${S(_t?.count)}`}</span></button></>) : null}</Fragment>))}</div>
<span className="zd-ha8bc982">{"Showing 9 of 18 staff"}</span></div>
{T(v.staffToastOn) ? (<><div className="zd-hc542e64" role="status"><span className="zd-hd2dc0a7">{`${S(v.staffToast)}`}</span>
{T(v.staffCanUndo) ? (<><button className="zd-hba30c9a" type="button" onClick={E(v.staffUndo)}>{"Undo"}</button></>) : null}
<button className="zd-h2d45222" type="button" onClick={E(v.staffCloseToast)} aria-label="Dismiss">{"×"}</button></div></>) : null}
<div className="zd-h7841689"><div className="zd-h6ac686f"><table className="zd-nowrap zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"STAFF"}</th>
<th className="zd-th">{"ROLE"}</th>
<th className="zd-th">{"MARKETS"}</th>
<th className="zd-hb720127">{"TODAY’S ROUND"}</th>
<th className="zd-th">{"STATUS"}</th></tr></thead>
<tbody>{L(v.staffList).map((_st, $index) => (<Fragment key={$index}><tr style={css(`background: ${S(_st?.rowBg)}; opacity: ${S(_st?.op)}`)}><td className="zd-h9d7a188" data-l="STAFF"><button className="zd-h68b27ce" type="button" onClick={E(_st?.open)} aria-label={A(_st?.openLabel)}><span style={css(`width: 36px; height: 36px; border-radius: 50%; background: ${S(_st?.avBg)}; color: ${S(_st?.avFg)}; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: 0 0 auto`)}>{`${S(_st?.ini)}`}</span>
<span className="zd-col"><span className="zd-h025ae58">{`${S(_st?.name)}`}</span>
<span className="zd-label-sm">{`${S(_st?.phone)}`}</span></span></button></td>
<td className="zd-td" data-l="ROLE"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_st?.rBg)}; color: ${S(_st?.rFg)}`)}>{`${S(_st?.role)}`}</span></td>
<td className="zd-h3821e53" data-l="MARKETS">{`${S(_st?.markets)}`}</td>
<td className="zd-td" data-l="TODAY’S ROUND">{T(_st?.hasRound) ? (<><span className="zd-col-6"><span className="zd-h08d7e56">{`${S(_st?.got)}`}
<span className="zd-h6ce50fa">{` / ${S(_st?.exp)}`}</span></span>
<span className="zd-hb953d5f"><span style={css(`display: block; width: ${S(_st?.pct)}; height: 100%; border-radius: 999px; background: ${S(_st?.bar)}`)}></span></span></span></>) : null}
{T(_st?.noRound) ? (<><span className="zd-hbe2acbf">{`${S(_st?.roundNote)}`}</span></>) : null}</td>
<td className="zd-td" data-l="STATUS"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_st?.sBg)}; color: ${S(_st?.sFg)}`)}>{`${S(_st?.status)}`}</span></td></tr></Fragment>))}</tbody></table></div>
{T(v.noStaffSel) ? (<><aside className="zd-h6b5a039" aria-label="Today at a glance"><div className="zd-h933e69f"><div className="zd-h3607c3b"><span className="zd-hc4d1fb6">{"Today’s collections"}</span>
<button className="zd-h0d847e1" type="button" onClick={E(v.go?.remittance)}>{"View more"}</button></div>
<div className="zd-h950c7e9"><div className="zd-h7d731fd"><span className="zd-label-sm">{"Collected"}</span>
<span className="zd-he59cae4">{`${S(v.staffFlow?.got)} `}
<span className="zd-ink-green">{"↗"}</span></span></div>
<div className="zd-hcb6213e"><span className="zd-label-sm">{"Target"}</span>
<span className="zd-he59cae4">{`${S(v.staffFlow?.exp)}`}</span></div></div>
<div className="zd-h6d1162b"><div className="zd-h9f083a3" role="img" aria-label={A(v.staffFlow?.aria)}><div style={css(`width: 206px; height: 206px; border-radius: 50%; background: ${S(v.staffFlow?.ring)}; display: flex; align-items: center; justify-content: center`)}><div className="zd-h3a134d7"><span className="zd-label-sm">{"Target reached"}</span>
<span className="zd-hadd9829">{`${S(v.staffFlow?.pct)}`}</span></div></div></div></div>
<div className="zd-hcf62965"><span className="zd-row-c-6"><span className="zd-h0f30af8"></span>
{`Collected (${S(v.staffFlow?.pct)})`}</span>
<span className="zd-row-c-6"><span className="zd-h5f82479"></span>
{`Still to collect (${S(v.staffFlow?.left)})`}</span></div></div>
<div className="zd-h933e69f"><div className="zd-h3607c3b"><span className="zd-he4c3d41">{"Collectors today"}</span>
<button className="zd-h27e219e" type="button" onClick={E(v.go?.remittance)}>{"Remittance →"}</button></div>
{L(v.collectors).map((_c, $index) => (<Fragment key={$index}><div className="zd-hbe81dad"><div className="zd-row-c-12"><span className="zd-h655aac2">{`${S(_c?.ini)}`}</span>
<span className="zd-h5a9b74f"><span className="zd-h48f8520">{`${S(_c?.name)}`}</span>
<span className="zd-label-sm">{`${S(_c?.market)}`}</span></span>
<span className="zd-h9a6a2b8">{`${S(_c?.got)}`}
<span className="zd-h6ce50fa">{` / ${S(_c?.exp)}`}</span></span></div>
<div className="zd-he740de4"><div style={css(`width: ${S(_c?.pct)}; height: 100%; border-radius: 999px; background: ${S(_c?.bar)}`)}></div></div></div></Fragment>))}</div></aside></>) : null}
{" "}
{T(v.hasStaffSel) ? (<><aside className="zd-hb634728" aria-label="Staff profile"><div className="zd-h85153cd"><div className="zd-hbcc9bfa"><span className="zd-h068a1d7">{`${S(v.staffSel?.ini)}`}</span>
<button className="zd-h48bc887" type="button" onClick={E(v.closeStaff)} aria-label="Close staff profile">{"×"}</button></div>
<div className="zd-col"><span className="zd-h1645841">{`${S(v.staffSel?.name)}`}</span>
<span className="zd-h7b04564">{`${S(v.staffSel?.role)} · since ${S(v.staffSel?.since)}`}</span></div></div>
<div className="zd-h4bcace5">{T(v.staffViewing) ? (<><div className="zd-hcc8a6ab"><div className="zd-h1bcb1d2"><div className="zd-hc81e2ba"><span className="zd-ink-muted">{"Markets"}</span>
<span className="zd-h8216a9a">{`${S(v.staffSel?.markets)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Phone"}</span>
<span className="zd-fw-600">{`${S(v.staffSel?.phone)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Status"}</span>
<span style={css(`font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 999px; background: ${S(v.staffSel?.sBg)}; color: ${S(v.staffSel?.sFg)}`)}>{`${S(v.staffSel?.status)}`}</span></div></div>
{T(v.staffSel?.hasRound) ? (<><div className="zd-he1354d3"><span className="zd-h591f4eb"><span className="zd-fw-600">{"Today’s round"}</span>
<span className="zd-ink-muted">{`${S(v.staffSel?.pct)}`}</span></span>
<span className="zd-h1c7b083">{`${S(v.staffSel?.got)}`}
<span className="zd-hb3d7fc5">{` of ${S(v.staffSel?.exp)}`}</span></span>
<span className="zd-hb3ce224"><span style={css(`display: block; width: ${S(v.staffSel?.pct)}; height: 100%; border-radius: 999px; background: ${S(v.staffSel?.bar)}`)}></span></span></div></>) : null}
<div className="zd-h60496a0"><span className="zd-label-bold">{"Recent postings"}</span>
{" "}
{L(v.staffSel?.posts).map((_p, $index) => (<Fragment key={$index}><div className="zd-hb34513b"><span className="zd-col"><span className="zd-fw-600">{`${S(_p?.cust)}`}</span>
<span className="zd-ink-muted">{`${S(_p?.date)}`}</span></span>
<span className="zd-h64db568">{`+${S(_p?.amt)}`}</span></div></Fragment>))}
{" "}
{T(v.staffSel?.noPosts) ? (<><span className="zd-h19ddd54">{"No postings. Admins approve postings but don’t collect."}</span></>) : null}</div>
<div className="zd-on-file"><span className="zd-on-file-title">{"On file"}</span>
<div className="zd-on-file-grid">{L(v.staffOnFile).map((_f, $index) => (<Fragment key={$index}><div className="zd-on-file-cell"><span className="zd-label-sm">{`${S(_f?.label)}`}</span>
<span className="zd-on-file-value">{`${S(_f?.value)}`}</span></div></Fragment>))}</div></div>
{" "}
<div className="zd-on-file"><span className="zd-on-file-title">{"Identity & KYC"}</span>
{T(v.stKycBusy) ? (<><span className="zd-label-sm">{"Loading\u2026"}</span></>) : null}
{T(v.stKycFailed) ? (<><span className="zd-days-bad">{`Could not load it: ${S(v.stKycError)}`}</span></>) : null}
{T(v.stKycNone) ? (<><span className="zd-label-sm">{"Nothing on file for them yet."}</span></>) : null}
{L(v.stKycRows).map((_k, $index) => (<Fragment key={$index}><div className="zd-kyc-row"><span className="zd-label-sm">{`${S(_k?.label)}`}</span>
<span style={css(`font-weight: 600; text-align: right; overflow-wrap: anywhere; color: ${S(_k?.fg)}`)}>{`${S(_k?.value)}`}</span></div></Fragment>))}</div>
{" "}
<div className="zd-hb6a1447"><button className="zd-h9bf1a13" type="button" onClick={E(v.go?.ledger)}>{"Open ledger"}</button>
<button className="zd-h5545f2c" type="button" onClick={E(v.staffSendCode)}>{`${S(v.staffSendCodeLabel)}`}</button></div>
{T(v.stPwOpen) ? (<><div className="zd-on-file"><label className="zd-hd25955b">{"New password"}
<input className="zd-h064139a" type="password" autoComplete="new-password" value={V(v.stPw)} onChange={E(v.onStPw)} placeholder="At least 8 characters" /></label>
{T(v.stPwShort) ? (<><span className="zd-days-bad">{"That is shorter than 8 characters."}</span></>) : null}
<span className="zd-label-sm">{"Setting it ends every session they have open."}</span>
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.stPwCancel)}>{"Cancel"}</button>
{T(v.stPwOk) ? (<><button className="zd-h250eedc" type="button" onClick={E(v.stPwSave)}>{"Set password"}</button></>) : null}
{T(v.stPwNotOk) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Set password"}</button></>) : null}</span></div></>) : null}
{T(v.staffSel?.canView) ? (<><button className="zd-h9bf1a13" type="button" onClick={E(v.staffSel?.viewApp)}>{"View their app \u2014 read only"}</button></>) : null}
<div className="zd-hab98f62"><button className="zd-h6ef0c1a" type="button" onClick={E(v.staffEdit)}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"></path></svg>
{"Edit"}</button>
{" "}
<button className="zd-hd346f52" type="button" onClick={E(v.staffSel?.suspendFn)}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.staffSel?.suspendIcon)}></path></svg>
{`${S(v.staffSel?.suspendLabel)}`}</button>
{" "}
<button className="zd-h42fb1ee" type="button" onClick={E(v.staffAskDel)}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"></path></svg>
{"Remove"}</button></div>
{" "}
{T(v.staffConfirming) ? (<><div className="zd-he1c2a79" role="alertdialog" aria-label="Confirm removal"><span className="zd-h195ef1b">{`${S(v.staffDelPosition)}`}</span>
<span className="zd-label-bold">{"Who takes their savers?"}</span>
<div className="zd-off-chips" role="group" aria-label="Who takes their savers">{L(v.staffDelOptions).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`border: 0; cursor: pointer; font: inherit; font-size: 13px; font-weight: 600; padding: 8px 14px; min-height: 38px; border-radius: 999px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div>
<span className="zd-label-sm">{`${S(v.staffDelNote)}`}</span>
<span className="zd-off-keep">{`${S(v.staffDelKeep)}`}</span>
<span className="zd-hebb743c"><button className="zd-h804f697" type="button" onClick={E(v.staffCancelDel)}>{"Cancel"}</button>
<button className="zd-hbb4fefb" type="button" onClick={E(v.staffDoDel)}>{`Remove ${S(v.staffDelName)}`}</button></span></div></>) : null}</div></>) : null}
{" "}
{T(v.staffEditing) ? (<><div className="zd-hbb54950"><span className="zd-h2031001">{"Edit staff details"}</span>
{" "}
<NameFields value={v.staffDraft?.nm || {}} onChange={v.staffOnNm} labelClass="zd-h02562a7" inputClass="zd-hb4ff84c" />
{T(v.staffNmBad) ? (<><span className="zd-label-sm" role="status">{"Give their first name and surname."}</span></>) : null}
{" "}
<label className="zd-h02562a7">{"Phone"}
<input className="zd-hb4ff84c" type="tel" value={V(v.staffDraft?.phone)} onChange={E(v.staffOnPhone)} /></label>
{" "}
<label className="zd-h02562a7">{"Role"}
<select className="zd-hb4ff84c" value={V(v.staffDraft?.role)} onChange={E(v.staffOnRole)}><option value="Collector">{"Collector"}</option>
<option value="Admin">{"Admin"}</option>
<option value="Super Admin">{"Super Admin"}</option></select></label>
{" "}
<label className="zd-h02562a7">{"Markets"}
<input className="zd-hb4ff84c" type="text" value={V(v.staffDraft?.markets)} onChange={E(v.staffOnMarkets)} /></label>
<div className="zd-hdc083ad"><button className="zd-hcdd0aa6" type="button" onClick={E(v.staffCancelEdit)}>{"Cancel"}</button>
<button className="zd-h7142ded" type="button" disabled={B(v.staffNmBad)} onClick={E(v.staffSaveEdit)}>{"Save changes"}</button></div></div></>) : null}</div></aside></>) : null}</div></div></>) : null}
{" "}
{" "}
{T(v.v?.onboarding) ? (<><div className="zd-h7722cf2"><div className="zd-he799f88"><span className="zd-hf27de16">{"Users"}</span>
<h1 className="zd-hc2d679a">{"Onboarding"}</h1>
<span className="zd-ha5e900e">{"Add a new customer or staff member in three steps"}</span></div>
<div className="zd-h47e7517"><div className="zd-hfc86b99"><ol className="zd-hd6b1a6f" aria-label="Steps">{L(v.obSteps).map((_sp, $index) => (<Fragment key={$index}><li className="zd-h9cefc92"><span style={css(`width: 32px; height: 32px; border-radius: 50%; border: 1.5px solid ${S(_sp?.circBd)}; background: ${S(_sp?.circBg)}; color: ${S(_sp?.circFg)}; font-size: 14px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: 0 0 auto`)}>{`${S(_sp?.n)}`}</span>
<span style={css(`font-size: 14px; font-weight: ${S(_sp?.lblW)}; color: ${S(_sp?.lblFg)}`)}>{`${S(_sp?.label)}`}</span></li></Fragment>))}</ol>
{T(v.obHasError) ? (<><div className="zd-h029b413" role="alert">{`${S(v.obError)}`}</div></>) : null}
{" "}
{T(v.ob1) ? (<><div className="zd-h4fdf40a"><span className="zd-hc7be1bb">{"Who are you adding?"}</span>
<div className="zd-h77a1770">{L(v.obTypes).map((_ty, $index) => (<Fragment key={$index}><button type="button" onClick={E(_ty?.pick)} aria-pressed={A(_ty?.pressed)} style={css(`cursor: pointer; font: inherit; text-align: left; border: 2px solid ${S(_ty?.bd)}; background: ${S(_ty?.bg)}; border-radius: 18px; padding: 20px; display: flex; flex-direction: column; gap: 6px; min-height: 120px; color: #1A1205`)}><span className="zd-h2b24b94">{`${S(_ty?.label)}`}</span>
<span className="zd-hc9dd5a5">{`${S(_ty?.sub)}`}</span></button></Fragment>))}</div>
<div className="zd-h98a9393"><button className="zd-h4789948" type="button" onClick={E(v.obNext)}>{"Continue →"}</button></div></div></>) : null}
{" "}
{T(v.ob2) ? (<><div className="zd-h9926c03"><span className="zd-hc7be1bb">{`${S(v.obTypeLabel)} details`}</span>
<div className="zd-hd923648"><NameFields value={v.obNm} onChange={v.obOnNm} labelClass="zd-hd25955b" inputClass="zd-h064139a" />
{" "}
{T(v.obCust) ? (<><label className="zd-hd25955b">{"What do people call them?"}
<span className="zd-hc29afbe">{" · optional"}</span>
<input className="zd-h064139a" type="text" placeholder="e.g. Mama Nkechi" value={V(v.obNickname)} onChange={E(v.obOnNickname)} /></label>
{" "}</>) : null}
<label className="zd-hd25955b">{"Phone number"}
<input className="zd-h064139a" type="tel" placeholder="0803 000 0000" value={V(v.obPhone)} onChange={E(v.obOnPhone)} /></label>
{" "}
{T(v.obCust) ? (<><label className="zd-hd25955b">{"Email "}
<span className="zd-hc29afbe">{"· optional"}</span>
<input className="zd-h064139a" type="email" placeholder="For savings and onboarding notices" value={V(v.obCustEmail)} onChange={E(v.obOnCustEmail)} /></label>
{" "}
<label className="zd-hd25955b">{"Market"}
<select className="zd-hb9dd10d" value={V(v.obMarketId)} onChange={E(v.obOnMarket)}>{L(v.obMarketOptions).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
{" "}
<label className="zd-hd25955b">{"Assigned collector"}
<select className="zd-hb9dd10d" value={V(v.obCollectorId)} onChange={E(v.obOnCollector)}>{L(v.obCollectorOptions).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
{" "}
{T(v.obMkEmpty) ? (<><div className="zd-ob-nomk zd-ob-nomk-cust"><span className="zd-ob-nomk-note">{`${S(v.obMkNote)}`}</span>
{" "}
{T(v.obMkHasFix) ? (<><button className="zd-h15b51cb" type="button" onClick={E(v.obMkFix)}>{"Go to Markets setup"}</button></>) : null}</div></>) : null}</>) : null}
{" "}
{T(v.obStaff) ? (<><label className="zd-hd25955b">{"Role"}
<select className="zd-hb9dd10d" value={V(v.obRole)} onChange={E(v.obOnRole)}><option value="agent">{"Agent (collector)"}</option>
<option value="admin">{"Admin"}</option>
<option value="manager">{"Manager"}</option>
<option value="accountant">{"Accountant"}</option>
<option value="cashier">{"Cashier"}</option>
<option value="secretary">{"Secretary"}</option></select></label>
{" "}
<label className="zd-hd25955b">{"Email"}
<input className="zd-h064139a" type="email" placeholder="name@businessgrowers.ng" value={V(v.obEmail)} onChange={E(v.obOnEmail)} /></label>
{" "}
{T(v.obIsAdmin) ? (<><label className="zd-hd25955b">{"Password"}
<input className="zd-h064139a" type="password" placeholder="Choose a strong password" value={V(v.obPassword)} onChange={E(v.obOnPassword)} /></label>
{T(v.obPasswordHasValue) ? (<><div className="zd-pwmeter"><div className="zd-pwmeter-bar">{L(v.obPwSegs).map((_seg, $index) => (<Fragment key={$index}><div className="zd-pwmeter-seg" style={css(`background:${S(_seg?.bg)}`)}></div></Fragment>))}</div>
<span className="zd-pwmeter-label" style={css(`color:${S(v.obPwLabelColor)}`)}>{`${S(v.obPwLabelText)}`}</span>
<p className="zd-pwmeter-missing">{`${S(v.obPwMissing)}`}</p></div></>) : null}</>) : null}
{" "}
<label className="zd-hd25955b">{"NIN"}
<input className="zd-h064139a" type="text" inputMode="numeric" maxLength="11" placeholder="11-digit National Identification Number" value={V(v.obNin)} onChange={E(v.obOnNin)} /></label></>) : null}</div>
{T(v.obStaff) ? (<><fieldset className="zd-hdfec044"><legend className="zd-hae838f6">{"KYC"}</legend>
<div className="zd-hd923648"><div style={css(`display: flex; flex-direction: column; gap: 6px; position: relative; z-index: ${S(v.obOrZ)}`)}><label className="zd-h3f82932" htmlFor="obStOrigin">{"State of origin"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<input id="obStOrigin" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.obOrExp)} aria-controls="obStOriginList" autoComplete="off" value={V(v.obOrQ)} onChange={E(v.obOrOnQ)} onFocus={E(v.obOrOpenList)} placeholder="Choose or type a state" style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.obOrBd)}; background: #FFFFFF; color: #1A1205; min-height: 44px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.obOrToggle)} aria-label="Show all states"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.obOrChevron)}></path></svg></button></div>
{T(v.obOrOpen) ? (<><div className="zd-hce5ab98" id="obStOriginList" role="listbox" aria-label="States"><div className="zd-h382aec3">{L(v.obOrMatches).map((_o, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_o?.sel)} onClick={E(_o?.pick)} style={css(`border: 0; background: ${S(_o?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 40px; border-radius: 10px; font-size: 14px; font-weight: ${S(_o?.fw)}; color: #1A1205`)}>{`${S(_o?.name)}`}</button></Fragment>))}
{" "}
{T(v.obOrNone) ? (<><span className="zd-hd254da6">{`No state matches “${S(v.obOrQ)}”.`}</span></>) : null}</div></div></>) : null}</div>
<div style={css(`display: flex; flex-direction: column; gap: 6px; position: relative; z-index: ${S(v.obLgZ)}`)}><label className="zd-h3f82932" htmlFor="obLgOrigin">{"Local government of origin"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<input id="obLgOrigin" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.obLgExp)} aria-controls="obLgOriginList" autoComplete="off" disabled={B(v.obLgDisabled)} value={V(v.obLgQ)} onChange={E(v.obLgOnQ)} onFocus={E(v.obLgOpenList)} placeholder={A(v.obLgPlaceholder)} style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.obLgBd)}; background: #FFFFFF; color: #1A1205; min-height: 44px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.obLgToggle)} aria-label="Show all local governments"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.obLgChevron)}></path></svg></button></div>
{T(v.obLgOpen) ? (<><div className="zd-hce5ab98" id="obLgOriginList" role="listbox" aria-label="Local governments"><div className="zd-h382aec3">{L(v.obLgMatches).map((_o, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_o?.sel)} onClick={E(_o?.pick)} style={css(`border: 0; background: ${S(_o?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 40px; border-radius: 10px; font-size: 14px; font-weight: ${S(_o?.fw)}; color: #1A1205`)}>{`${S(_o?.name)}`}</button></Fragment>))}
{" "}
{T(v.obLgNone) ? (<><span className="zd-hd254da6">{`No local government matches “${S(v.obLgQ)}”.`}</span></>) : null}</div></div></>) : null}</div>
<div style={css(`display: flex; flex-direction: column; gap: 6px; position: relative; z-index: ${S(v.obRsZ)}`)}><label className="zd-h3f82932" htmlFor="obStRes">{"Current state of residence"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<input id="obStRes" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.obRsExp)} aria-controls="obStResList" autoComplete="off" value={V(v.obRsQ)} onChange={E(v.obRsOnQ)} onFocus={E(v.obRsOpenList)} placeholder="Choose or type a state" style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.obRsBd)}; background: #FFFFFF; color: #1A1205; min-height: 44px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.obRsToggle)} aria-label="Show all states"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.obRsChevron)}></path></svg></button></div>
{T(v.obRsOpen) ? (<><div className="zd-hce5ab98" id="obStResList" role="listbox" aria-label="States"><div className="zd-h382aec3">{L(v.obRsMatches).map((_o, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_o?.sel)} onClick={E(_o?.pick)} style={css(`border: 0; background: ${S(_o?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 40px; border-radius: 10px; font-size: 14px; font-weight: ${S(_o?.fw)}; color: #1A1205`)}>{`${S(_o?.name)}`}</button></Fragment>))}
{" "}
{T(v.obRsNone) ? (<><span className="zd-hd254da6">{`No state matches “${S(v.obRsQ)}”.`}</span></>) : null}</div></div></>) : null}</div>
<label className="zd-hd25955b">{"Home address"}
<input className="zd-h064139a" type="text" placeholder="House number, street, area" value={V(v.obAddress)} onChange={E(v.obOnAddress)} /></label>
{" "}
<label className="zd-hd25955b">{"Photo"}
<input className="zd-h064139a" type="file" accept="image/jpeg,image/png" onChange={E(v.obOnPhoto)} /></label></div></fieldset>
{" "}
{T(v.obIsCollector) ? (<><fieldset className="zd-hdfec044"><legend className="zd-hae838f6">{"Market they cover"}</legend>
<div className="zd-h9e9b12d">{L(v.obMarkets).map((_mk, $index) => (<Fragment key={$index}><button type="button" onClick={E(_mk?.pick)} aria-pressed={A(_mk?.pressed)} style={css(`cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; padding: 9px 16px; min-height: 42px; border-radius: 999px; border: 1.5px solid ${S(_mk?.bd)}; background: ${S(_mk?.bg)}; color: ${S(_mk?.fg)}`)}>{`${S(_mk?.label)}`}</button></Fragment>))}</div>
{T(v.obMkEmpty) ? (<><div className="zd-ob-nomk"><span className="zd-ob-nomk-note">{`${S(v.obMkNote)}`}</span>
{" "}
{T(v.obMkHasFix) ? (<><button className="zd-h15b51cb" type="button" onClick={E(v.obMkFix)}>{"Go to Markets setup"}</button></>) : null}</div></>) : null}</fieldset></>) : null}</>) : null}
{" "}
{T(v.obCust) ? (<><fieldset className="zd-hef648bb"><legend className="zd-h79e0806">{"Open a card "}
<span className="zd-hc29afbe">{"· optional"}</span></legend>
{" "}
<span className="zd-h7b9e863">{"A card is 31 days at one daily amount, fixed for that card. On day 31 the saver collects 30 days back and a fresh card opens on its own."}</span>
<label className="zd-ob-term"><span className="zd-label-bold">{"How much a day?"}</span>
<input className="zd-hbcf9dfa" type="text" inputMode="numeric" id="ob-daily" placeholder="1000" value={V(v.obDaily)} onChange={E(v.obOnDaily)} />
<span className="zd-label-sm">{`${S(v.obDailyHint)}`}</span>
{T(v.obDailyLow) ? (<><span className="zd-label-sm">{`${S(v.obDailyLowNote)}`}</span></>) : null}</label></fieldset></>) : null}
{" "}
{T(v.obNotReady) ? (<><span className="zd-ha5e900e">{`${S(v.obWaitText)}`}</span></>) : null}
<div className="zd-h38d71a4"><button className="zd-h6c37deb" type="button" onClick={E(v.obBack)}>{"← Back"}</button>
{T(v.obReady) ? (<><button className="zd-h4789948" type="button" onClick={E(v.obNext)}>{`${S(v.obNextLabel)}`}</button></>) : null}
{T(v.obNotReady) ? (<><button className="zd-ha72fcb7" type="button" disabled>{`${S(v.obNextLabel)}`}</button></>) : null}</div></div></>) : null}
{" "}
{T(v.ob3) ? (<><div className="zd-h9926c03"><span className="zd-hc7be1bb">{"Verify and activate"}</span>
<div className="zd-hf4a4421"><div className="zd-h38d71a4"><span className="zd-ink-muted">{"Adding"}</span>
<span className="zd-fw-600">{`${S(v.obTypeLabel)}`}</span></div>
<div className="zd-h9ad1283"><span className="zd-ink-muted">{`${S(v.obIdLabel)}`}</span>
<span className="zd-row-c-8"><span className="zd-h1e30b16">{`${S(v.obId)}`}</span>
<span className="zd-h50c6bbb">{"Auto-generated"}</span></span></div>
{T(v.obCust) ? (<><div className="zd-h0b149d0"><span className="zd-ink-muted">{"Food package"}</span>
<span className="zd-h8216a9a">{`${S(v.obPkgSummary)}`}</span></div></>) : null}</div>
{T(v.obStaff) ? (<><span className="zd-ha5e900e">{`Activating queues a welcome email to ${S(v.obEmail)} with their sign-in details.`}</span></>) : null}
<div className="zd-h38d71a4"><button className="zd-h6c37deb" type="button" onClick={E(v.obBack)}>{"← Back"}</button>
{T(v.obIdle) ? (<><button className="zd-ha5bbdbd" type="button" onClick={E(v.obNext)}>{"Activate account"}</button></>) : null}
{T(v.obBusy) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Activating…"}</button></>) : null}</div></div></>) : null}
{" "}
{T(v.ob4) ? (<><div className="zd-h7886f03"><span className="zd-he4d81a2"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg></span>
{" "}
<span className="zd-hfffc324">{`${S(v.obTypeLabel)} added and active`}</span>
{" "}
<span className="zd-h4d4151e">{`${S(v.obIdLabel)} `}
<strong className="zd-he2eb0d8">{`${S(v.obId)}`}</strong></span>
{" "}
<span className="zd-hd430b34">{`${S(v.obDoneNote)}`}</span>
<div className="zd-h2be0d8f"><button className="zd-h6c37deb" type="button" onClick={E(v.obReset)}>{"Add another"}</button>
<button className="zd-h26cc7be" type="button" onClick={E(v.obDoneGo)}>{`${S(v.obDoneCta)}`}</button></div></div></>) : null}</div>
<aside className="zd-h82a2e02" aria-label="Waiting for verification"><div className="zd-hf1adcae"><span className="zd-he4c3d41">{"Waiting for verification"}</span>
<span className="zd-he2061ad">{`${S(v.vqLeft)} left`}</span></div>
{L(v.vq).map((_q, $index) => (<Fragment key={$index}><div className="zd-hf7b75b6"><span className="zd-h655aac2">{`${S(_q?.ini)}`}</span>
{" "}
<span className="zd-h00b13b9"><span className="zd-h48f8520">{`${S(_q?.name)}`}</span>
<span className="zd-label-sm">{`${S(_q?.sub)} · ${S(_q?.why)}`}</span></span>
{" "}
{T(_q?.todo) ? (<><button className="zd-hd0a953e" type="button" onClick={E(_q?.verify)}>{"Verify"}</button></>) : null}
{" "}
{T(_q?.done) ? (<><span className="zd-h062abd0">{"Verified"}</span></>) : null}</div></Fragment>))}</aside></div></div></>) : null}
{" "}
{" "}
{T(v.v?.stream) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Finance"}</span>
<h1 className="zd-hc2d679a">{"Every naira that moved"}</h1>
<span className="zd-ha5e900e">{"One row per money event, newest first, with the cash balance it left behind."}</span></div>
<a className="zd-fin-csv" href={A(v.streamCsv)} download="">{"\u2193 Export CSV"}</a></div>
<div className="zd-fin-filter"><label className="zd-fin-lbl" htmlFor="fin-period-s">{"Period"}</label>
<select className="zd-fin-pick" id="fin-period-s" value={V(v.finPeriod)} onChange={E(v.finPickPeriod)}>{L(v.finPeriods).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select>
{T(v.finCustom) ? (<><span className="zd-fin-dates"><input className="zd-fin-date" type="date" value={V(v.finFrom)} onChange={E(v.finOnFrom)} aria-label="From" />
<span>{"to"}</span>
<input className="zd-fin-date" type="date" value={V(v.finTo)} onChange={E(v.finOnTo)} aria-label="To" /></span></>) : null}
<label className="zd-fin-lbl" htmlFor="fin-who">{"Done by"}</label>
<select className="zd-fin-pick" id="fin-who" value={V(v.streamWho)} onChange={E(v.streamPickWho)}>{L(v.streamWhoList).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select>
<span className="zd-fin-cap">{`${S(v.finRange)}`}</span></div>
<div className="zd-adm-chiprow">{L(v.streamChips).map((_t, $index) => (<Fragment key={$index}>{T(_t?.on) ? (<><button className="zd-hb9933db" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-h159f3ed">{`${S(_t?.count)}`}</span></button></>) : null}
{" "}
{T(_t?.off) ? (<><button className="zd-he83770c" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-hafa527d">{`${S(_t?.count)}`}</span></button></>) : null}</Fragment>))}</div>
{T(v.streamBusy) ? (<><p className="zd-fin-wait">{"Reading the books\u2026"}</p></>) : null}
{T(v.streamEmpty) ? (<><div className="zd-fin-none">{"Nothing moved in this period."}</div></>) : null}
<div className="zd-h215af94"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"WHEN"}</th>
<th className="zd-th">{"REFERENCE"}</th>
<th className="zd-th">{"TYPE"}</th>
<th className="zd-th">{"WHO"}</th>
<th className="zd-th">{"STAFF"}</th>
<th className="zd-th-right">{"IN"}</th>
<th className="zd-th-right">{"OUT"}</th>
<th className="zd-th-right">{"BALANCE"}</th></tr></thead>
<tbody>{L(v.streamRows).map((_r, $index) => (<Fragment key={$index}><tr className="zd-tr"><td className="zd-td" data-l="WHEN">{`${S(_r?.when)}`}</td>
<td className="zd-h24c5bdb" data-l="REFERENCE">{`${S(_r?.ref)}`}</td>
<td className="zd-td" data-l="TYPE"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}`)}>{`${S(_r?.kind)}`}</span></td>
<td className="zd-h1dd1a4e" data-l="WHO">{`${S(_r?.who)}`}</td>
<td className="zd-h6c912f5" data-l="STAFF">{`${S(_r?.staff)}`}</td>
<td data-fig="" className={A(_r?.isIn ? 'zd-h2eda27d zd-fin-in' : 'zd-h2eda27d')} data-l="IN">{`${S(_r?.inAmt)}`}</td>
<td data-fig="" className={A(_r?.isOut ? 'zd-h2eda27d zd-fin-out' : 'zd-h2eda27d')} data-l="OUT">{`${S(_r?.outAmt)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="BALANCE">{`${S(_r?.balance)}`}</td></tr></Fragment>))}</tbody></table></div>
<div className="zd-h17deab1"><span className="zd-ink-muted">{`${S(v.streamShowing)}`}</span>
<span className="zd-fw-700">{`In ${S(v.streamIn)} \u00b7 Out ${S(v.streamOut)} \u00b7 Net ${S(v.streamNet)}`}</span></div>
<div className="zd-fin-pager"><button className="zd-fin-page" type="button" onClick={E(v.streamBack)} disabled={B(!v.streamHasBack)}>{"\u2190 Newer"}</button>
<span className="zd-fin-cap">{`${S(v.streamPage)}`}</span>
<button className="zd-fin-page" type="button" onClick={E(v.streamNext)} disabled={B(!v.streamHasNext)}>{"Older \u2192"}</button></div>
<p className="zd-books-foot">{`${S(v.streamNote)}`}</p></div></>) : null}
{T(v.v?.books) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Finance"}</span>
<h1 className="zd-hc2d679a">{"The books"}</h1>
<span className="zd-ha5e900e">{"What the co-op earned, where the money is, and what actually moved."}</span></div></div>
<div className="zd-fin-filter"><label className="zd-fin-lbl" htmlFor="fin-period">{"Period"}</label>
<select className="zd-fin-pick" id="fin-period" value={V(v.finPeriod)} onChange={E(v.finPickPeriod)}>{L(v.finPeriods).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select>
{T(v.finCustom) ? (<><span className="zd-fin-dates"><input className="zd-fin-date" type="date" value={V(v.finFrom)} onChange={E(v.finOnFrom)} aria-label="From" />
<span>{"to"}</span>
<input className="zd-fin-date" type="date" value={V(v.finTo)} onChange={E(v.finOnTo)} aria-label="To" /></span></>) : null}
<span className="zd-fin-cap">{`${S(v.finRange)}`}</span>
<span className="zd-fin-cap">{`${S(v.finCount)}`}</span></div>
{T(v.finError) ? (<><div className="zd-h029b413" role="alert">{`${S(v.finError)} `}
<button className="zd-fin-retry" type="button" onClick={E(v.finRetry)}>{"Try again"}</button></div></>) : null}
<section className="zd-fin-strip" aria-label="Where the money stands">{L(v.finStrip).map((_c, $index) => (<Fragment key={$index}><div className="zd-fin-cell"><span className="zd-fin-k">{`${S(_c?.k)}`}</span>
<span className={A(_c?.neg ? 'zd-fin-v zd-fin-neg' : 'zd-fin-v')}>{`${S(_c?.v)}`}</span>
<span className="zd-fin-s">{`${S(_c?.s)}`}</span></div></Fragment>))}</section>
{T(v.finBusy) ? (<><p className="zd-fin-wait">{"Reading the books\u2026"}</p></>) : null}
{L(v.finBands).map((_b, $index) => (<Fragment key={$index}><div className="zd-fin-band"><div className="zd-fin-bandh"><h3>{`${S(_b?.title)}`}</h3>
<span>{`${S(_b?.note)}`}</span></div>
<div className="zd-fin-figs">{L(_b?.figs).map((_f, $index) => (<Fragment key={$index}><div className={A(_f?.lead ? 'zd-fin-fig zd-fin-lead' : 'zd-fin-fig')}><span className="zd-fin-figk">{`${S(_f?.k)}`}</span>
<span className={A(_f?.neg ? 'zd-fin-figv zd-fin-neg' : 'zd-fin-figv')}>{`${S(_f?.v)}`}</span>
<span className={A('zd-fin-figs2 zd-fin-' + S(_f?.dir || 'flat'))}>{`${S(_f?.note || _f?.s || '')}`}</span></div></Fragment>))}</div></div></Fragment>))}
{T(v.finHasKinds) ? (<><div className="zd-fin-band"><div className="zd-fin-bandh"><h3>{"Everything that happened"}</h3>
<span>{"Every kind of entry in this period, and how many of each."}</span></div>
<div className="zd-h215af94"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"KIND"}</th>
<th className="zd-th-right">{"HOW MANY"}</th>
<th className="zd-th-right">{"TOTAL"}</th></tr></thead>
<tbody>{L(v.finKinds).map((_k, $index) => (<Fragment key={$index}><tr className="zd-tr"><td className="zd-td" data-l="KIND">{`${S(_k?.label)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="HOW MANY">{`${S(_k?.count)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="TOTAL">{`${S(_k?.amount)}`}</td></tr></Fragment>))}</tbody></table></div>
<p className="zd-books-foot">{`${S(v.finNote)}`}</p></div></>) : null}</div></>) : null}
{T(v.v?.spend) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Finance"}</span>
<h1 className="zd-hc2d679a">{"What the co-op spends"}</h1>
<span className="zd-ha5e900e">{"Record what goes out, so profit means something and a market's own cost is visible."}</span></div></div>
<div className="zd-fin-filter"><label className="zd-fin-lbl" htmlFor="fin-period-sp">{"Period"}</label>
<select className="zd-fin-pick" id="fin-period-sp" value={V(v.finPeriod)} onChange={E(v.finPickPeriod)}>{L(v.finPeriods).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select>
{T(v.finCustom) ? (<><span className="zd-fin-dates"><input className="zd-fin-date" type="date" value={V(v.finFrom)} onChange={E(v.finOnFrom)} aria-label="From" />
<span>{"to"}</span>
<input className="zd-fin-date" type="date" value={V(v.finTo)} onChange={E(v.finOnTo)} aria-label="To" /></span></>) : null}
<span className="zd-fin-cap">{`${S(v.finRange)}`}</span></div>
<div className="zd-fin-record"><h3>{"Record an expense"}</h3>
<p className="zd-fin-s">{"Market and staff are optional \u2014 they are what make the per-market and per-collector figures possible."}</p>
<div className="zd-fin-form">
<label className="zd-hd25955b">{"Category"}
<select className="zd-hb4ff84c" value={V(v.spCat)} onChange={E(v.spOnCat)}>{L(v.spCats).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
<label className="zd-hd25955b">{"Amount"}
<input className="zd-hb4ff84c" type="text" inputMode="numeric" placeholder="0" value={V(v.spAmount)} onChange={E(v.spOnAmount)} /></label>
<label className="zd-hd25955b">{"Date paid"}
<input className="zd-hb4ff84c" type="date" value={V(v.spDate)} onChange={E(v.spOnDate)} /></label>
<label className="zd-hd25955b">{"Paid how"}
<select className="zd-hb4ff84c" value={V(v.spMethod)} onChange={E(v.spOnMethod)}>{L(v.spMethods).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
<label className="zd-hd25955b">{"Paid to"}
<input className="zd-hb4ff84c" type="text" value={V(v.spPayee)} onChange={E(v.spOnPayee)} /></label>
<label className="zd-hd25955b">{"Market "}
<span className="zd-ha184580">{"(optional)"}</span>
<select className="zd-hb4ff84c" value={V(v.spMarket)} onChange={E(v.spOnMarket)}>{L(v.spMarkets).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
<label className="zd-hd25955b">{"Staff member "}
<span className="zd-ha184580">{"(optional)"}</span>
<select className="zd-hb4ff84c" value={V(v.spStaff)} onChange={E(v.spOnStaff)}>{L(v.spStaffList).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
<label className="zd-hd25955b zd-fin-wide">{"Note "}
<span className="zd-ha184580">{"(optional)"}</span>
<input className="zd-hb4ff84c" type="text" value={V(v.spNote)} onChange={E(v.spOnNote)} /></label></div>
<div className="zd-fin-formfoot"><span className="zd-fin-s">{"A reference is generated \u00b7 recorded against you \u00b7 never deleted, only voided"}</span>
<button className="zd-h7978d49" type="button" disabled={B(!v.spCanSave)} onClick={E(v.spSave)}>{T(v.spSaving) ? "Recording\u2026" : "Record it"}</button></div></div>
{T(v.spendToast) ? (<><div className="zd-h3771ab3" role="status"><span className="zd-hd2dc0a7">{`${S(v.spendToast)}`}</span></div></>) : null}
<div className="zd-adm-chiprow">{L(v.spendChips).map((_t, $index) => (<Fragment key={$index}>{T(_t?.on) ? (<><button className="zd-hb9933db" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-h159f3ed">{`${S(_t?.count)}`}</span></button></>) : null}
{" "}
{T(_t?.off) ? (<><button className="zd-he83770c" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-hafa527d">{`${S(_t?.count)}`}</span></button></>) : null}</Fragment>))}</div>
{T(v.spendEmpty) ? (<><div className="zd-fin-none">{"No expenses recorded in this period."}</div></>) : null}
<div className="zd-h215af94"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"DATE"}</th>
<th className="zd-th">{"REFERENCE"}</th>
<th className="zd-th">{"CATEGORY"}</th>
<th className="zd-th">{"PAID TO"}</th>
<th className="zd-th">{"MARKET / STAFF"}</th>
<th className="zd-th-right">{"AMOUNT"}</th>
<th className="zd-th">{"METHOD"}</th>
<th className="zd-hfffd6c0"><span className="zd-sr-only">{"Actions"}</span></th></tr></thead>
<tbody>{L(v.spendRows).map((_r, $index) => (<Fragment key={$index}><tr className="zd-tr"><td className="zd-td" data-l="DATE">{`${S(_r?.when)}`}</td>
<td className="zd-h24c5bdb" data-l="REFERENCE">{`${S(_r?.ref)}`}</td>
<td className="zd-td" data-l="CATEGORY"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}`)}>{`${S(_r?.cat)}`}</span></td>
<td className="zd-h1dd1a4e" data-l="PAID TO">{`${S(_r?.payee)}`}</td>
<td className="zd-h6c912f5" data-l="MARKET / STAFF">{`${S(_r?.tag)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="AMOUNT">{`${S(_r?.amount)}`}</td>
<td className="zd-h6c912f5" data-l="METHOD">{`${S(_r?.method)}`}</td>
<td className="zd-hfffd6c0"><button className="zd-hb594dc7" type="button" aria-label={A(_r?.menuLabel)} aria-expanded={A(_r?.expanded)} onClick={E(_r?.toggle)}>{"\u22ef"}</button>
{T(_r?.menuOpen) ? (<><div className="zd-h34eab25" role="menu">{L(_r?.acts).map((_a, $index) => (<Fragment key={$index}><button type="button" role="menuitem" onClick={E(_a?.fn)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; color: ${S(_a?.fg)}; padding: 10px 12px; width: 100%; text-align: left; border-radius: 10px; white-space: nowrap`)}>{`${S(_a?.label)}`}</button></Fragment>))}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_r?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table></div>
<div className="zd-h17deab1"><span className="zd-ink-muted">{`${S(v.spendCount)}`}</span>
<span className="zd-fw-700">{`Total ${S(v.spendTotal)}`}</span></div>
{T(v.spendReady) ? (<><div className="zd-fin-band"><div className="zd-fin-bandh"><h3>{"Where it went this period"}</h3>
<span>{`${S(v.spendTotal)} in all.`}</span></div>
<dl className="zd-books-rows">{L(v.spendBars).map((_b, $index) => (<Fragment key={$index}><div className="zd-books-row"><dt><span className="zd-books-l">{`${S(_b?.label)}`}</span>
<div className="zd-fin-meter"><i style={css(`width: ${S(_b?.width)}`)}></i></div></dt>
<dd className="zd-books-v">{`${S(_b?.amount)}`}</dd></div></Fragment>))}</dl></div></>) : null}</div></>) : null}
{T(v.v?.payroll) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Finance"}</span>
<h1 className="zd-hc2d679a">{"The payroll"}</h1>
<span className="zd-ha5e900e">{"Who is paid what, and which months have been paid."}</span></div></div>
<div className="zd-fin-filter"><label className="zd-fin-lbl" htmlFor="pay-month">{"Month"}</label>
<select className="zd-fin-pick" id="pay-month" value={V(v.payMonthValue)} onChange={E(v.payOnMonth)}>{L(v.payMonths).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select>
<button className="zd-h7978d49 zd-fin-payall" type="button" disabled={B(v.payAllDisabled)} onClick={E(v.payAll)}>{T(v.payAllBusy) ? "Paying\u2026" : S(v.payAllLabel)}</button></div>
{T(v.payToast) ? (<><div className="zd-h3771ab3" role="status"><span className="zd-hd2dc0a7">{`${S(v.payToast)}`}</span></div></>) : null}
{T(v.payEmpty) ? (<><div className="zd-fin-none">{"Nobody is on the payroll yet \u2014 add someone below."}</div></>) : null}
<div className="zd-h215af94"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"STAFF"}</th>
<th className="zd-th">{"ROLE"}</th>
<th className="zd-th">{"MARKET"}</th>
<th className="zd-th-right">{"MONTHLY"}</th>
<th className="zd-th">{"THIS MONTH"}</th>
<th className="zd-th">{"REFERENCE"}</th>
<th className="zd-th-right">{"PAID"}</th></tr></thead>
<tbody>{L(v.payRows).map((_r, $index) => (<Fragment key={$index}><tr className="zd-tr"><td className="zd-h1dd1a4e" data-l="STAFF">{`${S(_r?.name)}`}</td>
<td className="zd-h6c912f5" data-l="ROLE">{`${S(_r?.role)}`}</td>
<td className="zd-h6c912f5" data-l="MARKET">{`${S(_r?.market)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="MONTHLY">{`${S(_r?.monthly)}`}</td>
<td className="zd-td" data-l="THIS MONTH"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}`)}>{`${S(_r?.paidLabel)}`}</span></td>
<td className="zd-h24c5bdb" data-l="REFERENCE">{`${S(_r?.ref)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="PAID">{T(_r?.paid) ? (<><span>{"\u2713"}</span></>) : (<><button className="zd-fin-page" type="button" disabled={B(!_r?.canPay)} onClick={E(_r?.pay)}>{T(_r?.busy) ? "Paying\u2026" : S(_r?.payLabel)}</button></>)}</td></tr></Fragment>))}</tbody></table></div>
<div className="zd-h17deab1"><span className="zd-ink-muted">{`${S(v.payCount)} \u00b7 ${S(v.payState)}`}</span>
<span className="zd-fw-700">{`${S(v.payGrandTotal)} a month \u00b7 ${S(v.payPaidTotal)} paid for ${S(v.payMonthLabel)}`}</span></div>

<div className="zd-fin-record"><h3>{"Put someone on the payroll"}</h3>
<p className="zd-fin-s">{"Anyone on staff who is not already here. The monthly figure lives on their staff record, so it only has to be set once."}</p>
{T(v.benchEmpty) ? (<><p className="zd-fin-s">{"Everyone on staff is already on the payroll."}</p></>) : (<><div className="zd-fin-form">
<label className="zd-hd25955b">{"Staff member"}
<select className="zd-hb4ff84c" value={V(v.addStaffId)} onChange={E(v.addOnStaffId)}>{L(v.benchList).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
<label className="zd-hd25955b">{"Monthly salary"}
<input className="zd-hb4ff84c" type="text" inputMode="numeric" placeholder="0" value={V(v.addAmount)} onChange={E(v.addOnAmount)} /></label></div>
<div className="zd-fin-formfoot"><span className="zd-fin-s">{"Applies from next month\u2019s payroll onward."}</span>
<button className="zd-h7978d49" type="button" disabled={B(!v.addCanSave)} onClick={E(v.addSave)}>{T(v.addSaving) ? "Adding\u2026" : "Add to payroll"}</button></div></>)}</div>

<div className="zd-fin-figs"><div className="zd-fin-fig"><span className="zd-fin-figk">{"What paying actually does"}</span>
<span className="zd-fin-s">{"Writes an ordinary expense, category Salaries, with that person\u2019s name on it \u2014 so it already appears in the stream and already counts against their market, with no special case needed."}</span></div>
<div className="zd-fin-fig"><span className="zd-fin-figk">{"Changing a salary"}</span>
<span className="zd-fin-s">{"Applies to the next payroll run. A month already paid keeps the figure it was paid at."}</span></div>
<div className="zd-fin-fig"><span className="zd-fin-figk">{"Paying twice by mistake"}</span>
<span className="zd-fin-s">{"Refused \u2014 one payment per person, per month. The record itself is the guard."}</span></div></div></div></>) : null}
{T(v.v?.cashbook) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Finance"}</span>
<h1 className="zd-hc2d679a">{"Day by day"}</h1>
<span className="zd-ha5e900e">{"Opening, in, out, closing \u2014 the way the books are kept on paper."}</span></div></div>
<div className="zd-fin-filter"><label className="zd-fin-lbl" htmlFor="fin-period-cb">{"Period"}</label>
<select className="zd-fin-pick" id="fin-period-cb" value={V(v.finPeriod)} onChange={E(v.finPickPeriod)}>{L(v.finPeriods).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select>
{T(v.finCustom) ? (<><span className="zd-fin-dates"><input className="zd-fin-date" type="date" value={V(v.finFrom)} onChange={E(v.finOnFrom)} aria-label="From" />
<span>{"to"}</span>
<input className="zd-fin-date" type="date" value={V(v.finTo)} onChange={E(v.finOnTo)} aria-label="To" /></span></>) : null}
<span className="zd-fin-cap">{`${S(v.finRange)}`}</span></div>
{T(v.cashBookBusy) ? (<><p className="zd-fin-wait">{"Reading the books\u2026"}</p></>) : null}
{T(v.cashBookEmpty) ? (<><div className="zd-fin-none">{"Nothing moved in this period."}</div></>) : null}
<div className="zd-h215af94"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"DAY"}</th>
<th className="zd-th-right">{"OPENING"}</th>
<th className="zd-th-right">{"IN"}</th>
<th className="zd-th-right">{"OUT"}</th>
<th className="zd-th-right">{"CLOSING"}</th>
<th className="zd-th-right">{"ENTRIES"}</th></tr></thead>
<tbody>{L(v.cashBookRows).map((_r, $index) => (<Fragment key={$index}><tr className="zd-tr"><td className="zd-h1dd1a4e" data-l="DAY">{`${S(_r?.day)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="OPENING">{`${S(_r?.opening)}`}</td>
<td data-fig="" className="zd-h2eda27d zd-fin-in" data-l="IN">{`${S(_r?.in)}`}</td>
<td data-fig="" className="zd-h2eda27d zd-fin-out" data-l="OUT">{`${S(_r?.out)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="CLOSING">{`${S(_r?.closing)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="ENTRIES">{`${S(_r?.entries)}`}</td></tr></Fragment>))}</tbody></table></div>
<div className="zd-h17deab1"><span className="zd-ink-muted">{`In ${S(v.cashBookIn)} \u00b7 Out ${S(v.cashBookOut)}`}</span>
<span className="zd-fw-700">{`Office cash now ${S(v.cashBookClosing)}`}</span></div>
<p className="zd-books-foot">{`${S(v.cashBookNote)}`}</p></div></>) : null}
{T(v.v?.recon) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Finance"}</span>
<h1 className="zd-hc2d679a">{"Collector cash"}</h1>
<span className="zd-ha5e900e">{"What each collector marked on a round, beside what they actually handed in."}</span></div></div>
<div className="zd-fin-filter"><label className="zd-fin-lbl" htmlFor="fin-period-rc">{"Period"}</label>
<select className="zd-fin-pick" id="fin-period-rc" value={V(v.finPeriod)} onChange={E(v.finPickPeriod)}>{L(v.finPeriods).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select>
{T(v.finCustom) ? (<><span className="zd-fin-dates"><input className="zd-fin-date" type="date" value={V(v.finFrom)} onChange={E(v.finOnFrom)} aria-label="From" />
<span>{"to"}</span>
<input className="zd-fin-date" type="date" value={V(v.finTo)} onChange={E(v.finOnTo)} aria-label="To" /></span></>) : null}
<span className="zd-fin-cap">{`${S(v.finRange)}`}</span></div>
{T(v.reconBusy) ? (<><p className="zd-fin-wait">{"Reading the rounds\u2026"}</p></>) : null}
{T(v.reconHasShort) ? (<><div className="zd-h029b413" role="status">{`${S(v.reconShortCount)} ${v.reconShortCount === 1 ? 'round needs' : 'rounds need'} a look \u2014 ${S(v.reconShortTotal)} short or not yet handed in.`}</div></>) : null}
{T(v.reconEmpty) ? (<><div className="zd-fin-none">{"No rounds in this period."}</div></>) : null}
<div className="zd-h215af94"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"COLLECTOR"}</th>
<th className="zd-th">{"MARKET"}</th>
<th className="zd-th">{"ROUND"}</th>
<th className="zd-th-right">{"COLLECTED"}</th>
<th className="zd-th-right">{"COUNTED"}</th>
<th className="zd-th-right">{"DIFFERENCE"}</th>
<th className="zd-th-right">{"OUTSTANDING"}</th>
<th className="zd-th">{"OFFICE"}</th></tr></thead>
<tbody>{L(v.reconRows).map((_r, $index) => (<Fragment key={$index}><tr className="zd-tr"><td className="zd-h1dd1a4e" data-l="COLLECTOR">{`${S(_r?.collector)}`}</td>
<td className="zd-h6c912f5" data-l="MARKET">{`${S(_r?.market)}`}</td>
<td className="zd-h6c912f5" data-l="ROUND">{`${S(_r?.day)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="COLLECTED">{`${S(_r?.collected)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="COUNTED">{`${S(_r?.counted)}`}</td>
<td data-fig="" className={A(_r?.short ? 'zd-h2eda27d zd-fin-out' : 'zd-h2eda27d')} data-l="DIFFERENCE">{`${S(_r?.difference)}`}</td>
<td data-fig="" className="zd-h2eda27d" data-l="OUTSTANDING">{`${S(_r?.outstanding)}`}</td>
<td className="zd-td" data-l="OFFICE"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}`)}>{`${S(_r?.status)}`}</span></td></tr></Fragment>))}</tbody></table></div>
<div className="zd-h17deab1"><span className="zd-ink-muted">{`${S(v.reconCount)}`}</span>
<span className="zd-fw-700">{`Collected ${S(v.reconCollected)} \u00b7 Handed in ${S(v.reconHanded)}`}</span></div>
<p className="zd-books-foot">{`${S(v.reconNote)}`}</p></div></>) : null}
{T(v.v?.cards) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Savings"}</span>
<h1 className="zd-hc2d679a">{"Cards"}</h1>
<span className="zd-ha5e900e">{"Every card a saver is running. 31 boxes at one daily amount — the co-op keeps one day a card."}</span></div>
<button className="zd-h7978d49" type="button" onClick={E(v.openNewCard)}>{"+ Open a card"}</button></div>
{T(v.cardToastOn) ? (<><div className="zd-h3771ab3" role="status"><span className="zd-hd2dc0a7">{`${S(v.cardToast)}`}</span>
<button className="zd-h2d45222" type="button" onClick={E(v.cardCloseToast)} aria-label="Dismiss">{"×"}</button></div></>) : null}
<div className="zd-h4bcace5"><div className="zd-h3042955"><div className="zd-h3716bb1"><span className="zd-hea370ac">{"Held for savers"}</span>
<span className="zd-h1c7b083">{`${S(v.cardHeld)}`}</span></div>
<div className="zd-h3716bb1"><span className="zd-hea370ac">{"Cards running"}</span>
<span className="zd-h1c7b083">{`${S(v.cardRunning)}`}</span></div>
<div className="zd-h3716bb1"><span className="zd-hea370ac">{"Co-op has kept"}</span>
<span className="zd-h1c7b083">{`${S(v.cardCommission)}`}</span></div></div></div>
{" "}
<div className="zd-h47e7517"><div className="zd-hab46e25"><select className="zd-only-narrow zd-hbcf9dfa" id="card-filter" aria-label="Filter cards" value={V(v.cardFilterValue)} onChange={E(v.cardFilterPick)}>{L(v.cardOptions).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select>
<div className="zd-only-wide zd-hdc519df" role="group" aria-label="Filter cards">{L(v.cardChips).map((_c, $index) => (<Fragment key={$index}><button type="button" onClick={E(_c?.pick)} aria-pressed={A(_c?.on)} style={css(`cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; padding: 9px 14px; min-height: 42px; border-radius: 999px; border: 1.5px solid ${_c?.on ? '#1A1205' : '#DDE3EA'}; background: ${_c?.on ? '#1A1205' : '#FFFFFF'}; color: ${_c?.on ? '#FAF7EE' : '#334155'}`)}>{`${S(_c?.label)} `}
<span className="zd-h96884bd">{`${S(_c?.count)}`}</span></button></Fragment>))}</div></div></div>
{" "}
<div className="zd-h1cb0073"><table className="zd-table"><thead><tr><th className="zd-th">{"CARD"}</th>
<th className="zd-th">{"SAVER"}</th>
<th className="zd-th">{"A DAY"}</th>
<th className="zd-th">{"BOXES"}</th>
<th className="zd-th">{"PAID IN"}</th>
<th className="zd-th">{"CO-OP KEEPS"}</th>
<th className="zd-th">{"CAN COLLECT"}</th>
<th className="zd-th">{"STATUS"}</th>
<th className="zd-th"></th></tr></thead>
<tbody>{L(v.cardList).map((_r, $index) => (<Fragment key={$index}><tr className="zd-tr zd-row-open" onClick={E(_r?.openRow)}><td className="zd-td" data-l="CARD"><button className="zd-h099008e" type="button" onClick={E(_r?.openIt)}>{`${S(_r?.no)}`}</button></td>
<td className="zd-td" data-l="SAVER"><span className="zd-h591f4eb"><span className="zd-fw-600">{`${S(_r?.name)}`}</span>
<span className="zd-label-sm">{`${S(_r?.market)}`}</span></span></td>
<td className="zd-td" data-l="A DAY">{`${S(_r?.daily)}`}</td>
<td className="zd-td" data-l="BOXES"><span className="zd-h591f4eb"><span className="zd-fw-600">{`${S(_r?.days)}`}</span>
<span className="zd-h1c5e508"><span style={css(`display: block; width: ${S(_r?.pct)}; height: 100%; border-radius: 999px; background: #E3B93C`)}></span></span></span></td>
<td className="zd-td" data-l="PAID IN">{`${S(_r?.paidIn)}`}</td>
<td className="zd-td" data-l="CO-OP KEEPS"><span className="zd-h591f4eb"><span>{`${S(_r?.commission)}`}</span>
{T(_r?.owing) ? (<><span className="zd-label-sm">{"when they collect"}</span></>) : null}</span></td>
<td className="zd-td" data-l="CAN COLLECT">{`${S(_r?.available)}`}</td>
<td className="zd-td" data-l="STATUS"><span className="zd-pill" style={css(`background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}`)}>{`${S(_r?.st)}`}</span></td>
<td className="zd-hfffd6c0"><button className="zd-hb594dc7" type="button" aria-label={A(_r?.menuLabel)} aria-expanded={A(_r?.expanded)} onClick={E(_r?.toggle)}>{"⋯"}</button>
{T(_r?.menuOpen) ? (<><div className="zd-h34eab25" role="menu">{L(_r?.acts).map((_a, $index) => (<Fragment key={$index}><button type="button" role="menuitem" onClick={E(_a?.fn)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; color: ${S(_a?.fg)}; padding: 10px 12px; width: 100%; text-align: left; border-radius: 10px; white-space: nowrap`)}>{`${S(_a?.label)}`}</button></Fragment>))}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_r?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table>
{T(v.noCards) ? (<><div className="zd-h49411b6">{"No cards yet. Open one for a saver and the collector can start marking it."}</div></>) : null}</div>
{" "}
{T(v.hasCompleting) ? (<><div className="zd-acct-mat"><h3 className="zd-h6afef79">{"Finishing soon"}</h3>
<span className="zd-label-sm">{"One or two boxes from the last. Expect a payout request."}</span>
<div className="zd-h1cb0073"><table className="zd-table"><thead><tr><th className="zd-th">{"CARD"}</th>
<th className="zd-th">{"SAVER"}</th>
<th className="zd-th">{"A DAY"}</th>
<th className="zd-th">{"BOXES"}</th>
<th className="zd-th">{"THEY COLLECT"}</th></tr></thead>
<tbody>{L(v.completingSoon).map((_m, $index) => (<Fragment key={$index}><tr className="zd-tr"><td className="zd-td" data-l="CARD">{`${S(_m?.no)}`}</td>
<td className="zd-td" data-l="SAVER">{`${S(_m?.name)}`}</td>
<td className="zd-td" data-l="A DAY">{`${S(_m?.daily)}`}</td>
<td className="zd-td" data-l="BOXES">{`${S(_m?.days)}`}</td>
<td className="zd-td" data-l="THEY COLLECT">{`${S(_m?.payout)}`}</td></tr></Fragment>))}</tbody></table></div></div></>) : null}</div></>) : null}
{" "}
{T(v.boxOpen) ? (<><div className="zd-h6687bb5" onClick={E(v.closeIfOutside)}><div className="zd-dialog" role="dialog" aria-label="The 31 boxes on this card"><div className="zd-dialog-top"><div className="zd-he799f88"><span className="zd-hf27de16">{`${S(v.boxCardNo)}`}</span>
<h2 className="zd-hc2d679a">{`${S(v.boxHolder)}`}</h2>
<span className="zd-ha5e900e">{`${S(v.boxDaily)} a day · ${S(v.boxDays)} boxes marked`}</span></div>
<button className="zd-dialog-x" type="button" onClick={E(v.closeBoxes)} aria-label="Close this card">{"×"}</button></div>
{T(v.boxLoading) ? (<><div className="zd-h49411b6">{"Opening the card…"}</div></>) : null}
{T(v.boxReady) ? (<><div className="zd-h3042955"><div className="zd-h3716bb1"><span className="zd-hea370ac">{"Paid in"}</span>
<span className="zd-h1c7b083">{`${S(v.boxPaidIn)}`}</span></div>
<div className="zd-h3716bb1"><span className="zd-hea370ac">{"Can collect"}</span>
<span className="zd-h1c7b083">{`${S(v.boxAvailable)}`}</span></div>
<div className="zd-h3716bb1"><span className="zd-hea370ac">{"Co-op keeps"}</span>
<span className="zd-h1c7b083">{`${S(v.boxCommission)}`}</span></div>
<div className="zd-h3716bb1"><span className="zd-hea370ac">{"Days left"}</span>
<span className="zd-h1c7b083">{`${S(v.boxLeft)}`}</span></div></div>
<div className="zd-box-facts"><span>{`Opened ${S(v.boxOpened)}`}</span>
<span>{`Last marked ${S(v.boxLastPaid)}`}</span></div>
{T(v.boxHasWaiting) ? (<><div className="zd-box-waiting" role="status">{`${S(v.boxWaitingNote)}`}</div></>) : null}
<div className="zd-card-boxes" role="group" aria-label="The 31 boxes">{L(v.boxes).map((_b, $index) => (<Fragment key={$index}><button className={A(_b?.picked ? "zd-card-box zd-card-box-on" : "zd-card-box")} type="button" title={A(_b?.title)} aria-label={A(_b?.title)} disabled={A(_b?.empty0)} onClick={E(_b?.pick)} style={css(`background: ${S(_b?.bg)}; border-color: ${S(_b?.bd)}; color: ${S(_b?.fg)}`)}>{`${S(_b?.n)}`}</button></Fragment>))}</div>
<span className="zd-box-legend">{"Gold = marked · black outline = waiting on approval · plain = not paid for yet. Tap a box to pick out the collection that filled it."}</span>
<div className="zd-h1cb0073"><table className="zd-table"><thead><tr><th className="zd-th">{"REFERENCE"}</th>
<th className="zd-th">{"DAYS"}</th>
<th className="zd-th">{"AMOUNT"}</th>
<th className="zd-th">{"WHEN"}</th>
<th className="zd-th">{"COLLECTOR"}</th>
<th className="zd-th">{"STATUS"}</th>
<th className="zd-th"></th></tr></thead>
<tbody>{L(v.boxPostings).map((_p, $index) => (<Fragment key={$index}><tr className={A(_p?.picked ? "zd-tr zd-box-row-on" : "zd-tr")}><td className="zd-td" data-l="REFERENCE">{`${S(_p?.ref)}`}</td>
<td className="zd-td" data-l="DAYS">{`${S(_p?.days)}`}</td>
<td className="zd-td" data-l="AMOUNT">{`${S(_p?.amount)}`}</td>
<td className="zd-td" data-l="WHEN">{`${S(_p?.when)}`}</td>
<td className="zd-td" data-l="COLLECTOR">{`${S(_p?.who)}`}</td>
<td className="zd-td" data-l="STATUS"><span className="zd-pill" style={css(`background: ${S(_p?.sBg)}; color: ${S(_p?.sFg)}`)}>{`${S(_p?.st)}`}</span></td>
<td className="zd-hfffd6c0"><button className="zd-hb594dc7" type="button" aria-label={A(_p?.menuLabel)} aria-expanded={A(_p?.expanded)} onClick={E(_p?.toggle)}>{"⋯"}</button>
{T(_p?.menuOpen) ? (<><div className="zd-h34eab25" role="menu">{L(_p?.acts).map((_a, $index) => (<Fragment key={$index}><button type="button" role="menuitem" onClick={E(_a?.fn)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; color: ${S(_a?.fg)}; padding: 10px 12px; width: 100%; text-align: left; border-radius: 10px; white-space: nowrap`)}>{`${S(_a?.label)}`}</button></Fragment>))}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_p?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table>
{T(v.boxNoPostings) ? (<><div className="zd-h49411b6">{"Nothing marked on this card yet."}</div></>) : null}</div></>) : null}
<button className="zd-ha72fcb7" type="button" onClick={E(v.closeBoxes)}>{"Close"}</button></div></div></>) : null}
{" "}
{T(v.ncOpen) ? (<><div className="zd-h6687bb5"><div className="zd-dialog" role="dialog" aria-label="Open a card"><h2 className="zd-hc2d679a">{"Open a card"}</h2>
<span className="zd-ha5e900e">{"One daily amount, fixed for this card. 31 boxes; the saver collects 30 days back."}</span>
<label className="zd-ob-term"><span className="zd-label-bold">{"Which saver?"}</span>
<input className="zd-hbcf9dfa" type="text" id="nc-saver" placeholder="Search by name or code" value={V(v.ncQ)} onChange={E(v.ncOnQ)} onFocus={E(v.ncOpenList)} />
{T(v.ncListOpen) ? (<><div className="zd-haac40d4" id="ncList" role="listbox">{L(v.ncMatches).map((_m, $index) => (<Fragment key={$index}><button className="zd-hb594dc7" type="button" role="option" onClick={E(_m?.pick)}><span className="zd-h591f4eb"><span className="zd-fw-600">{`${S(_m?.name)}`}</span>
<span className="zd-label-sm">{`${S(_m?.sub)} · ${S(_m?.held)}`}</span></span></button></Fragment>))}
{T(v.ncNoMatch) ? (<><span className="zd-hd254da6">{"No saver matches that."}</span></>) : null}</div></>) : null}
{T(v.ncNeedsPick) ? (<><span className="zd-label-sm" id="ncPickHint" role="status">{"Pick the saver from the list to go on."}</span></>) : null}</label>
{" "}
<label className="zd-ob-term"><span className="zd-label-bold">{"How much a day?"}</span>
<input className="zd-hbcf9dfa" type="text" inputMode="numeric" id="nc-amount" placeholder="1000" value={V(v.ncAmount)} onChange={E(v.ncOnAmount)} />
<span className="zd-label-sm">{`The smallest is ${S(v.ncMin)} a day.`}</span>
{T(v.ncLow) ? (<><span className="zd-hd254da6">{`That is under ${S(v.ncMin)}.`}</span></>) : null}</label>
{T(v.ncOk) ? (<><div className="zd-h4ac0857"><span className="zd-label-bold">{`${S(v.ncSaverName)}`}</span>
<span className="zd-label-sm">{`${S(v.ncSummary)}`}</span></div></>) : null}
<div className="zd-h87afb81">{T(v.ncOk) ? (<><button className="zd-h250eedc" type="button" onClick={E(v.ncSave)}>{"Open the card"}</button></>) : null}
{T(v.ncNotOk) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Open the card"}</button></>) : null}
<button className="zd-ha72fcb7" type="button" onClick={E(v.closeNewCard)}>{"Cancel"}</button></div></div></div></>) : null}
{" "}
{" "}
{T(v.v?.kyc) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Loans"}</span>
<h1 className="zd-hc2d679a">{"New loan application"}</h1>
<span className="zd-ha5e900e">{"Fill the saver’s KYC details, then send the request for approval"}</span></div>
<button className="zd-h3942226" type="button" onClick={E(v.kycReset)}>{"Clear form"}</button></div>
<div className="zd-h47e7517"><div className="zd-hffad20d"><fieldset className="zd-h68f3e65"><legend className="zd-hab03a96"><span style={css(`width: 30px; height: 30px; border-radius: 50%; background: ${S(v.kycS?.who?.bg)}; color: ${S(v.kycS?.who?.fg)}; border: 1.5px solid ${S(v.kycS?.who?.bd)}; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center`)}>{`${S(v.kycS?.who?.mark)}`}</span>
<span className="zd-col"><span className="zd-h7eddbe6">{"Applicant"}</span>
<span className="zd-h958dc8c">{"Only existing savers can apply. Their savings record is pulled in."}</span></span></legend>
<div className="zd-hf462304"><div className="zd-h3736917"><label className="zd-h3f82932" htmlFor="kycSaver">{"Saver"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle>
<path d="m20 20-3.5-3.5"></path></svg></span>
{" "}
<input id="kycSaver" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.kycListExp)} aria-controls="kycSaverList" autoComplete="off" value={V(v.kycQ)} onChange={E(v.kycOnQ)} onFocus={E(v.kycOpenList)} placeholder="Search by name, ID or market" style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.kycQBd)}; background: #FFFFFF; color: #1A1205; min-height: 46px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h71b817a" type="button" onClick={E(v.kycToggleList)} aria-label="Show all savers"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.kycChevron)}></path></svg></button></div>
{T(v.kycListOpen) ? (<><div className="zd-haac40d4" id="kycSaverList" role="listbox" aria-label="Savers"><div className="zd-h3bab6c2">{L(v.kycMatches).map((_m, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_m?.sel)} onClick={E(_m?.pick)} style={css(`border: 0; background: ${S(_m?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; gap: 10px; padding: 8px 10px; min-height: 52px; border-radius: 12px; color: #1A1205`)}><span className="zd-ha2c173e">{`${S(_m?.ini)}`}</span>
<span className="zd-h00b13b9"><span className="zd-h48f8520">{`${S(_m?.name)}`}</span>
<span className="zd-label-sm">{`${S(_m?.id)} · ${S(_m?.market)}`}</span></span>
<span className="zd-h92aaa63">{`${S(_m?.bal)}`}</span></button></Fragment>))}
{" "}
{T(v.kycNoMatch) ? (<><span className="zd-h96cd897">{`No saver matches “${S(v.kycQ)}”. Check the spelling or search by ID.`}</span></>) : null}</div>
<span className="zd-h1f36c77">{`${S(v.kycCountText)}`}</span></div></>) : null}</div>
{T(v.kycHasCust) ? (<><div className="zd-ha0ad942">{L(v.kycCustFacts).map((_f, $index) => (<Fragment key={$index}><span className="zd-h8a3fbfa"><span className="zd-label-bold">{`${S(_f?.v)}`}</span>
<span className="zd-hbe93f99">{`${S(_f?.l)}`}</span></span></Fragment>))}</div></>) : null}
<label className="zd-hd25955b">{"How did they hear about us?"}
<span className="zd-hc29afbe">{" · optional"}</span>
<input className="zd-h7d79876" type="text" name="howHeard" value={V(v.kyc?.howHeard)} onChange={E(v.kycOn)} placeholder="e.g. Referred by another saver" /></label></div></fieldset>
{" "}
<fieldset className="zd-ha6c8763"><legend className="zd-hab03a96"><span style={css(`width: 30px; height: 30px; border-radius: 50%; background: ${S(v.kycS?.personal?.bg)}; color: ${S(v.kycS?.personal?.fg)}; border: 1.5px solid ${S(v.kycS?.personal?.bd)}; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: 0 0 auto`)}>{`${S(v.kycS?.personal?.mark)}`}</span>
<span className="zd-col"><span className="zd-h7eddbe6">{"Personal details"}</span>
<span className="zd-h958dc8c">{"As written on their ID"}</span></span></legend>
<div className="zd-hf462304"><label className="zd-hd25955b">{"Date of birth"}
<input className="zd-h7d79876" type="date" name="dob" value={V(v.kyc?.dob)} onChange={E(v.kycOn)} placeholder="" /></label>
<label className="zd-hd25955b">{"Gender"}
<select className="zd-h7d79876" name="gender" value={V(v.kyc?.gender)} onChange={E(v.kycOn)}><option value="">{"Choose…"}</option>
<option value="Female">{"Female"}</option>
<option value="Male">{"Male"}</option></select></label>
<label className="zd-hd25955b">{"Home address"}
<input className="zd-h7d79876" type="text" name="address" value={V(v.kyc?.address)} onChange={E(v.kycOn)} placeholder="House number, street, area" /></label>
<div style={css(`display: flex; flex-direction: column; gap: 6px; position: relative; z-index: ${S(v.stZ)}`)}><label className="zd-h3f82932" htmlFor="kycState">{"State of residence"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<input id="kycState" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.stExp)} aria-controls="kycStateList" autoComplete="off" value={V(v.stQ)} onChange={E(v.stOnQ)} onFocus={E(v.stOpenList)} placeholder="Choose or type a state" style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.stBd)}; background: #FFFFFF; color: #1A1205; min-height: 44px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.stToggle)} aria-label="Show all states"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.stChevron)}></path></svg></button></div>
{T(v.stOpen) ? (<><div className="zd-hce5ab98" id="kycStateList" role="listbox" aria-label="States"><div className="zd-h382aec3">{L(v.stMatches).map((_o, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_o?.sel)} onClick={E(_o?.pick)} style={css(`border: 0; background: ${S(_o?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 40px; border-radius: 10px; font-size: 14px; font-weight: ${S(_o?.fw)}; color: #1A1205`)}>{`${S(_o?.name)}`}</button></Fragment>))}
{" "}
{T(v.stNone) ? (<><span className="zd-hd254da6">{`No state matches “${S(v.stQ)}”.`}</span></>) : null}</div></div></>) : null}</div>
<NameFields value={v.nokNm} onChange={v.nokOn} labelClass="zd-hd25955b" inputClass="zd-h7d79876" of="Next of kin’s" example={["Chinedu", "Emeka", "Eze"]} />
<label className="zd-hd25955b">{"Next of kin phone"}
<input className="zd-h7d79876" type="tel" name="nokPhone" value={V(v.kyc?.nokPhone)} onChange={E(v.kycOn)} placeholder="0803 000 0000" /></label></div></fieldset>
{" "}
<fieldset className="zd-ha6c8763"><legend className="zd-hab03a96"><span style={css(`width: 30px; height: 30px; border-radius: 50%; background: ${S(v.kycS?.identity?.bg)}; color: ${S(v.kycS?.identity?.fg)}; border: 1.5px solid ${S(v.kycS?.identity?.bd)}; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: 0 0 auto`)}>{`${S(v.kycS?.identity?.mark)}`}</span>
<span className="zd-col"><span className="zd-h7eddbe6">{"Identity check"}</span>
<span className="zd-h958dc8c">{"BVN and NIN are 11 digits each"}</span></span></legend>
<div className="zd-hf462304"><label className="zd-hd25955b">{"BVN"}
<input className="zd-h7d79876" type="text" name="bvn" value={V(v.kyc?.bvn)} onChange={E(v.kycOn)} placeholder="11 digits" inputMode="numeric" maxLength="11" /></label>
<label className="zd-hd25955b">{"NIN"}
<input className="zd-h7d79876" type="text" name="nin" value={V(v.kyc?.nin)} onChange={E(v.kycOn)} placeholder="11 digits" inputMode="numeric" maxLength="11" /></label>
<label className="zd-hd25955b">{"ID document"}
<select className="zd-h7d79876" name="idType" value={V(v.kyc?.idType)} onChange={E(v.kycOn)}><option value="">{"Choose…"}</option>
<option value="NIN slip">{"NIN slip"}</option>
<option value="Voter’s card">{"Voter’s card"}</option>
<option value="Driver’s licence">{"Driver’s licence"}</option>
<option value="International passport">{"International passport"}</option></select></label>
<label className="zd-hd25955b">{"Upload ID document"}
<span className="zd-hf46b572"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"></path></svg>
<span style={css(`flex: 1; font-weight: 500; font-size: 13.5px; color: ${S(v.kycF?.idFileFg)}`)}>{`${S(v.kycF?.idFileText)}`}</span>
<span className="zd-label-sm">{"JPG, PNG or PDF"}</span>
<input className="zd-he1082a8" type="file" name="idFile" onChange={E(v.kycFile)} accept="image/*,.pdf" /></span></label>
<label className="zd-hd25955b">{"Passport photograph"}
<span className="zd-hf46b572"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"></path></svg>
<span style={css(`flex: 1; font-weight: 500; font-size: 13.5px; color: ${S(v.kycF?.photoFg)}`)}>{`${S(v.kycF?.photoText)}`}</span>
<span className="zd-label-sm">{"Clear face photo"}</span>
<input className="zd-he1082a8" type="file" name="photo" onChange={E(v.kycFile)} accept="image/*,.pdf" /></span></label>
<span style={css(`font-size: 12.5px; line-height: 1.5; color: ${S(v.kycIdNoteFg)}; align-self: center`)}>{`${S(v.kycIdNote)}`}</span></div></fieldset>
{" "}
<fieldset className="zd-ha6c8763"><legend className="zd-hab03a96"><span style={css(`width: 30px; height: 30px; border-radius: 50%; background: ${S(v.kycS?.business?.bg)}; color: ${S(v.kycS?.business?.fg)}; border: 1.5px solid ${S(v.kycS?.business?.bd)}; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: 0 0 auto`)}>{`${S(v.kycS?.business?.mark)}`}</span>
<span className="zd-col"><span className="zd-h7eddbe6">{"Business"}</span>
<span className="zd-h958dc8c">{"What they trade and how much they make"}</span></span></legend>
<div className="zd-hf462304"><label className="zd-hd25955b">{"Type of business"}
<select className="zd-h7d79876" name="bizType" value={V(v.kyc?.bizType)} onChange={E(v.kycOn)}><option value="">{"Choose…"}</option>
<option value="Foodstuff">{"Foodstuff"}</option>
<option value="Pepper and tomatoes">{"Pepper and tomatoes"}</option>
<option value="Fabric and tailoring">{"Fabric and tailoring"}</option>
<option value="Provisions">{"Provisions"}</option>
<option value="Cooked food">{"Cooked food"}</option>
<option value="Phones and accessories">{"Phones and accessories"}</option>
<option value="Other">{"Other"}</option></select></label>
<label className="zd-hd25955b">{"Shop or stall number"}
<input className="zd-h7d79876" type="text" name="stall" value={V(v.kyc?.stall)} onChange={E(v.kycOn)} placeholder="e.g. Block C, Stall 14" /></label>
<label className="zd-hd25955b">{"Years in business"}
<input className="zd-h7d79876" type="number" name="years" value={V(v.kyc?.years)} onChange={E(v.kycOn)} placeholder="e.g. 5" /></label>
<label className="zd-hd25955b">{"Average monthly income (₦)"}
<input className="zd-h7d79876" type="number" name="income" value={V(v.kyc?.income)} onChange={E(v.kycOn)} placeholder="e.g. 150000" /></label></div></fieldset>
{" "}
<fieldset className="zd-ha6c8763"><legend className="zd-hab03a96"><span style={css(`width: 30px; height: 30px; border-radius: 50%; background: ${S(v.kycS?.guarantor?.bg)}; color: ${S(v.kycS?.guarantor?.fg)}; border: 1.5px solid ${S(v.kycS?.guarantor?.bd)}; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: 0 0 auto`)}>{`${S(v.kycS?.guarantor?.mark)}`}</span>
<span className="zd-col"><span className="zd-h7eddbe6">{"Guarantor"}</span>
<span className="zd-h958dc8c">{"Someone who agrees to repay if the saver can’t"}</span></span></legend>
<div className="zd-hf462304"><NameFields value={v.gNm} onChange={v.gOn} labelClass="zd-hd25955b" inputClass="zd-h7d79876" of="Guarantor’s" example={["Blessing", "Chioma", "Ani"]} />
<label className="zd-hd25955b">{"Guarantor’s phone"}
<input className="zd-h7d79876" type="tel" name="gPhone" value={V(v.kyc?.gPhone)} onChange={E(v.kycOn)} placeholder="0803 000 0000" /></label>
<label className="zd-hd25955b">{"Relationship"}
<select className="zd-h7d79876" name="gRel" value={V(v.kyc?.gRel)} onChange={E(v.kycOn)}><option value="">{"Choose…"}</option>
<option value="Spouse">{"Spouse"}</option>
<option value="Sibling">{"Sibling"}</option>
<option value="Parent">{"Parent"}</option>
<option value="Fellow trader">{"Fellow trader"}</option>
<option value="Friend">{"Friend"}</option>
<option value="Other">{"Other"}</option></select></label>
<label className="zd-hd25955b">{"Guarantor’s address"}
<input className="zd-h7d79876" type="text" name="gAddress" value={V(v.kyc?.gAddress)} onChange={E(v.kycOn)} placeholder="House number, street, area" /></label>
<label className="zd-hd25955b">{"Guarantor’s ID"}
<span className="zd-hf46b572"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"></path></svg>
<span style={css(`flex: 1; font-weight: 500; font-size: 13.5px; color: ${S(v.kycF?.gIdFg)}`)}>{`${S(v.kycF?.gIdText)}`}</span>
<span className="zd-label-sm">{"JPG, PNG or PDF"}</span>
<input className="zd-he1082a8" type="file" name="gId" onChange={E(v.kycFile)} accept="image/*,.pdf" /></span></label></div></fieldset>
{" "}
<fieldset className="zd-ha6c8763"><legend className="zd-hab03a96"><span style={css(`width: 30px; height: 30px; border-radius: 50%; background: ${S(v.kycS?.loan?.bg)}; color: ${S(v.kycS?.loan?.fg)}; border: 1.5px solid ${S(v.kycS?.loan?.bd)}; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: 0 0 auto`)}>{`${S(v.kycS?.loan?.mark)}`}</span>
<span className="zd-col"><span className="zd-h7eddbe6">{"Loan request"}</span>
<span className="zd-h958dc8c">{"How much, for what, and how it is paid back"}</span></span></legend>
<div className="zd-hf462304"><label className="zd-hd25955b">{"Amount (₦)"}
<input className="zd-h7d79876" type="number" name="amount" value={V(v.kyc?.amount)} onChange={E(v.kycOn)} placeholder="e.g. 50000" /></label>
<label className="zd-hd25955b">{"What is the loan for?"}
<input className="zd-h7d79876" type="text" name="purpose" value={V(v.kyc?.purpose)} onChange={E(v.kycOn)} placeholder="e.g. Restock fabric" /></label>
<label className="zd-hd25955b">{"Repay over"}
<select className="zd-h7d79876" name="months" value={V(v.kyc?.months)} onChange={E(v.kycOn)}><option value="3">{"3"}</option>
<option value="6">{"6"}</option>
<option value="9">{"9"}</option></select></label>
<label className="zd-hd25955b">{"Repayment"}
<select className="zd-h7d79876" name="frequency" value={V(v.kyc?.frequency)} onChange={E(v.kycOn)}><option value="weekly">{"Weekly"}</option>
<option value="monthly">{"Monthly"}</option></select></label>
<label className="zd-hd25955b">{"How should we pay it out?"}
<select className="zd-h7d79876" name="payout" value={V(v.kyc?.payout)} onChange={E(v.kycOn)}><option value="">{"Choose…"}</option>
<option value="Cash at office">{"Cash at office"}</option>
<option value="Bank transfer">{"Bank transfer"}</option></select></label>
{T(v.kycBank) ? (<><label className="zd-hd25955b">{"Bank name"}
<input className="zd-h7d79876" type="text" name="bank" value={V(v.kyc?.bank)} onChange={E(v.kycOn)} placeholder="e.g. First Bank" /></label>
<label className="zd-hd25955b">{"Account number"}
<input className="zd-h7d79876" type="text" name="acct" value={V(v.kyc?.acct)} onChange={E(v.kycOn)} placeholder="10 digits" inputMode="numeric" maxLength="10" /></label></>) : null}
<div className="zd-hf672894"><span className="zd-hab9f819">{"Monthly repayment, before any loan charge"}</span>
<span className="zd-serif zd-hb954b75">{`${S(v.kycMonthly)}`}</span></div></div></fieldset>
{" "}
<label className="zd-h828f6ff"><input className="zd-h78bdc83" type="checkbox" name="consent" checked={C(v.kycConsent)} onChange={E(v.kycToggleConsent)} />
<span>{"The saver confirms these details are true and agrees that missed repayments can be taken from their savings and followed up with their guarantor."}</span></label></div>
<aside className="zd-hf1a67ea" aria-label="Application checklist"><div className="zd-hf04d436"><span className="zd-hf07d74e"><span className="zd-hee7a269">{"KYC progress"}</span>
<span className="zd-serif zd-h2742252">{`${S(v.kycPct)}`}</span></span>
{" "}
<span className="zd-h7719649"><span style={css(`display: block; width: ${S(v.kycPct)}; height: 100%; border-radius: 999px; background: #F0C94D`)}></span></span>
{" "}
{L(v.kycList).map((_c, $index) => (<Fragment key={$index}><span className="zd-hd54621e"><span style={css(`width: 22px; height: 22px; border-radius: 50%; background: ${S(_c?.bg)}; color: #9A7410; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; font-size: 12px; font-weight: 800`)}>{`${S(_c?.mark)}`}</span>
<span style={css(`flex: 1; opacity: ${S(_c?.op)}`)}>{`${S(_c?.label)}`}</span>
<span className="zd-he62b6dd">{`${S(_c?.note)}`}</span></span></Fragment>))}</div>
<div className="zd-h2340365"><span className="zd-h2031001">{"Summary"}</span>
{" "}
{L(v.kycSummary).map((_r, $index) => (<Fragment key={$index}><span className="zd-hc26bb7b"><span className="zd-ink-muted">{`${S(_r?.l)}`}</span>
<span className="zd-h8216a9a">{`${S(_r?.v)}`}</span></span></Fragment>))}
{" "}
{T(v.kycReady) ? (<><button className="zd-hf491d54" type="button" onClick={E(v.kycSubmit)}>{"Send for approval"}
<span className="zd-h9dd1216"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg></span></button></>) : null}
{" "}
{T(v.kycNotReady) ? (<><button className="zd-h79bd15d" type="button" disabled>{`${S(v.kycWaitText)}`}</button></>) : null}</div></aside></div></div></>) : null}
{" "}
{" "}
{T(v.v?.loans) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Loans"}</span>
<h1 className="zd-hc2d679a">{"Loan book"}</h1>
<span className="zd-ha5e900e">{"Requests from co-op members, active loans and repayments"}</span></div>
<div className="zd-h1464bec"><button className="zd-h7978d49" type="button" onClick={E(v.go?.kyc)}>{"+ New application"}</button>
<div className="zd-h44b5530"><span className="zd-label-sm">{"Still owed"}</span>
<span className="zd-h1c7b083">{`${S(v.lnOwed)}`}</span></div>
<div className="zd-h44b5530"><span className="zd-label-sm">{"Repaid in October"}</span>
<span className="zd-hf09df1c">{"₦78,300"}</span></div>
<div className="zd-h44b5530"><span className="zd-label-sm">{"Missed payments"}</span>
<span className="zd-hb3c6901">{`${S(v.lnMissed)}`}</span></div></div></div>
{T(v.lnToastOn) ? (<><div className="zd-h3771ab3" role="status"><span className="zd-hd2dc0a7">{`${S(v.lnToast)}`}</span>
<button className="zd-h2d45222" type="button" onClick={E(v.lnCloseToast)} aria-label="Dismiss">{"×"}</button></div></>) : null}
<div className="zd-h9e9b12d">{L(v.lnTabs).map((_t, $index) => (<Fragment key={$index}>{T(_t?.on) ? (<><button className="zd-hb9933db" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-h96884bd">{`${S(_t?.count)}`}</span></button></>) : null}
{" "}
{T(_t?.off) ? (<><button className="zd-he83770c" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-hafa527d">{`${S(_t?.count)}`}</span></button></>) : null}</Fragment>))}</div>
{T(v.lnIsReq) ? (<><div className="zd-h1cb0073"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"MEMBER"}</th>
<th className="zd-th">{"REASON"}</th>
<th className="zd-th-right">{"AMOUNT"}</th>
<th className="zd-th-right">{"SAVINGS"}</th>
<th className="zd-th">{"REPAY OVER"}</th>
<th className="zd-th-right">{"MONTHLY"}</th>
<th className="zd-th">{"STATUS"}</th>
<th className="zd-h42cc44c"><span className="zd-sr-only">{"Actions"}</span></th></tr></thead>
<tbody>{L(v.lnReqs).map((_q, $index) => (<Fragment key={$index}><tr><td className="zd-td" data-l="MEMBER"><span className="zd-row-c-10"><span className="zd-h655aac2">{`${S(_q?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_q?.name)}`}</span>
<span className="zd-label-sm">{`${S(_q?.market)} · saving ${S(_q?.since)}`}</span></span></span></td>
<td className="zd-h2af8a24" data-l="REASON">{`${S(_q?.purpose)}`}</td>
<td data-fig="" className="zd-h9a2819d" data-l="AMOUNT">{`${S(_q?.amt)}`}</td>
<td className="zd-h4b10a12" data-l="SAVINGS">{`${S(_q?.bal)}`}</td>
<td className="zd-td" data-l="REPAY OVER"><select className="zd-h7f92511" aria-label={A(_q?.moLabel)} value={V(_q?.moVal)} onChange={E(_q?.pickMo)}><option value="3">{"3 months"}</option>
<option value="6">{"6 months"}</option>
<option value="9">{"9 months"}</option></select></td>
<td className="zd-hb5400c2" data-l="MONTHLY">{`${S(_q?.monthly)}`}</td>
<td className="zd-td" data-l="STATUS"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; white-space: nowrap; background: ${S(_q?.sBg)}; color: ${S(_q?.sFg)}`)}>{`${S(_q?.stLabel)}`}</span></td>
<td className="zd-hfffd6c0"><button type="button" onClick={E(_q?.toggle)} aria-haspopup="menu" aria-expanded={A(_q?.expanded)} aria-label={A(_q?.menuLabel)} className="zd-adm-rowmenu" style={css(`border-color: ${S(_q?.dotBd)}; background: ${S(_q?.dotBg)}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"></circle>
<circle cx="12" cy="12" r="1.8"></circle>
<circle cx="12" cy="19" r="1.8"></circle></svg></button>
{" "}
{T(_q?.menuOpen) ? (<><div className="zd-h34eab25" role="menu">{L(_q?.acts).map((_ac, $index) => (<Fragment key={$index}><button type="button" role="menuitem" onClick={E(_ac?.fn)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; color: ${S(_ac?.fg)}; padding: 10px 12px; min-height: 40px; border-radius: 10px; display: flex; align-items: center; gap: 10px; text-align: left; white-space: nowrap`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(_ac?.icon)}></path></svg>
{`${S(_ac?.label)}`}</button></Fragment>))}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_q?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table>
<div className="zd-h263d354"><span>{`${S(v.lnFoot)}`}</span>
<span className="zd-h8ac5517"><button className="zd-hcad760c" type="button" disabled>{"Previous"}</button>
<button className="zd-hcad760c" type="button" disabled>{"Next"}</button></span></div></div></>) : null}
{" "}
{T(v.lnIsActive) ? (<><div className="zd-h1cb0073"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"MEMBER"}</th>
<th className="zd-th-right">{"LOAN"}</th>
<th className="zd-th-right">{"MONTHLY"}</th>
<th className="zd-th">{"REPAYMENTS"}</th>
<th className="zd-th-right">{"STILL OWED"}</th>
<th className="zd-th">{"NEXT DUE"}</th>
<th className="zd-th">{"STATUS"}</th>
<th className="zd-h42cc44c"><span className="zd-sr-only">{"Actions"}</span></th></tr></thead>
<tbody>{L(v.lnActive).map((_l, $index) => (<Fragment key={$index}><tr><td className="zd-h5b11f53" data-l="MEMBER"><span className="zd-col"><span className="zd-fw-600">{`${S(_l?.name)}`}</span>
<span className="zd-label-sm">{`Since ${S(_l?.start)}`}</span></span></td>
<td className="zd-h67a0f27" data-l="LOAN">{`${S(_l?.amt)}`}</td>
<td className="zd-h6e2ba26" data-l="MONTHLY">{`${S(_l?.monthly)}`}</td>
<td className="zd-h5b11f53" data-l="REPAYMENTS"><span className="zd-hb06399b" role="img" aria-label={A(_l?.aria)}>{L(_l?.dots).map((_d, $index) => (<Fragment key={$index}><span style={css(`width: 14px; height: 14px; border-radius: 4px; box-sizing: border-box; background: ${S(_d?.bg)}; border: 1.5px solid ${S(_d?.bd)}`)}></span></Fragment>))}</span></td>
<td data-fig="" className="zd-h2eda27d" data-l="STILL OWED">{`${S(_l?.owed)}`}</td>
<td className="zd-h2c31123" data-l="NEXT DUE">{`${S(_l?.next)}`}</td>
<td className="zd-h5b11f53" data-l="STATUS"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_l?.sBg)}; color: ${S(_l?.sFg)}; white-space: nowrap`)}>{`${S(_l?.status)}`}</span></td>
<td className="zd-hfffd6c0"><button type="button" onClick={E(_l?.toggle)} aria-haspopup="menu" aria-expanded={A(_l?.expanded)} aria-label={A(_l?.menuLabel)} className="zd-adm-rowmenu" style={css(`border-color: ${S(_l?.dotBd)}; background: ${S(_l?.dotBg)}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"></circle>
<circle cx="12" cy="12" r="1.8"></circle>
<circle cx="12" cy="19" r="1.8"></circle></svg></button>
{" "}
{T(_l?.menuOpen) ? (<><div className="zd-h34eab25" role="menu">{L(_l?.acts).map((_ac, $index) => (<Fragment key={$index}><button type="button" role="menuitem" onClick={E(_ac?.fn)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; color: ${S(_ac?.fg)}; padding: 10px 12px; min-height: 40px; border-radius: 10px; display: flex; align-items: center; gap: 10px; text-align: left; white-space: nowrap`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(_ac?.icon)}></path></svg>
{`${S(_ac?.label)}`}</button></Fragment>))}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_l?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table>
<div className="zd-haf94cd7"><span className="zd-row-c-6"><span className="zd-h3d168c2"></span>
{"Paid"}</span>
{" "}
<span className="zd-row-c-6"><span className="zd-hd0ef69b"></span>
{"Missed"}</span>
{" "}
<span className="zd-row-c-6"><span className="zd-h0885c8e"></span>
{"Due this month"}</span>
{" "}
<span className="zd-row-c-6"><span className="zd-h52fe492"></span>
{"Upcoming"}</span></div></div></>) : null}
{" "}
{T(v.lnIsRepaid) ? (<><div className="zd-h1cb0073"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"MEMBER"}</th>
<th className="zd-th-right">{"LOAN"}</th>
<th className="zd-th">{"TERM"}</th>
<th className="zd-th">{"FINISHED"}</th>
<th className="zd-th">{"RECORD"}</th></tr></thead>
<tbody>{L(v.lnRepaid).map((_l, $index) => (<Fragment key={$index}><tr><td className="zd-h1dd1a4e" data-l="MEMBER">{`${S(_l?.name)}`}</td>
<td className="zd-h2eda27d" data-l="LOAN">{`${S(_l?.amt)}`}</td>
<td className="zd-h6c912f5" data-l="TERM">{`${S(_l?.term)}`}</td>
<td className="zd-h6c912f5" data-l="FINISHED">{`${S(_l?.date)}`}</td>
<td className="zd-h5b11f53" data-l="RECORD"><span className="zd-h062abd0">{`${S(_l?.note)}`}</span></td></tr></Fragment>))}</tbody></table></div></>) : null}</div></>) : null}
{" "}
{" "}
{T(v.v?.remittance) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Transactions"}</span>
<h1 className="zd-hc2d679a">{"Marketer remittance"}</h1>
<span className="zd-ha5e900e">{"What each collector collected and what they handed in, day by day"}</span></div>
<div className="zd-rm-goto"><label className="zd-h0c1bd22">{"Go to a date"}
<input className="zd-h23e40ee" type="date" value={V(v.rmDate)} onChange={E(v.onRmDate)} /></label>
{T(v.rmNotToday) ? (<><button className="zd-h9988270" type="button" onClick={E(v.rmBackToToday)}>{"Back to today"}</button></>) : null}</div></div>
<div className="zd-hc0417a7"><div className="zd-h8cfa1bd"><span className="zd-h80ebd54"><span className="zd-he4c3d41">{`${S(v.rmChart?.title)}`}</span>
<span className="zd-hbe2acbf">{`${S(v.rmChart?.span)}`}</span></span>
{" "}
<span className="zd-h9e8b945"><span style={css(`font-size: 12.5px; font-weight: 700; padding: 6px 12px; border-radius: 999px; background: ${S(v.rmChart?.trendBg)}; color: ${S(v.rmChart?.trendFg)}`)}>{`${S(v.rmChart?.trend)}`}</span>
{" "}
<label className="zd-h849b96e"><span className="zd-sr-only">{"Filter by collector"}</span>
<span className="zd-h2e46ab8"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4 2v-8z"></path></svg></span>
<select className="zd-h08a3314" value={V(v.rmCol)} onChange={E(v.rmPickCol)}>{L(v.rmCols).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label></span></div>
<div className="zd-hea6ffd2"><div className="zd-h13599eb">{L(v.rmChart?.stats).map((_st, $index) => (<Fragment key={$index}><span className="zd-col"><span className="zd-serif" style={css(`font-family: Fraunces, Georgia, serif; font-size: 22px; font-weight: 600; color: ${S(_st?.fg)}`)}>{`${S(_st?.v)}`}</span>
<span className="zd-label-sm">{`${S(_st?.l)}`}</span></span></Fragment>))}</div>
<div className="zd-hca21df3"><div className="zd-h8180b0a" onMouseMove={E(v.rmChart?.mk?.onMove)} onClick={E(v.rmChart?.mk?.onMove)} onMouseLeave={E(v.rmChart?.mk?.onLeave)}><svg className="zd-h81a9a0d" viewBox="0 0 600 150" preserveAspectRatio="none" role="img" aria-label={A(v.rmChart?.aria)}><defs><linearGradient id="zdRemitWave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E3B93C" stopOpacity="0.35"></stop>
<stop offset="1" stopColor="#E3B93C" stopOpacity="0"></stop></linearGradient></defs>
<path d="M0 37.5H600M0 75H600M0 112.5H600" stroke="#F2EADA" strokeWidth="1" vectorEffect="non-scaling-stroke"></path>
<path d={A(v.rmChart?.area)} fill="url(#zdRemitWave)"></path>
<path d={A(v.rmChart?.line)} fill="none" stroke="#9A7410" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"></path></svg>
{T(v.rmChart?.mk?.hasMark) ? (<><span aria-hidden="true" style={css(`position: absolute; top: 0; bottom: 0; left: ${S(v.rmChart?.mk?.mx)}; border-left: 1.5px dashed #9A7410; pointer-events: none`)}></span>
<span aria-hidden="true" style={css(`position: absolute; left: ${S(v.rmChart?.mk?.mx)}; top: ${S(v.rmChart?.mk?.my)}; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #FFFFFF; border: 3.5px solid #9A7410; box-sizing: border-box; box-shadow: 0 2px 6px rgba(26,18,5,0.35); pointer-events: none`)}></span>
<span role="status" style={css(`position: absolute; left: ${S(v.rmChart?.mk?.tipL)}; top: ${S(v.rmChart?.mk?.tipT)}; transform: translate(-50%, -100%); margin-top: -14px; background: #1A1205; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none; box-shadow: 0 8px 18px -8px rgba(13,13,13,0.5); z-index: 5`)}><span className="zd-he592cb0">{`${S(v.rmChart?.mk?.tipLabel)}`}</span>
{`${S(v.rmChart?.mk?.tipVal)}`}</span></>) : null}</div>
<div className="zd-hbb6d887" aria-hidden="true">{L(v.rmChart?.ticks).map((_tk, $index) => (<Fragment key={$index}><span>{`${S(_tk?.t)}`}</span></Fragment>))}</div></div></div></div>
{L(v.rmDays).map((_day) => (<section className="zd-rm-day" key={_day.date} aria-label={A(_day?.label)}><div className="zd-rm-day-head"><h2 className="zd-rm-day-date">{`${S(_day?.label)}`}</h2>
<span className="zd-label-sm">{`${S(_day?.note)}`}</span></div>
<div className="zd-h6c8f9e4"><div className="zd-h3717111"><span className="zd-hab9f819">{"Collected"}</span>
<span className="zd-h8ce5991">{`${S(_day?.collected)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"Cash counted"}</span>
<span className="zd-h8ce5991">{`${S(_day?.counted)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"Still outstanding"}</span>
<span className="zd-h33e938d">{`${S(_day?.gap)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"Waiting on you"}</span>
<span className="zd-h8ce5991">{`${S(_day?.waiting)} collectors`}</span></div></div>
<div className="zd-h1cb0073"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"COLLECTOR"}</th>
<th className="zd-th-right">{"COLLECTED"}</th>
<th className="zd-th-right">{"CASH IN HAND"}</th>
<th className="zd-th-right">{"OUTSTANDING"}</th>
<th className="zd-th">{"HOW"}</th>
<th className="zd-th">{"CHECK"}</th>
<th className="zd-h42cc44c"><span className="zd-sr-only">{"Actions"}</span></th></tr></thead>
<tbody>{L(_day?.rows).map((_r, $index) => (<Fragment key={$index}><tr><td className="zd-td" data-l="COLLECTOR"><button type="button" onClick={E(_r?.toggleRow)} aria-expanded={A(_r?.expandOpen ? 'true' : 'false')} aria-label={A(_r?.expandLabel)} className="zd-rm-open"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(_r?.expandIcon)}></path></svg><span className="zd-h655aac2">{`${S(_r?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_r?.name)}`}</span>
<span className="zd-label-sm">{`${S(_r?.market)}`}</span></span></button></td>
<td className="zd-hb5400c2" data-l="COLLECTED">{`${S(_r?.got)}`}</td>
<td data-fig="" style={css(`padding: 12px 8px; border-bottom: 1px solid #F4F6F8; text-align: right; font-weight: 700; color: ${S(_r?.countedFg)}`)} data-l="CASH IN HAND">{`${S(_r?.counted)}`}</td>
<td data-fig="" style={css(`padding: 12px 8px; border-bottom: 1px solid #F4F6F8; text-align: right; font-weight: 700; color: ${S(_r?.outFg)}`)} data-l="OUTSTANDING">{`${S(_r?.outstanding)}`}</td>
<td className="zd-h3821e53" data-l="HOW">{`${S(_r?.method)}`}</td>
<td className="zd-td" data-l="CHECK"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}; white-space: nowrap`)}>{`${S(_r?.status)}`}</span></td>
<td className="zd-hfffd6c0"><button type="button" onClick={E(_r?.toggle)} aria-haspopup="menu" aria-expanded={A(_r?.expanded)} aria-label={A(_r?.menuLabel)} className="zd-adm-rowmenu" style={css(`border-color: ${S(_r?.dotBd)}; background: ${S(_r?.dotBg)}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"></circle>
<circle cx="12" cy="12" r="1.8"></circle>
<circle cx="12" cy="19" r="1.8"></circle></svg></button>
{" "}
{T(_r?.menuOpen) ? (<><div className="zd-h34eab25" role="menu">{L(_r?.acts).map((_ac, $index) => (<Fragment key={$index}><button type="button" role="menuitem" onClick={E(_ac?.fn)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; color: ${S(_ac?.fg)}; padding: 10px 12px; min-height: 40px; border-radius: 10px; display: flex; align-items: center; gap: 10px; text-align: left; white-space: nowrap`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(_ac?.icon)}></path></svg>
{`${S(_ac?.label)}`}</button></Fragment>))}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_r?.toggle)}>{"Close"}</button></div></>) : null}</td></tr>
{T(_r?.expandOpen) ? (<><tr className="zd-rm-detail-row"><td className="zd-rm-detail" colSpan={7}>{T(_r?.noneToday) ? (<><span className="zd-rm-none">{"No activity on this day."}</span></>) : null}
{T(_r?.payments?.length) ? (<><div className="zd-rm-list">{L(_r?.payments).map((_p, $index) => (<Fragment key={$index}><div className="zd-rm-row"><div className="zd-rm-rail"><span className="zd-rm-node"></span></div>
<div className="zd-rm-item"><span className="zd-h655aac2">{`${S(_p?.iniCust)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_p?.cust)}`}</span>
<span className="zd-rm-item-ref">{`${S(_p?.ref)} \u00b7 ${S(_p?.method)}`}</span></span>
<span className="zd-rm-item-amt">{`${S(_p?.amt)}`}</span>
<span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; white-space: nowrap; background: ${S(_p?.sBg)}; color: ${S(_p?.sFg)}`)}>{`${S(_p?.label)}`}</span>
{T(_p?.flagged) ? (<><span className="zd-rm-flag-chip" title={A(_p?.flagNote)}><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 3v18M5 4h11l-2.5 4L16 12H5"></path></svg>{"Flagged"}</span></>) : null}
<span className="zd-rm-payacts"><button className="zd-rm-kebab" type="button" aria-haspopup="menu" aria-expanded={A(_p?.rmMenuOpen ? 'true' : 'false')} aria-label={`Actions for ${S(_p?.cust)}`} onClick={E(_p?.rmToggle)}><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.7"></circle><circle cx="12" cy="12" r="1.7"></circle><circle cx="12" cy="19" r="1.7"></circle></svg></button>
{T(_p?.rmMenuOpen) ? (<><div className={_p?.rmNoting ? 'zd-rm-menu zd-rm-noting' : 'zd-rm-menu'} role="menu">
{T(!_p?.rmNoting) ? (<><div className="zd-rm-menu-list">{L(_p?.rmVerdicts).map((_v, $vi) => (<Fragment key={$vi}><button className={_v?.cls ? `zd-rm-menu-item ${_v.cls}` : 'zd-rm-menu-item'} type="button" role="menuitem" onClick={E(_v?.run)}>{`${S(_v?.label)}`}</button></Fragment>))}
<div className="zd-rm-divider"></div>
<button className="zd-rm-menu-item zd-rm-flag" type="button" role="menuitem" onClick={E(_p?.rmOpenFlag)}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 3v18M5 4h11l-2.5 4L16 12H5"></path></svg>{"Flag transaction"}</button></div></>) : null}
{T(_p?.rmNoting) ? (<><div className="zd-rm-note"><span className="zd-rm-note-label">{"What happened, and why?"}</span>
<textarea value={V(_p?.rmNoteVal)} onChange={E(_p?.rmOnNote)} placeholder={"e.g. Saver disputes the amount \u2014 following up Thursday"}></textarea>
<div className="zd-rm-note-acts"><button className="zd-rm-btn-ghost" type="button" onClick={E(_p?.rmCancelFlag)}>{"Cancel"}</button>
<button className="zd-rm-btn-flag" type="button" disabled={B(!_p?.rmFlagReady)} onClick={E(_p?.rmSaveFlag)}>{"Flag transaction"}</button></div></div></>) : null}
</div></>) : null}</span></div></div></Fragment>))}</div>
<span className="zd-rm-none">{`${S(_r?.paymentCount)} \u00b7 declined and reversed are shown but do not count towards the total. Flagging one leaves its status untouched \u2014 it only adds the note.`}</span></>) : null}</td></tr></>) : null}</Fragment>))}</tbody></table></div></section>))}
{T(v.rmPastFailed) ? (<><div className="zd-rm-more" role="alert"><span>{`${S(v.rmPastError)}`}</span>
<button className="zd-h9988270" type="button" onClick={E(v.rmPastRetry)}>{"Try again"}</button></div></>) : null}
{T(v.rmCanOlder) ? (<><div className="zd-rm-more"><button className="zd-h9988270" type="button" disabled={B(v.rmPastBusy)} onClick={E(v.rmOlder)}>{`${S(v.rmOlderLabel)}`}</button></div></>) : null}
{T(v.rmNoOlder) ? (<><div className="zd-rm-more"><span className="zd-label-sm">{"That is every day on record."}</span></div></>) : null}</div></>) : null}
{T(v.cntOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="cntTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="cntTitle" className="zd-serif zd-h7180e3c">{`${S(v.cntTitle)}`}</span>
<span className="zd-he85b53a">{"Type what you actually counted, then say whether the round is settled. A short count is not a verdict on its own."}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.cntClose)} aria-label="Close">{"\u00d7"}</button></div>
<div className="zd-h0183573"><div className="zd-facts-3"><div className="zd-h3717111"><span className="zd-hab9f819">{"Collector"}</span>
<span className="zd-h8ce5991">{`${S(v.cntName)}`}</span>
<span className="zd-label-sm">{`${S(v.cntMarket)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"Expected from postings"}</span>
<span className="zd-h8ce5991">{`${S(v.cntExpected)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"Declared on the phone"}</span>
<span className="zd-h8ce5991">{`${S(v.cntDeclared)}`}</span></div></div>
<label className="zd-hd25955b">{"Cash in hand"}
<input className="zd-h064139a" type="text" inputMode="numeric" value={V(v.cntAmount)} onChange={E(v.onCntAmount)} placeholder={A(v.cntPlaceholder)} /></label>
{T(v.cntHasDiff) ? (<><span style={css(`font-size: 13px; font-weight: 600; color: ${S(v.cntDiffFg)}`)}>{`${S(v.cntDiff)}`}</span></>) : null}
<label className="zd-hd25955b">{"Note (optional)"}
<input className="zd-h064139a" type="text" value={V(v.cntNote)} onChange={E(v.onCntNote)} placeholder="e.g. Two notes missing, collector checking" /></label></div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6">{"The verdict is yours, not the arithmetic\u2019s."}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.cntClose)}>{"Cancel"}</button>
{" "}
{T(v.cntOk) ? (<><button className="zd-h5881cf3" type="button" onClick={E(v.cntSave('disputed'))}>{"Flag as disputed"}</button>
{" "}
<button className="zd-h250eedc" type="button" onClick={E(v.cntSave('approved'))}>{"Approve round"}</button></>) : null}
{" "}
{T(v.cntNotOk) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Type what you counted"}</button></>) : null}</span></div></div></div></>) : null}
{" "}
{T(v.pbOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="pbTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="pbTitle" className="zd-serif zd-h7180e3c">{"Record a payback"}</span>
<span className="zd-he85b53a">{"Money the collector has brought back since. Each instalment is its own record \u2014 nothing here is ever rewritten."}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.pbClose)} aria-label="Close">{"\u00d7"}</button></div>
<div className="zd-h0183573"><div className="zd-facts-2"><div className="zd-h3717111"><span className="zd-hab9f819">{"Collector"}</span>
<span className="zd-h8ce5991">{`${S(v.pbName)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"Outstanding"}</span>
<span className="zd-h8ce5991">{`${S(v.pbOutstanding)}`}</span></div></div>
<label className="zd-hd25955b">{"How much came back?"}
<input className="zd-h064139a" type="text" inputMode="numeric" value={V(v.pbAmount)} onChange={E(v.onPbAmount)} placeholder="0" /></label>
<label className="zd-hd25955b">{"On what day?"}
<input className="zd-h064139a" type="date" value={V(v.pbDate)} onChange={E(v.onPbDate)} /></label>
<div className="zd-hd25955b">{"How?"}
<div className="zd-h87afb81" role="group" aria-label="How it came back">{L(v.pbMethods).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; padding: 10px; min-height: 44px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div></div>
<label className="zd-hd25955b">{"Note (optional)"}
<input className="zd-h064139a" type="text" value={V(v.pbNote)} onChange={E(v.onPbNote)} placeholder="e.g. Brought the rest on Monday" /></label></div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6">{`${S(v.pbNote2)}`}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.pbClose)}>{"Cancel"}</button>
{" "}
{T(v.pbOk) ? (<><button className="zd-h250eedc" type="button" onClick={E(v.pbSave)}>{"Record payback"}</button></>) : null}
{" "}
{T(v.pbNotOk) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Record payback"}</button></>) : null}</span></div></div></div></>) : null}
{" "}
{" "}
{" "}
{T(v.finOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="finTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle>
<path d="M4 21a8 8 0 0 1 16 0"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="finTitle" className="zd-serif zd-h7180e3c">{"Finish onboarding"}</span>
<span className="zd-he85b53a">{`${S(v.finSentBy)} \u00b7 ${S(v.finMarket)}`}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.finClose)} aria-label="Close">{"\u00d7"}</button></div>
<div className="zd-h0183573">{T(v.finHasKyc) ? (<><div className="zd-kyc-block"><span className="zd-kyc-byline">{`${S(v.finByline)}`}</span>
{T(v.finKycLoading) ? (<><span className="zd-label-sm">{"Loading what they took down\u2026"}</span></>) : null}
{L(v.finKycRows).map((_k, $index) => (<Fragment key={$index}><div className="zd-kyc-row"><span className="zd-label-sm">{`${S(_k?.label)}`}</span>
<span style={css(`font-weight: 600; text-align: right; color: ${S(_k?.fg)}`)}>{`${S(_k?.value)}`}</span></div></Fragment>))}</div></>) : null}
<NameFields value={v.finParts} onChange={v.onFinPart} labelClass="zd-hd25955b" inputClass="zd-h064139a" />
{T(v.finNameBad) ? (<><span className="zd-days-bad">{"Give their first name and surname."}</span></>) : null}
<label className="zd-hd25955b">{"Phone number"}
<input className="zd-h064139a" type="tel" value={V(v.finPhone)} onChange={E(v.onFinPhone)} /></label>
<label className="zd-hd25955b">{"Email (optional)"}
<input className="zd-h064139a" type="email" value={V(v.finEmail)} onChange={E(v.onFinEmail)} placeholder="So they get a receipt by email" /></label>
<label className="zd-hd25955b">{"Stall or shop"}
<input className="zd-h064139a" type="text" value={V(v.finStall)} onChange={E(v.onFinStall)} placeholder="e.g. Block C, Stall 14" /></label>
<label className="zd-hd25955b">{"What they sell"}
<input className="zd-h064139a" type="text" value={V(v.finTrade)} onChange={E(v.onFinTrade)} placeholder="e.g. Tomatoes" /></label>
{T(v.finHasBlank) ? (<><span className="zd-label-sm">{`${S(v.finBlank)}`}</span></>) : null}
<label className="zd-hd25955b">{"Open their first card at (optional)"}
<input className="zd-h064139a" type="text" inputMode="numeric" value={V(v.finDaily)} onChange={E(v.onFinDaily)} placeholder="Daily amount" /></label>
<span className="zd-label-sm">{`${S(v.finCardNote)}`}</span>
{T(v.finDailyBad) ? (<><span className="zd-days-bad">{`${S(v.finDailyNote)}`}</span></>) : null}</div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6">{`${S(v.finCode)}`}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h5881cf3" type="button" onClick={E(v.finDecline)}>{"Decline request"}</button>
{" "}
<button className="zd-h9988270" type="button" onClick={E(v.finClose)}>{"Cancel"}</button>
{" "}
{T(v.finOk) ? (<><button className="zd-h250eedc" type="button" onClick={E(v.finVerify)}>{"Verify"}</button></>) : null}
{" "}
{T(v.finNotOk) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Add their name and phone"}</button></>) : null}</span></div></div></div></>) : null}
{" "}
{T(v.v?.history) ? (<><div className="zd-h7722cf2"><div className="zd-he799f88"><h1 className="zd-hc2d679a">{"History"}</h1>
<span className="zd-ha5e900e">{"Everything that has happened, newest first"}</span></div>
<div className="zd-hist-filters"><label className="zd-hist-field zd-hist-search"><span>{"Search"}</span>
<input type="search" placeholder="Name, reference or what happened" value={V(v.hsQ)} onChange={E(v.hsOnQ)} /></label>
<label className="zd-hist-field"><span>{"Go to a date"}</span>
<input type="date" value={V(v.hsDay)} onChange={E(v.hsOnDay)} /></label>
<label className="zd-hist-field"><span>{"Done by"}</span>
<select value={V(v.hsWho)} onChange={E(v.hsOnWho)}>{L(v.hsPeople).map((_o) => (<option key={_o.v} value={A(_o?.v)}>{`${S(_o?.label)}`}</option>))}</select></label>
{T(v.hsFiltered) ? (<><button className="zd-h9988270" type="button" onClick={E(v.hsClear)}>{"Clear"}</button></>) : null}</div>
<div className="zd-adm-chiprow" role="group" aria-label="Show">{L(v.hsKinds).map((_k) => (<button key={_k.label} className={_k?.on ? 'zd-hb9933db' : 'zd-he83770c'} type="button" aria-pressed={A(_k?.pressed)} onClick={E(_k?.pick)}>{`${S(_k?.label)}`}</button>))}</div>
{T(v.hsFirst) ? (<><div className="zd-hist-more" role="status"><span className="zd-label-sm">{"Loading\u2026"}</span></div></>) : null}
<div className="zd-hist-days" aria-busy={v.hsBusy}>{L(v.hsDays).map((_d) => (<section key={_d.date} aria-label={A(_d?.label)}><div className="zd-hist-head"><h2>{`${S(_d?.label)}`}</h2>
<span>{`${S(_d?.note)}`}</span></div>
<ul className="zd-hist-list">{L(_d?.rows).map((_r) => (<li key={_r.id}><span className="zd-hist-time">{`${S(_r?.time)}`}</span>
<div className="zd-hist-body"><span className="zd-hist-what">{`${S(_r?.what)}`}</span>
{T(_r?.note) ? (<><span className="zd-hist-note">{`${S(_r?.note)}`}</span></>) : null}
<span className="zd-hist-by"><span className={A(_r?.cls)}>{`${S(_r?.kind)}`}</span>{`by ${S(_r?.who)}`}</span></div>
<span className="zd-hist-amount">{`${S(_r?.amount)}`}</span></li>))}</ul></section>))}</div>
{T(v.hsEmpty) ? (<><div className="zd-hist-more" role="status"><span>{`${S(v.hsEmptyNote)}`}</span></div></>) : null}
{T(v.hsFailed) ? (<><div className="zd-hist-more" role="alert"><span>{`${S(v.hsError)}`}</span>
<button className="zd-h9988270" type="button" onClick={E(v.hsRetry)}>{"Try again"}</button></div></>) : null}
{T(v.hsCanOlder) ? (<><div className="zd-hist-more"><button className="zd-h9988270" type="button" disabled={B(v.hsBusy)} onClick={E(v.hsOlder)}>{`${S(v.hsOlderLabel)}`}</button></div></>) : null}
{T(v.hsEnd) ? (<><div className="zd-hist-more"><span className="zd-label-sm">{"That is everything on record."}</span></div></>) : null}</div></>) : null}
{" "}
{T(v.cmOn) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Communication"}</span>
<h1 className="zd-hc2d679a">{`${S(v.cmTitle)}`}</h1>
<span className="zd-ha5e900e">{`${S(v.cmSub)}`}</span></div>
<div className="zd-h44b5530"><span className="zd-label-sm">{"Sent this month"}</span>
<span className="zd-h1c7b083">{`${S(v.cmMonth)}`}</span></div></div>
{T(v.cmToastOn) ? (<><div className="zd-h3771ab3" role="status"><span className="zd-hd2dc0a7">{`${S(v.cmToast)}`}</span>
<button className="zd-h2d45222" type="button" onClick={E(v.cmCloseToast)} aria-label="Dismiss">{"×"}</button></div></>) : null}
<div className="zd-h47e7517"><div className="zd-hab46e25"><fieldset className="zd-hdfec044"><legend className="zd-h6afef79">{"Who should get it?"}</legend>
<div className="zd-hdc519df">{L(v.cmAuds).map((_a, $index) => (<Fragment key={$index}><button type="button" onClick={E(_a?.pick)} aria-pressed={A(_a?.pressed)} style={css(`cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; padding: 9px 14px; min-height: 42px; border-radius: 999px; border: 1.5px solid ${S(_a?.bd)}; background: ${S(_a?.bg)}; color: ${S(_a?.fg)}`)}>{`${S(_a?.label)} `}
<span className="zd-he5f8e10">{`${S(_a?.count)}`}</span></button></Fragment>))}</div>
{T(v.cmAudOne) ? (<><label className="zd-hd25955b">{"Saver"}
<select className="zd-hb9dd10d"><option>{"Grace Nwankwo · 0803 ••• 4412"}</option>
<option>{"Adaeze Okonkwo · 0812 ••• 9031"}</option>
<option>{"Bisi Adeyemi · 0706 ••• 2290"}</option>
<option>{"Sade Olatunji · 0703 ••• 5547"}</option></select></label></>) : null}
{" "}
{T(v.cmAudMarket) ? (<><label className="zd-hd25955b">{"Market"}
<select className="zd-hb9dd10d" value={V(v.cmMarket)} onChange={E(v.cmPickMarket)}>{L(v.cmMarkets).map((_m, $index) => (<Fragment key={$index}><option value={A(_m?.v)}>{`${S(_m?.label)}`}</option></Fragment>))}</select></label></>) : null}</fieldset>
{" "}
<fieldset className="zd-hdfec044"><legend className="zd-h6afef79">{"Template"}</legend>
<div className="zd-hcdc2600">{L(v.cmTpls).map((_tp, $index) => (<Fragment key={$index}><button type="button" onClick={E(_tp?.pick)} aria-pressed={A(_tp?.pressed)} style={css(`cursor: pointer; font: inherit; text-align: left; border: 1.5px solid ${S(_tp?.bd)}; background: ${S(_tp?.bg)}; border-radius: 12px; padding: 10px 12px; min-height: 48px; font-size: 14px; font-weight: 600; color: #1A1205`)}>{`${S(_tp?.label)}`}</button></Fragment>))}</div></fieldset>
{" "}
{T(v.cmIsSms) ? (<><div className="zd-row-c-12"><span className="zd-label-bold">{"Language"}</span>
<div className="zd-hfdb9ceb" role="group" aria-label="Language">{L(v.cmLangs).map((_lg, $index) => (<Fragment key={$index}><button type="button" onClick={E(_lg?.pick)} aria-pressed={A(_lg?.pressed)} style={css(`border: 0; cursor: pointer; font: inherit; font-size: 13px; font-weight: 600; padding: 6px 14px; min-height: 34px; border-radius: 8px; background: ${S(_lg?.bg)}; color: ${S(_lg?.fg)}`)}>{`${S(_lg?.label)}`}</button></Fragment>))}</div></div></>) : null}
{" "}
{T(v.cmIsEmail) ? (<><label className="zd-h0fefeef">{"Subject"}
<input className="zd-h064139a" type="text" value={V(v.cmSubject)} onChange={E(v.cmOnSubject)} /></label></>) : null}
{" "}
<label className="zd-h0fefeef">{"Message"}
<textarea className="zd-hf4ae97d" value={V(v.cmText)} onChange={E(v.cmOnText)} rows={A(v.cmRows)}></textarea></label>
<div className="zd-haff64af"><span>{"Words in {curly brackets} are filled in for each person."}</span>
{T(v.cmIsSms) ? (<><span style={css(`font-weight: 600; color: ${S(v.cmCountFg)}`)}>{`${S(v.cmChars)} characters · ${S(v.cmParts)}`}</span></>) : null}</div>
<div className="zd-hdb91d0b"><span className="zd-label-bold">{"When"}</span>
<div className="zd-hfdb9ceb" role="group" aria-label="When to send">{L(v.cmWhens).map((_w, $index) => (<Fragment key={$index}><button type="button" onClick={E(_w?.pick)} aria-pressed={A(_w?.pressed)} style={css(`border: 0; cursor: pointer; font: inherit; font-size: 13px; font-weight: 600; padding: 6px 14px; min-height: 34px; border-radius: 8px; background: ${S(_w?.bg)}; color: ${S(_w?.fg)}`)}>{`${S(_w?.label)}`}</button></Fragment>))}</div>
{T(v.cmLater) ? (<><input className="zd-h8296a70" type="datetime-local" aria-label="Send at" value={V(v.cmAt)} onChange={E(v.onCmAt)} /></>) : null}</div>
<button className="zd-h9bdc879" type="button" onClick={E(v.cmSend)}>{`${S(v.cmSendLabel)}`}</button></div>
<aside className="zd-haaa91e6" aria-label="Preview"><span className="zd-label-bold">{"Preview "}
<span className="zd-hc29afbe">{"· as Grace Nwankwo will see it"}</span></span>
{" "}
{T(v.cmIsSms) ? (<><div className="zd-h887c14d"><div className="zd-ha8a0413"><div className="zd-hafe2fb7"><span className="zd-h77e0615">{"BG"}</span>
<span className="zd-h67ff961">{"BIZGROWERS"}</span></div>
<div className="zd-h0712d93">{`${S(v.cmPreview)}`}</div>
<span className="zd-h4b98ec6">{`${S(v.cmPreviewWhen)}`}</span></div></div></>) : null}
{" "}
{T(v.cmIsEmail) ? (<><div className="zd-hb831780"><div className="zd-h7b3d875"><span><span className="zd-ink-muted">{"From"}</span>
{" Business Growers <hello@businessgrowers.ng>"}</span>
<span><span className="zd-ink-muted">{"To"}</span>
{" grace.nwankwo@example.com"}</span>
<span className="zd-h4ef4ebf">{`${S(v.cmPreviewSubj)}`}</span></div>
<div className="zd-hf947062"><img className="zd-h83366e4" src="/assets/img/site/logo.png" alt="" />
<span className="zd-hbf2286c">{"Business Growers"}</span></div>
<div className="zd-hf50f446">{`${S(v.cmPreview)}`}</div>
<div className="zd-h14060a0">{"Small small, e go gather."}</div></div></>) : null}</aside></div>
<div className="zd-hd212cd8"><div className="zd-h7b3c8f2">{"Sent and scheduled"}</div>
<table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"TO"}</th>
<th className="zd-th">{"MESSAGE"}</th>
<th className="zd-th-right">{"PEOPLE"}</th>
<th className="zd-th">{"WHEN"}</th>
<th className="zd-th">{"STATUS"}</th></tr></thead>
<tbody>{L(v.cmHistory).map((_h, $index) => (<Fragment key={$index}><tr><td className="zd-haf3d288" data-l="TO">{`${S(_h?.to)}`}</td>
<td className="zd-hecd5996" data-l="MESSAGE">{`${S(_h?.msg)}`}</td>
<td className="zd-h9ee973f" data-l="PEOPLE">{`${S(_h?.n)}`}</td>
<td className="zd-h2c31123" data-l="WHEN">{`${S(_h?.when)}`}</td>
<td className="zd-h5b11f53" data-l="STATUS"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_h?.sBg)}; color: ${S(_h?.sFg)}; white-space: nowrap`)}>{`${S(_h?.status)}`}</span></td></tr></Fragment>))}</tbody></table></div></div></>) : null}
{" "}
{" "}
{" "}
{T(v.v?.roles) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Settings · Super Admin only"}</span>
<h1 className="zd-hc2d679a">{"Roles & permissions"}</h1>
<span className="zd-ha5e900e">{"Switch on what Admins and Agents (collectors) can do. Changes apply at their next sign-in."}</span></div></div>
{T(v.rpBar) ? (<><div role="status" style={css(`background: ${S(v.rpBarBg)}; border: 1px solid ${S(v.rpBarBd)}; border-radius: 14px; padding: 12px 16px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 14px; font-weight: 600; color: ${S(v.rpBarFg)}`)}><span className="zd-hd2dc0a7">{`${S(v.rpBarText)}`}</span>
{T(v.rpDirty) ? (<><span className="zd-h8ac5517"><button className="zd-h8c979a9" type="button" onClick={E(v.rpDiscard)}>{"Discard"}</button>
<button className="zd-h0e42062" type="button" onClick={E(v.rpSave)}>{"Save changes"}</button></span></>) : null}</div></>) : null}
<div className="zd-hd212cd8"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-h2b94e5e">{"PERMISSION"}</th>
<th className="zd-hd866a14">{"SUPER ADMIN"}</th>
<th className="zd-hd866a14">{"ADMIN"}</th>
<th className="zd-hd866a14">{"AGENT"}</th></tr></thead>
<tbody>{L(v.rpRows).map((_p, $index) => (<Fragment key={$index}>{T(_p?.head) ? (<><tr><td className="zd-h7cc24c5" colSpan="4">{`${S(_p?.label)}`}</td></tr></>) : null}
{T(_p?.row) ? (<><tr><td className="zd-h2d1eb6d" data-l="PERMISSION"><span className="zd-col"><span className="zd-fw-600">{`${S(_p?.label)}`}</span>
<span className="zd-label-sm2">{`${S(_p?.desc)}`}</span></span></td>
<td className="zd-h9ae3d5d" data-l="SUPER ADMIN"><span className="zd-h4357f0b" role="img" aria-label="Always on for Super Admin"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"></rect>
<path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>
{"Always"}</span></td>
<td className="zd-h9ae3d5d" data-l="ADMIN"><button type="button" role="switch" aria-checked={A(_p?.aOn)} aria-label={A(_p?.aLabel)} onClick={E(_p?.aToggle)} style={css(`border: 0; cursor: pointer; width: 46px; height: 28px; border-radius: 999px; padding: 3px; background: ${S(_p?.aTrack)}; display: inline-flex; justify-content: ${S(_p?.aJust)}`)}><span className="zd-h4d8e149"></span></button></td>
<td className="zd-h9ae3d5d" data-l="AGENT"><button type="button" role="switch" aria-checked={A(_p?.gOn)} aria-label={A(_p?.gLabel)} onClick={E(_p?.gToggle)} style={css(`border: 0; cursor: pointer; width: 46px; height: 28px; border-radius: 999px; padding: 3px; background: ${S(_p?.gTrack)}; display: inline-flex; justify-content: ${S(_p?.gJust)}`)}><span className="zd-h4d8e149"></span></button></td></tr></>) : null}</Fragment>))}</tbody></table></div></div></>) : null}
{" "}
{" "}
{T(v.v?.staff) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Settings · Super Admin only"}</span>
<h1 className="zd-hc2d679a">{"Staff management"}</h1>
<span className="zd-ha5e900e">{"Accounts, markets and sign-in for every admin and collector"}</span></div>
<button className="zd-h7978d49" type="button" onClick={E(v.goStaffOnboard)}>{"+ Add staff"}</button></div>
{T(v.smToastOn) ? (<><div className="zd-h3771ab3" role="status"><span className="zd-hd2dc0a7">{`${S(v.smToast)}`}</span>
<button className="zd-h2d45222" type="button" onClick={E(v.smCloseToast)} aria-label="Dismiss">{"×"}</button></div></>) : null}
<div className="zd-h7841689"><div className="zd-h6ac686f"><table className="zd-nowrap zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"STAFF"}</th>
<th className="zd-th">{"ROLE"}</th>
<th className="zd-th">{"MARKETS"}</th>
<th className="zd-th">{"LAST SIGN-IN"}</th>
<th className="zd-th">{"CARD"}</th>
<th className="zd-hed70e47"><span className="zd-sr-only">{"Manage"}</span></th></tr></thead>
<tbody>{L(v.smList).map((_m, $index) => (<Fragment key={$index}><tr style={css(`background: ${S(_m?.rowBg)}`)}><td className="zd-td" data-l="STAFF"><span className="zd-row-c-10"><span className="zd-h655aac2">{`${S(_m?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_m?.name)}`}</span>
<span className="zd-label-sm">{`${S(_m?.idCode)}`}</span></span></span></td>
<td className="zd-td" data-l="ROLE"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_m?.rBg)}; color: ${S(_m?.rFg)}`)}>{`${S(_m?.role)}`}</span></td>
<td className="zd-h3821e53" data-l="MARKETS">{`${S(_m?.mkText)}`}</td>
<td className="zd-h4207759" data-l="LAST SIGN-IN">{`${S(_m?.last)}`}</td>
<td className="zd-td" data-l="CARD"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_m?.aBg)}; color: ${S(_m?.aFg)}`)}>{`${S(_m?.acct)}`}</span></td>
<td className="zd-h7a41850">{T(_m?.editable) ? (<><button className="zd-hd59863a" type="button" onClick={E(_m?.open)}>{"Manage"}</button></>) : null}
{T(_m?.isYou) ? (<><span className="zd-label-sm2">{"You"}</span></>) : null}</td></tr></Fragment>))}</tbody></table></div>
{T(v.smHasSel) ? (<><aside className="zd-h87a2107" aria-label="Manage staff account"><div className="zd-row-c-12"><span className="zd-hcdfc8bb">{`${S(v.smSel?.ini)}`}</span>
<span className="zd-h9ac825d"><span className="zd-h2b24b94">{`${S(v.smSel?.name)}`}</span>
<span className="zd-hbe2acbf">{`${S(v.smSel?.role)} · ${S(v.smSel?.idCode)}`}</span></span>
<button className="zd-h7e221a4" type="button" onClick={E(v.smClose)} aria-label="Close">{"×"}</button></div>
<fieldset className="zd-hfa143e3"><legend className="zd-hca6fefc">{"Markets"}</legend>
<div className="zd-hdc519df">{L(v.smSel?.mks).map((_mk, $index) => (<Fragment key={$index}><button type="button" onClick={E(_mk?.pick)} aria-pressed={A(_mk?.pressed)} style={css(`cursor: pointer; font: inherit; font-size: 13px; font-weight: 600; padding: 7px 12px; min-height: 38px; border-radius: 999px; border: 1.5px solid ${S(_mk?.bd)}; background: ${S(_mk?.bg)}; color: ${S(_mk?.fg)}`)}>{`${S(_mk?.label)}`}</button></Fragment>))}</div></fieldset>
<div className="zd-h60496a0"><span className="zd-label-bold">{"Sign-in"}</span>
{" "}
<button className="zd-hde94cd3" type="button" onClick={E(v.smSel?.reset)}>{`${S(v.smSel?.resetLabel)}`}</button>
{" "}
<span className="zd-label-sm2">{`${S(v.smSel?.resetNote)}`}</span></div>
<div className="zd-hef1748a">{T(v.smSel?.canDeact) ? (<><button className="zd-h53f36a7" type="button" onClick={E(v.smSel?.askDeact)}>{"Deactivate account"}</button></>) : null}
{" "}
{T(v.smSel?.confirming) ? (<><div className="zd-he1c2a79" role="alertdialog" aria-label="Confirm deactivation"><span className="zd-h195ef1b">{`Deactivate ${S(v.smSel?.name)}? They’ll be signed out and can’t post collections. Their customers stay assigned until you move them.`}</span>
<span className="zd-hebb743c"><button className="zd-h804f697" type="button" onClick={E(v.smSel?.cancelDeact)}>{"Cancel"}</button>
<button className="zd-hbb4fefb" type="button" onClick={E(v.smSel?.deact)}>{"Deactivate"}</button></span></div></>) : null}
{" "}
{T(v.smSel?.isOff) ? (<><button className="zd-h4723140" type="button" onClick={E(v.smSel?.react)}>{"Reactivate account"}</button></>) : null}</div></aside></>) : null}</div></div></>) : null}
{" "}
{" "}
{T(v.v?.markets) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Settings · Super Admin only"}</span>
<h1 className="zd-hc2d679a">{"Markets setup"}</h1>
<span className="zd-ha5e900e">{"The markets collectors walk and savers belong to. Remove one only once no staff or savers are on it."}</span></div>
<button className="zd-h15b51cb" type="button" onClick={E(v.mktOpenModal)}>{"+ Add market"}</button></div>
{T(v.mktToastOn) ? (<><div className="zd-h3771ab3" role="status"><span className="zd-hd2dc0a7">{`${S(v.mktToast)}`}</span>
<button className="zd-h2d45222" type="button" onClick={E(v.mktCloseToast)} aria-label="Dismiss">{"×"}</button></div></>) : null}
<div className="zd-hab46e25"><div className="zd-h20487c5"><span className="zd-label-bold">{"Markets "}
<span className="zd-hc29afbe">{`· ${S(v.mktCount)}`}</span></span>
<ol className="zd-h9f216d5">{L(v.mktList).map((_mk, $index) => (<Fragment key={$index}><li className="zd-hbf945a3"><span className="zd-hd5803ef"><span className="zd-label-bold">{`${S(_mk?.name)}`}</span>
<span className="zd-label-sm">{`${S(_mk?.sub)}`}</span></span>
<button className="zd-hc5bcd55" type="button" onClick={E(_mk?.remove)} aria-label={A(_mk?.removeLabel)}>{"×"}</button></li></Fragment>))}</ol></div></div></div>
{T(v.wnOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="wnTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l-1.5 12h-11zM9 8V6a3 3 0 0 1 6 0v2"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="wnTitle" className="zd-serif zd-h7180e3c">{"Raise a payout request"}</span>
<span className="zd-he85b53a">{"Find the card, say how much, and it joins the pending list for approval."}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.wnClose)} aria-label="Close">{"\u00d7"}</button></div>
<div className="zd-h0183573"><label className="zd-hd25955b">{"Whose card?"}
<input className="zd-h064139a" type="search" value={V(v.wnQ)} onChange={E(v.onWnQ)} placeholder="Name, saver ID or card number" /></label>
<div className="zd-h382aec3" role="listbox" aria-label="Cards holding money">{L(v.wnMatches).map((_c, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_c?.sel)} onClick={E(_c?.pick)} style={css(`border: 0; background: ${S(_c?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 42px; border-radius: 10px; font-size: 14px; font-weight: ${S(_c?.fw)}; color: #1A1205`)}><span className="zd-col"><span className="zd-fw-600">{`${S(_c?.name)}`}</span>
<span className="zd-label-sm">{`${S(_c?.card)}`}</span></span>
<span className="zd-fw-600">{`${S(_c?.avail)}`}</span></button></Fragment>))}
{" "}
{T(v.wnNone) ? (<><span className="zd-hd254da6">{"No card with money on it matches that."}</span></>) : null}</div>
{T(v.wnPicked) ? (<><label className="zd-hd25955b">{"How much?"}
<input className="zd-h064139a" type="text" inputMode="numeric" value={V(v.wnAmount)} onChange={E(v.onWnAmount)} placeholder="0" /></label>
<span className="zd-label-sm">{`${S(v.wnCardName)} has ${S(v.wnAvail)} on it`}</span>
<button className="zd-h9988270" type="button" onClick={E(v.wnAll)}>{`Take all \u2014 ${S(v.wnAvail)}`}</button>
{T(v.wnOver) ? (<><span className="zd-days-bad">{`${S(v.wnOverNote)}`}</span></>) : null}
<div className="zd-hd25955b">{"How do they want it?"}
<div className="zd-h87afb81" role="group" aria-label="Payout method">{L(v.wnMethods).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; padding: 10px; min-height: 44px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div></div>
{T(v.wnTransfer) ? (<><label className="zd-hd25955b">{"Bank"}
<input className="zd-h064139a" type="text" value={V(v.wnBank)} onChange={E(v.onWnBank)} placeholder="e.g. First Bank" /></label>
{" "}
<label className="zd-hd25955b">{"Account number"}
<input className="zd-h064139a" type="text" inputMode="numeric" value={V(v.wnAcctNo)} onChange={E(v.onWnAcctNo)} placeholder="10 digits" /></label></>) : null}</>) : null}</div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6">{`${S(v.wnSummary)}`}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.wnClose)}>{"Cancel"}</button>
{" "}
{T(v.wnOk) ? (<><button className="zd-h250eedc" type="button" onClick={E(v.wnSubmit)}>{"Raise request"}</button></>) : null}
{" "}
{T(v.wnNotOk) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Raise request"}</button></>) : null}</span></div></div></div></>) : null}
{" "}
{T(v.mktModalOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="mktTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="mktTitle" className="zd-serif zd-h7180e3c">{"Add a market"}</span>
<span className="zd-he85b53a">{"Pick the state, then the local government, then name the market."}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.mktCloseModal)} aria-label="Close">{"×"}</button></div>
<div className="zd-h0183573"><div style={css(`display: flex; flex-direction: column; gap: 6px; position: relative; z-index: ${S(v.mktStZ)}`)}><label className="zd-h3f82932" htmlFor="mktState">{"State"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<input id="mktState" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.mktStExp)} aria-controls="mktStateList" autoComplete="off" value={V(v.mktStQ)} onChange={E(v.mktStOnQ)} onFocus={E(v.mktStOpenList)} placeholder="Choose or type a state" style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.mktStBd)}; background: #FFFFFF; color: #1A1205; min-height: 44px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.mktStToggle)} aria-label="Show all states"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.mktStChevron)}></path></svg></button></div>
{T(v.mktStOpen) ? (<><div className="zd-hce5ab98" id="mktStateList" role="listbox" aria-label="States"><div className="zd-h382aec3">{L(v.mktStMatches).map((_o, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_o?.sel)} onClick={E(_o?.pick)} style={css(`border: 0; background: ${S(_o?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 40px; border-radius: 10px; font-size: 14px; font-weight: ${S(_o?.fw)}; color: #1A1205`)}>{`${S(_o?.name)}`}</button></Fragment>))}
{" "}
{T(v.mktStNone) ? (<><span className="zd-hd254da6">{`No state matches “${S(v.mktStQ)}”.`}</span></>) : null}</div></div></>) : null}</div>
<div style={css(`display: flex; flex-direction: column; gap: 6px; position: relative; z-index: ${S(v.mktLgZ)}`)}><label className="zd-h3f82932" htmlFor="mktLga">{"Local government"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<input id="mktLga" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.mktLgExp)} aria-controls="mktLgaList" autoComplete="off" disabled={B(v.mktLgDisabled)} value={V(v.mktLgQ)} onChange={E(v.mktLgOnQ)} onFocus={E(v.mktLgOpenList)} placeholder={A(v.mktLgPlaceholder)} style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.mktLgBd)}; background: #FFFFFF; color: #1A1205; min-height: 44px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.mktLgToggle)} aria-label="Show all local governments"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.mktLgChevron)}></path></svg></button></div>
{T(v.mktLgOpen) ? (<><div className="zd-hce5ab98" id="mktLgaList" role="listbox" aria-label="Local governments"><div className="zd-h382aec3">{L(v.mktLgMatches).map((_o, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_o?.sel)} onClick={E(_o?.pick)} style={css(`border: 0; background: ${S(_o?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 40px; border-radius: 10px; font-size: 14px; font-weight: ${S(_o?.fw)}; color: #1A1205`)}>{`${S(_o?.name)}`}</button></Fragment>))}
{" "}
{T(v.mktLgNone) ? (<><span className="zd-hd254da6">{`No local government matches “${S(v.mktLgQ)}”.`}</span></>) : null}</div></div></>) : null}</div>
<label className="zd-hd25955b">{"Market name"}
<input className="zd-h064139a" type="text" value={V(v.mktName)} onChange={E(v.mktOnName)} disabled={B(v.mktNameDisabled)} placeholder={A(v.mktNamePlaceholder)} /></label></div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6">{`${S(v.mktSummary)}`}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.mktCloseModal)}>{"Cancel"}</button>
{" "}
{T(v.mktReady) ? (<><button className="zd-h250eedc" type="button" onClick={E(v.mktAdd)}>{"Add market"}</button></>) : null}
{" "}
{T(v.mktNotReady) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Add market"}</button></>) : null}</span></div></div></div></>) : null}</>) : null}</main></div></div></div>
</>
), "/staff/login");
