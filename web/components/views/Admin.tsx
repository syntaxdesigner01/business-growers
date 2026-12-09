// @ts-nocheck
/* eslint-disable */
"use client";
// Generated from views/Admin.html by scripts/convert-view.mjs. This file is the source from now on.
import { Fragment } from "react";
import { A, B, C, DCLogic, E, L, NOOP, R, S, T, V, createView, css } from "@/lib/client/dc";
import { ZD } from "@/lib/client/zd-api";
import "@/lib/client/zd-charts";

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { sec: 'dashboard', sub: 'overview', role: 'super', chart: 'month', saveTab: 'all', custTab: 'all', sel: null, wTab: 'pending', wStatus: {}, lTab: 'all',
      pk: [
        { k: 'p400', name: '₦400 package', daily: 400, days: 180, live: true, items: ['10kg of rice', '½ carton of spaghetti', '3 litres of vegetable oil', '2 litres of palm oil', '400g tin of Milo', '320g tin of milk', '1 carton of sugar', '1 packet of Maggi (Knorr/Star)', '1 roll of Viva detergent 170g', '1 box of matches', '5 rolls of tomato paste'] },
        { k: 'p500', name: '₦500 package', daily: 500, days: 365, live: true, items: ['1 bag of rice', '5 litres of vegetable oil', '3 litres of palm oil', '1 carton of spaghetti', '800g of Milo', '700g of milk', '1 packet of sugar', '1 carton of tomato flat', '5kg of Semovita', '2 packets of Maggi (Knorr/Star)', '900g of Golden Morn', '2kg of washing detergent', '1 carton of Indomie (super pack)'] },
        { k: 'p600', name: '₦600 package', daily: 600, days: 180, live: true, items: ['½ bag of rice', '4 litres of vegetable oil', '3 litres of palm oil', '1 tin of Milo 700g', '1 tin of milk 700g', '1 packet of sugar', '1 carton of spaghetti', '1kg of washing detergent', '1 packet of Maggi (Star/Knorr)', '1 carton of tomato rolls', '2 boxes of matches'] }
      ],
      rp: null, rpSaved: null, rpMsg: '', psDraft: null, smSel: null, smSt: {}, smConf: null, smMk: {}, smToast: '', psSel: 'p400', psNew: '', psToast: '', mktName: '', mktToast: '',
      cmAud: 'one', cmTpl: { sms: 'received', email: 'statement' }, cmLang: 'en', cmEdit: {}, cmWhen: 'now', cmMarket: '', cmSent: { sms: [], email: [] }, cmToast: '',
      kyc: {}, kycQ: '', kycOpen: false, stQ: '', stOpenS: false, lnExtra: [], lnToast: '', stOver: {}, stSusp: {}, stDel: {}, stEditing: false, stDraft: null, stConfirm: false, stToast: '', stUndo: null, pcOpenS: false, pc: {}, pcQ: '', pcList: false, lgNew: [], lgToast: '', hov: {}, rowMenu: null, lnPay: {}, rmCol: 'all', lgSt: {}, lgMenu: null, lgCol: 'all', lgStat: 'all', lnTab: 'req', lnSt: {}, lnMo: {}, rem: {}, fpTab: 'saving', fpDone: {}, fpTicks: {}, fpCash: null,
      custPkg: {}, custDetailsOpen: false, custDetails: null, custEditing: false, custDraft: null, custBusy: false, custError: '',
      staffTab: 'all', staffSel: null, ob: { step: 1, type: 'customer', pkg: 'none', mk: {} }, vq: {},
      acctProd: 'all', grpSel: null, grpToast: '',
      grpDetail: null, grpAddOpen: false, grpAddCust: null, grpAddQ: '', grpAddListOpen: false,
      grpPostOpen: false, grpPostWho: '', grpPostAmount: '', grpPostMethod: 'cash',
      grpAddRole: 'member', grpRemove: null, grpAcctOpen: false, grpAcctTerm: '', grpAcctTarget: '',
      grpModalOpen: false, grpFormName: '', grpFormMarket: '', grpFormContact: '', grpFormPhone: '',
      navOpen: false,
      api: Component.emptyApi(), loaded: false, apiError: '', busy: '', toast: '' };
  }

  // Everything on this screen comes from PHP. Until the first load lands, the shapes
  // below keep renderVals() working with nothing in them.
  static emptyApi() {
    return { me: null, badges: {}, markets: [], packages: [], subs: [], settings: {}, permissions: {},
      dash: null, customers: [], custCounts: {}, postings: [], staff: [], perf: [], withdrawals: [],
      wCounts: {}, remittances: [], loans: [], loanCounts: {}, messages: [], msgStats: {},
      accounts: [], acctCounts: {}, acctByProduct: {}, acctHeld: 0, maturing: [],
      groups: [], groupCounts: {}, products: [],
      collectors: [], states: [] };
  }

  componentDidMount() {
    this.reload();
  }

  /** The sidebar is an off-canvas drawer below 900px. Above it the media block makes
      these classes inert, so this flag only ever changes visibility, never layout. */
  toggleNav() {
    this.setState({ navOpen: !this.state.navOpen });
  }

  closeNav() {
    if (this.state.navOpen) this.setState({ navOpen: false });
  }

  componentDidUpdate(prevProps, prevState) {
    // The dashboard chart range is read server-side, so changing it refetches.
    if (prevState && prevState.chart !== this.state.chart) this.loadDashboard();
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
   * One pass over every endpoint this console shows. Called on load and after each action.
   *
   * Each endpoint owns the slice of state it contributes, and they are settled
   * independently: one failing call used to reject the whole Promise.all, so nothing was
   * patched at all and the console came up empty — which is how Onboarding ended up
   * offering a "Market they cover" picker with no markets in it and a Continue button
   * that could never be satisfied. Now a failed call simply contributes nothing, the rest
   * of the screen is true, and the crumb names the part that is missing.
   */
  reload() {
    const parts = [
      { label: 'the console basics', get: () => ZD.get('/api/bootstrap'),
        patch: (b) => ({ me: b.staff, badges: b.badges, markets: b.markets, settings: b.settings,
          permissions: b.permissions, states: b.states }) },
      { label: 'the dashboard', get: () => ZD.get('/api/dashboard', { range: this.state.chart }),
        patch: (d) => this.dashPatch(d) },
      { label: 'customers', get: () => ZD.get('/api/customers'),
        patch: (c) => ({ customers: c.customers, custCounts: c.counts }) },
      { label: 'postings', get: () => ZD.get('/api/postings', { limit: 200 }),
        patch: (p) => ({ postings: p.postings }) },
      { label: 'staff', get: () => ZD.get('/api/staff'),
        patch: (s) => ({ staff: s.staff, perf: s.performance }) },
      { label: 'withdrawals', get: () => ZD.get('/api/withdrawals'),
        patch: (w) => ({ withdrawals: w.withdrawals, wCounts: w.counts }) },
      { label: 'remittances', get: () => ZD.get('/api/remittances'),
        patch: (r) => ({ remittances: r.remittances }) },
      { label: 'food baskets', get: () => ZD.get('/api/packages'),
        patch: (p) => ({ packages: p.packages, subs: p.subscriptions }) },
      { label: 'loans', get: () => ZD.get('/api/loans'),
        patch: (l) => ({ loans: l.loans, loanCounts: l.counts }) },
      { label: 'accounts', get: () => ZD.get('/api/accounts'),
        patch: (a) => ({ accounts: a.accounts, acctCounts: a.counts, acctByProduct: a.by_product,
          acctHeld: a.held, maturing: a.maturing }) },
      { label: 'groups', get: () => ZD.get('/api/groups'),
        patch: (g) => ({ groups: g.groups, groupCounts: g.counts }) },
      { label: 'products', get: () => ZD.get('/api/products'),
        patch: (p) => ({ products: p.products }) },
      { label: 'messages', get: () => ZD.get('/api/messages'),
        patch: (m) => ({ messages: m.messages, msgStats: m.stats }) },
    ];
    return Promise.allSettled(parts.map((p) => p.get())).then((results) => {
      const patch = {};
      const missing = [];
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') Object.assign(patch, parts[i].patch(r.value));
        else missing.push({ label: parts[i].label, message: (r.reason && r.reason.message) || '' });
      });
      this.patchApi(patch);
      // Bootstrap may be the call that failed, so fall back to who we already knew about.
      const me = patch.me || this.state.api.me;
      this.setState({
        loaded: true,
        role: me ? (me.is_super ? 'super' : 'admin') : this.state.role,
        apiError: missing.length
          ? 'Could not load ' + missing.map((m) => m.label).join(', ') + '. ' + missing[0].message
          : '',
      });
    });
  }

  /** Run a write action, then refresh so every total on screen stays true. */
  act(key, call, done) {
    if (this.state.busy) return;
    this.setState({ busy: key, apiError: '', rowMenu: null });
    call()
      .then(() => this.reload())
      .then(() => this.setState({ busy: '', toast: done || '' }))
      .catch((e) => this.setState({ busy: '', apiError: e.message }));
  }
  // "See full details" — loads BVN/NIN/KYC + photo on demand (not part of the bulk list).
  openCustDetails(id) {
    this.setState({ custDetailsOpen: true, custDetails: null, custEditing: false, custError: '' });
    ZD.get('/api/customers/' + id).then((data) => this.setState({ custDetails: data }));
  }
  openGroup(id) {
    // GET /api/groups returns a members count but no roster, so the detail is
    // fetched for the one group being opened — the same shape as openCustDetails.
    this.setState({ grpSel: id, grpDetail: null, grpRemove: null, grpAddOpen: false, grpAcctOpen: false });
    ZD.get('/api/groups/' + id).then((data) => this.setState({ grpDetail: data }));
  }
  reloadGroup() {
    const id = this.state.grpSel;
    if (!id) return Promise.resolve();
    return ZD.get('/api/groups/' + id).then((data) => this.setState({ grpDetail: data }));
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
    Promise.resolve(d.email !== undefined ? ZD.patch('/api/customers/' + id, { email: d.email }) : null)
      .then(() => (hasKyc ? ZD.postForm('/api/customers/' + id + '/kyc', fd) : null))
      .then(() => { this.setState({ custBusy: false, custEditing: false }); this.openCustDetails(id); this.reload(); })
      .catch((e) => this.setState({ custBusy: false, custError: e.message }));
  }
  // "Send code": the toast fires the instant it's clicked (so there's no silent gap before
  // the modal appears and nothing invites a second click), the request runs, then the modal
  // opens once it actually succeeds. The countdown (and the toast, briefly) run independently
  // of whether the modal is open, so closing the modal and reopening it via "Review code"
  // never restarts the clock.
  beginSendCode(id, name, email, request) {
    if (this.state.busy) return;
    this.clearCodeToastTimer();
    this.clearResendCooldown();
    this.setState({ busy: 'code' + id, apiError: '', codeSent: { staffId: id, name, email, sending: true }, codeToastOpen: true, resendCooldown: 0 });
    request()
      .then((data) => { this.setState({ busy: '' }); this.startCodeTimer(id, name, email, data.otp, data.expires_in_seconds); this.reload(); })
      .catch((e) => {
        this.clearCodeTimer();
        this.setState({ busy: '', apiError: e.message, codeSent: { staffId: id, name, email, sending: false, error: e.message }, codeSentSecondsLeft: 0 });
        this._codeToastTimer = setTimeout(() => { this.setState({ codeToastOpen: false }); }, 6000);
      });
  }
  reviewCode(id) {
    if (this.state.codeSent && this.state.codeSent.staffId === id) this.setState({ codeModalOpen: true });
  }
  // Resend: same outstanding OTP and countdown, a fresh PIN/link goes out again. Never
  // touches the timer or the modal's open state — only the toast reflects it.
  resendCode(id) {
    const cs = this.state.codeSent;
    if (!cs || cs.staffId !== id || this.state.busy || (this.state.resendCooldown || 0) > 0) return;
    this.clearCodeToastTimer();
    this.setState({ busy: 'resend' + id, apiError: '', codeSent: { ...cs, action: 'resend', resending: true, error: null } });
    ZD.post('/api/staff/' + id + '/resend-code')
      .then(() => {
        this.setState({ busy: '', codeSent: { ...this.state.codeSent, action: 'resend', resending: false, error: null } });
        this.startResendCooldown();
      })
      .catch((e) => {
        this.setState({ busy: '', apiError: e.message, codeSent: { ...this.state.codeSent, action: 'resend', resending: false, error: e.message } });
      });
  }
  // Keeps the admin from hammering "Resend" into the mail host's rate limit — 3 minutes
  // between resends for the same outstanding code.
  startResendCooldown() {
    this.clearResendCooldown();
    this.setState({ resendCooldown: 180 });
    this._resendCooldownTimer = setInterval(() => {
      const left = (this.state.resendCooldown || 0) - 1;
      if (left <= 0) { this.clearResendCooldown(); this.setState({ resendCooldown: 0 }); return; }
      this.setState({ resendCooldown: left });
    }, 1000);
  }
  clearResendCooldown() {
    if (this._resendCooldownTimer) { clearInterval(this._resendCooldownTimer); this._resendCooldownTimer = null; }
  }
  startCodeTimer(id, name, email, otp, seconds) {
    this.clearCodeTimer();
    this.setState({ codeSent: { staffId: id, name, email, otp, sending: false }, codeSentSecondsLeft: seconds, codeModalOpen: true, codeToastOpen: true });
    this._codeTimer = setInterval(() => {
      const left = (this.state.codeSentSecondsLeft || 0) - 1;
      if (left <= 0) { this.clearCodeTimer(); this.setState({ codeSentSecondsLeft: 0 }); return; }
      this.setState({ codeSentSecondsLeft: left });
    }, 1000);
    this.clearCodeToastTimer();
    this._codeToastTimer = setTimeout(() => { this.setState({ codeToastOpen: false }); }, 6000);
  }
  clearCodeToastTimer() {
    if (this._codeToastTimer) { clearTimeout(this._codeToastTimer); this._codeToastTimer = null; }
  }
  clearCodeTimer() {
    if (this._codeTimer) { clearInterval(this._codeTimer); this._codeTimer = null; }
  }
  renderVals() {
    const s = this.state;
    const ng = ZD.money; // same formatting as every other screen (public/assets/js/zd-api.js)
    const isSuper = s.role === 'super';
    // True while THIS collector has an outstanding, unexpired "Send code" — drives the
    // Send code / Review code toggle on their row. Only one code is tracked client-side at a
    // time, by design (the OTP is never persisted anywhere once generated).
    const codeSentFor = (id) => !!s.codeSent && s.codeSent.staffId === id && !s.codeSent.sending && !s.codeSent.error && (s.codeSentSecondsLeft || 0) > 0;
    const secs = {
      dashboard: { title: 'Dashboard', subs: [] },
      people: { title: 'Users', subs: [['overview', 'Overview'], ['customers', 'Customers'], ['team', 'Staff'], ['onboarding', 'Onboarding'], ['savings', 'Accounts'], ['groups', 'Groups']] },
      tx: { title: 'Transactions', subs: [['overview', 'Overview'], ['ledger', 'Posting ledger'], ['withdrawals', 'Withdrawals'], ['remittance', 'Marketer remittance'], ['packages', 'Food packages']] },
      credit: { title: 'Loans', subs: [['kyc', 'New application'], ['loans', 'Loan book']] },
      comm: { title: 'Communication', subs: [['overview', 'Overview'], ['sms', 'SMS'], ['email', 'Email']] },
      settings: { title: 'Settings', subs: [['overview', 'Overview'], ['products', 'Products'], ['roles', 'Roles & permissions'], ['staff', 'Staff management'], ['pkgsetup', 'Basket setup'], ['markets', 'Markets setup']] }
    };
    const secOf = {}, titles = { dashboard: 'Dashboard', overview: 'Overview' };
    Object.keys(secs).forEach((k) => secs[k].subs.forEach(([sk, lbl]) => { if (sk !== 'overview') { secOf[sk] = k; titles[sk] = lbl; } }));
    const others = {
      roles: ['Settings', 'Choose what Admins and Agents can see and do, with simple on/off permissions.'],
      staff: ['Settings', 'Add or deactivate staff accounts, assign markets, and reset passwords or collector PINs.']
    };
    const sec = (!isSuper && s.sec === 'settings') ? 'dashboard' : s.sec;
    const view = sec === 'dashboard' ? 'dashboard' : s.sub;
    const go = {}, bg = {}, fg = {}, fw = {}, cur = {}, v = {}, sh = {};
    Object.keys(secs).forEach((k) => {
      const on = sec === k;
      go[k] = () => this.setState({ sec: k, sub: 'overview', sel: null });
      bg[k] = on ? '#FFFFFF' : 'transparent';
      sh[k] = on ? '0 1px 2px rgba(7,23,49,0.06), 0 4px 12px rgba(7,23,49,0.06)' : 'none';
      fg[k] = on ? '#1F8A3B' : '#334155';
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
    ['dashboard', 'customers', 'withdrawals', 'ledger', 'overview', 'kyc', 'team', 'onboarding', 'savings', 'groups', 'loans', 'remittance', 'packages', 'sms', 'email', 'roles', 'staff', 'products', 'pkgsetup', 'markets'].forEach((k) => { v[k] = view === k; });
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
    const tabs = secs[sec].subs.map(([k, label]) => ({ label, on: view === k, off: view !== k, pick: () => this.setState({ sub: k, sel: null }) }));
    const pill = (st) => ({ approved: ['#E3F4E6', '#0E5E3F'], active: ['#E3F4E6', '#0E5E3F'], pending: ['#FFF4E5', '#C2410C'], verification: ['#FFF4E5', '#C2410C'], dormant: ['#EEF1F4', '#475569'], flagged: ['#FDECEA', '#B42318'], declined: ['#FDECEA', '#B42318'] }[st] || ['#EEF1F4', '#475569']);
    const ICN = { check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18', flag: 'M5 21V4h11l-2 4 2 4H5', undo: 'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3', coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4' };
    const TONEC = { g: '#0E5E3F', r: '#B42318', n: '#334155' };
    const markify = (key, pts, labels, vals, fmt) => {
      const n = pts.length; const idx = s.hov[key]; const has = idx != null && idx >= 0 && idx < n;
      const pt = has ? pts[idx] : [0, 0];
      return { hasMark: has, mx: pt[0].toFixed(2) + '%', my: pt[1].toFixed(2) + '%', tipL: Math.min(88, Math.max(12, pt[0])).toFixed(2) + '%', tipT: Math.max(18, pt[1]).toFixed(2) + '%',
        tipLabel: has ? labels[idx] : '', tipVal: has ? fmt(vals[idx]) : '',
        onMove: (e) => { const r = e.currentTarget.getBoundingClientRect(); const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); let best = 0, bd = 1e9; pts.forEach((q, k) => { const d = Math.abs(q[0] / 100 - f); if (d < bd) { bd = d; best = k; } }); const cur = (this.state.hov || {})[key]; if (cur !== best) this.setState({ hov: { ...this.state.hov, [key]: best } }); },
        onLeave: () => { const h = { ...this.state.hov }; delete h[key]; this.setState({ hov: h }); } };
    };
    const MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const rowMenu = (id, label, acts) => { const open = s.rowMenu === id; return { menuOpen: open, expanded: open ? 'true' : 'false', menuLabel: 'Actions for ' + label, dotBg: open ? '#E3F4E6' : '#FFFFFF', dotBd: open ? '#3DB54A' : '#E5E9EF',
      toggle: () => this.setState({ rowMenu: open ? null : id }),
      // An item either patches local state (a filter, an undo) or runs a call against PHP.
      acts: acts.filter(Boolean).map(([l, patch, tone, icon, run]) => ({ label: l, fg: TONEC[tone], icon: ICN[icon],
        fn: run ? () => { this.setState({ rowMenu: null }); run(); } : () => this.setState({ ...patch, rowMenu: null }) })) }; };

    // ---- chart (series and totals from GET /api/dashboard)
    const dash = s.api.dash;
    const dashTotals = dash ? dash.totals : { collected: 0, paid_out: 0, held: 0, package_held: 0, loans_out: 0, collected_today: 0 };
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
        bar: share > 0.8 ? '#3DB54A' : (share > 0.5 ? '#F2B233' : '#E2533B') };
    });

    // ---- posting ledger (GET /api/postings). Postings are approved, declined or reversed, never deleted.
    const daysOf = {};
    (s.api.customers || []).forEach((c) => { daysOf[c.name] = c.days_paid; });
    const row = (p) => {
      const status = p.status === 'reversed' ? 'declined' : p.status;
      const [b, f] = pill(status);
      const d = daysOf[p.customer] || 0;
      return { id: p.id, ref: p.reference, cust: p.customer, col: p.collector, date: ZD.date(p.posted_at),
        method: p.method === 'transfer' ? 'Transfer' : 'Cash', amt: ng(p.amount), raw: p.amount,
        status, label: status === 'declined' ? 'Reversed' : status[0].toUpperCase() + status.slice(1),
        sBg: b, sFg: f, day: String(d), dash: ((d / 30) * 56.55).toFixed(1) + ' 57',
        ringC: d > 20 ? '#3DB54A' : (d > 14 ? '#F2B233' : '#1F8A3B'),
        isPending: p.status === 'pending', isApproved: p.status === 'approved',
        approve: () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/approve'), 'Posting ' + p.reference + ' approved.'),
        decline: () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/decline'), 'Posting ' + p.reference + ' declined.'),
        reverse: () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/reverse'), 'Posting ' + p.reference + ' reversed.'),
        ...rowMenu('lg' + p.id, p.customer + ' ' + p.reference, p.status === 'pending'
          ? [['Approve posting', {}, 'g', 'check', () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/approve'), 'Posting approved.')],
             ['Decline posting', {}, 'r', 'x', () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/decline'), 'Posting declined.')]]
          : p.status === 'approved'
            ? [['Reverse posting', {}, 'r', 'undo', () => this.act('post' + p.id, () => ZD.post('/api/postings/' + p.id + '/reverse'), 'Posting reversed.')]]
            : [['Already reversed', {}, 'n', 'check', null]]) };
    };
    const lAll = (s.api.postings || []).map(row);
    const recent = lAll.filter((r) => s.saveTab === 'all' || r.status === s.saveTab).slice(0, 6);
    const colNames = (s.api.staff || []).filter((x) => x.role === 'collector').map((x) => x.name);
    const ledger = s.lTab === 'all' ? lAll : lAll.filter((r) => r.col === s.lTab);

    // ---- customers (GET /api/customers)
    const statusLabel = { active: 'Active', pending: 'Needs verification', paused: 'Dormant', closed: 'Closed', declined: 'Declined' };
    const statusKey = { active: 'active', pending: 'verification', paused: 'dormant', closed: 'closed', declined: 'declined' };
    const custs = (s.api.customers || []).map((c, i) => {
      const key = statusKey[c.status] || c.status;
      const [b, f] = pill(key);
      const pays = (s.api.postings || []).filter((p) => p.customer_id === c.id && p.status !== 'reversed')
        .slice(0, 3).map((p) => ({ d: ZD.date(p.posted_at), a: ng(p.amount) }));
      // No agreed daily amount any more: a saver is described by what they hold.
      const nAcct = c.accounts || 0;
      return { i, id: c.id, code: c.code, ini: ZD.initials(c.name), name: c.name, phone: c.phone,
        market: c.market, col: c.collector || 'Not assigned', stall: c.stall || '', trade: c.trade || '',
        bal: ng(c.balance), balRaw: c.balance,
        accounts: String(nAcct), products: c.products || 'No account yet',
        lastPaid: c.last_paid ? ZD.date(c.last_paid) : 'Nothing yet',
        status: statusLabel[c.status] || c.status, key, sBg: b, sFg: f,
        plan: nAcct ? nAcct + (nAcct === 1 ? ' account' : ' accounts') : 'No account yet',
        joined: ZD.date(c.joined), joinedRaw: String(c.joined).slice(0, 10), pays,
        isPending: c.status === 'pending', isDeclined: c.status === 'declined',
        verify: () => this.act('cust' + c.id, () => ZD.post('/api/customers/' + c.id + '/verify'), c.name + ' is verified and can start saving. They’ll get an email if one is on file.'),
        decline: () => this.act('cust' + c.id, () => ZD.post('/api/customers/' + c.id + '/decline'), c.name + '’s request was declined.'),
        pause: () => this.act('cust' + c.id, () => ZD.post('/api/customers/' + c.id + '/status', { status: 'paused' }), c.name + ' is paused.'),
        activate: () => this.act('cust' + c.id, () => ZD.post('/api/customers/' + c.id + '/status', { status: 'active' }), c.name + ' is active again.') };
    });
    const ctabs = [['all', 'All'], ['active', 'Active'], ['verification', 'Needs verification'], ['dormant', 'Dormant']];
    const shownC = custs.filter((c) => s.custTab === 'all' || c.key === s.custTab);
    const sel = s.sel == null ? null : (custs.find((c) => c.i === s.sel) || null);

    // ---- withdrawals (GET /api/withdrawals).
    // Notice is 48 hours from the moment the saver asks. A request can be approved
    // straight away, but `pay` stays shut until payable_from passes — the server
    // enforces that too, this is only what the screen shows.
    const noticeHours = +(s.api.settings.withdrawal_notice_hours || 48);
    const ws = (s.api.withdrawals || []).map((w) => {
      const st = w.status;
      const early = w.early;
      const payableAt = w.payable_from ? new Date(String(w.payable_from).replace(' ', 'T')) : null;
      const msLeft = payableAt ? payableAt.getTime() - Date.now() : 0;
      const payableNow = w.payable_now;
      const hoursLeft = Math.max(0, Math.ceil(msLeft / 3600000));
      const [b, f] = pill(st === 'paid' ? 'approved' : st);
      const run = (action, note) => () => this.act('wd' + w.id, () => ZD.post('/api/withdrawals/' + w.id + '/' + action), note);
      const kindLabel = { maturity: 'At maturity', at_will: 'At will', early: 'Early',
        basket_cash_out: 'Basket cash-out', group_share: 'Group' }[w.kind] || 'At will';
      return { id: w.id, ini: ZD.initials(w.customer), name: w.customer, market: w.market, ref: w.reference,
        amt: ng(w.amount), raw: w.amount, type: kindLabel, date: ZD.date(w.created_at), st, early,
        account: w.account_no || '—', product: w.product_name || '—',
        term: w.term_label || 'At will',
        interest: ng(w.interest), hasInterest: w.interest > 0, noInterest: !(w.interest > 0),
        payout: ng(w.payout),
        tBg: early ? '#FFF4E5' : '#E3F4E6', tFg: early ? '#C2410C' : '#0E5E3F',
        payableNow, waiting: !payableNow,
        payableFrom: payableAt ? ZD.date(w.payable_from) + ', ' + String(w.payable_from).slice(11, 16) : 'Now',
        noticeLabel: payableNow ? 'Notice served' : 'Payable in ' + hoursLeft + (hoursLeft === 1 ? ' hour' : ' hours'),
        noticeRight: payableNow ? 'Ready to pay' : 'of ' + noticeHours + ' hours',
        pct: payableNow ? '100%' : Math.max(2, Math.round((1 - msLeft / (noticeHours * 3600000)) * 100)) + '%',
        barC: payableNow ? '#3DB54A' : '#F2B233',
        pending: st === 'pending', done: st !== 'pending',
        status: st === 'approved' ? 'Approved · payout scheduled' : st === 'paid' ? 'Paid out' : 'Declined',
        sBg: b, sFg: f,
        approve: run('approve', 'Payout approved for ' + w.customer + '.'),
        decline: run('decline', 'Request declined.'),
        pay: run('pay', ng(w.amount) + ' paid to ' + w.customer + '.'),
        undo: run('reopen', 'Back to pending.'),
        stLabel: st[0].toUpperCase() + st.slice(1),
        ...rowMenu('wd' + w.id, w.customer + ' ' + w.reference, st === 'pending'
          ? [['Approve payout', {}, 'g', 'check', run('approve', 'Payout approved.')],
             ['Decline request', {}, 'r', 'x', run('decline', 'Request declined.')]]
          : st === 'approved'
            ? [w.payable_now
                 ? ['Mark as paid', {}, 'g', 'coin', run('pay', 'Marked as paid.')]
                 : ['Waiting out the 48 hours', {}, 'n', 'undo'],
               ['Set back to pending', {}, 'n', 'undo', run('reopen', 'Back to pending.')]]
            : st === 'declined'
              ? [['Set back to pending', {}, 'n', 'undo', run('reopen', 'Back to pending.')]]
              : [['Already paid out', {}, 'n', 'check', null]]) };
    });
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

    // ---- food packages (GET /api/packages). Package savings are separate from daily savings,
    // and missed days only push the finish date later — they never fail the package.
    const pkList = (s.api.packages || []).map((p) => ({ k: 'p' + p.id, id: p.id, name: p.name, daily: p.daily,
      days: p.days, live: p.active, items: p.items.map((it) => it.quantity && it.quantity !== '1' ? it.item + ' · ' + it.quantity : it.item) }));
    const pkOf = {}; pkList.forEach((p) => { pkOf[p.k] = p; });
    const subs = s.api.subs || [];
    const subOf = {}; subs.forEach((sub) => { subOf[sub.customer] = sub; });
    const pkgInfo = (name) => {
      const sub = subOf[name]; if (!sub) return null;
      const p = pkOf['p' + sub.package_id]; if (!p) return null;
      // Progress is money against the basket's price. There is no day count and no
      // finish date to miss: paying five days at once, or nothing for a fortnight, is
      // normal and neither is behind.
      const remaining = Math.max(0, sub.target - sub.balance);
      return { id: sub.id, name: p.name, key: p.k, daily: ng(p.daily), dailyRaw: p.daily,
        days: ng(sub.target), paid: ng(sub.balance),
        remaining: ng(remaining), saved: ng(sub.balance), savedRaw: sub.balance,
        total: ng(sub.target), pct: (sub.progress || 0) + '%',
        lastPaid: sub.last_paid ? ZD.date(sub.last_paid) : 'Nothing yet',
        finish: remaining === 0 ? 'Fully paid' : ng(remaining) + ' to go',
        ready: sub.status === 'ready',
        status: sub.status, count: String(p.items.length), items: p.items.map((t) => ({ t })),
        statusLabel: { saving: 'Saving', ready: 'Ready to collect', delivered: 'Handed over', cashed_out: 'Cashed out' }[sub.status] || sub.status,
        stBg: sub.status === 'saving' ? '#E3F4E6' : '#FFF4E5', stFg: sub.status === 'saving' ? '#0E5E3F' : '#C2410C' };
    };
    const pkgEmpty = { name: '', key: '', daily: '', days: '', paid: '', remaining: '', lastPaid: '', saved: '', total: '', pct: '0%', finish: '', count: '', items: [], statusLabel: '', stBg: '', stFg: '' };
    const memberNames = subs.map((sub) => sub.customer).filter((n) => pkgInfo(n));
    const activeNames = memberNames.filter((n) => ['saving', 'ready'].indexOf(pkgInfo(n).status) !== -1);
    const pkgHeldRaw = activeNames.reduce((a, n) => a + pkgInfo(n).savedRaw, 0);
    const selP = sel ? pkgInfo(sel.name) : null;
    const setCustPkg = (name, k) => {
      const c = custs.find((x) => x.name === name);
      const p = pkOf[k];
      if (!c || !p) return;
      this.act('sub' + c.id, () => ZD.post('/api/baskets', { customer_id: c.id, package_id: p.id }),
        c.name + ' is now on the ' + p.name + '.');
    };

    // ---- staff (GET /api/staff). Rows carry today's round for collectors.
    const roleLabel = { super_admin: 'Super Admin', admin: 'Admin', collector: 'Collector' };
    const roleCol = { 'Super Admin': ['#0E5E3F', '#FFFFFF'], Admin: ['#EAF6EC', '#0E5E3F'], Collector: ['#E3F4E6', '#0E5E3F'] };
    const perfOf = {}; (s.api.perf || []).forEach((x) => { perfOf[x.id] = x; });
    const staffAll = (s.api.staff || []).map((x, i) => {
      const role = roleLabel[x.role] || x.role;
      const isCol = x.role === 'collector';
      const leave = x.status === 'on_leave';
      const susp = x.status === 'suspended';
      const perf = perfOf[x.id];
      const share = perf && perf.target ? perf.collected / perf.target : 0;
      const posts = lAll.filter((r) => r.col === x.name).slice(0, 4);
      const stat = susp ? ['Suspended', '#FFF4E5', '#C2410C'] : leave ? ['On leave', '#EEF1F4', '#475569'] : ['Active', '#E3F4E6', '#0E5E3F'];
      const setStatus = (status, note) => () => this.act('staff' + x.id, () => ZD.post('/api/staff/' + x.id + '/status', { status: status }), note);
      return { i, id: x.id, key: x.name, ini: ZD.initials(x.name), name: x.name, role, markets: x.market || 'All markets',
        phone: x.phone, email: x.email, code: x.code, since: ZD.date(x.since), lastLogin: x.last_login, isCol, leave, susp, deleted: false,
        status: stat[0], sBg: stat[1], sFg: stat[2],
        rBg: (roleCol[role] || roleCol.Admin)[0], rFg: (roleCol[role] || roleCol.Admin)[1],
        hasRound: !!perf && !leave && !susp, noRound: !perf || leave || susp,
        roundNote: susp ? 'Suspended' : leave ? 'On leave' : 'Office based',
        got: perf ? ng(perf.collected) : '', exp: perf ? ng(perf.target) : '',
        pct: Math.round(share * 100) + '%', bar: share > 0.8 ? '#3DB54A' : (share > 0.5 ? '#F2B233' : '#E2533B'),
        savers: String(x.savers), posts, noPosts: posts.length === 0,
        rowBg: s.staffSel === i ? '#F4FBF5' : 'transparent', op: susp ? '0.6' : '1',
        avBg: susp ? '#FFF4E5' : '#E3F4E6', avFg: susp ? '#C2410C' : '#0E5E3F',
        openLabel: 'Open ' + x.name + '\u2019s details',
        open: () => this.setState({ staffSel: i, stEditing: false, stConfirm: false }),
        suspendLabel: susp ? 'Reactivate' : 'Suspend',
        suspendIcon: susp ? 'M5 12.5l4.5 4.5L19 7.5' : 'M10 9v6M14 9v6M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
        suspendFn: setStatus(susp ? 'active' : 'suspended', susp ? x.name + ' can sign in again.' : x.name + ' is suspended and can\u2019t sign in.'),
        leaveFn: setStatus(leave ? 'active' : 'on_leave', leave ? x.name + ' is back on duty.' : x.name + ' is marked on leave.'),
        deleteFn: () => this.act('staff' + x.id, () => ZD.del('/api/staff/' + x.id), x.name + ' has been removed.') };
    });
    const staffF = { all: () => true, col: (x) => x.isCol, admin: (x) => !x.isCol, leave: (x) => x.leave, susp: (x) => x.susp };
    const stSel = s.staffSel == null ? null : (staffAll.find((x) => x.i === s.staffSel) || null);
    const stDraft = s.stDraft || (stSel ? { name: stSel.name, phone: stSel.phone, role: stSel.role, markets: stSel.markets } : { name: '', phone: '', role: 'Collector', markets: '' });
    // Built from live state, not the render snapshot: an autofill sets several
    // fields in one task, and the snapshot form kept only the last of them.
    // stDraft is seeded from the selected staff member, so it stays the fallback
    // until state has a draft of its own.
    const setDraft = (k) => (e) => this.setState((st) => ({ stDraft: { ...(st.stDraft || stDraft), [k]: e.target.value } }));

    // ---- onboarding
    const ob = s.ob; const setOb = (o) => this.setState((st) => ({ ob: { ...st.ob, ...o } }));
    const obIsCust = ob.type === 'customer';
    // Which product the "open an account" step is on, and the term chosen for it.
    const obProduct = obIsCust ? (s.api.products || []).find((pr) => pr.code === ob.pkg) || null : null;
    const obTermMonths = obProduct && obProduct.terms.length
      ? (ob.term == null ? obProduct.terms[0].term_months : ob.term)
      : 0;
    const obTermLabel = obProduct
      ? ((obProduct.terms.find((t) => t.term_months === obTermMonths) || {}).label || '')
      : '';
    // A basket still shows its item list, because that is the one product with one — and
    // Basket setup can offer several (₦400/₦500/₦600…), so which one is a real choice, not
    // just whichever happens to come first.
    const obIsBasket = !!(obProduct && obProduct.code === 'food_basket');
    const obBaskets = obIsBasket ? pkList.filter((p) => p.live) : [];
    const obBasket = obIsBasket ? (obBaskets.find((p) => p.id === ob.basketId) || obBaskets[0] || null) : null;
    const pickBox = (on) => ({ bd: on ? '#3DB54A' : '#E5E9EF', bg: on ? '#F4FBF5' : '#FFFFFF', pressed: on ? 'true' : 'false' });
    const obMk = (s.api.markets || []).map((m) => m.name);
    const obIsCollector = (ob.role || 'agent') !== 'admin';
    // No markets to pick from. Either none have been set up, or /api/bootstrap failed on
    // this pass — reload() says which in the crumb. Either way the step must not ask for
    // a market it cannot offer, so it explains itself instead of disabling Continue
    // against a requirement nobody can meet.
    const obMkEmpty = obMk.length === 0;
    // Who we are may itself be the call that failed; state.role survives a bad pass.
    const obMkCanFix = s.api.me ? !!s.api.me.is_super : s.role === 'super';
    const obIsAdmin = !obIsCust && (ob.role || 'agent') === 'admin';
    // One combobox factory, used for state-of-origin, LGA-of-origin and state of residence —
    // same pattern as the Markets-setup picker (ZD.geo.states / ZD.geo.lgasByState).
    const geoPicker = (prefix, valueKey, queryKey, openKey, options, clearKeys) => {
      const value = ob[valueKey] || ''; const query = ob[queryKey] || ''; const open = !!ob[openKey];
      const clear = (clearKeys || []).reduce((a, k) => { a[k] = ''; return a; }, {});
      const q = query.trim().toLowerCase();
      const shown = options.filter((n) => !q || n.toLowerCase().includes(q) || (value && q === value.toLowerCase()));
      const out = {};
      out[prefix + 'Q'] = query; out[prefix + 'Open'] = open; out[prefix + 'Exp'] = open ? 'true' : 'false'; out[prefix + 'Z'] = open ? '34' : '1';
      out[prefix + 'Bd'] = value ? '#3DB54A' : '#DDE3EA'; out[prefix + 'Chevron'] = open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6';
      out[prefix + 'Toggle'] = () => setOb({ [openKey]: !open });
      out[prefix + 'OpenList'] = () => setOb({ [openKey]: true });
      out[prefix + 'OnQ'] = (e) => setOb({ [queryKey]: e.target.value, [openKey]: true, [valueKey]: '', ...clear });
      out[prefix + 'Matches'] = shown.map((n) => { const on = value === n; return { name: n, sel: on ? 'true' : 'false', bg: on ? '#E3F4E6' : 'transparent', fw: on ? '700' : '500',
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
      if (!ob.name || !ob.phone || !ob.email) { setOb({ error: 'Fill in their name, phone and email.' }); return; }
      if (obIsAdmin && (!ob.password || ob.password.length < 8)) { setOb({ error: 'Set a password of at least 8 characters.' }); return; }
      const marketName = Object.keys(ob.mk || {}).find((m) => (ob.mk || {})[m]);
      const market = marketName ? (s.api.markets || []).find((x) => x.name === marketName) : null;
      if (obIsCollector && !market) { setOb({ error: 'Pick the market they work.' }); return; }
      setOb({ busy: true, error: '' });
      const fd = new FormData();
      fd.append('full_name', ob.name); fd.append('phone', ob.phone); fd.append('email', ob.email);
      fd.append('role', obIsAdmin ? 'admin' : 'collector');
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
      if (!ob.name || !ob.phone) { setOb({ error: 'Fill in their name and phone number.' }); return; }
      if (!ob.marketId) { setOb({ error: 'Pick the market they trade in.' }); return; }
      setOb({ busy: true, error: '' });
      const body = { full_name: ob.name, phone: ob.phone };
      if (ob.custEmail) body.email = ob.custEmail;
      if (ob.marketId) body.market_id = Number(ob.marketId);
      if (ob.collectorId) body.collector_id = Number(ob.collectorId);
      if (obProduct) {
        body.account = { product: obProduct.code, term_months: obTermMonths || 0 };
        if (obBasket) body.account.package_id = obBasket.id;
      }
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
    const vqRaw = custs.filter((c) => c.isPending).map((c) => [c.ini, c.name, 'Customer \u00b7 ' + c.market.replace(' Market', ''), 'Sent in by ' + c.col, c.id]);

    // ---- accounts (GET /api/accounts). Replaces the old savings cycles: a saver may
    // hold several accounts at once, and each runs on its product's own term — or on no
    // term at all. Nothing here charges a fee.
    const accounts = s.api.accounts || [];
    const products = s.api.products || [];
    const byProduct = s.api.acctByProduct || {};
    const maturing = s.api.maturing || [];

    const acctRows = accounts.map((a) => {
      const holder = a.holder || '—';
      const run = (action, note, body) => () =>
        this.act('ac' + a.id, () => ZD.post('/api/accounts/' + a.id + '/' + action, body || {}), note);

      // Status reads differently per product, so say the true thing rather than the enum.
      const st = a.status === 'matured'
        ? (a.target ? 'Target reached' : 'Matured')
        : a.status === 'active' ? 'Active'
        : a.status === 'rolled_over' ? 'Rolled over'
        : a.status === 'cancelled' ? 'Removed' : 'Closed';
      const [sBg, sFg] = pill(a.status === 'matured' ? 'approved' : a.status === 'active' ? 'active' : 'dormant');

      const term = a.term_label || (a.term_months ? a.term_months + ' months' : 'At will');
      const matures = a.matures_on
        ? ZD.date(a.matures_on)
        : (a.target ? ng(a.balance) + ' of ' + ng(a.target) : '—');

      const open = a.status === 'active' || a.status === 'matured';
      const acts = [];
      if (open) {
        acts.push(['Request a payout', { sec: 'tx', sub: 'withdrawals' }, 'n', 'coin']);
        if (a.can_roll_over && !a.early) {
          acts.push(['Roll over \u00b7 no fee', {}, 'g', 'undo', run('roll-over', 'Rolled over into a new term. No fee charged.')]);
        }
        acts.push([
          a.early ? 'Close early \u00b7 no interest' : 'Close and pay out',
          {}, a.early ? 'r' : 'g', a.early ? 'x' : 'check',
          run('close', a.early
            ? 'Closed early. The saver collects the balance, with no interest and no fee.'
            : 'Closed. The saver collects the balance plus interest.', a.early ? { allow_early: true } : {}),
        ]);
        if (a.balance === 0) {
          acts.push(['Remove (nothing saved yet)', {}, 'r', 'x', run('cancel', 'Account removed.')]);
        }
      } else {
        acts.push(['Nothing to do \u2014 this account is closed', {}, 'n', 'check']);
      }

      return {
        id: a.id, no: a.account_no, ini: ZD.initials(holder), name: holder,
        market: a.market || (a.holder_kind === 'group' ? a.holder_code + ' \u00b7 group' : a.holder_code),
        isGroup: a.holder_kind === 'group',
        product: a.product_name, prodKey: a.product,
        term, rate: a.rate_pct > 0 ? a.rate_pct + '% flat' : 'No interest',
        hasRate: a.rate_pct > 0, noRate: !(a.rate_pct > 0),
        bal: ng(a.balance), raw: a.balance,
        interest: ng(a.interest_due), payout: ng(a.payout),
        // What it would pay out today. Never less than the balance: nothing is deducted.
        hasInterest: a.interest_due > 0,
        matures, early: a.early, onTime: !a.early,
        hasTarget: a.target != null, pct: (a.progress == null ? 0 : a.progress) + '%',
        st, sBg, sFg,
        lastPaid: a.last_paid ? ZD.date(a.last_paid) : 'Nothing yet',
        ...rowMenu('ac' + a.id, holder + ' \u00b7 ' + a.product_name, acts),
      };
    });

    const acctFiltered = s.acctProd === 'all'
      ? acctRows
      : acctRows.filter((r) => r.prodKey === s.acctProd);

    // One chip per product, plus All. Counts come from the API so they match the table.
    const acctBase = [{ k: 'all', label: 'All', count: String(accounts.length) }]
      .concat(products.map((pr) => ({ k: pr.code, label: pr.name, count: String(byProduct[pr.code] || 0) })));
    const acctChips = acctBase.map((c) => ({ label: c.label, count: c.count,
      on: s.acctProd === c.k, off: s.acctProd !== c.k,
      pick: () => this.setState({ acctProd: c.k }) }));
    // Nine products make nine chips, which wrap to five rows on a phone. The
    // same filter is offered there as a dropdown, off the same array so the
    // two can never disagree. The counts stay on the chips only — the table
    // under the dropdown already shows how many there are.
    const acctOptions = acctBase.map((c) => ({ v: c.k, label: c.label }));
    const acctProdPick = (e) => this.setState({ acctProd: e.target.value });

    const maturingSoon = maturing.map((a) => ({
      name: a.holder, no: a.account_no, product: a.product_name,
      term: a.term_label || (a.term_months + ' months'),
      when: ZD.date(a.matures_on), bal: ng(a.balance),
      // What will fall due on the day, not what is payable right now (which is nil
      // until the term is served).
      interest: ng(a.interest_at_maturity),
    }));
    const acctHeldRaw = s.api.acctHeld || 0;
    const interestDueRaw = accounts.reduce((t, a) => t + (a.status === 'active' || a.status === 'matured' ? a.interest_due : 0), 0);

    // ---- groups (GET /api/groups). The corporate holders behind group savings.
    const groups = s.api.groups || [];
    const grpRows = groups.map((g) => {
      const run = (action, note, body) => () =>
        this.act('gp' + g.id, () => ZD.post('/api/groups/' + g.id + '/' + action, body || {}), note);
      const [sBg, sFg] = pill(g.status === 'active' ? 'active' : g.status === 'pending' ? 'pending' : 'dormant');
      return {
        id: g.id, code: g.code, name: g.name, ini: ZD.initials(g.name),
        market: g.market || 'No market set', contact: g.contact_name || 'No contact',
        members: String(g.members), accounts: String(g.accounts), bal: ng(g.balance),
        st: g.status === 'active' ? 'Active' : g.status === 'pending' ? 'Needs verification' : 'Paused',
        sBg, sFg,
        selected: s.grpSel === g.id,
        openIt: () => this.openGroup(g.id),
        ...rowMenu('gp' + g.id, g.name,
          g.status === 'pending'
            ? [['Verify this group', {}, 'g', 'check', run('status', 'Group verified.', { status: 'active' })]]
            : [['Open the group', {}, 'n', 'check', () => this.openGroup(g.id)],
               ['Pause the group', {}, 'r', 'x', run('status', 'Group paused.', { status: 'paused' })]]),
      };
    });
    const grpOpen = groups.find((g) => g.id === s.grpSel) || null;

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
        months: [{ label: mo + ' months', pressed: 'true', bg: '#FFFFFF', fg: '#0B1F3A', pick: null }],
        approve: run('approve', 'Loan ' + l.reference + ' approved.'),
        decline: run('decline', 'Loan ' + l.reference + ' declined.'),
        undo: null, stLabel: l.status === 'draft' ? 'Draft' : 'Waiting',
        moVal: String(mo), moLabel: 'Repayment months for ' + l.customer, pickMo: null,
        ...rowMenu('ln' + l.id, l.customer + ' loan request',
          [['Approve loan \u00b7 ' + mo + ' months', {}, 'g', 'check', run('approve', 'Loan approved.')],
           ['Decline request', {}, 'r', 'x', run('decline', 'Loan declined.')]]) };
    });
    const dotC = { P: ['#1F8A3B', '#1F8A3B'], M: ['#E2533B', '#E2533B'], D: ['#FFF4E5', '#F2B233'], U: ['#FFFFFF', '#DDE3EA'] };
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
        next: l.status === 'approved' ? 'Waiting for pay-out' : (paid < n ? ZD.date(new Date(Date.now() + 2592000000)) : 'Finished'),
        status: l.status === 'approved' ? 'Approved' : 'On track', sBg: '#E3F4E6', sFg: '#0E5E3F',
        ...rowMenu('la' + l.id, l.customer + ' loan', l.status === 'approved'
          ? [['Pay the loan out', {}, 'g', 'coin', () => this.act('ln' + l.id, () => ZD.post('/api/loans/' + l.id + '/disburse'), 'Loan paid out.')]]
          : [['Record a repayment of ' + ng(Math.round(monthly)), {}, 'g', 'coin', run(Math.min(owed, Math.round(monthly)), 'Repayment recorded.')]]) };
    });
    const lnRepaid = loansAll.filter((l) => l.status === 'repaid' || l.status === 'declined').map((l) => ({
      name: l.customer, amt: ng(l.amount), term: l.term_months + ' months',
      date: ZD.date(l.decided_at || l.created_at),
      note: l.status === 'repaid' ? 'Fully repaid' : 'Declined' }));

    // ---- remittance (GET /api/remittances). Today's round per collector, against what arrived.
    const today = ZD.today();
    const remByCollector = {};
    (s.api.remittances || []).forEach((r) => {
      if (r.round_date === today && !remByCollector[r.collector_id]) remByCollector[r.collector_id] = r;
    });
    const rmBase = (s.api.collectors || []).map((c) => {
      const r = remByCollector[c.id] || null;
      return { id: c.id, name: c.name, market: c.market || '', got: c.collected,
        handed: r ? r.handed_in : 0, method: r ? (r.method === 'transfer' ? 'Bank transfer' : 'Cash at office') : '',
        rem: r };
    });
    const rmRows = rmBase.map((x) => {
      const r = x.rem;
      const diff = x.handed - x.got;
      const settled = r && r.status !== 'pending';
      const lab = !r ? ['Not handed in', '#EEF1F4', '#475569']
        : r.status === 'confirmed' ? ['Confirmed', '#E3F4E6', '#0E5E3F']
        : r.status === 'short' ? ['Short ' + ng(Math.abs(diff)), '#FFF4E5', '#C2410C']
        : r.status === 'disputed' ? ['Flagged for follow-up', '#FDECEA', '#B42318']
        : diff < 0 ? ['Short ' + ng(-diff), '#FFF4E5', '#C2410C'] : ['Amounts match', '#E3F4E6', '#0E5E3F'];
      const decide = (status, note) => () => {
        if (!r) return;
        this.act('rm' + r.id, () => ZD.post('/api/remittances/' + r.id + '/decide', { status: status }), note);
      };
      return { ini: ZD.initials(x.name), name: x.name, market: x.market, got: ng(x.got),
        handed: x.handed ? ng(x.handed) : '\u20a60', method: x.method || 'Not yet',
        diff: diff === 0 ? '\u20a60' : (diff < 0 ? '\u2212' + ng(-diff) : '+' + ng(diff)),
        diffFg: diff < 0 ? '#B42318' : '#0E5E3F', gotRaw: x.got, handedRaw: x.handed,
        status: lab[0], sBg: lab[1], sFg: lab[2],
        open: !!r && !settled, closed: !r || settled,
        canFlag: !!r && !settled && diff < 0, canConfirm: !!r && !settled,
        ...rowMenu('rm' + x.id, x.name + ' remittance', !r
          ? [['Waiting for the collector to hand in', {}, 'n', 'check', null]]
          : settled
            ? [['Already settled', {}, 'n', 'check', null]]
            : [['Confirm received', {}, 'g', 'check', decide('confirmed', 'Remittance confirmed.')],
               diff < 0 ? ['Mark as short', {}, 'r', 'flag', decide('short', 'Marked short.')] : null,
               ['Flag for follow-up', {}, 'r', 'flag', decide('disputed', 'Flagged for follow-up.')]]),
        confirm: decide('confirmed', 'Remittance confirmed.'),
        flag: decide('disputed', 'Flagged for follow-up.'),
        undo: null };
    });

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
      if (q.status === 'reversed') return;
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
    const rmChart = { ...rmWave, mk: markify('remit-' + s.rmCol, rmWave.pctPts, dayLabels, rmVals, (v) => ng(v) + ' collected'), title: rmSel ? rmSel[0] + '’s collections' : 'All collectors’ collections',
      trend: (rmTrend >= 0 ? '↗ Up ' : '↘ Down ') + Math.abs(rmTrend) + '% over this period', trendBg: rmTrend >= 0 ? '#E3F4E6' : '#FDECEA', trendFg: rmTrend >= 0 ? '#0E5E3F' : '#B42318',
      aria: (rmSel ? rmSel[0] : 'All collectors') + ' collections per day, ' + (rmTrend >= 0 ? 'up ' : 'down ') + Math.abs(rmTrend) + ' percent',
      stats: [[kfmt(rmVals.reduce((a, v) => a + v, 0)), 'collected in this period', '#0E5E3F'], [kfmt(avgOf(rmVals)), 'average per day'], [kfmt(Math.max(...rmVals)), 'best day']].map(([v, l, fg]) => ({ v, l, fg: fg || '#0B1F3A' })) };

    // ---- food packages screen. Status comes from the subscription, so a delivery or a
    // cash-out is recorded in PHP rather than ticked off locally.
    const subByName = {}; subs.forEach((sub) => { subByName[sub.customer] = sub; });
    const marketOf = {}; custs.forEach((c) => { marketOf[c.name] = c.market; });
    const fpState = (n) => { const st = subByName[n].status; return st === 'delivered' ? 'handed' : st === 'cashed_out' ? 'cash' : st; };
    const fpSaving = memberNames.filter((n) => fpState(n) === 'saving').map((n) => {
      const i = pkgInfo(n);
      return { name: n, ini: ZD.initials(n), market: marketOf[n] || '', pkg: i.name, paid: i.paid, days: i.days,
        pct: i.pct, saved: i.saved, remaining: i.remaining, lastPaid: i.lastPaid,
        finish: i.finish, cash: () => this.setState({ fpCash: n }) };
    });
    const fpReady = memberNames.filter((n) => fpState(n) === 'ready').map((n) => {
      const i = pkgInfo(n); const t = s.fpTicks[n] || {};
      // Ticking the items is a checklist for the person handing them over, kept on screen only.
      const items = pkOf[i.key].items.map((x, j) => { const on = !!t[j]; return { t: x, on, pressed: on ? 'true' : 'false',
        bd: on ? '#1F8A3B' : '#B8C2CE', bg: on ? '#1F8A3B' : '#FFFFFF', fg: on ? '#475569' : '#0B1F3A',
        toggle: () => this.setState({ fpTicks: { ...s.fpTicks, [n]: { ...t, [j]: !on } } }) }; });
      const ticked = items.filter((x) => x.on).length;
      return { name: n, ini: ZD.initials(n), pkg: i.name, saved: i.saved, items, ticked: String(ticked),
        count: String(items.length), all: ticked === items.length, notAll: ticked < items.length,
        hand: () => this.act('sub' + i.id, () => ZD.post('/api/baskets/' + i.id + '/deliver'), n + ' has collected their items.'),
        cash: () => this.setState({ fpCash: n }) };
    });
    const doneRow = (kind) => memberNames.filter((n) => fpState(n) === kind).map((n) => {
      const i = pkgInfo(n); const sub = subByName[n];
      return { name: n, pkg: i.name, what: kind === 'handed' ? i.count + ' items' : i.saved + ' in full',
        date: sub.last_paid ? ZD.date(sub.last_paid) : '', by: 'Office', canUndo: false, undo: null };
    });
    const fpHanded = doneRow('handed');
    const fpCashed = doneRow('cash');
    const fpLists = { saving: fpSaving, ready: fpReady, handed: fpHanded, cash: fpCashed };
    const cashN = s.fpCash && subByName[s.fpCash] ? s.fpCash : null;
    const cashI = cashN ? pkgInfo(cashN) : null;

    // ---- communication (sms + email share one composer)
    const chn = view === 'email' ? 'email' : 'sms'; const isEmail = chn === 'email';
    const mkCounts = {};
    (s.api.markets || []).forEach((m) => { mkCounts[m.name] = custs.filter((c) => c.market === m.name && c.key === 'active').length; });
    const activeSavers = s.api.custCounts.active || 0;
    const audDefs = [['one', 'One saver', 1], ['market', 'A market', mkCounts[s.cmMarket || (((s.api.markets || [])[0] || {}).name)] || 0], ['all', 'All savers', activeSavers], ['pkg', 'Package ready', fpReady.length], ['staff', 'All staff', (s.api.staff || []).length]];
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
    const seg = (on) => ({ pressed: on ? 'true' : 'false', bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#0B1F3A' : '#64748B' });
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
          sBg: delivered ? '#E3F4E6' : '#FFF4E5', sFg: delivered ? '#0E5E3F' : '#C2410C' };
      });

    // ---- roles & permissions
    // The grid mirrors the role_permissions table: one row per permission, a column per role.
    const permGroups = [
      ['Customers', [['verify_savers', 'Verify new customers', 'Check phone and ID before activating'],
        ['request_new_saver', 'Request a new saver', 'Send a saver to the office for verification']]],
      ['Money', [['post_collections', 'Post collections', 'Record a daily contribution from the market'],
        ['approve_postings', 'Approve postings', 'Approve, decline or reverse what collectors posted'],
        ['approve_withdrawals', 'Approve withdrawals', 'Month-end payouts and early requests'],
        ['approve_loans', 'Approve loans', 'Set the rate and pay the loan out'],
        ['confirm_remittance', 'Confirm remittance', 'Mark cash or transfers from collectors as received'],
        ['hand_in_cash', 'Hand in cash', 'Close a round and send the cash to the office']]],
      ['Communication', [['send_messages', 'Send SMS and email', 'To one saver, a market or everyone']]],
      ['Administration', [['manage_staff', 'Manage staff accounts', 'Add, suspend, reset passwords and PINs'],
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
    const sw = (on) => ({ track: on ? '#3DB54A' : '#CBD5E1', just: on ? 'flex-end' : 'flex-start', on: on ? 'true' : 'false' });

    // ---- staff management (Settings). Suspending or deleting goes through PHP.
    const smAll = staffAll.map((x) => {
      const off = x.susp;
      const mkSel = x.markets === 'All markets' ? obMk.slice() : obMk.filter((m) => x.markets.indexOf(m) !== -1);
      return { ...x, idCode: x.code, last: x.leave ? 'On leave' : ZD.date(x.lastLogin) || 'Not yet', off,
        mkText: mkSel.length === obMk.length ? 'All markets' : (mkSel.map((m) => m.replace(' Market', '')).join(', ') || 'None'),
        acct: off ? 'Suspended' : (x.leave ? 'Active \u00b7 on leave' : 'Active'),
        aBg: off ? '#EEF1F4' : '#E3F4E6', aFg: off ? '#475569' : '#0E5E3F',
        editable: x.id !== (s.api.me || {}).id, isYou: x.id === (s.api.me || {}).id,
        rowBg: s.smSel === x.i ? '#F4FBF5' : 'transparent',
        open: () => this.setState({ smSel: x.i, smConf: null }),
        mks: obMk.map((m) => { const on = mkSel.indexOf(m) !== -1; return { label: m.replace(' Market', ''),
          pressed: on ? 'true' : 'false', bd: on ? '#3DB54A' : '#DDE3EA', bg: on ? '#E3F4E6' : '#FFFFFF', fg: on ? '#0E5E3F' : '#334155',
          // A collector works one market, so picking one moves them to it.
          pick: () => { const market = (s.api.markets || []).find((q) => q.name === m); if (market && x.isCol) {
            this.act('staff' + x.id, () => ZD.patch('/api/staff/' + x.id, { market_id: market.id }), x.name + ' now works ' + m + '.'); } } }; }),
        resetLabel: x.isCol ? (codeSentFor(x.id) ? 'Review code' : 'Send code') : 'Reset password',
        resetNote: x.isCol ? 'Sends them a new PIN by email and gives you a one-time code to read back to them by phone.' : 'Type a new password of at least 8 characters.',
        reset: x.isCol
          ? (codeSentFor(x.id) ? () => this.reviewCode(x.id) : () => this.beginSendCode(x.id, x.name, x.email, () => ZD.post('/api/staff/' + x.id + '/send-code')))
          : () => {
              const secret = window.prompt('New password for ' + x.name + ' (8 characters or more)');
              if (!secret) return;
              this.act('staff' + x.id, () => ZD.post('/api/staff/' + x.id + '/credential', { secret: secret }), 'Password reset for ' + x.name + '.');
            },
        canDeact: !off && s.smConf !== x.name, confirming: !off && s.smConf === x.name, isOff: off,
        askDeact: () => this.setState({ smConf: x.name }), cancelDeact: () => this.setState({ smConf: null }),
        deact: x.suspendFn, react: x.suspendFn };
    });
    const smSelO = s.smSel == null ? null : (smAll.find((x) => x.i === s.smSel) || null);

    // ---- package setup (Settings). The office defines the packages; savers never do.
    const psP = pkOf[s.psSel] || pkList[0] || { k: '', id: 0, name: '', daily: 0, days: 1, live: false, items: [] };
    const savePk = (patch, note) => {
      if (!psP.id) return;
      this.act('pkg' + psP.id, () => ZD.patch('/api/packages/' + psP.id, patch), note);
    };
    const psDraft = s.psDraft || { name: psP.name, daily: psP.daily, days: psP.days, items: psP.items.slice() };
    const setPsDraft = (patch) => this.setState((st) => ({ psDraft: { ...(st.psDraft || psDraft), ...patch } }));

    // ---- overview cards
    const TONE = { green: ['#E3F4E6', '#0E5E3F'], navy: ['#EAF6EC', '#0E5E3F'], amber: ['#F1F8E9', '#3F7D20'], teal: ['#E0F2F1', '#0F766E'] };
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
      hasTrend: !!o.trend, trend: o.trend || '', trendBg: o.trendBad ? '#FDECEA' : '#E3F4E6', trendFg: o.trendBad ? '#B42318' : '#0E5E3F',
      facts: o.facts.map(([v, l, bad], i) => ({ v, l, fg: bad ? '#B42318' : '#0B1F3A', sep: i ? '1px solid #E8ECEF' : '0' })),
      segs: o.segs.map(([label, w, c]) => ({ label, w: String(w), c })), barAria: o.segs.map(([label, w]) => label + ' ' + w).join(', '),
      hasQuick: !!o.quick, quick: o.quick ? o.quick[0] : '', quickGo: o.quick ? o.quick[1] : null });
    const pendN = pend.length;
    const fpReadyN = fpReady.length;
    const hubs = {
      people: [
        H({ title: 'Customers', desc: 'Everyone saving with Business Growers, by market and collector.', stat: String(s.api.custCounts.active || 0), statLabel: 'active savers', trend: (s.api.custCounts.pending || 0) + ' waiting to be verified', key: 'customers', cta: 'Open customers', icon: 'users', tone: 'green',
          segs: [['Active', Math.max(1, s.api.custCounts.active || 0), '#1F8A3B'], ['Waiting', Math.max(0.01, s.api.custCounts.pending || 0), '#8FD49A'], ['Dormant', Math.max(0.01, s.api.custCounts.paused || 0), '#CBD5E1']], facts: [[String((s.api.markets || []).length), 'markets'], [String(s.api.custCounts.pending || 0), 'need verification'], [String(activeNames.length), 'on food packages']], quick: ['+ Add customer', go.onboarding] }),
        H({ title: 'Staff', desc: 'Admins and collectors, their markets and today’s round.', stat: String(staffAll.length), statLabel: 'staff', trend: staffAll.filter((x) => x.leave).length + ' on leave', trendBad: true, key: 'team', cta: 'Open staff', icon: 'badge', tone: 'navy',
          segs: [['Collectors', Math.max(1, staffAll.filter((x) => x.isCol).length), '#0E5E3F'], ['Admins', Math.max(0.01, staffAll.filter((x) => !x.isCol).length), '#8FD49A']], facts: [[String(staffAll.filter((x) => !x.leave && !x.susp).length), 'on duty today'], [ZD.shortMoney(dashTotals.collected_today), 'collected today'], [(collectors.reduce((a, c) => a + c.expRaw, 0) ? Math.round(collectors.reduce((a, c) => a + c.gotRaw, 0) / collectors.reduce((a, c) => a + c.expRaw, 0) * 100) : 0) + '%', 'of today’s target']], quick: ['+ Add staff', (() => this.setState({ sec: 'people', sub: 'onboarding', ob: { step: 1, type: 'staff', pkg: 'none', mk: {} } }))] }),
        H({ title: 'Onboarding', desc: 'Add a new customer or staff member in three steps.', stat: vqRaw.filter(([, n]) => !s.vq[n]).length + '', statLabel: 'waiting for verification', key: 'onboarding', cta: 'Start onboarding', icon: 'plus', tone: 'amber',
          segs: [['Waiting', Math.max(0.01, s.api.custCounts.pending || 0), '#F2B233'], ['Active', Math.max(1, s.api.custCounts.active || 0), '#CBD5E1']], facts: [[String(custs.length), 'savers in total'], ['Generated', 'customer IDs'], ['2 min', 'average to add']] }),
        H({ title: 'Accounts', desc: 'Every account a saver or a group holds, on any of the eight products.', stat: ZD.shortMoney(acctHeldRaw), statLabel: 'held across all products', trend: maturingSoon.length + ' maturing in 30 days', key: 'savings', cta: 'Open accounts', icon: 'wallet', tone: 'teal',
          segs: (products.slice(0, 3).map((pr, i) => [pr.name, Math.max(0.01, byProduct[pr.code] || 0), ['#0F766E', '#1F8A3B', '#8FD49A'][i]])), facts: [[String(accounts.length), 'open accounts'], [String(maturingSoon.length), 'maturing in 30 days'], [ng(interestDueRaw), 'interest to credit']] }),
        H({ title: 'Groups', desc: 'Groups that save together as one corporate account.', stat: String((s.api.groupCounts || {}).active || 0), statLabel: 'active groups', trend: ((s.api.groupCounts || {}).pending || 0) + ' waiting to be verified', key: 'groups', cta: 'Open groups', icon: 'users', tone: 'navy',
          segs: [['Active', Math.max(1, (s.api.groupCounts || {}).active || 0), '#0E5E3F'], ['Waiting', Math.max(0.01, (s.api.groupCounts || {}).pending || 0), '#F2B233']], facts: [[String(groups.reduce((t, g) => t + g.members, 0)), 'members in total'], [ng(groups.reduce((t, g) => t + g.balance, 0)), 'held by groups'], ['One payout', 'to the group at maturity']] })
      ],
      tx: [
        H({ title: 'Posting ledger', desc: 'Every daily contribution posted by collectors.', stat: String(lAll.filter((r) => r.date === ZD.date(ZD.today())).length), statLabel: 'postings today', trend: ZD.shortMoney(dashTotals.collected_today), key: 'ledger', cta: 'Open ledger', icon: 'ledger', tone: 'green',
          segs: [['Approved', Math.max(1, lAll.filter((r) => r.isApproved).length), '#1F8A3B'], ['Pending', Math.max(0.01, lAll.filter((r) => r.isPending).length), '#F2B233'], ['Reversed', Math.max(0.01, lAll.filter((r) => r.status === 'declined').length), '#E2533B']], facts: [[String(lAll.filter((r) => r.isApproved).length), 'approved'], [String(lAll.filter((r) => r.isPending).length), 'pending'], [String(lAll.filter((r) => r.status === 'declined').length), 'reversed', true]] }),
        H({ title: 'Withdrawals', desc: 'Month-end payouts and early requests with one week notice.', stat: String(pendN), statLabel: 'requests waiting', trend: ng(pend.reduce((a, w) => a + w.raw, 0)), key: 'withdrawals', cta: 'Review withdrawals', icon: 'out', tone: 'navy',
          segs: [['Month-end', ws.filter((w) => !w.early).length, '#0E5E3F'], ['Early', ws.filter((w) => w.early).length, '#F2B233']], facts: [[String(ws.filter((w) => !w.early && w.st === 'pending').length), 'ready to pay'], [String(ws.filter((w) => w.early && w.st === 'pending').length), 'in notice period'], [ng(appr.reduce((a, w) => a + w.raw, 0)), 'approved today']] }),
        H({ title: 'Marketer remittance', desc: 'What collectors collected versus handed in.', stat: String(rmRows.filter((r) => r.open).length), statLabel: 'collectors to check', key: 'remittance', cta: 'Open remittance', icon: 'swap', tone: 'teal',
          segs: [['Handed in', Math.max(1, rmBase.reduce((a, r) => a + r.handed, 0)), '#0F766E'], ['Outstanding', Math.max(0.01, rmBase.reduce((a, r) => a + Math.max(0, r.got - r.handed), 0)), '#E2533B']], facts: [[ZD.shortMoney(rmBase.reduce((a, r) => a + r.got, 0)), 'collected'], [ZD.shortMoney(rmBase.reduce((a, r) => a + r.handed, 0)), 'handed in'], [ZD.shortMoney(rmBase.reduce((a, r) => a + Math.max(0, r.got - r.handed), 0)), 'outstanding', true]] }),
        H({ title: 'Food packages', desc: 'Savers working toward a pack of foodstuff.', stat: String(fpReadyN), statLabel: 'ready to collect', trend: ng(pkgHeldRaw) + ' held', key: 'packages', cta: 'Open food packages', icon: 'basket', tone: 'green',
          segs: pkList.map((p, i) => [p.name, Math.max(1, activeNames.filter((n) => pkgInfo(n).key === p.k).length), ['#1F8A3B', '#5BBF6A', '#A9DDB1', '#CBD5E1'][i % 4]]), facts: [[String(fpSaving.length), 'still saving'], [String(fpHanded.length), 'handed over'], [String(fpCashed.length), 'cashed out']] })
      ],
      comm: [
        H({ title: 'SMS', desc: 'Quick alerts and reminders to savers’ phones.', stat: String(s.api.msgStats.units_this_month || 0), statLabel: 'SMS units this month', trend: ((s.api.msgStats.counts || {}).queued || 0) + ' queued', key: 'sms', cta: 'Send SMS', icon: 'sms', tone: 'green',
          segs: [['Delivered', Math.max(1, (s.api.msgStats.counts || {}).delivered || 0), '#1F8A3B'], ['Failed', Math.max(0.01, (s.api.msgStats.counts || {}).failed || 0), '#E2533B']], facts: [[String(((s.api.msgStats.counts || {}).delivered || 0)), 'delivered'], [String(((s.api.msgStats.counts || {}).queued || 0)), 'queued'], [String(((s.api.msgStats.counts || {}).failed || 0)), 'failed', true]] }),
        H({ title: 'Email', desc: 'Statements and notices to savers and staff.', stat: String((s.api.messages || []).filter((m) => m.channel === 'in_app').length), statLabel: 'notices sent', trend: 'Email provider not set up yet', key: 'email', cta: 'Send email', icon: 'mail', tone: 'navy',
          segs: [['Sent', Math.max(1, (s.api.messages || []).filter((m) => m.channel === 'in_app' && m.status !== 'queued').length), '#0E5E3F'], ['Queued', Math.max(0.01, (s.api.messages || []).filter((m) => m.channel === 'in_app' && m.status === 'queued').length), '#CBD5E1']], facts: [['Monthly', 'statements'], [String(fpReady.length), 'package notices'], [String(staffAll.length), 'staff on the list']] })
      ],
      settings: [
        H({ title: 'Roles & permissions', desc: 'Decide what each role can see and do.', stat: '3', statLabel: 'roles', key: 'roles', cta: 'Edit roles', icon: 'shield', tone: 'navy',
          segs: [['Admin', Object.values(rpSaved).filter((x) => x[0]).length, '#0E5E3F'], ['Agent', Object.values(rpSaved).filter((x) => x[1]).length, '#8FD49A']], facts: [[String(Object.keys(rpSaved).length), 'permissions'], [Object.values(rpSaved).filter((x) => x[0]).length + ' on', 'for Admin'], [Object.values(rpSaved).filter((x) => x[1]).length + ' on', 'for Agent']] }),
        H({ title: 'Staff management', desc: 'Staff accounts, markets and sign-in.', stat: String(staffAll.length), statLabel: 'staff accounts', key: 'staff', cta: 'Manage staff', icon: 'key', tone: 'teal',
          segs: [['Active', Math.max(1, staffAll.filter((x) => !x.susp).length), '#0F766E'], ['Suspended', Math.max(0.01, staffAll.filter((x) => x.susp).length), '#CBD5E1']], facts: [[String(staffAll.filter((x) => !x.susp).length), 'active'], [String(staffAll.filter((x) => x.susp).length), 'suspended'], [String(staffAll.filter((x) => x.leave).length), 'on leave']] }),
        H({ title: 'Package setup', desc: 'The food packages savers can choose.', stat: String(pkList.filter((p) => p.live).length), statLabel: 'packages on offer', key: 'pkgsetup', cta: 'Edit packages', icon: 'sliders', tone: 'amber',
          segs: pkList.map((p, i) => [p.name, p.items.length, ['#C2410C', '#F2B233', '#FAD58A', '#CBD5E1'][i % 4]]), facts: [[ng(Math.min(...pkList.map((p) => p.daily))), 'lowest daily'], [Math.max(...pkList.map((p) => p.days)) + ' days', 'longest'], ['Free', 'to cash out']] }),
        H({ title: 'Markets setup', desc: 'The markets collectors and savers belong to.', stat: String((s.api.markets || []).length), statLabel: 'markets', key: 'markets', cta: 'Edit markets', icon: 'flag', tone: 'teal',
          segs: (s.api.markets || []).map((m, i) => [m.name, 1, ['#0F766E', '#3DB54A', '#8FD49A', '#CBD5E1'][i % 4]]), facts: [[String((s.api.markets || []).length), 'markets'], [String(staffAll.filter((x) => x.market).length), 'staff assigned'], [String(custs.length), 'savers covered']] })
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
    const secDone = { who: !!kCust, personal: ['dob', 'gender', 'address', 'state', 'nokName', 'nokPhone'].every(filled), identity: digits('bvn', 11) && digits('nin', 11) && filled('idType') && filled('idFile') && filled('photo'),
      business: ['bizType', 'stall', 'years', 'income'].every(filled), guarantor: ['gName', 'gPhone', 'gRel', 'gAddress', 'gId'].every(filled), loan: amt > 0 && filled('purpose') && filled('payout') && (K.payout !== 'Bank transfer' || (filled('bank') && digits('acct', 10))) };
    const secNames = [['who', 'Applicant'], ['personal', 'Personal details'], ['identity', 'Identity check'], ['business', 'Business'], ['guarantor', 'Guarantor'], ['loan', 'Loan request']];
    const kycS = {}; secNames.forEach(([k], i) => { const d = secDone[k]; kycS[k] = { mark: d ? '✓' : String(i + 1), bg: d ? '#3DB54A' : '#FFFFFF', fg: d ? '#FFFFFF' : '#64748B', bd: d ? '#3DB54A' : '#DDE3EA' }; });
    const doneN = secNames.filter(([k]) => secDone[k]).length + (K.consent ? 1 : 0);
    const kycReady = doneN === secNames.length + 1;
    const fileF = {}; ['idFile', 'photo', 'gId'].forEach((k) => { fileF[k + 'Text'] = filled(k) ? K[k] : 'Choose a file'; fileF[k + 'Fg'] = filled(k) ? '#0E5E3F' : '#64748B'; });
    const idBad = (filled('bvn') && !digits('bvn', 11)) || (filled('nin') && !digits('nin', 11));

    // ---- post a collection (modal)
    const pcPool = saverPool.map((c) => ({ ...c, dailyRaw: c.dailyRaw, col: c.col }));
    const P = s.pc; const pcC = pcPool.find((c) => c.name === P.cust);
    const pcq = s.pcQ.trim().toLowerCase(); const pcM = pcPool.filter((c) => !pcq || (c.name + ' ' + c.id + ' ' + c.market).toLowerCase().includes(pcq));
    // Which of the saver's accounts the money is going into. A saver may hold several,
    // so this is chosen, never inferred — and the amount is whatever they handed over,
    // because there is no agreed daily figure to multiply up.
    const pcAccounts = pcC ? accounts.filter((a) => a.customer_id === pcC.cid && (a.status === 'active' || a.status === 'matured')) : [];
    const pcAcct = pcAccounts.find((a) => a.id === P.account) || pcAccounts[0] || null;
    const pcAmt = P.amount != null && P.amount !== '' ? +P.amount : 0;
    const pcMethod = P.method || 'Cash'; const pcColName = P.col || (pcC ? pcC.col : '');
    const segBtn = (on) => ({ pressed: on ? 'true' : 'false', bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#0E5E3F' : '#475569', sh: on ? '0 1px 3px rgba(7,23,49,0.12)' : 'none' });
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
        fcols: vals.map((v, i) => ({ label: labels[i], val: fmt(v), hi: i === hi, pressed: i === hi ? 'true' : 'false', aria: labels[i] + ': ' + fmt(v), hp: sc(v).toFixed(1) + '%', bg: i === hi ? 'linear-gradient(180deg, #3DB54A, #1F8A3B)' : '#E5ECE7', sh: i === hi ? '0 10px 20px -8px rgba(31,138,59,0.6)' : 'none', lblFg: i === hi ? '#0E5E3F' : '#64748B', lblW: i === hi ? '700' : '500',
          hover: () => { if ((this.state.hov || {})[key] !== i) this.setState({ hov: { ...this.state.hov, [key]: i } }); } })),
        aria: cap + ': ' + vals.map((v, i) => labels[i] + ' ' + fmt(v)).join(', ') + '. Average ' + fmt(avg) }; };
    const chPair = (rows, cap, fmt, key, names, opt) => { opt = opt || {}; const s1 = opt.s1 || 'Collected', s2 = opt.s2 || 'Handed in'; const avgIx = opt.avgIx || 1; key = key || cap; const mx = ZD.charts.series(rows.map((r) => Math.max(r[1], r[2]))).max || 1; const sc = (v) => (v / mx) * 92; const avg = rows.reduce((a, r) => a + r[avgIx], 0) / Math.max(1, rows.length);
      const hv = s.hov[key]; const has = hv != null && hv < rows.length;
      return { ...CH0, isPair: true, cap, s1, s2, perf: !!opt.perf, avg: fmt(avg), avgPos: (sc(avg) * 118 / 126).toFixed(1) + '%',
        reset: () => { const h = { ...this.state.hov }; delete h[key]; this.setState({ hov: h }); },
        hasPairTip: has, pairTipL: has ? Math.min(78, Math.max(22, ((hv + 0.5) / rows.length) * 100)).toFixed(1) + '%' : '0%', pairTipName: has ? (names ? names[hv] : rows[hv][0]) : '', pairTip: has ? fmt(rows[hv][1]) + ' ' + s1.toLowerCase() + ' · ' + fmt(rows[hv][2]) + ' ' + s2.toLowerCase() + (opt.pct ? ' · ' + Math.round((rows[hv][2] / rows[hv][1]) * 100) + '%' : '') : '',
        groups: rows.map(([label, a, b, c2], gi) => ({ label, op: has && gi !== hv ? '0.4' : '1', aria: (names ? names[gi] : label) + ': ' + s1.toLowerCase() + ' ' + fmt(a) + ', ' + s2.toLowerCase() + ' ' + fmt(b),
          hover: () => { if ((this.state.hov || {})[key] !== gi) this.setState({ hov: { ...this.state.hov, [key]: gi } }); },
          bars: [{ hp: sc(a).toFixed(1) + '%', bg: '#B7E2BE', fg: '#0E5E3F', val: fmt(a), show: sc(a) > 22 }, { hp: sc(b).toFixed(1) + '%', bg: c2 || 'linear-gradient(180deg, #1F8A3B, #0E5E3F)', fg: c2 === '#F2B233' ? '#0B1F3A' : '#FFFFFF', val: fmt(b), show: sc(b) > 22 }] })),
        aria: cap + ': ' + rows.map(([l, a, b]) => l + ' collected ' + fmt(a) + ', handed in ' + fmt(b)).join('; ') + '. Average collected ' + fmt(avg) }; };
    const chDonut = ZD.charts.donut; // shared with public/assets/js/zd-charts.js
    const chRings = ZD.charts.rings; // shared with public/assets/js/zd-charts.js
    const vqOpen = vqRaw.filter(([, n]) => !s.vq[n]);
    const pkAvg = (k) => { const ns = activeNames.filter((n) => pkgInfo(n).key === k); if (!ns.length) return 0; return ns.reduce((a, n) => { const i = pkgInfo(n); return a + (+i.paid / +i.days) * 100; }, 0) / ns.length; };
    const permOn = (i) => (Object.values(rpSaved).filter((x) => x[i]).length / Object.keys(rpSaved).length) * 100;
    const CHS = {
      Customers: (() => { const g = custGrowthSeries; return chArea(g, '#1F8A3B', 'Active savers, October', '1 Oct', '29 Oct', { key: 'custcard', labels: g.map((_, i) => (i + 1) + ' Oct'), fmt: (v) => v + ' active savers' }); })(),
      Staff: chPair(collectors.map((c) => [c.ini, +c.exp.replace(/\D/g, ''), +c.got.replace(/\D/g, ''), c.bar === '#3DB54A' ? 'linear-gradient(180deg, #1F8A3B, #0E5E3F)' : c.bar]), 'Today’s round: target and collected so far', (v) => '₦' + Math.round(v / 1000) + 'k', 'staffcard', collectors.map((c) => c.name), { s1: 'Target', s2: 'Collected', avgIx: 2, pct: true, perf: true }),
      Onboarding: chDonut([['ID not uploaded', vqOpen.filter((q) => q[3] === 'ID not uploaded').length, '#F2B233'], ['Phone not verified', vqOpen.filter((q) => q[3] === 'Phone not verified').length, '#0E5E3F'], ['Admin check', vqOpen.filter((q) => q[3] === 'Admin check').length, '#8FD49A']], String(vqOpen.length), 'waiting', 'Why they’re waiting'),
      'Manage savings': chBars([10.6, 10.9, 11.2, 11.0, 11.6, 11.9, 12.1, 12.4], ['#A9DDB1', '#A9DDB1', '#A9DDB1', '#A9DDB1', '#A9DDB1', '#A9DDB1', '#A9DDB1', '#0E5E3F'], ['7 Sep', '', '', '', '', '', '', '26 Oct'], 'Money held in daily savings, weekly (₦m)'),
      'Posting ledger': chArea([196, 204, 188, 171, 209, 201, 193, 198, 207, 214], '#1F8A3B', 'Postings per day, 20 to 29 Oct', '20 Oct', '29 Oct', { key: 'ledcard', labels: ['20 Oct', '21 Oct', '22 Oct', '23 Oct', '24 Oct', '25 Oct', '26 Oct', '27 Oct', '28 Oct', '29 Oct'], fmt: (v) => v + ' postings' }),
      Withdrawals: chDonut([['Month-end', ws.filter((w) => !w.early && w.st === 'pending').length, '#0E5E3F'], ['Early, in notice', ws.filter((w) => w.early && w.st === 'pending').length, '#F2B233'], ['Done', ws.filter((w) => w.st !== 'pending').length, '#A9DDB1']], String(pendN), 'waiting', 'Requests by type'),
      Loans: chDonut([['On track', lnActive.filter((l) => !l.missedN).length, '#1F8A3B'], ['Missed a payment', lnActive.filter((l) => l.missedN).length, '#E2533B']], String(lnActive.length), 'active', 'Repayment health'),
      'Marketer remittance': chPair(rmBase.map((r) => [ZD.initials(r.name), r.got, r.handed]), 'Collected and handed in per collector, today', (v) => '₦' + Math.round(v / 1000) + 'k', 'remcard', rmBase.map((r) => r.name)),
      'Food packages': chRings(pkList.slice(0, 3).map((p, i) => [p.name, pkAvg(p.k), ['#1F8A3B', '#0F766E', '#C2410C'][i]]), 'Average progress of savers on each package'),
      SMS: chArea([182, 205, 196, 231, 210, 264, 238, 297, 231], '#1F8A3B', 'SMS sent per week', '1 Sep', '27 Oct', { key: 'sms', labels: ['Week of 1 Sep', 'Week of 8 Sep', 'Week of 15 Sep', 'Week of 22 Sep', 'Week of 29 Sep', 'Week of 6 Oct', 'Week of 13 Oct', 'Week of 20 Oct', 'Week of 27 Oct'], fmt: (v) => v + ' SMS sent' }),
      Email: chDonut([['Opened', 189, '#0E5E3F'], ['Not opened', 121, '#CBD5E1']], '61%', 'opened', 'October emails'),
      'Roles & permissions': chRings([['Super Admin', 100, '#0E5E3F'], ['Admin', permOn(0), '#0E5E3F'], ['Agent', permOn(1), '#1F8A3B']], 'Share of permissions switched on'),
      'Staff management': chFancy([17, 18, 16, 18, 17, 9, 4], ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], 'Staff who signed in, this week · today is Thursday', 3, (v) => String(Math.round(v * 10) / 10), 'signins'),
      'Package setup': chFancy(pkList.map((p) => p.daily), pkList.map((p) => p.name.replace(' package', '')), 'Daily amount per package', s.pk.reduce((bi, p, i, arr) => (p.daily > arr[bi].daily ? i : bi), 0), (v) => ng(v), 'pkgdaily')
    };
    Object.keys(hubs).forEach((k) => hubs[k].forEach((h) => { h.ch = CHS[h.title] || CH0; }));
    const BANNERS = {
      people: { img: '/assets/img/market-woman-stall.jpg', alt: 'Market woman arranging pepper and tomatoes at her stall', pos: 'center 35%', note: 'Every saver, every collector', title: 'Users', chips: [[String(s.api.custCounts.active || 0), 'active savers'], [String(staffAll.length), 'staff'], [String(vqOpen.length), 'to verify']] },
      tx: { img: '/assets/img/fruit-seller-naira.jpg', alt: 'Fruit seller counting naira notes at his stall', pos: 'center 40%', note: 'Money in, money out', title: 'Transactions', chips: [[ZD.shortMoney(dashTotals.collected_today), 'collected today'], [String(pendN), 'withdrawals waiting'], [String(fpReady.length), 'packages ready']] },
      credit: { img: '/assets/img/food-seller-grill.jpg', alt: 'Food seller turning grilled meat at a roadside stall', pos: 'center 40%', note: 'Lend with care', title: 'Loans', chips: [[String(lnActive.length), 'active loans'], [ng(lnActive.reduce((a, l) => a + l.owedRaw, 0)), 'still owed'], [String(lnReqs.filter((q) => q.pending).length), 'waiting for approval']] },
      comm: { img: '/assets/img/mother-daughter-shop.jpg', alt: 'Mother at her shop front with her daughter', pos: 'center 30%', note: 'Talk to them like family', title: 'Communication', chips: [[String(s.api.msgStats.units_this_month || 0), 'SMS units this month'], [String((s.api.messages || []).length), 'messages'], [String(s.api.custCounts.active || 0), 'savers reachable']] },
      settings: { img: '/assets/img/tailor.jpg', alt: 'Tailor cutting thread at his worktable', pos: 'center 35%', note: 'Only Super Admins see this', title: 'Settings', chips: [['3', 'roles'], [String(staffAll.filter((x) => !x.susp).length), 'active staff'], [String(pkList.filter((p) => p.live).length), 'packages on offer']] }
    };

    // ---- charts on inner screens
    const colRaw = collectors.map((c) => [c.name.split(' ')[0], +c.got.replace(/\D/g, ''), +c.exp.replace(/\D/g, '')]);
    const gotSum = colRaw.reduce((a, c) => a + c[1], 0), expSum = colRaw.reduce((a, c) => a + c[2], 0);
    // Nothing collected yet is the normal state first thing in the morning; divide by
    // these so a quiet day reads 0%, never NaN.
    const gotDiv = gotSum || 1, expDiv = expSum || 1;
    const st3 = (arr) => arr.map(([v, l, fg]) => ({ v, l, fg: fg || '#0B1F3A' }));
    const custGrowth = custGrowthSeries;
    const custWave = mkWave(custGrowth);
    const pgCust = { ...custWave, mk: markify('cust', custWave.pctPts, dayLabels, custGrowth, (v) => v + ' active savers'), cap: 'Active savers over this period', aria: 'Active savers grew from ' + custGrowth[0] + ' to ' + custGrowth[custGrowth.length - 1] + ' in October', legend: [], hasLegend: false,
      stats: st3([['+' + custs.filter((c) => c.joinedRaw >= String(new Date().toISOString().slice(0, 8)) + '01').length, 'joined this month', '#0E5E3F'], [String(s.api.custCounts.active || 0), 'active savers'], [String(s.api.custCounts.paused || 0), 'dormant savers']]) };
    const pieC = ['#0E5E3F', '#1F8A3B', '#3DB54A', '#8FD49A', '#CFE8D6'];
    const pieCirc = 2 * Math.PI * 45; let pieAcc = 0; const pieCuts = [];
    const pieSlices = colRaw.map((c, k) => { const frac = c[1] / gotDiv; const o = { c: pieC[k % 5], dash: (frac * pieCirc).toFixed(2) + ' ' + pieCirc.toFixed(2), off: (-pieAcc * pieCirc).toFixed(2) }; const ang = pieAcc * 2 * Math.PI - Math.PI / 2; pieCuts.push({ x: (100 + 91 * Math.cos(ang)).toFixed(1), y: (100 + 91 * Math.sin(ang)).toFixed(1) }); pieAcc += frac; return o; });
    const pgStaff = { cap: 'Share of today’s collections by collector', slices: pieSlices, cuts: pieCuts, legend: [], hasLegend: false,
      rows: colRaw.map((c, k) => ({ c: pieC[k % 5], name: collectors[k].name, got: ng(c[1]), share: Math.round((c[1] / gotDiv) * 100) + '%', target: Math.round((c[1] / (c[2] || 1)) * 100) + '% of target' })),
      aria: 'Pie chart of today’s collections: ' + colRaw.map((c) => c[0] + ' ' + Math.round((c[1] / gotDiv) * 100) + ' percent').join(', '),
      stats: st3([[ng(gotSum), 'collected today', '#0E5E3F'], [ng(expSum), 'today’s target'], [Math.round((gotSum / expDiv) * 100) + '%', 'of target reached']]) };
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
      stats: st3([[ZD.shortMoney(ledTotal), 'posted in this period', '#0E5E3F'],
        [ZD.shortMoney(Math.round(ledTotal / Math.max(1, ledDays.length))), 'average per day'],
        [String(lAll.filter((r) => r.status === 'pending').length), 'waiting for approval', '#C2410C']]) };
    const pgRemit = chBars(rmBase.reduce((a, r) => a.concat([r.got, r.handed]), []), ['#B7E2BE', '#0E5E3F'], rmBase.map((r) => r.name.split(' ')[0]), 'What each collector collected today and what they handed in', 2, { stats: st3([[ng(rmBase.reduce((a, r) => a + r.got, 0)), 'collected today'], [ng(rmBase.reduce((a, r) => a + r.handed, 0)), 'handed in', '#0E5E3F'], [ng(rmBase.reduce((a, r) => a + r.got - r.handed, 0)), 'not yet handed in', '#B42318']]), legend: [{ label: 'Collected', c: '#B7E2BE' }, { label: 'Handed in', c: '#0E5E3F' }], hasLegend: true });

    // ---- posting ledger screen: filter by collector and status, then act on a row
    const allCols = colNames;
    const lgBase = lAll;
    const lgByCol = lgBase.filter((r) => s.lgCol === 'all' || r.col === s.lgCol);
    const lgRows = lgByCol.filter((r) => s.lgStat === 'all' || r.status === s.lgStat).map((r) => {
      const open = s.lgMenu === r.ref;
      const run = (action, note) => () => { this.setState({ lgMenu: null }); this.act('post' + r.id, () => ZD.post('/api/postings/' + r.id + '/' + action), note); };
      return { ...r, menuOpen: open, expanded: open ? 'true' : 'false', menuLabel: 'Actions for ' + r.ref,
        dotBg: open ? '#E3F4E6' : '#FFFFFF', dotBd: open ? '#3DB54A' : '#E5E9EF',
        toggle: () => this.setState({ lgMenu: open ? null : r.ref }),
        canApprove: r.isPending, canFlag: r.isPending || r.isApproved, canPend: false,
        approve: run('approve', 'Posting ' + r.ref + ' approved.'),
        flag: run(r.isApproved ? 'reverse' : 'decline', 'Posting ' + r.ref + ' reversed.'),
        pend: null };
    });

    const bn = BANNERS[sec] || BANNERS.people;
    return {
      pgCust, pgStaff, pgLedger, pgRemit, lgRows, lgCount: lgRows.length + ' postings', lgTotal: ng(lgRows.reduce((a, r) => a + r.raw, 0)), lgCol: s.lgCol,
      lgCols: [{ v: 'all', label: 'All collectors (' + allCols.length + ')' }].concat(allCols.map((n) => ({ v: n, label: n }))), lgPickCol: (e) => this.setState({ lgCol: e.target.value, lgMenu: null }),
      lgTabs: [['all', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['declined', 'Reversed']].map(([k, label]) => ({ label, count: String(lgByCol.filter((r) => k === 'all' || r.status === k).length), on: s.lgStat === k, off: s.lgStat !== k, pick: () => this.setState({ lgStat: k, lgMenu: null }) })),
      banner: { ...bn, chips: bn.chips.map(([v, l]) => ({ v, l })) }, showRibbon: sec !== 'dashboard' && view !== 'overview', fpReadyCount: String(fpReady.length),
      loanReqCount: String(lnReqs.filter((q) => q.pending).length),
      kyc: { ...['cust', 'dob', 'gender', 'address', 'state', 'nokName', 'nokPhone', 'bvn', 'nin', 'idType', 'bizType', 'stall', 'years', 'income', 'gName', 'gPhone', 'gRel', 'gAddress', 'amount', 'purpose', 'payout', 'bank', 'acct'].reduce((o, k) => { o[k] = ''; return o; }, {}), months: '6', ...K }, kycOn: (e) => this.setState({ kyc: { ...s.kyc, [e.target.name]: e.target.value } }), kycFile: (e) => { const f = e.target.files && e.target.files[0]; this.setState({ kyc: { ...s.kyc, [e.target.name]: f ? f.name : '' } }); },
      kycConsent: !!K.consent, kycToggleConsent: () => this.setState({ kyc: { ...s.kyc, consent: !K.consent } }), kycReset: () => this.setState({ kyc: {}, kycQ: '', kycOpen: false, stQ: '', stOpenS: false }),
      kycS, kycF: fileF, kycBank: K.payout === 'Bank transfer', kycMonthly: amt > 0 ? ng(amt / months) : '₦0',
      kycQ: s.kycQ, kycListOpen: s.kycOpen, kycListExp: s.kycOpen ? 'true' : 'false', kycChevron: s.kycOpen ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6', kycQBd: kCust ? '#3DB54A' : '#DDE3EA',
      kycOnQ: (e) => this.setState({ kycQ: e.target.value, kycOpen: true, kyc: { ...s.kyc, cust: '' } }), kycOpenList: () => this.setState({ kycOpen: true }), kycToggleList: () => this.setState({ kycOpen: !s.kycOpen }),
      kycMatches: kycM.map((c) => ({ ini: c.ini, name: c.name, id: c.id, market: c.market, bal: c.bal, sel: K.cust === c.name ? 'true' : 'false', bg: K.cust === c.name ? '#E3F4E6' : 'transparent', pick: () => this.setState({ kyc: { ...s.kyc, cust: c.name }, kycQ: c.name, kycOpen: false }) })),
      kycNoMatch: kycM.length === 0, kycCountText: kq ? kycM.length + ' of ' + saverPool.length + ' savers match' : 'Showing all ' + saverPool.length + ' savers · scroll or type to search',
      ...(() => { const all = ZD.geo.states;
        const q = s.stQ.trim().toLowerCase(); const shown = all.filter((x) => !q || x.name.toLowerCase().includes(q) || (K.state && q === K.state.toLowerCase()));
        return { stQ: s.stQ, stOpen: s.stOpenS, stExp: s.stOpenS ? 'true' : 'false', stZ: s.stOpenS ? '34' : '1', stChevron: s.stOpenS ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6', stBd: K.state ? '#3DB54A' : '#DDE3EA',
          stOnQ: (e) => this.setState({ stQ: e.target.value, stOpenS: true, kyc: { ...s.kyc, state: '' } }), stOpenList: () => this.setState({ stOpenS: true, kycOpen: false }), stToggle: () => this.setState({ stOpenS: !s.stOpenS, kycOpen: false }),
          stMatches: shown.map((x) => { const on = K.state === x.name; return { name: x.name, zone: x.zone, sel: on ? 'true' : 'false', bg: on ? '#E3F4E6' : 'transparent', fw: on ? '700' : '500', pick: () => this.setState({ kyc: { ...s.kyc, state: x.name }, stQ: x.name, stOpenS: false }) }; }), stNone: shown.length === 0 }; })(),
      kycHasCust: !!kCust,
      kycCustFacts: kCust ? [[kCust.bal, 'savings'], [kCust.plan, 'plan'], [kCust.joined, 'joined']].map(([v, l]) => ({ v, l })) : [],
      kycIdNote: idBad ? 'BVN and NIN must be exactly 11 digits.' : 'We check BVN and NIN with the bank and NIMC before approval.', kycIdNoteFg: idBad ? '#B42318' : '#64748B',
      kycPct: Math.round((doneN / (secNames.length + 1)) * 100) + '%',
      kycList: secNames.map(([k, label]) => ({ label, mark: secDone[k] ? '✓' : '', bg: secDone[k] ? '#8FE39A' : 'rgba(255,255,255,0.18)', op: secDone[k] ? '1' : '0.75', note: secDone[k] ? 'Done' : 'To do' })).concat([{ label: 'Saver’s consent', mark: K.consent ? '✓' : '', bg: K.consent ? '#8FE39A' : 'rgba(255,255,255,0.18)', op: K.consent ? '1' : '0.75', note: K.consent ? 'Done' : 'To do' }]),
      kycSummary: [['Saver', kCust ? kCust.name : 'Not chosen'], ['Amount', amt > 0 ? ng(amt) : '—'], ['Repay over', months + ' months'], ['Monthly', amt > 0 ? ng(amt / months) : '—'], ['Pay out by', K.payout || '—']].map(([l, v]) => ({ l, v })),
      kycReady, kycNotReady: !kycReady, kycWaitText: 'Finish ' + (secNames.length + 1 - doneN) + ' more ' + (secNames.length + 1 - doneN === 1 ? 'step' : 'steps') + ' to send',
      kycSubmit: () => {
        if (!kycReady || !kCust) return;
        const kycBody = { date_of_birth: K.dob, gender: String(K.gender || '').toLowerCase(), home_address: K.address,
          state_of_residence: K.state, next_of_kin_name: K.nokName, next_of_kin_phone: K.nokPhone,
          id_type: { NIN: 'nin', 'Voter\u2019s card': 'voters_card', 'Driver\u2019s licence': 'drivers_licence', Passport: 'passport' }[K.idType] || 'nin',
          id_number: K.nin, bvn: K.bvn, business_name: K.bizType, business_address: K.stall,
          monthly_income: +(K.income || 0), guarantor_name: K.gName, guarantor_phone: K.gPhone,
          guarantor_address: K.gAddress, guarantor_relation: K.gRel, consent_given: !!K.consent };
        this.act('loan', () => ZD.post('/api/loans', { customer_id: kCust.cid, amount: amt, term_months: months,
          purpose: K.purpose, status: 'pending', kyc: kycBody }),
          kCust.name + '\u2019s application for ' + ng(amt) + ' was sent for approval.');
        this.setState({ kyc: {}, kycQ: '', kycOpen: false, stQ: '', stOpenS: false, sec: 'credit', sub: 'loans', lnTab: 'req' });
      },
      lnToastOn: !!(s.toast || s.lnToast), lnToast: s.toast || s.lnToast, lnCloseToast: () => this.setState({ lnToast: '', toast: '' }),
      pcIsOpen: s.pcOpenS, pcOpenFn: () => this.setState({ pcOpenS: true, pc: {}, pcQ: '', pcList: false }), pcClose: () => this.setState({ pcOpenS: false, pcList: false }),
      pcQ: s.pcQ, pcListOpen: s.pcList, pcListExp: s.pcList ? 'true' : 'false', pcChevron: s.pcList ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6', pcQBd: pcC ? '#3DB54A' : '#DDE3EA',
      pcOnQ: (e) => this.setState({ pcQ: e.target.value, pcList: true, pc: { ...s.pc, cust: '' } }), pcOpenList: () => this.setState({ pcList: true }), pcToggleList: () => this.setState({ pcList: !s.pcList }),
      pcMatches: pcM.map((c) => ({ ini: c.ini, name: c.name, id: c.id, market: c.market, daily: c.bal, sel: P.cust === c.name ? 'true' : 'false', bg: P.cust === c.name ? '#E3F4E6' : 'transparent', pick: () => this.setState({ pc: { cust: c.name }, pcQ: c.name, pcList: false }) })), pcNoMatch: pcM.length === 0,
      pcHas: !!pcC, pcEmpty: !pcC && !s.pcList,
      // More than one account means the office has to say which one.
      pcHasPkg: pcAccounts.length > 1,
      pcFacts: pcC ? [[pcC.plan, 'held'], [pcC.bal, 'balance'], [pcC.lastPaid, 'last paid']].map(([v, l]) => ({ v, l })) : [],
      pcTargets: pcAccounts.map((a) => ({
        label: a.product_name + ' \u00b7 ' + ng(a.balance),
        ...segBtn(pcAcct && a.id === pcAcct.id),
        pick: () => setPc({ account: a.id }),
      })),
      // Quick amounts, then free entry: the saver decides what to put in.
      pcChips: [200, 500, 1000, 2000, 5000].map((v) => ({ label: ng(v), ...segBtn(pcAmt === v), pick: () => setPc({ amount: String(v) }) })),
      pcAmount: String(P.amount == null ? '' : P.amount), pcOnAmount: (e) => setPc({ amount: e.target.value }),
      pcMethods: ['Cash', 'Bank transfer', 'At office'].map((m) => ({ label: m, ...segBtn(pcMethod === m), pick: () => setPc({ method: m }) })),
      pcCol: pcColName, pcCols: collectors.map((c) => ({ v: c.name })).concat([{ v: 'Rasheed Afolabi' }]), pcOnCol: (e) => setPc({ col: e.target.value }),
      pcReady: !!pcAcct && pcAmt > 0, pcNotReady: !(pcAcct && pcAmt > 0),
      pcSummary: pcC
        ? (pcAcct
            ? ng(pcAmt) + ' into ' + pcC.name.split(' ')[0] + '\u2019s ' + pcAcct.product_name + ' \u00b7 ' + pcMethod.toLowerCase()
            : pcC.name.split(' ')[0] + ' has no open account yet. Open one first.')
        : 'Choose a saver to start.',
      pcSubmit: () => {
        if (!pcAcct || !(pcAmt > 0)) return;
        const collector = (s.api.staff || []).find((x) => x.name === pcColName && x.role === 'collector');
        const body = { account_id: pcAcct.id, amount: pcAmt,
          method: pcMethod === 'Bank transfer' ? 'transfer' : 'cash',
          channel: pcMethod === 'Bank transfer' ? 'transfer' : pcMethod === 'At office' ? 'office' : 'collector',
          collector_id: collector ? collector.id : null,
          note: pcMethod === 'At office' ? 'Paid at the office' : null };
        this.setState({ pcOpenS: false, pcList: false, pc: {}, pcQ: '' });
        this.act('pc', () => ZD.post('/api/postings', body),
          ng(pcAmt) + ' posted for ' + pcC.name + '. It is waiting for approval in the ledger.');
      },
      lgToastOn: !!(s.toast || s.lgToast), lgToast: s.toast || s.lgToast, lgCloseToast: () => this.setState({ lgToast: '', toast: '' }),
      // settings: roles
      rpRows: permDefs.map((d) => {
        if (d.length === 1) return { head: true, row: false, label: d[0].toUpperCase() };
        const [k, label, desc] = d; const a = sw(rp[k][0]); const g = sw(rp[k][1]);
        return { head: false, row: true, label, desc, aOn: a.on, aTrack: a.track, aJust: a.just, aLabel: label + ' for Admin', aToggle: flip(k, 0), gOn: g.on, gTrack: g.track, gJust: g.just, gLabel: label + ' for Agent', gToggle: flip(k, 1) };
      }),
      rpDirty, rpBar: rpDirty || !!s.rpMsg, rpBarText: rpDirty ? 'You have unsaved changes.' : s.rpMsg,
      rpBarBg: rpDirty ? '#FFF8EE' : '#E3F4E6', rpBarBd: rpDirty ? '#FFD8A8' : '#CFE8D6', rpBarFg: rpDirty ? '#7A3E00' : '#0E5E3F',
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
      // settings: package setup
      psList: pkList.map((p) => { const on = p.k === psP.k; return { name: p.name, daily: ng(p.daily), days: String(p.days), count: String(p.items.length), total: ng(p.daily * p.days), status: p.live ? 'Offered' : 'Not offered', sBg: p.live ? '#E3F4E6' : '#EEF1F4', sFg: p.live ? '#0E5E3F' : '#475569', pressed: on ? 'true' : 'false', bd: on ? '#3DB54A' : '#E5E9EF', bg: on ? '#F4FBF5' : '#FFFFFF', pick: () => this.setState({ psSel: p.k, psDraft: null }) }; }),
      psEd: { name: psDraft.name, daily: String(psDraft.daily), days: String(psDraft.days),
        total: ng(psDraft.daily * psDraft.days),
        months: 'About ' + Math.max(1, Math.round(psDraft.days / 30.4)) + ' months of daily saving',
        count: String(psDraft.items.length),
        items: psDraft.items.map((t, j) => ({ n: String(j + 1), t, removeLabel: 'Remove ' + t,
          remove: () => setPsDraft({ items: psDraft.items.filter((_, i) => i !== j) }) })),
        liveLabel: psP.live ? 'Stop offering this package' : 'Offer this package to savers', liveFg: psP.live ? '#B42318' : '#0E5E3F' },
      psOnName: (e) => setPsDraft({ name: e.target.value }),
      psOnDaily: (e) => setPsDraft({ daily: Math.max(0, +e.target.value || 0) }),
      psOnDays: (e) => setPsDraft({ days: Math.max(1, +e.target.value || 1) }),
      psNew: s.psNew, psOnNew: (e) => this.setState({ psNew: e.target.value }),
      psAddItem: () => { const t = s.psNew.trim(); if (t) { setPsDraft({ items: psDraft.items.concat([t]) }); this.setState({ psNew: '' }); } },
      psToggleLive: () => savePk({ active: !psP.live }, psP.live ? psP.name + ' is no longer offered.' : psP.name + ' is now offered to savers.'),
      psAdd: () => this.act('pkgnew', () => ZD.post('/api/packages', { name: 'New package', daily_amount: 300, days_total: 180, items: ['Rice, 10kg'] }), 'New package added. Edit it, then offer it to savers.'),
      psSave: () => {
        this.act('pkg' + psP.id, () => ZD.patch('/api/packages/' + psP.id, { name: psDraft.name, daily_amount: psDraft.daily, days_total: psDraft.days, items: psDraft.items }),
          'Saved ' + psDraft.name + '. New savers see the update straight away.');
      },
      psToastOn: !!(s.toast || s.psToast), psToast: s.toast || s.psToast, psCloseToast: () => this.setState({ psToast: '', toast: '' }),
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
          mktStBd: s.mktState ? '#3DB54A' : '#DDE3EA', mktStChevron: s.mktStOpenS ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6',
          mktStToggle: () => this.setState({ mktStOpenS: !s.mktStOpenS, mktLgOpenS: false }),
          mktStOpenList: () => this.setState({ mktStOpenS: true, mktLgOpenS: false }),
          mktStOnQ: (e) => this.setState({ mktStQ: e.target.value, mktStOpenS: true, mktState: '', mktLga: '', mktLgQ: '' }),
          mktStMatches: stShown.map((x) => { const on = s.mktState === x.name; return { name: x.name, sel: on ? 'true' : 'false', bg: on ? '#E3F4E6' : 'transparent', fw: on ? '700' : '500',
            pick: () => this.setState({ mktState: x.name, mktStQ: x.name, mktStOpenS: false, mktLga: '', mktLgQ: '' }) }; }),
          mktStNone: stShown.length === 0,
          mktLgQ: s.mktLgQ || '', mktLgOpen: !!s.mktLgOpenS, mktLgExp: s.mktLgOpenS ? 'true' : 'false', mktLgZ: s.mktLgOpenS ? '34' : '1',
          mktLgBd: s.mktLga ? '#3DB54A' : '#DDE3EA', mktLgChevron: s.mktLgOpenS ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6',
          mktLgDisabled: !s.mktState, mktLgPlaceholder: s.mktState ? 'Choose or type a local government' : 'Choose a state first',
          mktLgToggle: () => { if (s.mktState) this.setState({ mktLgOpenS: !s.mktLgOpenS, mktStOpenS: false }); },
          mktLgOpenList: () => { if (s.mktState) this.setState({ mktLgOpenS: true, mktStOpenS: false }); },
          mktLgOnQ: (e) => this.setState({ mktLgQ: e.target.value, mktLgOpenS: true, mktLga: '' }),
          mktLgMatches: lgShown.map((n) => { const on = s.mktLga === n; return { name: n, sel: on ? 'true' : 'false', bg: on ? '#E3F4E6' : 'transparent', fw: on ? '700' : '500',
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
      cmAuds: audDefs.map(([k, label, n]) => { const on = s.cmAud === k; return { label, count: String(n), pressed: on ? 'true' : 'false', bd: on ? '#0E5E3F' : '#DDE3EA', bg: on ? '#0E5E3F' : '#FFFFFF', fg: on ? '#FFFFFF' : '#334155', pick: () => this.setState({ cmAud: k }) }; }),
      cmAudOne: s.cmAud === 'one', cmAudMarket: s.cmAud === 'market', cmMarket: cmMarketName,
      cmMarkets: Object.keys(mkCounts).map((m) => ({ v: m, label: m + ' · ' + mkCounts[m] + ' savers' })), cmPickMarket: (e) => this.setState({ cmMarket: e.target.value }),
      cmTpls: Object.keys(T).map((k) => { const on = k === tplK; return { label: T[k][0], pressed: on ? 'true' : 'false', bd: on ? '#3DB54A' : '#E5E9EF', bg: on ? '#F4FBF5' : '#FFFFFF', pick: () => this.setState({ cmTpl: { ...s.cmTpl, [chn]: k } }) }; }),
      cmLangs: [['en', 'English'], ['pcm', 'Pidgin']].map(([k, label]) => ({ label, ...seg(s.cmLang === k), pick: () => this.setState({ cmLang: k }) })),
      cmSubject, cmOnSubject: (e) => this.setState({ cmEdit: { ...s.cmEdit, [subjKey]: e.target.value } }),
      cmText, cmOnText: (e) => this.setState({ cmEdit: { ...s.cmEdit, [editKey]: e.target.value } }), cmRows: isEmail ? '8' : '4',
      cmChars: String(chars), cmParts: parts === 1 ? '1 SMS per person' : parts + ' SMS per person', cmCountFg: parts > 1 ? '#C2410C' : '#64748B',
      cmWhens: [['now', 'Send now'], ['later', 'Schedule']].map(([k, label]) => ({ label, ...seg(s.cmWhen === k), pick: () => this.setState({ cmWhen: k }) })), cmLater: s.cmWhen === 'later',
      cmSendLabel: (s.cmWhen === 'later' ? 'Schedule for ' : 'Send to ') + audN + (audN === 1 ? ' person' : ' people'),
      cmPreview: fill(cmText), cmPreviewSubj: fill(cmSubject), cmPreviewWhen: s.cmWhen === 'later' ? 'Scheduled · 30 Oct, 8:00am' : 'Now',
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
      rmShown: rmRows.filter((r) => s.rmCol === 'all' || r.name === s.rmCol), rmChart, rmCol: s.rmCol, rmCols: [{ v: 'all', label: 'All collectors (' + rmBase.length + ')' }].concat(rmBase.map((r) => ({ v: r.name, label: r.name }))), rmPickCol: (e) => this.setState({ rmCol: e.target.value, rowMenu: null }),
      wFoot: 'Showing ' + wList.length + ' of ' + wList.length + ' requests', lnFoot: 'Showing ' + lnReqs.length + ' of ' + lnReqs.length + ' requests',
      rmRows, rmCollected: ng(rmBase.reduce((a, r) => a + r.got, 0)), rmHanded: ng(rmBase.reduce((a, r) => a + r.handed, 0)), rmGap: ng(rmBase.reduce((a, r) => a + r.got - r.handed, 0)), rmOpen: String(rmRows.filter((r) => r.open).length),
      // transactions: food packages
      fpCards: s.pk.map((p) => { const ns = activeNames.filter((n) => pkgInfo(n).key === p.k); return { name: p.name, daily: ng(p.daily), days: String(p.days), count: String(p.items.length), total: ng(p.daily * p.days), savers: String(ns.filter((n) => fpState(n) === 'saving').length), ready: String(ns.filter((n) => fpState(n) === 'ready').length), held: ng(ns.reduce((a, n) => a + pkgInfo(n).savedRaw, 0)) }; }),
      fpTabs: [['saving', 'Saving'], ['ready', 'Ready to collect'], ['handed', 'Handed over'], ['cash', 'Cashed out']].map(([k, label]) => ({ label, count: String(fpLists[k].length), on: s.fpTab === k, off: s.fpTab !== k, pick: () => this.setState({ fpTab: k }) })),
      fpIsSaving: s.fpTab === 'saving', fpIsReady: s.fpTab === 'ready', fpIsDone: s.fpTab === 'handed' || s.fpTab === 'cash',
      fpSaving, fpReady, fpReadyEmpty: fpReady.length === 0, fpDoneList: s.fpTab === 'cash' ? fpCashed : fpHanded, fpDoneCol: s.fpTab === 'cash' ? 'PAID OUT' : 'ITEMS GIVEN',
      fpConfirm: !!cashN, fpCash: cashI ? { name: cashN, saved: cashI.saved, pkg: cashI.name } : { name: '', saved: '', pkg: '' },
      fpCancelCash: () => this.setState({ fpCash: null }),
      fpDoCash: () => {
        if (!cashI) return;
        this.setState({ fpCash: null, fpTab: 'cash' });
        // The saver collects everything they put in. There is no cash-out fee.
        this.act('sub' + cashI.id, () => ZD.post('/api/baskets/' + cashI.id + '/cash-out', {}),
          cashN + ' is being paid out in full. No fee charged.');
      },
      // users: staff
      staffTabs: [['all', 'All'], ['col', 'Collectors'], ['admin', 'Admins'], ['leave', 'On leave'], ['susp', 'Suspended']].map(([k, label]) => ({ label, count: String(staffAll.filter(staffF[k]).length), on: s.staffTab === k, off: s.staffTab !== k, pick: () => this.setState({ staffTab: k, staffSel: null }) })),
      staffList: staffAll.filter(staffF[s.staffTab]), staffOnDuty: String(staffAll.filter((x) => !x.leave).length), staffLeave: String(staffAll.filter((x) => x.leave).length),
      staffViewing: !!stSel && !s.stEditing, staffEditing: !!stSel && s.stEditing, staffConfirming: !!stSel && s.stConfirm, staffDraft: stDraft,
      staffEdit: () => stSel && this.setState({ stEditing: true, stConfirm: false, stDraft: { name: stSel.name, phone: stSel.phone, role: stSel.role, markets: stSel.markets } }),
      staffOnName: setDraft('name'), staffOnPhone: setDraft('phone'), staffOnRole: setDraft('role'), staffOnMarkets: setDraft('markets'),
      staffCancelEdit: () => this.setState({ stEditing: false, stDraft: null }),
      staffSaveEdit: () => {
        if (!stSel) return;
        const market = (s.api.markets || []).find((m) => stDraft.markets.indexOf(m.name) !== -1);
        const body = { full_name: stDraft.name, phone: stDraft.phone };
        if (market) body.market_id = market.id;
        this.setState({ stEditing: false, stDraft: null });
        this.act('staff' + stSel.id, () => ZD.patch('/api/staff/' + stSel.id, body), 'Saved changes to ' + stDraft.name + '.');
      },
      staffAskDel: () => this.setState({ stConfirm: true }), staffCancelDel: () => this.setState({ stConfirm: false }),
      // Two-factor PIN reset: the new PIN goes by email, the OTP is shown here once for the
      // admin to read back to the collector by phone. See app/Service/ResetService.php.
      staffSendCode: stSel && codeSentFor(stSel.id)
        ? () => this.reviewCode(stSel.id)
        : () => { if (stSel) this.beginSendCode(stSel.id, stSel.name, stSel.email, () => ZD.post('/api/staff/' + stSel.id + '/send-code')); },
      staffSendCodeLabel: stSel && codeSentFor(stSel.id) ? 'Review code' : 'Send code',
      codeSentOpen: !!s.codeModalOpen, codeSentName: (s.codeSent || {}).name || '', codeSentOtp: (s.codeSent || {}).otp || '',
      codeResend: () => { if (s.codeSent) this.resendCode(s.codeSent.staffId); },
      codeResendLabel: (() => { const cd = s.resendCooldown || 0;
        if ((s.codeSent || {}).resending) return 'Resending…';
        if (cd > 0) return 'Resend in ' + Math.floor(cd / 60) + ':' + String(cd % 60).padStart(2, '0');
        return 'Resend'; })(),
      codeResendDisabled: !!(s.codeSent || {}).resending || (s.resendCooldown || 0) > 0,
      codeResendStatusShow: !!((s.codeSent || {}).action === 'resend' && !(s.codeSent || {}).resending),
      codeResendStatusError: !!(s.codeSent || {}).error,
      codeResendStatusClass: (s.codeSent || {}).error ? 'zd-otp-status-error' : 'zd-otp-status',
      codeResendStatus: (s.codeSent || {}).error
        ? ('Could not resend: ' + (s.codeSent || {}).error)
        : ('Email resent to ' + ((s.codeSent || {}).email || '') + '.'),
      codeSentEmail: (s.codeSent || {}).email || '', codeSentToastOpen: !!s.codeToastOpen,
      codeToastTitle: (() => { const cs = s.codeSent || {}; const resend = cs.action === 'resend';
        if (cs.sending) return 'Sending code…'; if (cs.resending) return 'Resending code…';
        if (cs.error) return resend ? 'Could not resend code' : 'Could not send code';
        return (resend ? 'Code resent to ' : 'Code sent to ') + (cs.name || ''); })(),
      codeToastSub: (() => { const cs = s.codeSent || {};
        if (cs.sending || cs.resending) return 'To ' + (cs.email || '');
        return cs.error || cs.email || ''; })(),
      codeToastIsError: !!(s.codeSent || {}).error,
      codeToastIconBg: (s.codeSent || {}).error ? '#FDECEA' : '#E3F4E6', codeToastIconFg: (s.codeSent || {}).error ? '#B42318' : '#0E5E3F',
      closeCodeToast: () => { this.clearCodeToastTimer(); this.setState({ codeToastOpen: false }); },
      codeSentExpired: (s.codeSentSecondsLeft || 0) <= 0, codeSentActive: (s.codeSentSecondsLeft || 0) > 0,
      codeSentCountdown: (() => { const left = Math.max(0, s.codeSentSecondsLeft || 0); const m = Math.floor(left / 60); const sec = left % 60; return m + ':' + String(sec).padStart(2, '0'); })(),
      closeCodeSent: () => this.setState({ codeModalOpen: false }),
      // A staff row is soft-deleted, so their postings keep a name against them.
      staffDoDel: () => {
        if (!stSel) return;
        this.setState({ staffSel: null, stConfirm: false });
        this.act('staff' + stSel.id, () => ZD.del('/api/staff/' + stSel.id), stSel.name + ' was removed.');
      },
      staffToastOn: !!(s.toast || s.stToast), staffToast: s.toast || s.stToast, staffCanUndo: false,
      staffCloseToast: () => this.setState({ stToast: '', toast: '' }), staffUndo: null,
      noStaffSel: !stSel, staffFlow: (() => { const pc = Math.round((gotSum / expDiv) * 100); return { got: kfmt(gotSum), exp: kfmt(expSum), pct: pc + '%', left: (100 - pc) + '%', ring: 'conic-gradient(#3DB54A 0 ' + pc + '%, #FFFFFF ' + pc + '% ' + (pc + 0.6) + '%, #0E5E3F ' + (pc + 0.6) + '% 100%)', aria: 'Collected ' + ng(gotSum) + ' of ' + ng(expSum) + ' target, ' + pc + ' percent' }; })(),
      hasStaffSel: !!stSel, staffSel: stSel || { ini: '', name: '', role: '', since: '', markets: '', phone: '', status: '', sBg: '', sFg: '', hasRound: false, got: '', exp: '', pct: '0%', bar: '', posts: [], noPosts: true, isCol: false },
      closeStaff: () => this.setState({ staffSel: null }),
      goStaffOnboard: () => this.setState({ sec: 'people', sub: 'onboarding', ob: { step: 1, type: 'staff', pkg: 'none', mk: {} } }),
      // users: onboarding
      obSteps: ['Customer or staff', 'Details', 'Verify & activate'].map((label, i) => { const n = i + 1; const done = ob.step > n; const on = ob.step === n; return { n: done ? '✓' : String(n), label, circBg: done || on ? '#3DB54A' : '#FFFFFF', circFg: done || on ? '#0B1F3A' : '#64748B', circBd: done || on ? '#3DB54A' : '#DDE3EA', lblFg: on ? '#0B1F3A' : '#64748B', lblW: on ? '700' : '500' }; }),
      ob1: ob.step === 1, ob2: ob.step === 2, ob3: ob.step === 3, ob4: ob.step === 4, obCust: obIsCust, obStaff: !obIsCust,
      obIsCollector, obIsAdmin,
      obTypes: [['customer', 'Customer', 'A saver who contributes daily through a collector, with an optional food package.'], ['staff', 'Staff member', 'An admin who uses this dashboard, or a collector who uses the collector app.']].map(([k, label, sub]) => ({ label, sub, ...pickBox(ob.type === k), pick: () => setOb({ type: k }) })),
      obTypeLabel: obIsCust ? 'Customer' : 'Staff member',
      obRole: ob.role || 'agent', obOnRole: (e) => setOb({ role: e.target.value, mk: {} }),
      obName: ob.name || '', obOnName: (e) => setOb({ name: e.target.value, error: '' }),
      obPhone: ob.phone || '', obOnPhone: (e) => setOb({ phone: e.target.value, error: '' }),
      obCustEmail: ob.custEmail || '', obOnCustEmail: (e) => setOb({ custEmail: e.target.value, error: '' }),
      obEmail: ob.email || '', obOnEmail: (e) => setOb({ email: e.target.value, error: '' }),
      obPassword: ob.password || '', obOnPassword: (e) => setOb({ password: e.target.value, error: '' }),
      obNin: ob.nin || '', obOnNin: (e) => setOb({ nin: e.target.value.replace(/\D/g, '').slice(0, 11) }),
      obAddress: ob.address || '', obOnAddress: (e) => setOb({ address: e.target.value }),
      obOnPhoto: (e) => setOb({ photo: (e.target.files && e.target.files[0]) || null }),
      ...obOrPicker, ...obLgPicker, ...obRsPicker,
      obId: obIsCust ? (ob.custCode || '—') : (ob.staffCode || '—'), obIdLabel: obIsCust ? 'Customer ID' : 'Staff ID',
      obMkEmpty, obMkHasFix: obMkEmpty && obMkCanFix, obMkFix: go.markets,
      obMkNote: obMkCanFix
        ? 'No markets have been set up yet. Add one in Settings \u203a Markets setup, then come back \u2014 a collector works one market, and a saver belongs to one.'
        : 'No markets have been set up yet. Ask a super admin to add one in Settings \u203a Markets setup \u2014 a collector works one market, and a saver belongs to one.',
      obMarkets: obMk.map((m) => { const on = !!(ob.mk || {})[m]; return { label: m, pressed: on ? 'true' : 'false', bd: on ? '#3DB54A' : '#DDE3EA', bg: on ? '#E3F4E6' : '#FFFFFF', fg: on ? '#0E5E3F' : '#334155', pick: () => setOb({ mk: { [m]: true } }) }; }),
      obHasError: !!ob.error, obError: ob.error || '',
      obBusy: !!ob.busy, obIdle: !ob.busy,
      // Step 2's Continue now has a disabled twin and says what it is waiting for,
      // the way the KYC and Add-market forms already do. Step 1 asks for nothing,
      // so it stays a plain button.
      ...(() => {
        const miss = [];
        if (!ob.name) miss.push('their name');
        if (!ob.phone) miss.push('a phone number');
        // customers.market_id is NOT NULL, and the API falls back to the actor's
        // own market — which a super admin does not have — so ask for it here.
        if (obIsCust && !ob.marketId) miss.push(obMkEmpty ? 'a market to exist \u2014 none are set up yet' : 'the market they trade in');
        if (!obIsCust) {
          if (!ob.email) miss.push('an email');
          if (obIsAdmin && (!ob.password || ob.password.length < 8)) miss.push('a password of 8 characters or more');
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
      obPkgs: [{ k: 'none', label: 'No account yet', sub: 'Open one later', total: '' }]
        .concat(products.filter((pr) => pr.active && pr.holder !== 'group').map((pr) => ({
          k: pr.code, label: pr.name,
          sub: pr.terms.map((t) => t.label).join(' · '),
          total: pr.has_target ? 'Needs a target' : '',
        })))
        .map((o) => ({ ...o, ...pickBox(ob.pkg === o.k), pick: () => setOb({ pkg: o.k, term: null, basketId: null }) })),
      // The term chips only appear for the products that actually have one.
      obNeedsTerm: !!(obProduct && obProduct.requires_term),
      obTerms: obProduct ? obProduct.terms.map((t) => {
        const on = (ob.term == null ? obProduct.terms[0].term_months : ob.term) === t.term_months;
        return { label: t.label, pressed: on ? 'true' : 'false',
          bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#0B1F3A' : '#475569',
          pick: () => setOb({ term: t.term_months }) };
      }) : [],
      // Which package, when the product is food_basket — obTerms' twin, same pattern:
      // hidden unless the product needs it, chips otherwise default to the first option.
      obNeedsBasket: obIsBasket && obBaskets.length > 0,
      obBasketOptions: obBaskets.map((p) => {
        const on = (obBasket && obBasket.id) === p.id;
        return { label: p.name, pressed: on ? 'true' : 'false',
          bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#0B1F3A' : '#475569',
          pick: () => setOb({ basketId: p.id }) };
      }),
      obHasPkg: !!obBasket, obPkgName: obBasket ? obBasket.name : '', obPkgCount: obBasket ? String(obBasket.items.length) : '', obPkgItems: obBasket ? obBasket.items.map((t) => ({ t })) : [],
      obPkgSummary: obProduct ? obProduct.name + (obTermLabel ? ' \u00b7 ' + obTermLabel : '') : 'None yet',
      obDoneNote: obIsCust ? (obProduct ? 'Their ' + obProduct.name + ' account is open. They can pay into it whenever they like \u2014 there is no set amount and no set day.' : 'They are signed up. Open an account for them whenever they are ready.') : 'A welcome email has been queued with their sign-in details.',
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
      vq: vqRaw.map(([ini, name, sub, why]) => ({ ini, name, sub, why, done: !!s.vq[name], todo: !s.vq[name], verify: () => this.setState({ vq: { ...s.vq, [name]: true } }) })),
      vqLeft: String(vqRaw.filter(([, n]) => !s.vq[n]).length),
      // settings: products. Rates are read-only on purpose — see ProductController.
      prodList: products.map((pr) => ({
        name: pr.name, blurb: pr.blurb || '',
        holder: { individual: 'A saver', group: 'A group', both: 'Saver or group' }[pr.holder] || pr.holder,
        terms: pr.terms.map((t) => ({ label: t.label })),
        target: pr.has_target ? (pr.code === 'food_basket' ? 'Basket price' : 'Required') : '\u2014',
        atWill: pr.withdraw_at_will ? 'Yes' : 'No',
        count: String(byProduct[pr.code] || 0),
        pressed: pr.active ? 'true' : 'false',
        swBg: pr.active ? '#3DB54A' : '#DDE3EA',
        swKnob: pr.active ? 'translateX(17px)' : 'translateX(0)',
        toggleLabel: (pr.active ? 'Stop offering ' : 'Offer ') + pr.name,
        toggle: () => this.act('pr' + pr.id, () => ZD.patch('/api/products/' + pr.id, { active: !pr.active }),
          pr.active ? pr.name + ' is no longer offered to new savers.' : pr.name + ' is on offer again.'),
      })),
      smsUnitCost: ng(+(s.api.settings.sms_unit_cost || 4)),
      noticeHoursLabel: (s.api.settings.withdrawal_notice_hours || '48') + ' hours',
      // users: accounts
      acctChips, acctOptions, acctProdValue: s.acctProd, acctProdPick, acctList: acctFiltered,
      acctHeld: ng(acctHeldRaw), acctCount: String(accounts.length),
      acctMaturing: String(maturingSoon.length), acctInterest: ng(interestDueRaw),
      maturingSoon, hasMaturing: maturingSoon.length > 0, noMaturing: maturingSoon.length === 0,
      // users: groups
      grpList: grpRows, grpCount: String(groups.length),
      // ---- the group detail screen. The list carries only a members count, so the
      // group being looked at is fetched on its own into s.grpDetail.
      ...(() => {
        const d = s.grpDetail;
        const ready = !!(grpOpen && d && d.id === grpOpen.id);
        const roster = ready ? (d.roster || []) : [];
        const contrib = ready ? (d.contributions || { members: {}, unattributed: 0 }) : { members: {}, unattributed: 0 };
        const accts = ready ? (d.accounts_held || []) : [];
        const ROLE_TONE = { chair: ['#E3F4E6', '#0E5E3F'], secretary: ['#E3F4E6', '#0E5E3F'],
                            treasurer: ['#E3F4E6', '#0E5E3F'], member: ['#EEF1F4', '#475569'] };

        // How far through its term an account is. Most groups agree a time frame and
        // no money target, so the bar measures time unless a target was set.
        const acctRow = (a) => {
          const target = a.target ? Number(String(a.target).replace(/\D/g, '')) : 0;
          const bal = Number(String(a.balance == null ? 0 : a.balance).replace(/\D/g, ''));
          if (target > 0) {
            const pct = Math.max(0, Math.min(100, Math.round((bal / target) * 100)));
            return { pct: pct + '%', progress: ZD.money(bal) + ' of ' + ZD.money(target) + ' · ' + pct + '%',
                     aria: pct + ' percent of the target saved' };
          }
          if (!a.matures_on) {
            return { pct: '0%', progress: 'Runs until they ask for it · no end date', aria: 'No end date' };
          }
          const start = a.opened_on ? new Date(a.opened_on) : null;
          const end = new Date(a.matures_on);
          const now = new Date();
          const span = start ? (end - start) : 0;
          const pct = span > 0 ? Math.max(0, Math.min(100, Math.round(((now - start) / span) * 100))) : 0;
          const daysLeft = Math.max(0, Math.round((end - now) / 86400000));
          return { pct: pct + '%',
                   progress: daysLeft > 0 ? daysLeft + ' days to run · matures ' + ZD.date(a.matures_on)
                                          : 'Matured ' + ZD.date(a.matures_on),
                   aria: pct + ' percent of the term elapsed' };
        };

        const held = accts.reduce((t, a) => t + Number(String(a.balance == null ? 0 : a.balance).replace(/\D/g, '')), 0);
        const soonest = accts.filter((a) => a.matures_on).sort((a, b) => String(a.matures_on).localeCompare(String(b.matures_on)))[0] || null;
        const daysToRun = soonest ? Math.max(0, Math.round((new Date(soonest.matures_on) - new Date()) / 86400000)) : 0;

        const shares = roster.map((m) => ({
          name: m.name, sub: m.role === 'member' ? 'Member' : (m.role.charAt(0).toUpperCase() + m.role.slice(1)),
          amount: ZD.money(contrib.members[m.customer_id] || 0)
        })).concat(contrib.unattributed > 0
          ? [{ name: 'Unattributed', sub: 'Paid in without a member named', amount: ZD.money(contrib.unattributed) }]
          : []);

        return {
          grpOpen: !!grpOpen, grpNone: !grpOpen,
          grpLoading: !!grpOpen && !ready, grpReady: ready,
          grpName: grpOpen ? grpOpen.name : '', grpCode: grpOpen ? grpOpen.code : '',
          grpMarket: grpOpen ? (grpOpen.market || 'No market set') : '',
          grpContact: grpOpen ? (grpOpen.contact_name || 'No contact named') : '',
          grpClose: () => this.setState({ grpSel: null, grpDetail: null }),

          grpStatMembers: String(roster.length),
          grpStatHeld: ZD.shortMoney(held),
          grpStatAccounts: String(accts.length),
          grpStatRuns: soonest ? String(daysToRun) : '—',
          grpStatRunsLabel: soonest ? 'days to run' : 'no end date set',

          grpAccounts: accts.map((a) => ({
            no: a.account_no, product: a.product_name || 'Group savings',
            term: a.term_label || 'At will', bal: ZD.money(a.balance || 0),
            interest: a.interest_due ? ZD.money(a.interest_due) + ' interest' : 'No interest',
            ...acctRow(a)
          })),
          grpNoAccounts: ready && accts.length === 0,
          grpNoAccountsWhy: grpOpen && grpOpen.status !== 'active'
            ? 'Verify this group first — an account can only be opened for an active group.'
            : 'Nothing opened yet. Open one to give the group somewhere to save.',

          grpShares: shares,

          grpMembers: roster.map((m) => {
            const tone = ROLE_TONE[m.role] || ROLE_TONE.member;
            return {
              ini: ZD.initials(m.name), name: m.name, code: m.code, phone: m.phone || '—',
              role: m.role.charAt(0).toUpperCase() + m.role.slice(1), roleBg: tone[0], roleFg: tone[1],
              joined: m.joined_on ? ZD.date(m.joined_on) : '—',
              amount: ZD.money(contrib.members[m.customer_id] || 0),
              ask: () => this.setState({ grpRemove: m.customer_id, rowMenu: null }),
              ...rowMenu('gm' + m.customer_id, m.name, [])
            };
          }),
          grpNoMembers: ready && roster.length === 0,

          grpRemoveAsk: !!s.grpRemove,
          grpRemoveName: (roster.find((m) => m.customer_id === s.grpRemove) || {}).name || '',
          grpRemoveCancel: () => this.setState({ grpRemove: null }),
          grpRemoveDo: () => {
            const id = s.grpRemove, g = grpOpen;
            if (!id || !g) return;
            const who = (roster.find((m) => m.customer_id === id) || {}).name || 'That member';
            this.setState({ grpRemove: null });
            this.act('gm' + id, () => ZD.del('/api/groups/' + g.id + '/members/' + id).then(() => this.reloadGroup()),
              who + ' is no longer on this roster.');
          }
        };
      })(),
      // ---- recording a contribution. Post collection is built around a saver and
      // cannot reach a group's account, so the group records its own here, where
      // the account and the roster are already to hand.
      ...(() => {
        const d = s.grpDetail;
        const roster = d && d.roster ? d.roster : [];
        const accts = d && d.accounts_held ? d.accounts_held : [];
        const live = accts.filter((a) => a.status === 'active' || a.status === 'matured');
        const acct = live[0] || null;
        const amt = Number((s.grpPostAmount || '').replace(/\D/g, '')) || 0;
        const who = roster.find((m) => String(m.customer_id) === String(s.grpPostWho)) || null;

        return {
          grpCanPost: !!acct && roster.length > 0,
          grpPostOpen: s.grpPostOpen,
          grpPostOpenModal: () => this.setState({ grpPostOpen: true, grpPostWho: '', grpPostAmount: '', grpPostMethod: 'cash' }),
          grpPostCloseModal: () => this.setState({ grpPostOpen: false }),
          grpPostWho: s.grpPostWho || '', grpPostOnWho: (e) => this.setState({ grpPostWho: e.target.value }),
          grpPostWhoOptions: [{ v: '', label: 'The group as a whole' }]
            .concat(roster.map((m) => ({ v: String(m.customer_id), label: m.name }))),
          grpPostAmount: s.grpPostAmount || '', grpPostOnAmount: (e) => this.setState({ grpPostAmount: e.target.value }),
          grpPostMethod: s.grpPostMethod || 'cash', grpPostOnMethod: (e) => this.setState({ grpPostMethod: e.target.value }),
          grpPostReady: amt > 0 && !!acct, grpPostNotReady: !(amt > 0 && acct),
          grpPostSummary: amt > 0
            ? ZD.money(amt) + ' into ' + (acct ? acct.account_no : 'the account') + ' \u00b7 ' + (who ? 'brought by ' + who.name : 'nobody named')
            : 'Enter the amount that came in.',
          grpPostDo: () => {
            if (!acct || amt < 1) return;
            this.setState({ grpPostOpen: false });
            const body = { account_id: acct.id, amount: amt, method: s.grpPostMethod || 'cash' };
            if (s.grpPostWho) body.customer_id = Number(s.grpPostWho);
            this.act('gmpost', () => ZD.post('/api/postings', body).then(() => this.reloadGroup()),
              ZD.money(amt) + ' recorded. It waits in the posting ledger for approval.');
          }
        };
      })(),

      // ---- adding a member. The picker searches savers already on the books and
      // hides anyone already on this roster, so a duplicate cannot be chosen.
      ...(() => {
        const d = s.grpDetail;
        const onRoster = (d && d.roster ? d.roster : []).map((m) => m.customer_id);
        const pool = custs.filter((c) => c.key === 'active' && onRoster.indexOf(c.id) === -1);
        const q = (s.grpAddQ || '').trim().toLowerCase();
        const matches = pool.filter((c) => !q || (c.name + ' ' + c.code + ' ' + c.market).toLowerCase().includes(q));
        const chosen = pool.find((c) => c.id === s.grpAddCust) || null;
        const ROLES = [['member', 'Member'], ['chair', 'Chair'], ['secretary', 'Secretary'], ['treasurer', 'Treasurer']];

        return {
          grpAddOpen: s.grpAddOpen,
          grpAddOpenModal: () => this.setState({ grpAddOpen: true, grpAddCust: null, grpAddQ: '', grpAddListOpen: false, grpAddRole: 'member' }),
          grpAddCloseModal: () => this.setState({ grpAddOpen: false }),
          grpAddQ: s.grpAddQ || '',
          grpAddQBd: chosen ? '#3DB54A' : '#DDE3EA',
          grpAddOnQ: (e) => this.setState({ grpAddQ: e.target.value, grpAddListOpen: true, grpAddCust: null }),
          grpAddOpenList: () => this.setState({ grpAddListOpen: true }),
          grpAddToggleList: () => this.setState({ grpAddListOpen: !s.grpAddListOpen }),
          grpAddListOpen: !!s.grpAddListOpen, grpAddListExp: s.grpAddListOpen ? 'true' : 'false',
          grpAddMatches: matches.slice(0, 40).map((c) => ({
            ini: c.ini, name: c.name, code: c.code, market: c.market, balance: c.bal,
            sel: s.grpAddCust === c.id ? 'true' : 'false',
            bg: s.grpAddCust === c.id ? '#F4FBF5' : 'transparent',
            pick: () => this.setState({ grpAddCust: c.id, grpAddQ: c.name, grpAddListOpen: false })
          })),
          grpAddNoMatch: matches.length === 0,
          grpAddNoMatchText: pool.length === 0
            ? 'Every active saver is already on this roster.'
            : 'No saver matches “' + (s.grpAddQ || '') + '”.',
          grpAddCountText: q ? matches.length + ' of ' + pool.length + ' savers match'
                             : 'Showing all ' + pool.length + ' savers · scroll or type to search',
          grpAddRole: s.grpAddRole || 'member',
          grpAddOnRole: (e) => this.setState({ grpAddRole: e.target.value }),
          grpRoleOptions: ROLES.map(([v, label]) => ({ v, label })),
          grpAddReady: !!chosen, grpAddNotReady: !chosen,
          grpAddSummary: chosen
            ? chosen.name + ' joins as ' + (s.grpAddRole === 'member' ? 'a member' : 'the ' + (s.grpAddRole || 'member'))
            : 'Pick the saver who is joining.',
          grpAddDo: () => {
            if (!chosen || !grpOpen) return;
            const g = grpOpen;
            this.setState({ grpAddOpen: false });
            this.act('gmadd', () => ZD.post('/api/groups/' + g.id + '/members',
              { customer_id: chosen.id, role: s.grpAddRole || 'member' }).then(() => this.reloadGroup()),
              chosen.name + ' is on the roster.');
          }
        };
      })(),

      // ---- opening the group's account. Most groups agree only a time frame, so the
      // term leads and a target is optional.
      ...(() => {
        const prod = (s.api.products || []).find((p) => p.code === 'group_savings') || null;
        const terms = prod && prod.terms ? prod.terms : [];
        const termLabel = (t) => (t.term_months ? t.label || (t.term_months + ' months') : 'At will')
          + (t.rate_pct ? ' · ' + t.rate_pct + '% flat' : ' · no interest');
        const chosenTerm = terms.find((t) => String(t.term_months) === String(s.grpAcctTerm)) || terms[0] || null;
        const target = (s.grpAcctTarget || '').replace(/\D/g, '');

        return {
          grpAcctOpen: s.grpAcctOpen,
          grpAcctOpenModal: () => this.setState({ grpAcctOpen: true, grpAcctTerm: terms[0] ? String(terms[0].term_months) : '0', grpAcctTarget: '' }),
          grpAcctCloseModal: () => this.setState({ grpAcctOpen: false }),
          grpAcctTerm: s.grpAcctTerm || '', grpAcctOnTerm: (e) => this.setState({ grpAcctTerm: e.target.value }),
          grpAcctTarget: s.grpAcctTarget || '', grpAcctOnTarget: (e) => this.setState({ grpAcctTarget: e.target.value }),
          grpTermOptions: terms.map((t) => ({ v: String(t.term_months), label: termLabel(t) })),
          grpAcctSummary: chosenTerm
            ? (chosenTerm.term_months ? 'Runs ' + (chosenTerm.label || chosenTerm.term_months + ' months') : 'Runs until they ask for it')
              + (target ? ', towards ' + ZD.money(Number(target)) : ', with no target')
            : 'Group savings.',
          grpAcctDo: () => {
            if (!grpOpen) return;
            const g = grpOpen;
            this.setState({ grpAcctOpen: false });
            this.act('gmacct', () => ZD.post('/api/accounts', {
              product: 'group_savings', group_id: g.id,
              term_months: Number(s.grpAcctTerm || 0),
              target_amount: target ? Number(target) : null
            }).then(() => this.reloadGroup()), 'Account opened for ' + g.name + '.');
          }
        };
      })(),
      // Adding a group. The code is generated by GroupService, and the group
      // starts pending until an admin verifies it, like a saver from a collector.
      ...(() => {
        const name = (s.grpFormName || '').trim();
        const ready = name.length > 1;
        const mk = (s.api.markets || []).find((m) => String(m.id) === String(s.grpFormMarket)) || null;
        return {
          grpModalOpen: s.grpModalOpen,
          grpFormName: s.grpFormName, grpFormMarket: s.grpFormMarket,
          grpFormContact: s.grpFormContact, grpFormPhone: s.grpFormPhone,
          grpMarketOptions: [{ v: '', label: 'No market yet' }]
            .concat((s.api.markets || []).map((m) => ({ v: String(m.id), label: m.name }))),
          grpOnName: (e) => this.setState({ grpFormName: e.target.value }),
          grpOnMarket: (e) => this.setState({ grpFormMarket: e.target.value }),
          grpOnContact: (e) => this.setState({ grpFormContact: e.target.value }),
          grpOnPhone: (e) => this.setState({ grpFormPhone: e.target.value }),
          grpOpenModal: () => this.setState({ grpModalOpen: true, grpFormName: '', grpFormMarket: '', grpFormContact: '', grpFormPhone: '' }),
          grpCloseModal: () => this.setState({ grpModalOpen: false }),
          grpFormReady: ready, grpFormNotReady: !ready,
          grpFormSummary: ready
            ? name + (mk ? ' · ' + mk.name : '') + ' · starts pending'
            : 'Give the group a name.',
          grpAdd: () => {
            if (!ready) return;
            this.setState({ grpModalOpen: false });
            this.act('grpnew', () => ZD.post('/api/groups', {
              name: name,
              market_id: s.grpFormMarket ? Number(s.grpFormMarket) : null,
              contact_name: (s.grpFormContact || '').trim(),
              contact_phone: (s.grpFormPhone || '').trim()
            }), name + ' added. Verify it from the 3-dot menu once the roster is in.');
          }
        };
      })(),
      grpToastOn: !!(s.toast || s.grpToast), grpToast: s.toast || s.grpToast,
      grpCloseToast: () => this.setState({ grpToast: '', toast: '' }),
      pkgHeld: ng(pkgHeldRaw), pkgSaverCount: String(activeNames.length),
      // profile package card
      hasSelPkg: !!selP, noSelPkg: !!sel && !selP, selPkg: selP || pkgEmpty,
      pkgChoices: pkList.filter((p) => p.live).map((p) => ({ label: ng(p.daily), sub: p.days + ' days', pick: () => sel && setCustPkg(sel.name, p.k) })),
      removeSelPkg: () => {
        if (!sel || !selP) return;
        this.act('rmpkg' + selP.id, () => ZD.post('/api/baskets/' + selP.id + '/cancel'), selP.name + ' removed from ' + sel.name + '.');
      },
      go, bg, fg, fw, cur, v, sh, tabs, hasTabs: sec !== 'dashboard',
      hub: hubs[sec] || [], hubIntro: intros[sec] ? { title: intros[sec][0], sub: intros[sec][1] } : { title: '', sub: '' },
      signOut: () => ZD.logout(),
      // Drawer visibility only — the structural classes stay static in the markup and the
      // 900px media block neutralises both of these, so layout never depends on state.
      ...navSubs,
      navOpen: s.navOpen, navCls: 'zd-he4e9c03 zd-adm-side' + (s.navOpen ? ' zd-adm-side-open' : ''),
      navLabel: s.navOpen ? 'Close menu' : 'Open menu',
      toggleNav: () => this.toggleNav(), closeNav: () => this.closeNav(),
      canSwitchRole: !!(s.api.me && s.api.me.is_super),
      hasApiError: !!s.apiError, apiError: s.apiError,
      greeting: (new Date().getHours() < 12 ? 'Good morning, ' : new Date().getHours() < 17 ? 'Good afternoon, ' : 'Good evening, ')
        + ((s.api.me || {}).name || 'Admin'),
      heldTotal: ng(dashTotals.held), heldAsAt: 'As at ' + ZD.date(ZD.today()),
      todayTotal: ng(dashTotals.collected_today),
      todayCount: String(lAll.filter((r) => r.date === ZD.date(ZD.today())).length),
      activeCustomers: String(s.api.custCounts.active || 0),
      customersNote: (s.api.custCounts.pending || 0) + ' waiting to be verified',
      crumb: sec === 'dashboard' ? new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : secs[sec].title + ' / ' + titles[view],
      isSuper, roleLabel: isSuper ? 'Super Admin' : 'Admin',
      roles: [['super', 'Super Admin'], ['admin', 'Admin']].map(([k, label]) => ({ label, on: s.role === k, off: s.role !== k, pick: () => this.setState({ role: k }) })),
      viewTitle: secs[sec].title,
      other: others[view] ? { title: titles[view], group: others[view][0], desc: others[view][1] } : { title: '', group: '', desc: '' },
      chartTabs: [['days', 'Days'], ['month', 'Month'], ['year', 'Year']].map(([k, label]) => ({ label, on: s.chart === k, off: s.chart !== k, pick: () => this.setState({ chart: k }) })),
      homeMk, linePath, areaPath, chartBig: ch.big, chartIn: ch.inn, chartOut: ch.out, chartLabels: ch.labels.map((t) => ({ t })), chartAria: 'Collections trend, ' + ch.big,
      saveTabs: [['all', 'All'], ['approved', 'Approved'], ['pending', 'Pending']].map(([k, label]) => ({ label, on: s.saveTab === k, off: s.saveTab !== k, pick: () => this.setState({ saveTab: k }) })),
      collectors, recent,
      remits: (s.api.remittances || []).slice(0, 4).map((r) => ({ name: r.collector, date: ZD.date(r.round_date), amt: ng(r.handed_in) })),
      alerts: [['New device sign-in', 'Collector NiceZ Brad · 2h ago'], ['New device sign-in', 'Admin account · yesterday'], ['3 failed PIN attempts', 'Agent BG-COL-0107 · yesterday']].map(([title, sub]) => ({ title, sub })),
      custTabs: ctabs.map(([k, label]) => ({ label, count: String(k === 'all' ? custs.length : custs.filter((c) => c.key === k).length), on: s.custTab === k, off: s.custTab !== k, pick: () => this.setState({ custTab: k, sel: null }) })),
      customers: shownC.map((c) => ({ ...c, rowBg: s.sel === c.i ? '#F4FBF5' : 'transparent', open: () => this.setState({ sel: c.i }),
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
          custStartEdit: () => this.setState({ custEditing: true, custError: '', custDraft: {
            email: (cd || {}).email || '', bvn: kyc.bvn || '', nin: kyc.nin || '', origin: kyc.state_of_origin || '',
            lga: kyc.lga_of_origin || '', residence: kyc.state_of_residence || '', address: kyc.home_address || '', photo: null,
          } }),
          custCancelEdit: () => this.setState({ custEditing: false, custError: '' }),
          custDraftEmail: draft.email || '', custOnEmail: (e) => this.setState({ custDraft: { ...draft, email: e.target.value } }),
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
      lTabs: [['all', 'All collectors']].concat(colNames.map((x) => [x, x])).map(([k, label]) => ({ label, on: s.lTab === k, off: s.lTab !== k, pick: () => this.setState({ lTab: k }) })),
      ledger, ledgerCount: ledger.length + ' postings', ledgerTotal: ng(ledger.reduce((a, r) => a + r.raw, 0))
    };
  }
}

export default createView(Component, (v) => (
<>
<div className="zd-h7914f75">{T(v.navOpen) ? (<><div className="zd-only-narrow zd-adm-scrim" onClick={E(v.closeNav)}></div></>) : null}
<aside className={A(v.navCls)}><div className="zd-h358cda1"><img className="zd-h2351638" src="/assets/img/logo.png" alt="Business Growers logo" />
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
<svg className="zd-adm-chev zd-only-narrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg></button>
{T(v.openPeople) ? (<><div className="zd-adm-subnav zd-only-narrow">{L(v.subsPeople).map((_t, $index) => (<Fragment key={$index}><button className={A(_t?.cls)} type="button" onClick={E(_t?.pick)} aria-current={A(_t?.cur)}>{`${S(_t?.label)}`}</button></Fragment>))}</div></>) : null}
<button type="button" onClick={E(v.go?.tx)} aria-current={A(v.cur?.tx)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.tx)}; box-shadow: ${S(v.sh?.tx)}; color: ${S(v.fg?.tx)}; font-weight: ${S(v.fw?.tx)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 3l4 4-4 4"></path>
<path d="M3 7h18M7 21l-4-4 4-4"></path>
<path d="M21 17H3"></path></svg>
{"Transactions"}
<span className="zd-he82428e">{`${S(v.pendingCount)}`}</span>
<svg className="zd-adm-chev zd-only-narrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg></button>
{T(v.openTx) ? (<><div className="zd-adm-subnav zd-only-narrow">{L(v.subsTx).map((_t, $index) => (<Fragment key={$index}><button className={A(_t?.cls)} type="button" onClick={E(_t?.pick)} aria-current={A(_t?.cur)}>{`${S(_t?.label)}`}</button></Fragment>))}</div></>) : null}
<button type="button" onClick={E(v.go?.credit)} aria-current={A(v.cur?.credit)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.credit)}; box-shadow: ${S(v.sh?.credit)}; color: ${S(v.fg?.credit)}; font-weight: ${S(v.fw?.credit)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="5"></circle>
<path d="M12 6v4M3 21v-3l4-2h5l3 2h4a2 2 0 0 1 2 2v1"></path></svg>
{"Loans"}
<span className="zd-h6b490c1">{`${S(v.loanReqCount)}`}</span>
<svg className="zd-adm-chev zd-only-narrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg></button>
{T(v.openCredit) ? (<><div className="zd-adm-subnav zd-only-narrow">{L(v.subsCredit).map((_t, $index) => (<Fragment key={$index}><button className={A(_t?.cls)} type="button" onClick={E(_t?.pick)} aria-current={A(_t?.cur)}>{`${S(_t?.label)}`}</button></Fragment>))}</div></>) : null}
<button type="button" onClick={E(v.go?.comm)} aria-current={A(v.cur?.comm)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.comm)}; box-shadow: ${S(v.sh?.comm)}; color: ${S(v.fg?.comm)}; font-weight: ${S(v.fw?.comm)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z"></path></svg>
{"Communication"}
<svg className="zd-adm-chev zd-only-narrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg></button>
{T(v.openComm) ? (<><div className="zd-adm-subnav zd-only-narrow">{L(v.subsComm).map((_t, $index) => (<Fragment key={$index}><button className={A(_t?.cls)} type="button" onClick={E(_t?.pick)} aria-current={A(_t?.cur)}>{`${S(_t?.label)}`}</button></Fragment>))}</div></>) : null}
{T(v.isSuper) ? (<><button type="button" onClick={E(v.go?.settings)} aria-current={A(v.cur?.settings)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(v.bg?.settings)}; box-shadow: ${S(v.sh?.settings)}; color: ${S(v.fg?.settings)}; font-weight: ${S(v.fw?.settings)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle>
<path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"></path></svg>
{"Settings"}
<svg className="zd-adm-chev zd-only-narrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg></button>
{T(v.openSettings) ? (<><div className="zd-adm-subnav zd-only-narrow">{L(v.subsSettings).map((_t, $index) => (<Fragment key={$index}><button className={A(_t?.cls)} type="button" onClick={E(_t?.pick)} aria-current={A(_t?.cur)}>{`${S(_t?.label)}`}</button></Fragment>))}</div></>) : null}</>) : null}</nav>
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
<button className="zd-h194ba20" type="button" aria-label="Notifications, 3 new"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B1F3A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"></path></svg>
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
{T(v.hasTabs) ? (<><div className="zd-hc909414 zd-only-wide" role="tablist" aria-label="Section">{L(v.tabs).map((_t, $index) => (<Fragment key={$index}>{T(_t?.on) ? (<><button className="zd-h11d8e4b" type="button" role="tab" aria-selected="true" onClick={E(_t?.pick)}>{`${S(_t?.label)}`}</button></>) : null}
{" "}
{T(_t?.off) ? (<><button className="zd-he96b8c7" type="button" role="tab" aria-selected="false" onClick={E(_t?.pick)}>{`${S(_t?.label)}`}</button></>) : null}</Fragment>))}</div></>) : null}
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
{T(_h?.ch?.isArea) ? (<><div className="zd-h8180b0a" onMouseMove={E(_h?.ch?.mk?.onMove)} onClick={E(_h?.ch?.mk?.onMove)} onMouseLeave={E(_h?.ch?.mk?.onLeave)}><svg className="zd-h4514f85" viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label={A(_h?.ch?.aria)}><path d="M0 20H300M0 40H300M0 60H300" stroke="#E3EAE5" strokeWidth="1" vectorEffect="non-scaling-stroke"></path>
<defs><linearGradient id="zdCardWave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3DB54A" stopOpacity="0.32"></stop>
<stop offset="1" stopColor="#3DB54A" stopOpacity="0"></stop></linearGradient></defs>
<path d={A(_h?.ch?.area)} fill="url(#zdCardWave)"></path>
<path d={A(_h?.ch?.line)} fill="none" stroke={A(_h?.ch?.c)} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"></path></svg>
{T(_h?.ch?.mk?.hasMark) ? (<><span aria-hidden="true" style={css(`position: absolute; top: 0; bottom: 0; left: ${S(_h?.ch?.mk?.mx)}; border-left: 1.5px dashed #1F8A3B; pointer-events: none`)}></span>
<span aria-hidden="true" style={css(`position: absolute; left: ${S(_h?.ch?.mk?.mx)}; top: ${S(_h?.ch?.mk?.my)}; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #FFFFFF; border: 3.5px solid #1F8A3B; box-sizing: border-box; box-shadow: 0 2px 6px rgba(14,94,63,0.35); pointer-events: none`)}></span>
<span role="status" style={css(`position: absolute; left: ${S(_h?.ch?.mk?.tipL)}; top: ${S(_h?.ch?.mk?.tipT)}; transform: translate(-50%, -100%); margin-top: -14px; background: #0B1F3A; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none; box-shadow: 0 8px 18px -8px rgba(7,23,49,0.5); z-index: 5`)}><span className="zd-he592cb0">{`${S(_h?.ch?.mk?.tipLabel)}`}</span>
{`${S(_h?.ch?.mk?.tipVal)}`}</span></>) : null}</div>
<span className="zd-he07a157"><span>{`${S(_h?.ch?.from)}`}</span>
<span>{`${S(_h?.ch?.to)}`}</span></span></>) : null}
{" "}
{T(_h?.ch?.isBars) ? (<><div role="img" aria-label={A(_h?.ch?.aria)} style={css(`display: flex; align-items: flex-end; justify-content: center; gap: ${S(_h?.ch?.gap)}; height: 92px; border-bottom: 1px solid #DDE5DF; padding: 0 4px`)}>{L(_h?.ch?.cols).map((_col, $index) => (<Fragment key={$index}><span style={css(`flex: 1 1 0; max-width: ${S(_h?.ch?.colMax)}; height: 100%; display: flex; align-items: flex-end; justify-content: center; gap: 3px`)}>{L(_col?.bars).map((_b, $index) => (<Fragment key={$index}><span style={css(`width: ${S(_h?.ch?.bw)}; height: ${S(_b?.hp)}; min-height: 3px; border-radius: 6px 6px 2px 2px; background: ${S(_b?.c)}`)}></span></Fragment>))}</span></Fragment>))}</div>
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
{T(_h?.ch?.hasPairTip) ? (<><span role="status" style={css(`position: absolute; left: ${S(_h?.ch?.pairTipL)}; top: 0; transform: translate(-50%, -100%); background: #0B1F3A; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none; z-index: 5; box-shadow: 0 8px 18px -8px rgba(7,23,49,0.5)`)}><span className="zd-he592cb0">{`${S(_h?.ch?.pairTipName)}`}</span>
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
{T(_h?.ch?.isDonut) ? (<><div className="zd-h44931ff"><span className="zd-hd5905d3"><svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label={A(_h?.ch?.aria)}><circle cx="48" cy="48" r="34" fill="none" stroke="#E3EAE5" strokeWidth="12"></circle>
{L(_h?.ch?.arcs).map((_ar, $index) => (<Fragment key={$index}><circle cx="48" cy="48" r="34" fill="none" stroke={A(_ar?.c)} strokeWidth="12" strokeDasharray={A(_ar?.dash)} strokeDashoffset={A(_ar?.off)} transform="rotate(-90 48 48)"></circle></Fragment>))}</svg>
<span className="zd-hacf1181"><span className="zd-serif zd-he08a362">{`${S(_h?.ch?.center)}`}</span>
<span className="zd-hbbede81">{`${S(_h?.ch?.centerL)}`}</span></span></span>
{" "}
<span className="zd-h216624f">{L(_h?.ch?.legend).map((_lg, $index) => (<Fragment key={$index}><span className="zd-hda092f3"><span style={css(`width: 10px; height: 10px; border-radius: 3px; background: ${S(_lg?.c)}; flex: 0 0 auto`)}></span>
<span className="zd-hd2dc0a7">{`${S(_lg?.label)}`}</span>
<span className="zd-hbd84ebc">{`${S(_lg?.v)}`}</span></span></Fragment>))}</span></div></>) : null}
{" "}
{T(_h?.ch?.isRings) ? (<><div className="zd-h6552271">{L(_h?.ch?.rings).map((_rg, $index) => (<Fragment key={$index}><span className="zd-h8b03f4f"><span className="zd-hd2fd48b"><svg width="72" height="72" viewBox="0 0 72 72" role="img" aria-label={A(_rg?.aria)}><circle cx="36" cy="36" r="28" fill="none" stroke="#E3EAE5" strokeWidth="8"></circle>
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
<span className="zd-h37b35f7">{`Collectors have posted ${S(v.todayTotal)} from ${S(v.todayCount)} payments so far today. ${S(v.pendingCount)} withdrawals and ${S(v.fpReadyCount)} food packages are waiting on you.`}</span></span>
{" "}
<span className="zd-h9e9b12d"><button className="zd-h49e9051" type="button" onClick={E(v.go?.withdrawals)}>{"Review withdrawals"}
<span className="zd-h01100c0"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg></span></button>
{" "}
<button className="zd-he45798c" type="button" onClick={E(v.go?.packages)}>{"Food packages"}</button></span></div></div>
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
<div className="zd-hc7b64f0"><span className="zd-hab9f819">{"Active customers"}</span>
{" "}
<span className="zd-h8ce5991">{`${S(v.activeCustomers)}`}</span>
{" "}
<span className="zd-h1ecf559">{`${S(v.customersNote)}`}
<button className="zd-h0847e88" type="button" onClick={E(v.go?.customers)}>{"Manage →"}</button></span></div></div>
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
<div className="zd-h8180b0a" onMouseMove={E(v.homeMk?.onMove)} onClick={E(v.homeMk?.onMove)} onMouseLeave={E(v.homeMk?.onLeave)}><svg className="zd-h34c084d" viewBox="0 0 600 210" preserveAspectRatio="none" role="img" aria-label={A(v.chartAria)}><defs><linearGradient id="zdArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3DB54A" stopOpacity="0.32"></stop>
<stop offset="1" stopColor="#3DB54A" stopOpacity="0"></stop></linearGradient></defs>
<path d="M0 52.5H600M0 105H600M0 157.5H600" stroke="#EEF1F4" strokeWidth="1" vectorEffect="non-scaling-stroke"></path>
<path d={A(v.areaPath)} fill="url(#zdArea)"></path>
<path d={A(v.linePath)} fill="none" stroke="#1F8A3B" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"></path></svg>
{T(v.homeMk?.hasMark) ? (<><span aria-hidden="true" style={css(`position: absolute; top: 0; bottom: 0; left: ${S(v.homeMk?.mx)}; border-left: 1.5px dashed #1F8A3B; pointer-events: none`)}></span>
<span aria-hidden="true" style={css(`position: absolute; left: ${S(v.homeMk?.mx)}; top: ${S(v.homeMk?.my)}; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #FFFFFF; border: 3.5px solid #1F8A3B; box-sizing: border-box; box-shadow: 0 2px 6px rgba(14,94,63,0.35); pointer-events: none`)}></span>
<span role="status" style={css(`position: absolute; left: ${S(v.homeMk?.tipL)}; top: ${S(v.homeMk?.tipT)}; transform: translate(-50%, -100%); margin-top: -14px; background: #0B1F3A; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none; box-shadow: 0 8px 18px -8px rgba(7,23,49,0.5); z-index: 5`)}><span className="zd-he592cb0">{`${S(v.homeMk?.tipLabel)}`}</span>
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
<div className="zd-hca21df3"><div className="zd-h8180b0a" onMouseMove={E(v.pgCust?.mk?.onMove)} onClick={E(v.pgCust?.mk?.onMove)} onMouseLeave={E(v.pgCust?.mk?.onLeave)}><svg className="zd-h02a553c" viewBox="0 0 600 150" preserveAspectRatio="none" role="img" aria-label={A(v.pgCust?.aria)}><defs><linearGradient id="zdCustWave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3DB54A" stopOpacity="0.35"></stop>
<stop offset="1" stopColor="#3DB54A" stopOpacity="0"></stop></linearGradient></defs>
<path d="M0 37.5H600M0 75H600M0 112.5H600" stroke="#E1EAE3" strokeWidth="1" vectorEffect="non-scaling-stroke"></path>
<path d={A(v.pgCust?.area)} fill="url(#zdCustWave)"></path>
<path d={A(v.pgCust?.line)} fill="none" stroke="#1F8A3B" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"></path></svg>
{T(v.pgCust?.mk?.hasMark) ? (<><span aria-hidden="true" style={css(`position: absolute; top: 0; bottom: 0; left: ${S(v.pgCust?.mk?.mx)}; border-left: 1.5px dashed #1F8A3B; pointer-events: none`)}></span>
<span aria-hidden="true" style={css(`position: absolute; left: ${S(v.pgCust?.mk?.mx)}; top: ${S(v.pgCust?.mk?.my)}; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #FFFFFF; border: 3.5px solid #1F8A3B; box-sizing: border-box; box-shadow: 0 2px 6px rgba(14,94,63,0.35); pointer-events: none`)}></span>
<span role="status" style={css(`position: absolute; left: ${S(v.pgCust?.mk?.tipL)}; top: ${S(v.pgCust?.mk?.tipT)}; transform: translate(-50%, -100%); margin-top: -14px; background: #0B1F3A; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none; box-shadow: 0 8px 18px -8px rgba(7,23,49,0.5); z-index: 5`)}><span className="zd-he592cb0">{`${S(v.pgCust?.mk?.tipLabel)}`}</span>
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
<th className="zd-th-right">{"BALANCE"}</th>
<th className="zd-th">{"STATUS"}</th>
<th className="zd-hed70e47"><span className="zd-sr-only">{"Open"}</span></th></tr></thead>
<tbody>{L(v.customers).map((_c, $index) => (<Fragment key={$index}><tr style={css(`background: ${S(_c?.rowBg)}`)}><td data-l="CUSTOMER" className="zd-td"><button type="button" onClick={E(_c?.open)} style={{"border":"0","background":"transparent","cursor":"pointer","font":"inherit","textAlign":"left","padding":"0"}}><span className="zd-row-c-10"><span className="zd-h655aac2">{`${S(_c?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_c?.name)}`}</span>
<span className="zd-label-sm">{`${S(_c?.id)} · ${S(_c?.phone)}`}</span></span></span></button></td>
<td data-l="MARKET" className="zd-h3821e53">{`${S(_c?.market)}`}</td>
<td data-l="COLLECTOR" className="zd-h3821e53">{`${S(_c?.col)}`}</td>
<td className="zd-td" data-l="HOLDS"><span className="zd-col"><span className="zd-fw-600">{`${S(_c?.plan)}`}</span>
<span className="zd-label-sm">{`${S(_c?.products)}`}</span></span></td>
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
<div className="zd-h3716bb1"><span className="zd-hea370ac">{"Accounts"}</span>
<span className="zd-h1c7b083">{`${S(v.sel?.accounts)}`}</span></div></div>
<div className="zd-h60496a0"><div className="zd-h591f4eb"><span className="zd-fw-600">{`${S(v.sel?.plan)}`}</span>
<span className="zd-ink-muted">{`Last paid ${S(v.sel?.lastPaid)}`}</span></div>
<span className="zd-label-sm">{`${S(v.sel?.products)}`}</span></div>
{T(v.hasSelPkg) ? (<><div className="zd-hbaaa1d9"><div className="zd-heff71d6"><span className="zd-col"><span className="zd-h50c6bbb">{"Food package"}</span>
<span className="zd-he4c3d41">{`${S(v.selPkg?.name)}`}</span></span>
<span style={css(`font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 999px; background: ${S(v.selPkg?.stBg)}; color: ${S(v.selPkg?.stFg)}`)}>{`${S(v.selPkg?.statusLabel)}`}</span></div>
<div className="zd-h591f4eb"><span className="zd-fw-600">{`${S(v.selPkg?.paid)} of ${S(v.selPkg?.days)} days`}</span>
<span className="zd-hb7262cf">{`${S(v.selPkg?.saved)} of ${S(v.selPkg?.total)}`}</span></div>
<div className="zd-hbc48aaa"><div style={css(`width: ${S(v.selPkg?.pct)}; height: 100%; background: #0E5E3F; border-radius: 999px`)}></div></div>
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
<span className="zd-fw-600">{`${S(v.sel?.products)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Status"}</span>
<span className="zd-fw-600">{`${S(v.sel?.status)}`}</span></div>
<div className="zd-h38d71a4"><span className="zd-ink-muted">{"Joined"}</span>
<span className="zd-fw-600">{`${S(v.sel?.joined)}`}</span></div>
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
<div className="zd-hcf1604d"><div className="zd-h44b5530"><span className="zd-label-sm">{"Waiting"}</span>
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
<th className="zd-th">{"ACCOUNT"}</th>
<th className="zd-th">{"TYPE"}</th>
<th className="zd-th-right">{"BALANCE"}</th>
<th className="zd-th-right">{"INTEREST"}</th>
<th className="zd-th-right">{"PAYS OUT"}</th>
<th className="zd-th">{"PAYABLE FROM"}</th>
<th className="zd-hb720127">{"NOTICE"}</th>
<th className="zd-th">{"STATUS"}</th>
<th className="zd-h42cc44c"><span className="zd-sr-only">{"Actions"}</span></th></tr></thead>
<tbody>{L(v.wList).map((_w, $index) => (<Fragment key={$index}><tr><td data-l="CUSTOMER" className="zd-td"><span className="zd-row-c-10"><span className="zd-h655aac2">{`${S(_w?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_w?.name)}`}</span>
<span className="zd-label-sm">{`${S(_w?.market)}`}</span></span></span></td>
<td className="zd-td" data-l="ACCOUNT"><span className="zd-col"><span className="zd-mono-sm">{`${S(_w?.account)}`}</span>
<span className="zd-label-sm">{`${S(_w?.product)} · ${S(_w?.term)}`}</span></span></td>
<td className="zd-td" data-l="TYPE"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; white-space: nowrap; background: ${S(_w?.tBg)}; color: ${S(_w?.tFg)}`)}>{`${S(_w?.type)}`}</span></td>
<td className="zd-h9a2819d" data-l="BALANCE">{`${S(_w?.amt)}`}</td>
<td className="zd-h9a2819d" data-l="INTEREST">{T(_w?.hasInterest) ? (<><span className="zd-acct-int">{`+ ${S(_w?.interest)}`}</span></>) : null}
{T(_w?.noInterest) ? (<><span className="zd-label-sm">{"None"}</span></>) : null}</td>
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
<div className="zd-hca21df3"><div className="zd-h8180b0a" onMouseMove={E(v.pgLedger?.mk?.onMove)} onClick={E(v.pgLedger?.mk?.onMove)} onMouseLeave={E(v.pgLedger?.mk?.onLeave)}><svg className="zd-h02a553c" viewBox="0 0 600 150" preserveAspectRatio="none" role="img" aria-label={A(v.pgLedger?.aria)}><defs><linearGradient id="zdLedgerWave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3DB54A" stopOpacity="0.35"></stop>
<stop offset="1" stopColor="#3DB54A" stopOpacity="0"></stop></linearGradient></defs>
<path d="M0 37.5H600M0 75H600M0 112.5H600" stroke="#E1EAE3" strokeWidth="1" vectorEffect="non-scaling-stroke"></path>
<path d={A(v.pgLedger?.area)} fill="url(#zdLedgerWave)"></path>
<path d={A(v.pgLedger?.line)} fill="none" stroke="#1F8A3B" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"></path></svg>
{T(v.pgLedger?.mk?.hasMark) ? (<><span aria-hidden="true" style={css(`position: absolute; top: 0; bottom: 0; left: ${S(v.pgLedger?.mk?.mx)}; border-left: 1.5px dashed #1F8A3B; pointer-events: none`)}></span>
<span aria-hidden="true" style={css(`position: absolute; left: ${S(v.pgLedger?.mk?.mx)}; top: ${S(v.pgLedger?.mk?.my)}; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #FFFFFF; border: 3.5px solid #1F8A3B; box-sizing: border-box; box-shadow: 0 2px 6px rgba(14,94,63,0.35); pointer-events: none`)}></span>
<span role="status" style={css(`position: absolute; left: ${S(v.pgLedger?.mk?.tipL)}; top: ${S(v.pgLedger?.mk?.tipT)}; transform: translate(-50%, -100%); margin-top: -14px; background: #0B1F3A; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none; box-shadow: 0 8px 18px -8px rgba(7,23,49,0.5); z-index: 5`)}><span className="zd-he592cb0">{`${S(v.pgLedger?.mk?.tipLabel)}`}</span>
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
<span className="zd-h2e46ab8"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4 2v-8z"></path></svg></span>
<select className="zd-h08a3314" value={V(v.lgCol)} onChange={E(v.lgPickCol)}>{L(v.lgCols).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
{" "}
<span className="zd-h051f95e"><label className="zd-h0c1bd22">{"From"}
<input className="zd-h23e40ee" type="date" defaultValue="2026-10-01" /></label>
<label className="zd-h0c1bd22">{"To"}
<input className="zd-h23e40ee" type="date" defaultValue="2026-10-29" /></label></span></div>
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
{T(_r?.canFlag) ? (<><button className="zd-h5881cf3" type="button" role="menuitem" onClick={E(_r?.flag)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 21V4h11l-2 4 2 4H5"></path></svg>
{"Flag for review"}</button></>) : null}
{" "}
{T(_r?.canPend) ? (<><button className="zd-ha5d336c" type="button" role="menuitem" onClick={E(_r?.pend)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="M12 7v5l3 2"></path></svg>
{"Set back to pending"}</button></>) : null}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_r?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table>
<div className="zd-h17deab1"><span className="zd-ink-muted">{`${S(v.lgCount)}`}</span>
<span className="zd-fw-700">{`Total ${S(v.lgTotal)}`}</span></div></div>
{T(v.pcIsOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="pcTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="pcTitle" className="zd-serif zd-h7180e3c">{"Post a collection"}</span>
<span className="zd-he85b53a">{"Record money a collector took from a saver. It goes to the ledger for approval."}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.pcClose)} aria-label="Close">{"×"}</button></div>
<div className="zd-h0183573"><div className="zd-col-6"><label className="zd-h3f82932" htmlFor="pcSaver">{"Saver"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle>
<path d="m20 20-3.5-3.5"></path></svg></span>
{" "}
<input id="pcSaver" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.pcListExp)} aria-controls="pcSaverList" autoComplete="off" value={V(v.pcQ)} onChange={E(v.pcOnQ)} onFocus={E(v.pcOpenList)} placeholder="Search by name, ID or market" style={css(`font: inherit; font-size: 14.5px; padding: 10px 12px; border-radius: 12px; border: 1px solid #DDE3EA; background: #FFFFFF; color: #0B1F3A; min-height: 44px; box-sizing: border-box; width: 100%; padding-left: 38px; padding-right: 44px; border: 1.5px solid ${S(v.pcQBd)}`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.pcToggleList)} aria-label="Show all savers"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.pcChevron)}></path></svg></button></div>
{T(v.pcListOpen) ? (<><div className="zd-h85e1f28" id="pcSaverList" role="listbox" aria-label="Savers"><div className="zd-h5ad0fc4">{L(v.pcMatches).map((_m, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_m?.sel)} onClick={E(_m?.pick)} style={css(`border: 0; background: ${S(_m?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; gap: 10px; padding: 8px 10px; min-height: 50px; border-radius: 12px; color: #0B1F3A`)}><span className="zd-h1864cb9">{`${S(_m?.ini)}`}</span>
<span className="zd-h00b13b9"><span className="zd-h48f8520">{`${S(_m?.name)}`}</span>
<span className="zd-label-sm">{`${S(_m?.id)} · ${S(_m?.market)}`}</span></span>
<span className="zd-h9015e24">{`${S(_m?.daily)}/day`}</span></button></Fragment>))}
{" "}
{T(v.pcNoMatch) ? (<><span className="zd-hd254da6">{`No saver matches “${S(v.pcQ)}”.`}</span></>) : null}</div></div></>) : null}</div>
{T(v.pcEmpty) ? (<><div className="zd-h6a6f5e5"><span className="zd-h0e8144e"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"></circle>
<path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6"></path></svg></span>
<span className="zd-h2031001">{"Pick a saver to start"}</span>
<span className="zd-h67a238c">{"Type a name, customer ID or market above. The accounts they hold and their balances will show here."}</span></div></>) : null}
{" "}
{T(v.pcHas) ? (<><div className="zd-h4fdf40a"><div className="zd-hcf323d7">{L(v.pcFacts).map((_f, $index) => (<Fragment key={$index}><span className="zd-col"><span className="zd-h2031001">{`${S(_f?.v)}`}</span>
<span className="zd-label-sm">{`${S(_f?.l)}`}</span></span></Fragment>))}</div>
{T(v.pcHasPkg) ? (<><div className="zd-col-6"><span className="zd-h3f82932">{"Which account?"}</span>
<div className="zd-h87afb81" role="group" aria-label="Which account">{L(v.pcTargets).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 13.5px; font-weight: 600; padding: 9px 10px; min-height: 40px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div>
<span className="zd-label-sm">{"A saver may hold more than one account, so pick which this payment goes into."}</span></div></>) : null}
<div className="zd-h77a1770"><label className="zd-hd25955b">{"Amount (₦)"}
<input className="zd-h1b49fda" type="number" min="0" value={V(v.pcAmount)} onChange={E(v.pcOnAmount)} /></label></div>
<div className="zd-col-6"><span className="zd-h3f82932">{"Quick amounts"}</span>
<div className="zd-h87afb81" role="group" aria-label="Quick amounts">{L(v.pcChips).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 13.5px; font-weight: 600; padding: 9px 10px; min-height: 40px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div>
<span className="zd-label-sm">{"There is no agreed amount — type any figure above, or pick one."}</span></div>
<div className="zd-col-6"><span className="zd-h3f82932">{"How was it paid?"}</span>
<div className="zd-h87afb81" role="group" aria-label="Payment method">{L(v.pcMethods).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 13.5px; font-weight: 600; padding: 9px 10px; min-height: 40px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div></div>
<div className="zd-h77a1770"><label className="zd-hd25955b">{"Collector"}
<select className="zd-hb4ff84c" value={V(v.pcCol)} onChange={E(v.pcOnCol)}>{L(v.pcCols).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.v)}`}</option></Fragment>))}</select></label>
{" "}
<label className="zd-hd25955b">{"Date"}
<input className="zd-hb4ff84c" type="date" defaultValue="2026-10-29" /></label></div>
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
<div className="zd-hb6a1447"><button className="zd-h9bf1a13" type="button" onClick={E(v.go?.ledger)}>{"Open ledger"}</button>
{T(v.staffSel?.isCol) ? (<><button className="zd-h5545f2c" type="button" onClick={E(v.staffSendCode)}>{`${S(v.staffSendCodeLabel)}`}</button></>) : null}</div>
<div className="zd-hab98f62"><button className="zd-h6ef0c1a" type="button" onClick={E(v.staffEdit)}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"></path></svg>
{"Edit"}</button>
{" "}
<button className="zd-hd346f52" type="button" onClick={E(v.staffSel?.suspendFn)}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.staffSel?.suspendIcon)}></path></svg>
{`${S(v.staffSel?.suspendLabel)}`}</button>
{" "}
<button className="zd-h42fb1ee" type="button" onClick={E(v.staffAskDel)}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"></path></svg>
{"Delete"}</button></div>
{T(v.codeSentOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="otpTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="10" rx="2"></rect>
<path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="otpTitle" className="zd-serif zd-h7180e3c">{"One-time code"}</span>
<span className="zd-he85b53a">{`For ${S(v.codeSentName)}`}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.closeCodeSent)} aria-label="Close">{"×"}</button></div>
<div className="zd-h0183573"><div className="zd-otp-box"><div className="zd-otp-label">{"One-time code"}</div>
<div className="zd-otp-code">{`${S(v.codeSentOtp)}`}</div>
{T(v.codeSentActive) ? (<><div className="zd-otp-countdown">{`Expires in ${S(v.codeSentCountdown)}`}</div></>) : null}
{" "}
{T(v.codeSentExpired) ? (<><div className="zd-otp-countdown-expired">{"This code has expired — send a new one."}</div></>) : null}</div>
<p className="zd-otp-note">{`Give this code to ${S(v.codeSentName)} by phone, after confirming by voice that it's really them. They'll also get an email with their new PIN and a link to confirm it — the PIN only goes live once they enter both together.`}</p>
{T(v.codeResendStatusShow) ? (<><div className={A(v.codeResendStatusClass)}>{`${S(v.codeResendStatus)}`}</div></>) : null}</div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6"></span>
{" "}
<span className="zd-h2be0d8f">{T(v.codeSentActive) ? (<><button className="zd-h9988270" type="button" onClick={E(v.codeResend)} disabled={B(v.codeResendDisabled)}>{`${S(v.codeResendLabel)}`}</button></>) : null}
<button className="zd-h250eedc" type="button" onClick={E(v.closeCodeSent)}>{"Done"}</button></span></div></div></div></>) : null}
{" "}
{T(v.codeSentToastOpen) ? (<><div className="zd-corner-toast" role="status"><span className="zd-corner-toast-icon" style={css(`background: ${S(v.codeToastIconBg)}; color: ${S(v.codeToastIconFg)}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg></span>
{" "}
<span className="zd-corner-toast-body"><span className="zd-corner-toast-title">{`${S(v.codeToastTitle)}`}</span>
<span className="zd-corner-toast-sub">{`${S(v.codeToastSub)}`}</span></span>
{" "}
<button className="zd-corner-toast-close" type="button" onClick={E(v.closeCodeToast)} aria-label="Dismiss">{"×"}</button></div></>) : null}
{" "}
{T(v.staffConfirming) ? (<><div className="zd-he1c2a79" role="alertdialog" aria-label="Confirm delete"><span className="zd-h195ef1b">{`Delete ${S(v.staffSel?.name)}? This permanently removes their account and sign-in — it cannot be undone, and the phone/email becomes free to use again. If you just need them locked out, suspend the account instead.`}</span>
<span className="zd-hebb743c"><button className="zd-h804f697" type="button" onClick={E(v.staffCancelDel)}>{"Cancel"}</button>
<button className="zd-hbb4fefb" type="button" onClick={E(v.staffDoDel)}>{"Delete"}</button></span></div></>) : null}</div></>) : null}
{" "}
{T(v.staffEditing) ? (<><div className="zd-hbb54950"><span className="zd-h2031001">{"Edit staff details"}</span>
{" "}
<label className="zd-h02562a7">{"Full name"}
<input className="zd-hb4ff84c" type="text" value={V(v.staffDraft?.name)} onChange={E(v.staffOnName)} /></label>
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
<button className="zd-h7142ded" type="button" onClick={E(v.staffSaveEdit)}>{"Save changes"}</button></div></div></>) : null}</div></aside></>) : null}</div></div></>) : null}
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
<div className="zd-h77a1770">{L(v.obTypes).map((_ty, $index) => (<Fragment key={$index}><button type="button" onClick={E(_ty?.pick)} aria-pressed={A(_ty?.pressed)} style={css(`cursor: pointer; font: inherit; text-align: left; border: 2px solid ${S(_ty?.bd)}; background: ${S(_ty?.bg)}; border-radius: 18px; padding: 20px; display: flex; flex-direction: column; gap: 6px; min-height: 120px; color: #0B1F3A`)}><span className="zd-h2b24b94">{`${S(_ty?.label)}`}</span>
<span className="zd-hc9dd5a5">{`${S(_ty?.sub)}`}</span></button></Fragment>))}</div>
<div className="zd-h98a9393"><button className="zd-h4789948" type="button" onClick={E(v.obNext)}>{"Continue →"}</button></div></div></>) : null}
{" "}
{T(v.ob2) ? (<><div className="zd-h9926c03"><span className="zd-hc7be1bb">{`${S(v.obTypeLabel)} details`}</span>
<div className="zd-hd923648"><label className="zd-hd25955b">{"Full name"}
<input className="zd-h064139a" type="text" placeholder="e.g. Ngozi Eze" value={V(v.obName)} onChange={E(v.obOnName)} /></label>
{" "}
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
<option value="admin">{"Admin"}</option></select></label>
{" "}
<label className="zd-hd25955b">{"Email"}
<input className="zd-h064139a" type="email" placeholder="name@businessgrowers.ng" value={V(v.obEmail)} onChange={E(v.obOnEmail)} /></label>
{" "}
{T(v.obIsAdmin) ? (<><label className="zd-hd25955b">{"Password"}
<input className="zd-h064139a" type="password" placeholder="At least 8 characters" value={V(v.obPassword)} onChange={E(v.obOnPassword)} /></label></>) : null}
{" "}
<label className="zd-hd25955b">{"NIN"}
<input className="zd-h064139a" type="text" inputMode="numeric" maxLength="11" placeholder="11-digit National Identification Number" value={V(v.obNin)} onChange={E(v.obOnNin)} /></label></>) : null}</div>
{T(v.obStaff) ? (<><fieldset className="zd-hdfec044"><legend className="zd-hae838f6">{"KYC"}</legend>
<div className="zd-hd923648"><div style={css(`display: flex; flex-direction: column; gap: 6px; position: relative; z-index: ${S(v.obOrZ)}`)}><label className="zd-h3f82932" htmlFor="obStOrigin">{"State of origin"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<input id="obStOrigin" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.obOrExp)} aria-controls="obStOriginList" autoComplete="off" value={V(v.obOrQ)} onChange={E(v.obOrOnQ)} onFocus={E(v.obOrOpenList)} placeholder="Choose or type a state" style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.obOrBd)}; background: #FFFFFF; color: #0B1F3A; min-height: 44px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.obOrToggle)} aria-label="Show all states"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.obOrChevron)}></path></svg></button></div>
{T(v.obOrOpen) ? (<><div className="zd-hce5ab98" id="obStOriginList" role="listbox" aria-label="States"><div className="zd-h382aec3">{L(v.obOrMatches).map((_o, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_o?.sel)} onClick={E(_o?.pick)} style={css(`border: 0; background: ${S(_o?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 40px; border-radius: 10px; font-size: 14px; font-weight: ${S(_o?.fw)}; color: #0B1F3A`)}>{`${S(_o?.name)}`}</button></Fragment>))}
{" "}
{T(v.obOrNone) ? (<><span className="zd-hd254da6">{`No state matches “${S(v.obOrQ)}”.`}</span></>) : null}</div></div></>) : null}</div>
<div style={css(`display: flex; flex-direction: column; gap: 6px; position: relative; z-index: ${S(v.obLgZ)}`)}><label className="zd-h3f82932" htmlFor="obLgOrigin">{"Local government of origin"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<input id="obLgOrigin" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.obLgExp)} aria-controls="obLgOriginList" autoComplete="off" disabled={B(v.obLgDisabled)} value={V(v.obLgQ)} onChange={E(v.obLgOnQ)} onFocus={E(v.obLgOpenList)} placeholder={A(v.obLgPlaceholder)} style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.obLgBd)}; background: #FFFFFF; color: #0B1F3A; min-height: 44px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.obLgToggle)} aria-label="Show all local governments"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.obLgChevron)}></path></svg></button></div>
{T(v.obLgOpen) ? (<><div className="zd-hce5ab98" id="obLgOriginList" role="listbox" aria-label="Local governments"><div className="zd-h382aec3">{L(v.obLgMatches).map((_o, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_o?.sel)} onClick={E(_o?.pick)} style={css(`border: 0; background: ${S(_o?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 40px; border-radius: 10px; font-size: 14px; font-weight: ${S(_o?.fw)}; color: #0B1F3A`)}>{`${S(_o?.name)}`}</button></Fragment>))}
{" "}
{T(v.obLgNone) ? (<><span className="zd-hd254da6">{`No local government matches “${S(v.obLgQ)}”.`}</span></>) : null}</div></div></>) : null}</div>
<div style={css(`display: flex; flex-direction: column; gap: 6px; position: relative; z-index: ${S(v.obRsZ)}`)}><label className="zd-h3f82932" htmlFor="obStRes">{"Current state of residence"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<input id="obStRes" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.obRsExp)} aria-controls="obStResList" autoComplete="off" value={V(v.obRsQ)} onChange={E(v.obRsOnQ)} onFocus={E(v.obRsOpenList)} placeholder="Choose or type a state" style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.obRsBd)}; background: #FFFFFF; color: #0B1F3A; min-height: 44px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.obRsToggle)} aria-label="Show all states"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.obRsChevron)}></path></svg></button></div>
{T(v.obRsOpen) ? (<><div className="zd-hce5ab98" id="obStResList" role="listbox" aria-label="States"><div className="zd-h382aec3">{L(v.obRsMatches).map((_o, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_o?.sel)} onClick={E(_o?.pick)} style={css(`border: 0; background: ${S(_o?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 40px; border-radius: 10px; font-size: 14px; font-weight: ${S(_o?.fw)}; color: #0B1F3A`)}>{`${S(_o?.name)}`}</button></Fragment>))}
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
{T(v.obCust) ? (<><fieldset className="zd-hef648bb"><legend className="zd-h79e0806">{"Open an account "}
<span className="zd-hc29afbe">{"· optional"}</span></legend>
{" "}
<span className="zd-h7b9e863">{"There is no daily amount to agree — a saver puts in what they like, when they like. Pick a product now, or open one later from Users › Accounts."}</span>
<div className="zd-hcde52ea">{L(v.obPkgs).map((_op, $index) => (<Fragment key={$index}><button type="button" onClick={E(_op?.pick)} aria-pressed={A(_op?.pressed)} style={css(`cursor: pointer; font: inherit; text-align: left; border: 2px solid ${S(_op?.bd)}; background: ${S(_op?.bg)}; border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 4px; min-height: 96px; color: #0B1F3A`)}><span className="zd-he4c3d41">{`${S(_op?.label)}`}</span>
<span className="zd-had010fb">{`${S(_op?.sub)}`}</span>
<span className="zd-h5cfe151">{`${S(_op?.total)}`}</span></button></Fragment>))}</div>
{T(v.obNeedsTerm) ? (<><div className="zd-ob-term"><span className="zd-label-bold">{"How long?"}</span>
<div className="zd-h87afb81" role="group" aria-label="Choose the term">{L(v.obTerms).map((_t, $index) => (<Fragment key={$index}><button type="button" onClick={E(_t?.pick)} aria-pressed={A(_t?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 13.5px; font-weight: 600; padding: 9px 10px; min-height: 40px; border-radius: 9px; background: ${S(_t?.bg)}; color: ${S(_t?.fg)}`)}>{`${S(_t?.label)}`}</button></Fragment>))}</div>
<span className="zd-label-sm">{"The rate is fixed on the day the account opens and never changes after that."}</span></div></>) : null}
{" "}
{T(v.obNeedsBasket) ? (<><div className="zd-ob-term"><span className="zd-label-bold">{"Which package?"}</span>
<div className="zd-h87afb81" role="group" aria-label="Choose the package">{L(v.obBasketOptions).map((_p, $index) => (<Fragment key={$index}><button type="button" onClick={E(_p?.pick)} aria-pressed={A(_p?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 13.5px; font-weight: 600; padding: 9px 10px; min-height: 40px; border-radius: 9px; background: ${S(_p?.bg)}; color: ${S(_p?.fg)}`)}>{`${S(_p?.label)}`}</button></Fragment>))}</div></div></>) : null}
{" "}
{T(v.obHasPkg) ? (<><div className="zd-h4ac0857"><span className="zd-label-bold">{`${S(v.obPkgName)} includes ${S(v.obPkgCount)} items`}</span>
<ul className="zd-hfb1529f">{L(v.obPkgItems).map((_it, $index) => (<Fragment key={$index}><li>{`${S(_it?.t)}`}</li></Fragment>))}</ul></div></>) : null}</fieldset></>) : null}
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
{T(v.v?.savings) ? (<><div className="zd-h7722cf2"><div className="zd-he799f88"><span className="zd-hf27de16">{"Users"}</span>
<h1 className="zd-hc2d679a">{"Accounts"}</h1>
<span className="zd-ha5e900e">{"Every account a saver or a group holds. A person can hold several at once, and each runs on its own product’s terms."}</span></div>
<div className="zd-h6c8f9e4"><div className="zd-h3717111"><span className="zd-hab9f819">{"Held across all products"}</span>
<span className="zd-h8ce5991">{`${S(v.acctHeld)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"Open accounts"}</span>
<span className="zd-h8ce5991">{`${S(v.acctCount)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"Maturing in 30 days"}</span>
<span className="zd-h5a690ca">{`${S(v.acctMaturing)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"Interest to credit"}</span>
<span className="zd-h8ce5991">{`${S(v.acctInterest)}`}</span></div></div>
<label className="zd-only-narrow zd-adm-filter"><span className="zd-sr-only">{"Filter accounts by product"}</span>
{" "}
<select className="zd-adm-filtersel" value={V(v.acctProdValue)} onChange={E(v.acctProdPick)}>{L(v.acctOptions).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select>
{" "}
<svg className="zd-adm-filtercaret" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></label>
<div className="zd-h9e9b12d zd-only-wide">{L(v.acctChips).map((_t, $index) => (<Fragment key={$index}>{T(_t?.on) ? (<><button className="zd-hb9933db" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-h96884bd">{`${S(_t?.count)}`}</span></button></>) : null}
{" "}
{T(_t?.off) ? (<><button className="zd-he83770c" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-hafa527d">{`${S(_t?.count)}`}</span></button></>) : null}</Fragment>))}</div>
<div className="zd-h1cb0073"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"ACCOUNT NO"}</th>
<th className="zd-th">{"HOLDER"}</th>
<th className="zd-th">{"PRODUCT"}</th>
<th className="zd-th">{"TERM & RATE"}</th>
<th className="zd-th-right">{"BALANCE"}</th>
<th className="zd-th-right">{"PAYS OUT"}</th>
<th className="zd-th">{"MATURES"}</th>
<th className="zd-th">{"STATUS"}</th>
<th className="zd-h42cc44c"><span className="zd-sr-only">{"Actions"}</span></th></tr></thead>
<tbody>{L(v.acctList).map((_r, $index) => (<Fragment key={$index}><tr><td className="zd-td" data-l="ACCOUNT NO"><span className="zd-mono-sm">{`${S(_r?.no)}`}</span></td>
<td className="zd-td" data-l="HOLDER"><span className="zd-row-c-10"><span className="zd-h655aac2">{`${S(_r?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_r?.name)}`}</span>
<span className="zd-label-sm">{`${S(_r?.market)}`}</span></span></span></td>
<td className="zd-td" data-l="PRODUCT"><span className="zd-col"><span className="zd-fw-600">{`${S(_r?.product)}`}</span>
<span className="zd-label-sm">{`Last paid ${S(_r?.lastPaid)}`}</span></span></td>
<td className="zd-td" data-l={"TERM & RATE"}><span className="zd-col"><span className="zd-fw-600">{`${S(_r?.term)}`}</span>
{T(_r?.hasRate) ? (<><span className="zd-acct-rate">{`${S(_r?.rate)}`}</span></>) : null}
{T(_r?.noRate) ? (<><span className="zd-label-sm">{"No interest"}</span></>) : null}</span></td>
<td data-fig="" className="zd-h9a2819d" data-l="BALANCE">{`${S(_r?.bal)}`}</td>
<td className="zd-h9a2819d" data-l="PAYS OUT"><span className="zd-col-6"><span className="zd-fw-600">{`${S(_r?.payout)}`}</span>
{T(_r?.hasInterest) ? (<><span className="zd-acct-int">{`incl. ${S(_r?.interest)} interest`}</span></>) : null}</span></td>
<td className="zd-td" data-l="MATURES"><span className="zd-col-6"><span className="zd-h95ed3ee">{`${S(_r?.matures)}`}</span>
{T(_r?.hasTarget) ? (<><span className="zd-hb953d5f"><span style={css(`display: block; width: ${S(_r?.pct)}; height: 100%; border-radius: 999px; background: #3DB54A`)}></span></span></>) : null}</span></td>
<td className="zd-td" data-l="STATUS"><span className="zd-pill" style={css(`background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}`)}>{`${S(_r?.st)}`}</span></td>
<td className="zd-hfffd6c0"><button type="button" onClick={E(_r?.toggle)} aria-haspopup="menu" aria-expanded={A(_r?.expanded)} aria-label={A(_r?.menuLabel)} className="zd-adm-rowmenu" style={css(`border-color: ${S(_r?.dotBd)}; background: ${S(_r?.dotBg)}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"></circle>
<circle cx="12" cy="12" r="1.8"></circle>
<circle cx="12" cy="19" r="1.8"></circle></svg></button>
{" "}
{T(_r?.menuOpen) ? (<><div className="zd-h34eab25" role="menu">{L(_r?.acts).map((_ac, $index) => (<Fragment key={$index}><button type="button" role="menuitem" onClick={E(_ac?.fn)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; color: ${S(_ac?.fg)}; padding: 10px 12px; min-height: 40px; border-radius: 10px; display: flex; align-items: center; gap: 10px; text-align: left; white-space: nowrap`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(_ac?.icon)}></path></svg>
{`${S(_ac?.label)}`}</button></Fragment>))}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_r?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table></div>
{T(v.hasMaturing) ? (<><div className="zd-acct-mat"><h3 className="zd-acct-mat-h">{"Maturing in the next 30 days"}</h3>
<span className="zd-label-sm">{"Each pays out the full balance plus its flat interest. Nothing is deducted."}</span>
<div className="zd-acct-mat-list">{L(v.maturingSoon).map((_m, $index) => (<Fragment key={$index}><div className="zd-acct-mat-row"><span className="zd-col"><span className="zd-fw-600">{`${S(_m?.name)}`}</span>
<span className="zd-label-sm">{`${S(_m?.no)} · ${S(_m?.product)} · ${S(_m?.term)}`}</span></span>
<span className="zd-col-6 zd-ta-right"><span className="zd-fw-600">{`${S(_m?.bal)}`}</span>
<span className="zd-acct-int">{`+ ${S(_m?.interest)} on ${S(_m?.when)}`}</span></span></div></Fragment>))}</div></div></>) : null}</div></>) : null}
{" "}
{" "}
{T(v.v?.groups) ? (<><div className="zd-h7722cf2">{T(v.grpNone) ? (<><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Users"}</span>
<h1 className="zd-hc2d679a">{"Groups"}</h1>
<span className="zd-ha5e900e">{"A group saves together as one corporate account. The roster is for the record — at maturity the co-op pays the group once."}</span></div>
<button className="zd-h15b51cb" type="button" onClick={E(v.grpOpenModal)}>{"+ Add group"}</button></div>
{T(v.grpToastOn) ? (<><div className="zd-h3771ab3" role="status"><span className="zd-hd2dc0a7">{`${S(v.grpToast)}`}</span>
<button className="zd-h2d45222" type="button" onClick={E(v.grpCloseToast)} aria-label="Dismiss">{"×"}</button></div></>) : null}
<div className="zd-h1cb0073"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"GROUP CODE"}</th>
<th className="zd-th">{"NAME"}</th>
<th className="zd-th">{"MARKET"}</th>
<th className="zd-th-right">{"MEMBERS"}</th>
<th className="zd-th-right">{"HELD"}</th>
<th className="zd-th-right">{"ACCOUNTS"}</th>
<th className="zd-th">{"STATUS"}</th>
<th className="zd-h42cc44c"><span className="zd-sr-only">{"Actions"}</span></th></tr></thead>
<tbody>{L(v.grpList).map((_r, $index) => (<Fragment key={$index}><tr><td className="zd-td" data-l="GROUP CODE"><span className="zd-mono-sm">{`${S(_r?.code)}`}</span></td>
<td className="zd-td" data-l="NAME"><button type="button" className="zd-linkish" onClick={E(_r?.openIt)}><span className="zd-row-c-10"><span className="zd-h655aac2">{`${S(_r?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_r?.name)}`}</span>
<span className="zd-label-sm">{`${S(_r?.contact)}`}</span></span></span></button></td>
<td className="zd-td" data-l="MARKET">{`${S(_r?.market)}`}</td>
<td className="zd-h9a2819d" data-l="MEMBERS">{`${S(_r?.members)}`}</td>
<td data-fig="" className="zd-h9a2819d" data-l="HELD">{`${S(_r?.bal)}`}</td>
<td className="zd-h9a2819d" data-l="ACCOUNTS">{`${S(_r?.accounts)}`}</td>
<td className="zd-td" data-l="STATUS"><span className="zd-pill" style={css(`background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}`)}>{`${S(_r?.st)}`}</span></td>
<td className="zd-hfffd6c0"><button type="button" onClick={E(_r?.toggle)} aria-haspopup="menu" aria-expanded={A(_r?.expanded)} aria-label={A(_r?.menuLabel)} className="zd-adm-rowmenu" style={css(`border-color: ${S(_r?.dotBd)}; background: ${S(_r?.dotBg)}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"></circle>
<circle cx="12" cy="12" r="1.8"></circle>
<circle cx="12" cy="19" r="1.8"></circle></svg></button>
{" "}
{T(_r?.menuOpen) ? (<><div className="zd-h34eab25" role="menu">{L(_r?.acts).map((_ac, $index) => (<Fragment key={$index}><button type="button" role="menuitem" onClick={E(_ac?.fn)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; color: ${S(_ac?.fg)}; padding: 10px 12px; min-height: 40px; border-radius: 10px; display: flex; align-items: center; gap: 10px; text-align: left; white-space: nowrap`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(_ac?.icon)}></path></svg>
{`${S(_ac?.label)}`}</button></Fragment>))}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_r?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table></div></>) : null}
{" "}
{T(v.grpOpen) ? (<><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16"><button className="zd-grp-back" type="button" onClick={E(v.grpClose)}>{"← All groups"}</button></span>
<h1 className="zd-hc2d679a">{`${S(v.grpName)}`}</h1>
<span className="zd-ha5e900e">{`${S(v.grpCode)} · ${S(v.grpMarket)} · ${S(v.grpContact)}`}</span></div>
<span className="zd-h2be0d8f">{T(v.grpCanPost) ? (<><button className="zd-h9988270" type="button" onClick={E(v.grpPostOpenModal)}>{"Record a contribution"}</button></>) : null}
<button className="zd-h15b51cb" type="button" onClick={E(v.grpAddOpenModal)}>{"+ Add member"}</button></span></div>
{T(v.grpLoading) ? (<><div className="zd-h49411b6">{"Loading the group…"}</div></>) : null}
{" "}
{T(v.grpReady) ? (<><div className="zd-h20487c5"><span className="zd-col"><span className="zd-h1c7b083">{`${S(v.grpStatMembers)}`}</span>
<span className="zd-label-sm">{"members"}</span></span>
{" "}
<span className="zd-col"><span className="zd-h1c7b083">{`${S(v.grpStatHeld)}`}</span>
<span className="zd-label-sm">{"held by the group"}</span></span>
{" "}
<span className="zd-col"><span className="zd-h1c7b083">{`${S(v.grpStatAccounts)}`}</span>
<span className="zd-label-sm">{"accounts"}</span></span>
{" "}
<span className="zd-col"><span className="zd-h1c7b083">{`${S(v.grpStatRuns)}`}</span>
<span className="zd-label-sm">{`${S(v.grpStatRunsLabel)}`}</span></span></div>
<div className="zd-grp-detail"><div className="zd-grp-card"><div className="zd-grp-head"><span className="zd-col"><span className="zd-fw-700">{"What the group holds"}</span>
<span className="zd-label-sm">{"Held by the group, not by any one member."}</span></span>
<button className="zd-h9988270" type="button" onClick={E(v.grpAcctOpenModal)}>{"Open an account"}</button></div>
{T(v.grpNoAccounts) ? (<><span className="zd-ha5e900e">{`${S(v.grpNoAccountsWhy)}`}</span></>) : null}
{" "}
{L(v.grpAccounts).map((_a, $index) => (<Fragment key={$index}><div className="zd-grp-acct"><div className="zd-h9ad1283"><span className="zd-col"><span className="zd-fw-600">{`${S(_a?.no)}`}</span>
<span className="zd-label-sm">{`${S(_a?.product)} · ${S(_a?.term)}`}</span></span>
<span className="zd-col-6 zd-ta-right"><span className="zd-fw-600">{`${S(_a?.bal)}`}</span>
<span className="zd-acct-int">{`${S(_a?.interest)}`}</span></span></div>
<div className="zd-grp-bar" role="img" aria-label={A(_a?.aria)}><span className="zd-grp-bar-fill" style={css(`width: ${S(_a?.pct)}`)}></span></div>
<span className="zd-label-sm">{`${S(_a?.progress)}`}</span></div></Fragment>))}</div>
<div className="zd-grp-card"><div className="zd-grp-head"><span className="zd-col"><span className="zd-fw-700">{"Who has put in what"}</span>
<span className="zd-label-sm">{"The group still owns the money and is paid out once."}</span></span></div>
{L(v.grpShares).map((_sh, $index) => (<Fragment key={$index}><div className="zd-h9ad1283"><span className="zd-col"><span className="zd-fw-600">{`${S(_sh?.name)}`}</span>
<span className="zd-label-sm">{`${S(_sh?.sub)}`}</span></span>
<span className="zd-fw-600">{`${S(_sh?.amount)}`}</span></div></Fragment>))}</div></div>
<div className="zd-h1cb0073"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"MEMBER"}</th>
<th className="zd-th">{"CONTACT"}</th>
<th className="zd-th">{"ROLE"}</th>
<th className="zd-th">{"JOINED"}</th>
<th className="zd-th-right">{"CONTRIBUTED"}</th>
<th className="zd-th"><span className="zd-sr-only">{"Actions"}</span></th></tr></thead>
<tbody>{L(v.grpMembers).map((_r, $index) => (<Fragment key={$index}><tr><td className="zd-td" data-l="MEMBER"><span className="zd-row-c-10"><span className="zd-h655aac2">{`${S(_r?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_r?.name)}`}</span>
<span className="zd-label-sm">{`${S(_r?.code)}`}</span></span></span></td>
<td className="zd-td" data-l="CONTACT">{`${S(_r?.phone)}`}</td>
<td className="zd-td" data-l="ROLE"><span className="zd-pill" style={css(`background: ${S(_r?.roleBg)}; color: ${S(_r?.roleFg)}`)}>{`${S(_r?.role)}`}</span></td>
<td className="zd-td" data-l="JOINED">{`${S(_r?.joined)}`}</td>
<td className="zd-td zd-ta-right" data-l="CONTRIBUTED" data-fig="">{`${S(_r?.amount)}`}</td>
<td className="zd-td"><button className="zd-adm-rowmenu" type="button" onClick={E(_r?.toggle)} aria-haspopup="menu" aria-expanded={A(_r?.expanded)} aria-label={A(_r?.menuLabel)} style={css(`border-color: ${S(_r?.dotBd)}; background: ${S(_r?.dotBg)}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"></circle>
<circle cx="12" cy="12" r="1.8"></circle>
<circle cx="12" cy="19" r="1.8"></circle></svg></button>
{" "}
{T(_r?.menuOpen) ? (<><div className="zd-h34eab25" role="menu"><button type="button" role="menuitem" onClick={E(_r?.ask)} style={{"border":"0","background":"transparent","cursor":"pointer","font":"inherit","fontSize":"14px","fontWeight":"600","color":"#B42318","padding":"10px 12px","textAlign":"left","width":"100%"}}>{"Take out of the group"}</button>
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_r?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table>
{T(v.grpNoMembers) ? (<><div className="zd-h49411b6">{"Nobody is on this roster yet. Use “Add member” to put the first person on it."}</div></>) : null}</div>
{T(v.grpRemoveAsk) ? (<><div className="zd-h029b413" role="alertdialog" aria-label="Confirm removal"><span className="zd-fw-600">{`Take ${S(v.grpRemoveName)} out of this group?`}</span>
{" "}
<span className="zd-ha5e900e">{"Their record and what they have put in stay; they simply stop being on the roster."}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.grpRemoveCancel)}>{"Keep them"}</button>
<button className="zd-hda6e2ab" type="button" onClick={E(v.grpRemoveDo)}>{"Take them out"}</button></span></div></>) : null}</>) : null}</>) : null}
{" "}
{T(v.grpPostOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="grpPostTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="grpPostTitle" className="zd-serif zd-h7180e3c">{"Record a contribution"}</span>
<span className="zd-he85b53a">{"The group owns the money. Naming who brought it lets the group see who has put in what."}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.grpPostCloseModal)} aria-label="Close">{"×"}</button></div>
<div className="zd-h0183573"><label className="zd-hd25955b">{"Who brought it"}
<select className="zd-hb4ff84c" value={V(v.grpPostWho)} onChange={E(v.grpPostOnWho)}>{L(v.grpPostWhoOptions).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
{" "}
<label className="zd-hd25955b">{"Amount (₦)"}
<input className="zd-h064139a" type="number" inputMode="numeric" min="1" placeholder="5000" value={V(v.grpPostAmount)} onChange={E(v.grpPostOnAmount)} /></label>
{" "}
<label className="zd-hd25955b">{"How it came"}
<select className="zd-hb4ff84c" value={V(v.grpPostMethod)} onChange={E(v.grpPostOnMethod)}><option value="cash">{"Cash"}</option>
<option value="transfer">{"Transfer"}</option></select></label></div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6">{`${S(v.grpPostSummary)}`}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.grpPostCloseModal)}>{"Cancel"}</button>
{" "}
{T(v.grpPostReady) ? (<><button className="zd-h250eedc" type="button" onClick={E(v.grpPostDo)}>{"Record it"}</button></>) : null}
{" "}
{T(v.grpPostNotReady) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Record it"}</button></>) : null}</span></div></div></div></>) : null}
{" "}
{T(v.grpAddOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="grpAddTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"></circle>
<path d="M2.5 20a6.5 6.5 0 0 1 13 0"></path>
<path d="M19 8v6M22 11h-6"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="grpAddTitle" className="zd-serif zd-h7180e3c">{"Add a member"}</span>
<span className="zd-he85b53a">{"Only savers already on the books can join a group."}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.grpAddCloseModal)} aria-label="Close">{"×"}</button></div>
<div className="zd-h0183573"><div className="zd-hd25955b"><label className="zd-h3f82932" htmlFor="grpAddSaver">{"Saver"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle>
<path d="m20 20-3.5-3.5"></path></svg></span>
{" "}
<input id="grpAddSaver" className="zd-grp-search" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.grpAddListExp)} aria-controls="grpAddList" autoComplete="off" placeholder="Search by name, ID or market" value={V(v.grpAddQ)} onChange={E(v.grpAddOnQ)} onFocus={E(v.grpAddOpenList)} style={css(`border-color: ${S(v.grpAddQBd)}`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.grpAddToggleList)} aria-label="Show all savers"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button></div>
{T(v.grpAddListOpen) ? (<><div className="zd-haac40d4" id="grpAddList" role="listbox" aria-label="Savers">{L(v.grpAddMatches).map((_m, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_m?.sel)} onClick={E(_m?.pick)} style={css(`border: 0; background: ${S(_m?.bg)}; cursor: pointer; width: 100%; display: flex; align-items: center; gap: 10px; padding: 9px 12px; text-align: left`)}><span className="zd-ha2c173e">{`${S(_m?.ini)}`}</span>
<span className="zd-col"><span className="zd-h48f8520">{`${S(_m?.name)}`}</span>
<span className="zd-label-sm">{`${S(_m?.code)} · ${S(_m?.market)}`}</span></span>
<span className="zd-h92aaa63">{`${S(_m?.balance)}`}</span></button></Fragment>))}
{" "}
{T(v.grpAddNoMatch) ? (<><span className="zd-hd254da6">{`${S(v.grpAddNoMatchText)}`}</span></>) : null}</div></>) : null}
{" "}
<span className="zd-h1f36c77">{`${S(v.grpAddCountText)}`}</span></div>
<label className="zd-hd25955b">{"Their role in the group"}
<select className="zd-hb4ff84c" value={V(v.grpAddRole)} onChange={E(v.grpAddOnRole)}>{L(v.grpRoleOptions).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label></div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6">{`${S(v.grpAddSummary)}`}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.grpAddCloseModal)}>{"Cancel"}</button>
{" "}
{T(v.grpAddReady) ? (<><button className="zd-h250eedc" type="button" onClick={E(v.grpAddDo)}>{"Add to the group"}</button></>) : null}
{" "}
{T(v.grpAddNotReady) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Add to the group"}</button></>) : null}</span></div></div></div></>) : null}
{" "}
{T(v.grpAcctOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="grpAcctTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2"></rect>
<path d="M3 10h18M7 15h4"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="grpAcctTitle" className="zd-serif zd-h7180e3c">{"Open an account"}</span>
<span className="zd-he85b53a">{`Group savings for ${S(v.grpName)}. The rate comes from the product and cannot be typed in.`}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.grpAcctCloseModal)} aria-label="Close">{"×"}</button></div>
<div className="zd-h0183573"><label className="zd-hd25955b">{"How long it runs"}
<select className="zd-hb4ff84c" value={V(v.grpAcctTerm)} onChange={E(v.grpAcctOnTerm)}>{L(v.grpTermOptions).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
{" "}
<label className="zd-hd25955b">{"A target, if they have one "}
<span className="zd-hc29afbe">{"· optional"}</span>
<input className="zd-h064139a" type="number" inputMode="numeric" min="0" placeholder="Most groups just have a time frame" value={V(v.grpAcctTarget)} onChange={E(v.grpAcctOnTarget)} /></label></div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6">{`${S(v.grpAcctSummary)}`}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.grpAcctCloseModal)}>{"Cancel"}</button>
{" "}
<button className="zd-h250eedc" type="button" onClick={E(v.grpAcctDo)}>{"Open the account"}</button></span></div></div></div></>) : null}
{" "}
{T(v.grpModalOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="grpTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"></circle>
<path d="M2.5 20a6.5 6.5 0 0 1 13 0"></path>
<circle cx="17" cy="9" r="2.5"></circle>
<path d="M16 14.2a5 5 0 0 1 5.5 5.3"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="grpTitle" className="zd-serif zd-h7180e3c">{"Add a group"}</span>
<span className="zd-he85b53a">{"The group code is generated. It starts as pending until an admin verifies it."}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.grpCloseModal)} aria-label="Close">{"×"}</button></div>
<div className="zd-h0183573"><label className="zd-hd25955b">{"Group name"}
<input className="zd-h064139a" type="text" value={V(v.grpFormName)} onChange={E(v.grpOnName)} placeholder="Balogun Fabric Sellers" /></label>
{" "}
<label className="zd-hd25955b">{"Market"}
<select className="zd-hb4ff84c" value={V(v.grpFormMarket)} onChange={E(v.grpOnMarket)}>{L(v.grpMarketOptions).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
{" "}
<label className="zd-hd25955b">{"Contact name"}
<input className="zd-h064139a" type="text" value={V(v.grpFormContact)} onChange={E(v.grpOnContact)} placeholder="Who speaks for the group" /></label>
{" "}
<label className="zd-hd25955b">{"Contact phone"}
<input className="zd-h064139a" type="tel" inputMode="tel" value={V(v.grpFormPhone)} onChange={E(v.grpOnPhone)} placeholder="08030000000" /></label></div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6">{`${S(v.grpFormSummary)}`}</span>
{" "}
<span className="zd-h2be0d8f"><button className="zd-h9988270" type="button" onClick={E(v.grpCloseModal)}>{"Cancel"}</button>
{" "}
{T(v.grpFormReady) ? (<><button className="zd-h250eedc" type="button" onClick={E(v.grpAdd)}>{"Add group"}</button></>) : null}
{" "}
{T(v.grpFormNotReady) ? (<><button className="zd-ha72fcb7" type="button" disabled>{"Add group"}</button></>) : null}</span></div></div></div></>) : null}</div></>) : null}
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
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle>
<path d="m20 20-3.5-3.5"></path></svg></span>
{" "}
<input id="kycSaver" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.kycListExp)} aria-controls="kycSaverList" autoComplete="off" value={V(v.kycQ)} onChange={E(v.kycOnQ)} onFocus={E(v.kycOpenList)} placeholder="Search by name, ID or market" style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.kycQBd)}; background: #FFFFFF; color: #0B1F3A; min-height: 46px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h71b817a" type="button" onClick={E(v.kycToggleList)} aria-label="Show all savers"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.kycChevron)}></path></svg></button></div>
{T(v.kycListOpen) ? (<><div className="zd-haac40d4" id="kycSaverList" role="listbox" aria-label="Savers"><div className="zd-h3bab6c2">{L(v.kycMatches).map((_m, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_m?.sel)} onClick={E(_m?.pick)} style={css(`border: 0; background: ${S(_m?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; gap: 10px; padding: 8px 10px; min-height: 52px; border-radius: 12px; color: #0B1F3A`)}><span className="zd-ha2c173e">{`${S(_m?.ini)}`}</span>
<span className="zd-h00b13b9"><span className="zd-h48f8520">{`${S(_m?.name)}`}</span>
<span className="zd-label-sm">{`${S(_m?.id)} · ${S(_m?.market)}`}</span></span>
<span className="zd-h92aaa63">{`${S(_m?.bal)}`}</span></button></Fragment>))}
{" "}
{T(v.kycNoMatch) ? (<><span className="zd-h96cd897">{`No saver matches “${S(v.kycQ)}”. Check the spelling or search by ID.`}</span></>) : null}</div>
<span className="zd-h1f36c77">{`${S(v.kycCountText)}`}</span></div></>) : null}</div>
{T(v.kycHasCust) ? (<><div className="zd-ha0ad942">{L(v.kycCustFacts).map((_f, $index) => (<Fragment key={$index}><span className="zd-h8a3fbfa"><span className="zd-label-bold">{`${S(_f?.v)}`}</span>
<span className="zd-hbe93f99">{`${S(_f?.l)}`}</span></span></Fragment>))}</div></>) : null}</div></fieldset>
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
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<input id="kycState" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.stExp)} aria-controls="kycStateList" autoComplete="off" value={V(v.stQ)} onChange={E(v.stOnQ)} onFocus={E(v.stOpenList)} placeholder="Choose or type a state" style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.stBd)}; background: #FFFFFF; color: #0B1F3A; min-height: 44px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.stToggle)} aria-label="Show all states"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.stChevron)}></path></svg></button></div>
{T(v.stOpen) ? (<><div className="zd-hce5ab98" id="kycStateList" role="listbox" aria-label="States"><div className="zd-h382aec3">{L(v.stMatches).map((_o, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_o?.sel)} onClick={E(_o?.pick)} style={css(`border: 0; background: ${S(_o?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 40px; border-radius: 10px; font-size: 14px; font-weight: ${S(_o?.fw)}; color: #0B1F3A`)}>{`${S(_o?.name)}`}</button></Fragment>))}
{" "}
{T(v.stNone) ? (<><span className="zd-hd254da6">{`No state matches “${S(v.stQ)}”.`}</span></>) : null}</div></div></>) : null}</div>
<label className="zd-hd25955b">{"Next of kin name"}
<input className="zd-h7d79876" type="text" name="nokName" value={V(v.kyc?.nokName)} onChange={E(v.kycOn)} placeholder="Full name" /></label>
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
<span className="zd-hf46b572"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"></path></svg>
<span style={css(`flex: 1; font-weight: 500; font-size: 13.5px; color: ${S(v.kycF?.idFileFg)}`)}>{`${S(v.kycF?.idFileText)}`}</span>
<span className="zd-label-sm">{"JPG, PNG or PDF"}</span>
<input className="zd-he1082a8" type="file" name="idFile" onChange={E(v.kycFile)} accept="image/*,.pdf" /></span></label>
<label className="zd-hd25955b">{"Passport photograph"}
<span className="zd-hf46b572"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"></path></svg>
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
<div className="zd-hf462304"><label className="zd-hd25955b">{"Guarantor’s full name"}
<input className="zd-h7d79876" type="text" name="gName" value={V(v.kyc?.gName)} onChange={E(v.kycOn)} placeholder="" /></label>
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
<span className="zd-hf46b572"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"></path></svg>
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
<span className="zd-h7719649"><span style={css(`display: block; width: ${S(v.kycPct)}; height: 100%; border-radius: 999px; background: #8FE39A`)}></span></span>
{" "}
{L(v.kycList).map((_c, $index) => (<Fragment key={$index}><span className="zd-hd54621e"><span style={css(`width: 22px; height: 22px; border-radius: 50%; background: ${S(_c?.bg)}; color: #0E5E3F; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; font-size: 12px; font-weight: 800`)}>{`${S(_c?.mark)}`}</span>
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
<span className="zd-ha5e900e">{"What each collector collected today versus what they handed in"}</span></div>
<label className="zd-h0c1bd22">{"Day"}
<input className="zd-h23e40ee" type="date" defaultValue="2026-10-29" /></label></div>
<div className="zd-hc0417a7"><div className="zd-h8cfa1bd"><span className="zd-h80ebd54"><span className="zd-he4c3d41">{`${S(v.rmChart?.title)}`}</span>
<span className="zd-hbe2acbf">{"Total collected per working day, October"}</span></span>
{" "}
<span className="zd-h9e8b945"><span style={css(`font-size: 12.5px; font-weight: 700; padding: 6px 12px; border-radius: 999px; background: ${S(v.rmChart?.trendBg)}; color: ${S(v.rmChart?.trendFg)}`)}>{`${S(v.rmChart?.trend)}`}</span>
{" "}
<label className="zd-h849b96e"><span className="zd-sr-only">{"Filter by collector"}</span>
<span className="zd-h2e46ab8"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4 2v-8z"></path></svg></span>
<select className="zd-h08a3314" value={V(v.rmCol)} onChange={E(v.rmPickCol)}>{L(v.rmCols).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label></span></div>
<div className="zd-hea6ffd2"><div className="zd-h13599eb">{L(v.rmChart?.stats).map((_st, $index) => (<Fragment key={$index}><span className="zd-col"><span className="zd-serif" style={css(`font-family: Fraunces, Georgia, serif; font-size: 22px; font-weight: 600; color: ${S(_st?.fg)}`)}>{`${S(_st?.v)}`}</span>
<span className="zd-label-sm">{`${S(_st?.l)}`}</span></span></Fragment>))}</div>
<div className="zd-hca21df3"><div className="zd-h8180b0a" onMouseMove={E(v.rmChart?.mk?.onMove)} onClick={E(v.rmChart?.mk?.onMove)} onMouseLeave={E(v.rmChart?.mk?.onLeave)}><svg className="zd-h81a9a0d" viewBox="0 0 600 150" preserveAspectRatio="none" role="img" aria-label={A(v.rmChart?.aria)}><defs><linearGradient id="zdRemitWave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3DB54A" stopOpacity="0.35"></stop>
<stop offset="1" stopColor="#3DB54A" stopOpacity="0"></stop></linearGradient></defs>
<path d="M0 37.5H600M0 75H600M0 112.5H600" stroke="#E1EAE3" strokeWidth="1" vectorEffect="non-scaling-stroke"></path>
<path d={A(v.rmChart?.area)} fill="url(#zdRemitWave)"></path>
<path d={A(v.rmChart?.line)} fill="none" stroke="#1F8A3B" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"></path></svg>
{T(v.rmChart?.mk?.hasMark) ? (<><span aria-hidden="true" style={css(`position: absolute; top: 0; bottom: 0; left: ${S(v.rmChart?.mk?.mx)}; border-left: 1.5px dashed #1F8A3B; pointer-events: none`)}></span>
<span aria-hidden="true" style={css(`position: absolute; left: ${S(v.rmChart?.mk?.mx)}; top: ${S(v.rmChart?.mk?.my)}; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #FFFFFF; border: 3.5px solid #1F8A3B; box-sizing: border-box; box-shadow: 0 2px 6px rgba(14,94,63,0.35); pointer-events: none`)}></span>
<span role="status" style={css(`position: absolute; left: ${S(v.rmChart?.mk?.tipL)}; top: ${S(v.rmChart?.mk?.tipT)}; transform: translate(-50%, -100%); margin-top: -14px; background: #0B1F3A; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none; box-shadow: 0 8px 18px -8px rgba(7,23,49,0.5); z-index: 5`)}><span className="zd-he592cb0">{`${S(v.rmChart?.mk?.tipLabel)}`}</span>
{`${S(v.rmChart?.mk?.tipVal)}`}</span></>) : null}</div>
<div className="zd-hbb6d887" aria-hidden="true"><span>{"1 Oct"}</span>
<span>{"6 Oct"}</span>
<span>{"11 Oct"}</span>
<span>{"16 Oct"}</span>
<span>{"21 Oct"}</span>
<span>{"29 Oct"}</span></div></div></div></div>
<div className="zd-h6c8f9e4"><div className="zd-h3717111"><span className="zd-hab9f819">{"Collected"}</span>
<span className="zd-h8ce5991">{`${S(v.rmCollected)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"Handed in"}</span>
<span className="zd-h8ce5991">{`${S(v.rmHanded)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"Not yet handed in"}</span>
<span className="zd-h33e938d">{`${S(v.rmGap)}`}</span></div>
<div className="zd-hd9cbe0b"><span className="zd-hab9f819">{"Waiting on you"}</span>
<span className="zd-h8ce5991">{`${S(v.rmOpen)} collectors`}</span></div></div>
<div className="zd-h1cb0073"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"COLLECTOR"}</th>
<th className="zd-th-right">{"COLLECTED"}</th>
<th className="zd-th-right">{"HANDED IN"}</th>
<th className="zd-th-right">{"DIFFERENCE"}</th>
<th className="zd-th">{"HOW"}</th>
<th className="zd-th">{"CHECK"}</th>
<th className="zd-h42cc44c"><span className="zd-sr-only">{"Actions"}</span></th></tr></thead>
<tbody>{L(v.rmShown).map((_r, $index) => (<Fragment key={$index}><tr><td className="zd-td" data-l="COLLECTOR"><span className="zd-row-c-10"><span className="zd-h655aac2">{`${S(_r?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_r?.name)}`}</span>
<span className="zd-label-sm">{`${S(_r?.market)}`}</span></span></span></td>
<td className="zd-hb5400c2" data-l="COLLECTED">{`${S(_r?.got)}`}</td>
<td data-fig="" className="zd-h7a41850" data-l="HANDED IN">{`${S(_r?.handed)}`}</td>
<td style={css(`padding: 12px 8px; border-bottom: 1px solid #F4F6F8; text-align: right; font-weight: 700; color: ${S(_r?.diffFg)}`)} data-l="DIFFERENCE">{`${S(_r?.diff)}`}</td>
<td className="zd-h3821e53" data-l="HOW">{`${S(_r?.method)}`}</td>
<td className="zd-td" data-l="CHECK"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}; white-space: nowrap`)}>{`${S(_r?.status)}`}</span></td>
<td className="zd-hfffd6c0"><button type="button" onClick={E(_r?.toggle)} aria-haspopup="menu" aria-expanded={A(_r?.expanded)} aria-label={A(_r?.menuLabel)} className="zd-adm-rowmenu" style={css(`border-color: ${S(_r?.dotBd)}; background: ${S(_r?.dotBg)}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"></circle>
<circle cx="12" cy="12" r="1.8"></circle>
<circle cx="12" cy="19" r="1.8"></circle></svg></button>
{" "}
{T(_r?.menuOpen) ? (<><div className="zd-h34eab25" role="menu">{L(_r?.acts).map((_ac, $index) => (<Fragment key={$index}><button type="button" role="menuitem" onClick={E(_ac?.fn)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; color: ${S(_ac?.fg)}; padding: 10px 12px; min-height: 40px; border-radius: 10px; display: flex; align-items: center; gap: 10px; text-align: left; white-space: nowrap`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(_ac?.icon)}></path></svg>
{`${S(_ac?.label)}`}</button></Fragment>))}
<div className="zd-h10f0292"></div>
<button className="zd-hb594dc7" type="button" role="menuitem" onClick={E(_r?.toggle)}>{"Close"}</button></div></>) : null}</td></tr></Fragment>))}</tbody></table></div></div></>) : null}
{" "}
{" "}
{T(v.v?.packages) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Transactions"}</span>
<h1 className="zd-hc2d679a">{"Food baskets"}</h1>
<span className="zd-ha5e900e">{"Progress is measured against the basket’s price. There is no finish date to miss, and cashing out is free."}</span></div>
<div className="zd-h2be0d8f"><button className="zd-h15b51cb" type="button" onClick={E(v.go?.pkgsetup)}>{"Package setup"}</button>
<button className="zd-h7978d49" type="button" onClick={E(v.go?.customers)}>{"+ Add to a customer"}</button></div></div>
<div className="zd-h589f7ba">{L(v.fpCards).map((_p, $index) => (<Fragment key={$index}><div className="zd-h17ff4aa"><div className="zd-hfea0317"><span className="zd-col"><span className="zd-hc7be1bb">{`${S(_p?.name)}`}</span>
<span className="zd-hbe2acbf">{`${S(_p?.daily)} a day · ${S(_p?.days)} days · ${S(_p?.count)} items`}</span></span>
<span className="zd-h79a7e6d">{`${S(_p?.total)}`}</span></div>
<div className="zd-hc2c0e3b"><span className="zd-col"><span className="zd-h1c7b083">{`${S(_p?.savers)}`}</span>
<span className="zd-label-sm">{"saving"}</span></span>
{" "}
<span className="zd-col"><span className="zd-h48c1d31">{`${S(_p?.ready)}`}</span>
<span className="zd-label-sm">{"ready"}</span></span>
{" "}
<span className="zd-col"><span className="zd-h1c7b083">{`${S(_p?.held)}`}</span>
<span className="zd-label-sm">{"held"}</span></span></div></div></Fragment>))}</div>
<div className="zd-h9e9b12d">{L(v.fpTabs).map((_t, $index) => (<Fragment key={$index}>{T(_t?.on) ? (<><button className="zd-hb9933db" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-h96884bd">{`${S(_t?.count)}`}</span></button></>) : null}
{" "}
{T(_t?.off) ? (<><button className="zd-he83770c" type="button" onClick={E(_t?.pick)}>{`${S(_t?.label)} `}
<span className="zd-hafa527d">{`${S(_t?.count)}`}</span></button></>) : null}</Fragment>))}</div>
{T(v.fpConfirm) ? (<><div className="zd-h7b638c6" role="alertdialog" aria-label="Confirm cash-out"><span className="zd-h3284267"><span className="zd-he4c3d41">{`Pay ${S(v.fpCash?.name)} ${S(v.fpCash?.saved)} in cash instead of the items?`}</span>
<span className="zd-hfed57ac">{`They collect the full ${S(v.fpCash?.saved)} — there is no cash-out fee. Their ${S(v.fpCash?.pkg)} closes and the payout goes to Withdrawals.`}</span></span>
{" "}
<button className="zd-h3942226" type="button" onClick={E(v.fpCancelCash)}>{"Cancel"}</button>
{" "}
<button className="zd-h3d9504e" type="button" onClick={E(v.fpDoCash)}>{"Confirm cash-out"}</button></div></>) : null}
{" "}
{T(v.fpIsSaving) ? (<><div className="zd-hd212cd8"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"SAVER"}</th>
<th className="zd-th">{"BASKET"}</th>
<th className="zd-hb720127">{"PROGRESS"}</th>
<th className="zd-th-right">{"SAVED"}</th>
<th className="zd-th-right">{"STILL TO PAY"}</th>
<th className="zd-th">{"LAST PAID"}</th>
<th className="zd-hed70e47"><span className="zd-sr-only">{"Action"}</span></th></tr></thead>
<tbody>{L(v.fpSaving).map((_r, $index) => (<Fragment key={$index}><tr><td data-l="SAVER" className="zd-td"><span className="zd-row-c-10"><span className="zd-h655aac2">{`${S(_r?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_r?.name)}`}</span>
<span className="zd-label-sm">{`${S(_r?.market)}`}</span></span></span></td>
<td className="zd-h48d9014" data-l="BASKET">{`${S(_r?.pkg)}`}</td>
<td className="zd-td" data-l="PROGRESS"><span className="zd-col-6"><span className="zd-h67ff961">{`${S(_r?.paid)}`}
<span className="zd-h6ce50fa">{` of ${S(_r?.days)}`}</span></span>
<span className="zd-hb953d5f"><span style={css(`display: block; width: ${S(_r?.pct)}; height: 100%; border-radius: 999px; background: #0E5E3F`)}></span></span></span></td>
<td data-fig="" className="zd-h9a2819d" data-l="SAVED">{`${S(_r?.saved)}`}</td>
<td className="zd-h9a2819d" data-l="STILL TO PAY">{`${S(_r?.remaining)}`}</td>
<td className="zd-h4207759" data-l="LAST PAID">{`${S(_r?.lastPaid)}`}</td>
<td className="zd-h7a41850"><button className="zd-h099008e" type="button" onClick={E(_r?.cash)}>{"Cash out"}</button></td></tr></Fragment>))}</tbody></table></div></>) : null}
{" "}
{T(v.fpIsReady) ? (<>{T(v.fpReadyEmpty) ? (<><div className="zd-h49411b6">{"Nobody is waiting to collect right now."}</div></>) : null}
<div className="zd-h8244a26">{L(v.fpReady).map((_r, $index) => (<Fragment key={$index}><div className="zd-h3b8bbc6"><div className="zd-row-c-12"><span className="zd-h6821bc5">{`${S(_r?.ini)}`}</span>
<span className="zd-h9ac825d"><span className="zd-he4c3d41">{`${S(_r?.name)}`}</span>
<span className="zd-label-sm">{`${S(_r?.pkg)} · saved ${S(_r?.saved)}`}</span></span></div>
<div className="zd-h591f4eb"><span className="zd-fw-700">{"Tick each item as you hand it over"}</span>
<span className="zd-ink-muted">{`${S(_r?.ticked)}/${S(_r?.count)}`}</span></div>
<div className="zd-h80ebd54">{L(_r?.items).map((_it, $index) => (<Fragment key={$index}><button type="button" onClick={E(_it?.toggle)} aria-pressed={A(_it?.pressed)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; gap: 10px; padding: 6px 2px; min-height: 36px; font-size: 13.5px; color: ${S(_it?.fg)}`)}><span style={css(`width: 20px; height: 20px; border-radius: 6px; box-sizing: border-box; border: 1.5px solid ${S(_it?.bd)}; background: ${S(_it?.bg)}; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; color: #FFFFFF`)}>{T(_it?.on) ? (<><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg></>) : null}</span>
{`${S(_it?.t)}`}</button></Fragment>))}</div>
{T(_r?.all) ? (<><button className="zd-h6779554" type="button" onClick={E(_r?.hand)}>{"Mark handed over"}</button></>) : null}
{" "}
{T(_r?.notAll) ? (<><button className="zd-h7d69bbe" type="button" disabled>{"Tick all items to hand over"}</button></>) : null}
{" "}
<button className="zd-h04e78db" type="button" onClick={E(_r?.cash)}>{"Pay cash instead"}</button></div></Fragment>))}</div></>) : null}
{" "}
{T(v.fpIsDone) ? (<><div className="zd-hd212cd8"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"SAVER"}</th>
<th className="zd-th">{"PACKAGE"}</th>
<th className="zd-th">{`${S(v.fpDoneCol)}`}</th>
<th className="zd-th">{"DATE"}</th>
<th className="zd-th">{"RECORDED BY"}</th>
<th className="zd-hed70e47"><span className="zd-sr-only">{"Action"}</span></th></tr></thead>
<tbody>{L(v.fpDoneList).map((_r, $index) => (<Fragment key={$index}><tr><td className="zd-h1dd1a4e" data-l="SAVER">{`${S(_r?.name)}`}</td>
<td className="zd-h5b11f53" data-l="PACKAGE">{`${S(_r?.pkg)}`}</td>
<td className="zd-h6c912f5" data-l={A(v.fpDoneCol)}>{`${S(_r?.what)}`}</td>
<td className="zd-h2c31123" data-l="DATE">{`${S(_r?.date)}`}</td>
<td className="zd-h6c912f5" data-l="RECORDED BY">{`${S(_r?.by)}`}</td>
<td className="zd-h9ee973f">{T(_r?.canUndo) ? (<><button className="zd-hb3a9828" type="button" onClick={E(_r?.undo)}>{"Undo"}</button></>) : null}</td></tr></Fragment>))}</tbody></table></div></>) : null}</div></>) : null}
{" "}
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
<div className="zd-hcdc2600">{L(v.cmTpls).map((_tp, $index) => (<Fragment key={$index}><button type="button" onClick={E(_tp?.pick)} aria-pressed={A(_tp?.pressed)} style={css(`cursor: pointer; font: inherit; text-align: left; border: 1.5px solid ${S(_tp?.bd)}; background: ${S(_tp?.bg)}; border-radius: 12px; padding: 10px 12px; min-height: 48px; font-size: 14px; font-weight: 600; color: #0B1F3A`)}>{`${S(_tp?.label)}`}</button></Fragment>))}</div></fieldset>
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
{T(v.cmLater) ? (<><input className="zd-h8296a70" type="datetime-local" aria-label="Send at" defaultValue="2026-10-30T08:00" /></>) : null}</div>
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
<div className="zd-hf947062"><img className="zd-h83366e4" src="/assets/img/logo.png" alt="" />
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
{T(v.v?.products) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Settings · Super Admin only"}</span>
<h1 className="zd-hc2d679a">{"Products"}</h1>
<span className="zd-ha5e900e">{"The eight things a member can hold. Rates are flat for the whole term — a one-year fixed deposit at 15% pays 15% of the sum, not 15% a year."}</span></div></div>
<div className="zd-prod-note"><span className="zd-fw-700">{"Rates cannot be changed here."}</span>
{" "}
<span>{"They are the agreement with the client, and an account keeps whatever rate it was opened on. Only whether a product is offered, and the line savers read on the website, can be edited."}</span></div>
<div className="zd-h1cb0073"><table className="zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"PRODUCT"}</th>
<th className="zd-th">{"WHO CAN HOLD IT"}</th>
<th className="zd-th">{"TERM & FLAT RATE"}</th>
<th className="zd-th">{"TARGET"}</th>
<th className="zd-th">{"WITHDRAW AT WILL"}</th>
<th className="zd-th-right">{"ACCOUNTS"}</th>
<th className="zd-th">{"OFFERED"}</th></tr></thead>
<tbody>{L(v.prodList).map((_p, $index) => (<Fragment key={$index}><tr><td className="zd-td" data-l="PRODUCT"><span className="zd-col"><span className="zd-fw-600">{`${S(_p?.name)}`}</span>
<span className="zd-label-sm">{`${S(_p?.blurb)}`}</span></span></td>
<td className="zd-td" data-l="WHO CAN HOLD IT">{`${S(_p?.holder)}`}</td>
<td className="zd-td" data-l={"TERM & FLAT RATE"}><span className="zd-col-6">{L(_p?.terms).map((_t, $index) => (<Fragment key={$index}><span className="zd-prod-term">{`${S(_t?.label)}`}</span></Fragment>))}</span></td>
<td className="zd-td" data-l="TARGET">{`${S(_p?.target)}`}</td>
<td className="zd-td" data-l="WITHDRAW AT WILL">{`${S(_p?.atWill)}`}</td>
<td className="zd-h9a2819d" data-l="ACCOUNTS">{`${S(_p?.count)}`}</td>
<td className="zd-td" data-l="OFFERED"><button type="button" onClick={E(_p?.toggle)} aria-pressed={A(_p?.pressed)} aria-label={A(_p?.toggleLabel)} className="zd-sw" style={css(`background: ${S(_p?.swBg)}`)}><span className="zd-sw-knob" style={css(`transform: ${S(_p?.swKnob)}`)}></span></button></td></tr></Fragment>))}</tbody></table></div>
<div className="zd-prod-money"><h3 className="zd-acct-mat-h">{"What the co-op charges"}</h3>
<div className="zd-prod-fee"><span className="zd-fw-600">{"SMS alert"}</span>
<span className="zd-fw-700">{`${S(v.smsUnitCost)} each`}</span></div>
<div className="zd-prod-fee"><span className="zd-fw-600">{"Withdrawal notice"}</span>
<span className="zd-fw-700">{`${S(v.noticeHoursLabel)}`}</span></div>
<p className="zd-label-sm">{"That is the whole list. There is no joining fee, no monthly fee, no cash-out fee, and nothing is taken off a payout."}</p></div></div></>) : null}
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
<th className="zd-th">{"ACCOUNT"}</th>
<th className="zd-hed70e47"><span className="zd-sr-only">{"Manage"}</span></th></tr></thead>
<tbody>{L(v.smList).map((_m, $index) => (<Fragment key={$index}><tr style={css(`background: ${S(_m?.rowBg)}`)}><td className="zd-td" data-l="STAFF"><span className="zd-row-c-10"><span className="zd-h655aac2">{`${S(_m?.ini)}`}</span>
<span className="zd-col"><span className="zd-fw-600">{`${S(_m?.name)}`}</span>
<span className="zd-label-sm">{`${S(_m?.idCode)}`}</span></span></span></td>
<td className="zd-td" data-l="ROLE"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_m?.rBg)}; color: ${S(_m?.rFg)}`)}>{`${S(_m?.role)}`}</span></td>
<td className="zd-h3821e53" data-l="MARKETS">{`${S(_m?.mkText)}`}</td>
<td className="zd-h4207759" data-l="LAST SIGN-IN">{`${S(_m?.last)}`}</td>
<td className="zd-td" data-l="ACCOUNT"><span style={css(`font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: ${S(_m?.aBg)}; color: ${S(_m?.aFg)}`)}>{`${S(_m?.acct)}`}</span></td>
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
<span className="zd-label-sm2">{`${S(v.smSel?.resetNote)}`}</span>
{" "}
{T(v.codeSentOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="otpTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="10" rx="2"></rect>
<path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="otpTitle" className="zd-serif zd-h7180e3c">{"One-time code"}</span>
<span className="zd-he85b53a">{`For ${S(v.codeSentName)}`}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.closeCodeSent)} aria-label="Close">{"×"}</button></div>
<div className="zd-h0183573"><div className="zd-otp-box"><div className="zd-otp-label">{"One-time code"}</div>
<div className="zd-otp-code">{`${S(v.codeSentOtp)}`}</div>
{T(v.codeSentActive) ? (<><div className="zd-otp-countdown">{`Expires in ${S(v.codeSentCountdown)}`}</div></>) : null}
{" "}
{T(v.codeSentExpired) ? (<><div className="zd-otp-countdown-expired">{"This code has expired — send a new one."}</div></>) : null}</div>
<p className="zd-otp-note">{`Give this code to ${S(v.codeSentName)} by phone, after confirming by voice that it's really them. They'll also get an email with their new PIN and a link to confirm it — the PIN only goes live once they enter both together.`}</p>
{T(v.codeResendStatusShow) ? (<><div className={A(v.codeResendStatusClass)}>{`${S(v.codeResendStatus)}`}</div></>) : null}</div>
<div className="zd-ha96032c"><span className="zd-hd8a39e6"></span>
{" "}
<span className="zd-h2be0d8f">{T(v.codeSentActive) ? (<><button className="zd-h9988270" type="button" onClick={E(v.codeResend)} disabled={B(v.codeResendDisabled)}>{`${S(v.codeResendLabel)}`}</button></>) : null}
<button className="zd-h250eedc" type="button" onClick={E(v.closeCodeSent)}>{"Done"}</button></span></div></div></div></>) : null}
{" "}
{T(v.codeSentToastOpen) ? (<><div className="zd-corner-toast" role="status"><span className="zd-corner-toast-icon" style={css(`background: ${S(v.codeToastIconBg)}; color: ${S(v.codeToastIconFg)}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg></span>
{" "}
<span className="zd-corner-toast-body"><span className="zd-corner-toast-title">{`${S(v.codeToastTitle)}`}</span>
<span className="zd-corner-toast-sub">{`${S(v.codeToastSub)}`}</span></span>
{" "}
<button className="zd-corner-toast-close" type="button" onClick={E(v.closeCodeToast)} aria-label="Dismiss">{"×"}</button></div></>) : null}</div>
<div className="zd-hef1748a">{T(v.smSel?.canDeact) ? (<><button className="zd-h53f36a7" type="button" onClick={E(v.smSel?.askDeact)}>{"Deactivate account"}</button></>) : null}
{" "}
{T(v.smSel?.confirming) ? (<><div className="zd-he1c2a79" role="alertdialog" aria-label="Confirm deactivation"><span className="zd-h195ef1b">{`Deactivate ${S(v.smSel?.name)}? They’ll be signed out and can’t post collections. Their customers stay assigned until you move them.`}</span>
<span className="zd-hebb743c"><button className="zd-h804f697" type="button" onClick={E(v.smSel?.cancelDeact)}>{"Cancel"}</button>
<button className="zd-hbb4fefb" type="button" onClick={E(v.smSel?.deact)}>{"Deactivate"}</button></span></div></>) : null}
{" "}
{T(v.smSel?.isOff) ? (<><button className="zd-h4723140" type="button" onClick={E(v.smSel?.react)}>{"Reactivate account"}</button></>) : null}</div></aside></>) : null}</div></div></>) : null}
{" "}
{" "}
{T(v.v?.pkgsetup) ? (<><div className="zd-h7722cf2"><div className="zd-hd3f0e5b"><div className="zd-he799f88"><span className="zd-hf27de16">{"Settings · Super Admin only"}</span>
<h1 className="zd-hc2d679a">{"Package setup"}</h1>
<span className="zd-ha5e900e">{"The food packages savers can choose. People already saving keep the items they signed up for."}</span></div>
<button className="zd-h15b51cb" type="button" onClick={E(v.psAdd)}>{"+ New package"}</button></div>
{T(v.psToastOn) ? (<><div className="zd-h3771ab3" role="status"><span className="zd-hd2dc0a7">{`${S(v.psToast)}`}</span>
<button className="zd-h2d45222" type="button" onClick={E(v.psCloseToast)} aria-label="Dismiss">{"×"}</button></div></>) : null}
<div className="zd-h47e7517"><div className="zd-h182247d">{L(v.psList).map((_p, $index) => (<Fragment key={$index}><button type="button" onClick={E(_p?.pick)} aria-pressed={A(_p?.pressed)} style={css(`cursor: pointer; font: inherit; text-align: left; border: 2px solid ${S(_p?.bd)}; background: ${S(_p?.bg)}; border-radius: 18px; padding: 16px 18px; display: flex; flex-direction: column; gap: 6px; color: #0B1F3A`)}><span className="zd-h45019d6"><span className="zd-h2b24b94">{`${S(_p?.name)}`}</span>
<span style={css(`font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 999px; background: ${S(_p?.sBg)}; color: ${S(_p?.sFg)}`)}>{`${S(_p?.status)}`}</span></span>
<span className="zd-had010fb">{`${S(_p?.daily)} a day · ${S(_p?.days)} days · ${S(_p?.count)} items`}</span>
<span className="zd-h16c23cd">{`Total ${S(_p?.total)}`}</span></button></Fragment>))}
<div className="zd-h45f20b9"><p className="zd-label-sm">{"Cashing out a basket is free: the saver collects everything they put in. The co-op only charges for the SMS alert."}</p>
<span className="zd-h22b09d4">{"Taken when a saver drops out and takes cash instead of the items. Applies to all packages."}</span></div></div>
<div className="zd-hab46e25"><div className="zd-h589f7ba"><label className="zd-hd25955b">{"Package name"}
<input className="zd-h064139a" type="text" value={V(v.psEd?.name)} onChange={E(v.psOnName)} /></label>
{" "}
<label className="zd-hd25955b">{"Daily amount (₦)"}
<input className="zd-h064139a" type="number" min="0" value={V(v.psEd?.daily)} onChange={E(v.psOnDaily)} /></label>
{" "}
<label className="zd-hd25955b">{"Number of days"}
<input className="zd-h064139a" type="number" min="1" value={V(v.psEd?.days)} onChange={E(v.psOnDays)} /></label></div>
<div className="zd-h0eb8bd0"><span className="zd-hab9f819">{"A saver puts away "}
<strong>{`${S(v.psEd?.total)}`}</strong>
{" in total"}</span>
<span className="zd-hbe2acbf">{`${S(v.psEd?.months)}`}</span></div>
<div className="zd-h20487c5"><span className="zd-label-bold">{"Items in this package "}
<span className="zd-hc29afbe">{`· ${S(v.psEd?.count)}`}</span></span>
<ol className="zd-h9f216d5">{L(v.psEd?.items).map((_it, $index) => (<Fragment key={$index}><li className="zd-hbf945a3"><span className="zd-h4bdf060">{`${S(_it?.n)}`}</span>
<span className="zd-hd2dc0a7">{`${S(_it?.t)}`}</span>
<button className="zd-hc5bcd55" type="button" onClick={E(_it?.remove)} aria-label={A(_it?.removeLabel)}>{"×"}</button></li></Fragment>))}</ol>
<div className="zd-h2be0d8f"><label className="zd-hc350eb8"><span className="zd-sr-only">{"New item"}</span>
<input className="zd-hbf9a265" type="text" value={V(v.psNew)} onChange={E(v.psOnNew)} placeholder="e.g. 2 litres of groundnut oil" /></label>
<button className="zd-hab0f05a" type="button" onClick={E(v.psAddItem)}>{"Add item"}</button></div></div>
<div className="zd-h6079689"><button type="button" onClick={E(v.psToggleLive)} style={css(`border: 1.5px solid #DDE3EA; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; padding: 11px 18px; min-height: 44px; border-radius: 999px; background: #FFFFFF; color: ${S(v.psEd?.liveFg)}`)}>{`${S(v.psEd?.liveLabel)}`}</button>
{" "}
<button className="zd-hbd1f75b" type="button" onClick={E(v.psSave)}>{"Save package"}</button></div></div></div></div></>) : null}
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
{T(v.mktModalOpen) ? (<><div className="zd-h6687bb5"><div className="zd-hce70f96" role="dialog" aria-modal="true" aria-labelledby="mktTitle"><div className="zd-hbb85857"><span className="zd-h88a6c35"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<span className="zd-h460c9bc"><span id="mktTitle" className="zd-serif zd-h7180e3c">{"Add a market"}</span>
<span className="zd-he85b53a">{"Pick the state, then the local government, then name the market."}</span></span>
{" "}
<button className="zd-h6eb3be1" type="button" onClick={E(v.mktCloseModal)} aria-label="Close">{"×"}</button></div>
<div className="zd-h0183573"><div style={css(`display: flex; flex-direction: column; gap: 6px; position: relative; z-index: ${S(v.mktStZ)}`)}><label className="zd-h3f82932" htmlFor="mktState">{"State"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<input id="mktState" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.mktStExp)} aria-controls="mktStateList" autoComplete="off" value={V(v.mktStQ)} onChange={E(v.mktStOnQ)} onFocus={E(v.mktStOpenList)} placeholder="Choose or type a state" style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.mktStBd)}; background: #FFFFFF; color: #0B1F3A; min-height: 44px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.mktStToggle)} aria-label="Show all states"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.mktStChevron)}></path></svg></button></div>
{T(v.mktStOpen) ? (<><div className="zd-hce5ab98" id="mktStateList" role="listbox" aria-label="States"><div className="zd-h382aec3">{L(v.mktStMatches).map((_o, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_o?.sel)} onClick={E(_o?.pick)} style={css(`border: 0; background: ${S(_o?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 40px; border-radius: 10px; font-size: 14px; font-weight: ${S(_o?.fw)}; color: #0B1F3A`)}>{`${S(_o?.name)}`}</button></Fragment>))}
{" "}
{T(v.mktStNone) ? (<><span className="zd-hd254da6">{`No state matches “${S(v.mktStQ)}”.`}</span></>) : null}</div></div></>) : null}</div>
<div style={css(`display: flex; flex-direction: column; gap: 6px; position: relative; z-index: ${S(v.mktLgZ)}`)}><label className="zd-h3f82932" htmlFor="mktLga">{"Local government"}</label>
<div className="zd-h019b327"><span className="zd-he25ec48"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0E5E3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
{" "}
<input id="mktLga" type="text" role="combobox" aria-autocomplete="list" aria-expanded={A(v.mktLgExp)} aria-controls="mktLgaList" autoComplete="off" disabled={B(v.mktLgDisabled)} value={V(v.mktLgQ)} onChange={E(v.mktLgOnQ)} onFocus={E(v.mktLgOpenList)} placeholder={A(v.mktLgPlaceholder)} style={css(`font: inherit; font-size: 14.5px; padding: 10px 44px 10px 38px; border-radius: 12px; border: 1.5px solid ${S(v.mktLgBd)}; background: #FFFFFF; color: #0B1F3A; min-height: 44px; box-sizing: border-box; width: 100%`)} />
{" "}
<button className="zd-h74f9581" type="button" onClick={E(v.mktLgToggle)} aria-label="Show all local governments"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.mktLgChevron)}></path></svg></button></div>
{T(v.mktLgOpen) ? (<><div className="zd-hce5ab98" id="mktLgaList" role="listbox" aria-label="Local governments"><div className="zd-h382aec3">{L(v.mktLgMatches).map((_o, $index) => (<Fragment key={$index}><button type="button" role="option" aria-selected={A(_o?.sel)} onClick={E(_o?.pick)} style={css(`border: 0; background: ${S(_o?.bg)}; cursor: pointer; font: inherit; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; min-height: 40px; border-radius: 10px; font-size: 14px; font-weight: ${S(_o?.fw)}; color: #0B1F3A`)}>{`${S(_o?.name)}`}</button></Fragment>))}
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
