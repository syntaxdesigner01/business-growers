// @ts-nocheck
/* eslint-disable */
"use client";
// Generated from views/Collector.html by scripts/convert-view.mjs. This file is the source from now on.
import { Fragment } from "react";
import { A, B, C, DCLogic, E, L, NOOP, R, S, T, V, createView, css } from "@/lib/client/dc";
import { ZD } from "@/lib/client/zd-api";
import { NameFields } from "../NameFields";
import { joinName, nameBody, nameComplete } from "@/lib/names";
import "@/lib/client/zd-charts";

class Component extends DCLogic {
 constructor(props) {
 super(props);
 this.state = { viewing: null, tab: 'today', ov: null, sheet: null, col: { step: 'pick', sid: null, q: '', aid: null, method: 'Cash', days: '1' }, hand: { method: 'Office cash', amount: '' }, add: { step: 0, nm: {}, phone: '', stall: '', trade: '', bvn: '', nin: '',
 origin: '', lga: '', residence: '', address: '', sent: false, offline: false, ref: '' }, wdr: { sid: null, aid: null, amount: '', method: 'Cash', bank: '', acct: '', sent: false, ref: '', payable: '' }, codes: {}, lang: 'en', lastRef: null, lastShot: null, offline: !navigator.onLine, toast: '', sms: false, sq: '', sf: 'all', hov: {},
 api: { collector: null, round: { target: 0, collected: 0, savers: 0, savers_paid: 0 }, savers: [], postings: [], remittance: null, pending: [], history: [], payouts: { withdrawals: [] } },
 queued: [], error: '', busy: false };
 }

 componentDidMount() {
 ZD.pwa.registerServiceWorker();
 // Whether the office is looking over this app's shoulder. The server is what makes the view
 // read-only; this only tells the screen, so the write affordances can be hidden too.
 ZD.whoami().then((me) => this.setState({ viewing: (me && me.viewing_as) || null })).catch(() => {});
 this.reload();
 // The round carries on with no network: postings queue on the device and sync later.
 this.onOnline = () => { this.setState({ offline: false }); this.flush(); };
 this.onOffline = () => this.setState({ offline: true });
 window.addEventListener('online', this.onOnline);
 window.addEventListener('offline', this.onOffline);
 }

 componentWillUnmount() {
 window.removeEventListener('online', this.onOnline);
 window.removeEventListener('offline', this.onOffline);
 }

 patchApi(patch) {
 this.setState({ api: Object.assign({}, this.state.api, patch) });
 }

 reload() {
 return ZD.queue.all().then((queued) => {
 this.setState({ queued: queued });
 if (!navigator.onLine) return null;
 return Promise.all([
 ZD.get('/api/collector/today'),
 ZD.get('/api/collector/history'),
 ZD.get('/api/collector/payouts'),
 ]).then((r) => {
 const [today, history, payouts] = r;
 this.patchApi({ collector: today.collector, round: today.round, savers: today.savers,
 postings: today.postings, remittance: today.remittance, pending: today.pending, history: history.postings,
 payouts: payouts });
 this.setState({ error: '' });
 }).catch((e) => this.setState({ error: e.message }));
 });
 }

 /** Push whatever is queued on the device, then refresh the round. */
 flush() {
 return ZD.queue.flush()
 .then((result) => {
 if (result.synced) this.setState({ toast: result.synced + (result.synced === 1 ? ' collection' : ' collections') + ' sent to the office.' });
 return this.reload();
 })
 .catch((e) => this.setState({ error: e.message }));
 }

 act(call, done) {
 if (this.state.busy) return;
 this.setState({ busy: true, error: '' });
 call()
 .then(() => this.reload())
 .then(() => this.setState({ busy: false, toast: done || '' }))
 .catch((e) => this.setState({ busy: false, error: e.message }));
 }

 renderVals() {
 const s = this.state;
 const ng = ZD.money; // same formatting as every other screen (public/assets/js/zd-api.js)
 const kf = (n) => (n>= 1000 ? '₦' + (Math.round(n / 100) / 10).toString().replace(/\.0$/, '') + 'k' : ng(n));
 const set = (o) => this.setState(o);
 const pcm = s.lang === 'pcm';
 const ICN = { check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18', undo: 'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3', phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2' };

 // ---- savers on this collector's round (GET /api/collector/today)
 const queuedFor = {};
 s.queued.forEach((q) => { queuedFor[q.customer_id] = (queuedFor[q.customer_id] || 0) + q.amount; });
 const savers = (s.api.savers || []).map((v, i) => {
 const queued = queuedFor[v.id] || 0;
 const paid = v.paid || queued> 0;
 const phone = v.phone || '';
 // A saver is described by the cards they are running and what each takes a day.
 const accts = v.cards || [];
 const holds = accts.length
 ? accts.map((a) => a.card_no + ' \u00b7 ' + a.days_left + ' left').join(', ')
 : 'No card yet';
 const since = v.days_since;
 return { i, id2: v.id, ini: ZD.initials(v.name), name: v.name, first: v.name.split(' ')[0],
 id: v.code, stall: v.stall || '\u2014', phone, tel: 'tel:+234' + phone.replace(/\D/g, '').slice(1),
 bal: ng(v.balance + queued), holds, accounts: accts,
 daily: v.daily_amount ? ng(v.daily_amount) + ' a day' : 'No card yet',
 lastPaid: v.last_paid ? ZD.date(v.last_paid) : 'Nothing yet',
 paid, unpaid: !paid,
 paidLabel: v.paid ? 'Paid \u00b7 ' + ng(v.paid_today) : (queued ? 'Saved on phone \u00b7 ' + ng(queued) : 'Not paid today'),
 pBg: paid ? '#FBF3D9' : '#FFF4E5', pFg: paid ? '#9A7410' : '#C2410C',
 // A prompt, not a debt: nobody is behind, saving is at the saver's own will.
 quiet: since != null && since>= 7,
 // The ring is just paid-today, not a cycle-progress dial any more.
 paidDash: paid ? '56.5 57' : '0 57',
 open: () => set({ sheet: i }), openSav: () => set({ tab: 'savers', sheet: i }),
 // A saver can only be paid out of money already on a card, so there is nothing to ask for
 // until one of their cards holds something.
 canWdr: accts.some((a) => a.available> 0),
 askWdr: () => set({ ov: 'wdr', sheet: null, wdr: { sid: i, aid: (accts.find((a) => a.available> 0) || {}).id || null, amount: '', method: 'Cash', bank: '', acct: '', sent: false, ref: '', payable: '' } }),
 collect: () => set({ ov: 'collect', sheet: null, col: { step: 'amount', sid: i, aid: accts.length ? accts[0].id : null, q: '', days: '1' } }) };
 });
 // Savers this collector sent in that the office has not verified yet.
 const added = (s.api.pending || []).map((c) => ({ ini: ZD.initials(c.name), name: c.name,
 stall: c.stall || '\u2014', note: 'Waiting for the office to verify' }));

 // ---- today's round. Server totals plus whatever is still queued on the device.
 const round = s.api.round;
 const queuedTotal = s.queued.reduce((a, q) => a + q.amount, 0);
 const got = round.collected + queuedTotal;
 // The round's target is the collector's own, off their staff record — there is no
 // agreed daily amount to add up across savers, so nobody is ever "behind".
 const target = round.target;
 const cash = (s.api.postings || []).filter((q) => q.method === 'cash' && ZD.stands(q.status)).reduce((a, q) => a + q.amount, 0)
 + s.queued.filter((q) => (q.method || 'cash') === 'cash').reduce((a, q) => a + q.amount, 0);
 const transfer = Math.max(0, got - cash);
 const paidN = savers.filter((v) => v.paid).length;
 const totalN = savers.length;
 const pct = target ? Math.min(100, Math.round((got / target) * 100)) : 0;
 const remittance = s.api.remittance;
 const handed = remittance ? remittance.handed_in : 0;

 // ---- collect flow
 const C = s.col; const cs = C.sid != null ? savers[C.sid] : null;
 const cq = C.q.trim().toLowerCase();
 const pickList = savers.filter((v) => !cq || (v.name + ' ' + v.id + ' ' + v.stall).toLowerCase().includes(cq)).sort((a, b) => (a.paid === b.paid ? 0 : a.paid ? 1 : -1));
 // A saver may be running several cards; the collector says which one is being marked.
 // One card means there is nothing to choose.
 const cAccts = cs ? cs.accounts : [];
 const cAcct = cs ? (cAccts.find((a) => a.id === C.aid) || cAccts[0] || null) : null;
 // How many boxes are being marked. The naira follows from the card's daily amount — the
 // collector never types a figure, and the server works it out again from the same two.
 const cdays = C.days !== '' && C.days != null ? +C.days : 0;
 const camt = cAcct ? cdays * cAcct.daily_amount : 0;
 const cLeft = cAcct ? cAcct.days_left : 0;
 const cSpills = !!cAcct && cdays > cLeft && cdays <= cAcct.cycle_days;
 const cTooMany = !!cAcct && cdays > cAcct.cycle_days;
 const setCol = (o) => set({ col: { ...s.col, ...o } });
 const seg = (on) => ({ pressed: on ? 'true' : 'false', bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#9A7410' : '#475569', sh: on ? '0 1px 3px rgba(13,13,13,0.12)' : 'none' });
 // The receipt is always the collection just taken, found by the reference the device wrote.
 // Never "the newest posting in the list": the list is newest-first by the time it was posted,
 // so an earlier entry from this round would be read back to the wrong saver.
 const mine = s.lastRef || null;
 const lastQueued = mine ? (s.queued.find((q) => q.reference === mine) || null) : null;
 const lastPosted = mine ? ((s.api.postings || []).find((p) => p.reference === mine) || null) : null;
 const last = lastQueued
 ? { name: ((s.api.savers || []).find((v) => (v.cards || []).some((c) => c.id === lastQueued.card_id)) || {}).name || 'Saver', amount: lastQueued.amount, ref: lastQueued.reference, saved: true }
 : (lastPosted ? { name: lastPosted.customer, amount: lastPosted.amount, ref: lastPosted.reference, saved: false }
 // Sent, and the round has not come back yet: show what was written, not nothing.
 : (mine && s.lastShot ? { ...s.lastShot, saved: false } : null));

 // ---- history (GET /api/collector/history), grouped by day
 const stPill = (st) => ({ approved: ['Approved', '#FBF3D9', '#9A7410'], pending: ['Waiting for approval', '#FFF4E5', '#C2410C'], declined: ['Not approved', '#FDECEA', '#B42318'], reversed: ['Reversed', '#FDECEA', '#B42318'], saved: ['Saved on phone', '#EEF1F4', '#334155'] }[st] || ['Waiting for approval', '#FFF4E5', '#C2410C']);
 const timeOf = (iso) => {
 const d = new Date(String(iso).replace(' ', 'T'));
 const h = d.getHours();
 return ((h % 12) || 12) + ':' + String(d.getMinutes()).padStart(2, '0') + (h < 12 ? 'am' : 'pm');
 };
 const mkPost = (q) => { const [l, b, f] = stPill(q.status); return { name: q.customer,
 amt: ng(q.amount), method: q.method === 'transfer' ? 'Transfer' : 'Cash', time: timeOf(q.posted_at), st: l, sBg: b, sFg: f }; };
 const todayKey = ZD.today();
 const queuedRows = s.queued.map((q) => { const [l, b, f] = stPill('saved');
 return { name: ((s.api.savers || []).find((v) => v.id === q.customer_id) || {}).name || 'Saver',
 amt: ng(q.amount), method: (q.method || 'cash') === 'transfer' ? 'Transfer' : 'Cash', time: timeOf(q.posted_at), st: l, sBg: b, sFg: f }; });
 const todayRows = queuedRows.concat((s.api.postings || []).map(mkPost));
 const dayGroups = [];
 const dayOrder = [];
 (s.api.history || []).forEach((q) => {
 const day = String(q.posted_at).slice(0, 10);
 if (day === todayKey) return;
 if (!dayGroups[day]) { dayGroups[day] = { total: 0, rows: [] }; dayOrder.push(day); }
 dayGroups[day].total += ZD.stands(q.status) ? q.amount : 0;
 dayGroups[day].rows.push(mkPost(q));
 });
 const histDays = dayOrder.slice(0, 7).map((day) => [ZD.date(day), dayGroups[day].total, dayGroups[day].rows]);
 const weekDays = dayOrder.slice(0, 5).reverse().concat([todayKey]);
 const week = weekDays.map((day) => (day === todayKey ? got : dayGroups[day].total));
 const weekL = weekDays.map((day) => (day === todayKey ? 'Today' : ZD.date(day).replace(/ \d{4}$/, '')));
 const mn = (Math.min(...week) || 0) * 0.9, mx = (Math.max(...week) || 1) * 1.04;
 const wspan = (mx - mn) || 1;
 const wp = week.map((v, i) => [(i / Math.max(1, week.length - 1)) * 600, 140 - ((v - mn) / wspan) * 120]);
 const wline = wp.map((q, i) => { if (!i) return 'M' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); const pv = wp[i - 1]; const m = ((pv[0] + q[0]) / 2).toFixed(1); return 'C' + m + ' ' + pv[1].toFixed(1) + ' ' + m + ' ' + q[1].toFixed(1) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ');
 const hk = 'week'; const hi = s.hov[hk]; const hhas = hi != null && wp[hi];
 const wmk = { hasMark: !!hhas, mx: hhas ? (wp[hi][0] / 6).toFixed(2) + '%' : '0%', my: hhas ? ((wp[hi][1] / 150) * 100).toFixed(2) + '%' : '0%',
 tipL: hhas ? Math.min(85, Math.max(15, wp[hi][0] / 6)).toFixed(1) + '%' : '0%', tipT: hhas ? Math.max(20, (wp[hi][1] / 150) * 100).toFixed(1) + '%' : '0%',
 tipLabel: hhas ? weekL[hi] : '', tipVal: hhas ? ng(week[hi]) + ' collected' : '',
 onMove: (e) => { const r = e.currentTarget.getBoundingClientRect(); const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); const b = Math.round(f * (week.length - 1)); if ((this.state.hov || {})[hk] !== b) this.setState({ hov: { [hk]: b } }); },
 onLeave: () => this.setState({ hov: {} }) };

 // ---- payouts to hand over (GET /api/collector/payouts)
 const payouts = (s.api.payouts.withdrawals || []).map((w) => ({ id: 'w' + w.id, wid: w.id, ref: w.reference,
 name: w.customer, stall: w.stall || '\u2014', type: 'Approved payout', amt: ng(w.amount), note: '' })).map((row) => {
 const code = s.codes[row.id] || '';
 return { ...row, done: false, todo: true, code, codeOk: /^\d{4}$/.test(code), codeBad: !/^\d{4}$/.test(code),
 onCode: (e) => set({ codes: { ...s.codes, [row.id]: e.target.value.replace(/\D/g, '').slice(0, 4) } }),
 // Confirming is recorded in the office's books, so it needs a connection.
 deliver: () => {
 if (!navigator.onLine) { set({ error: 'You need network to confirm a hand-over.' }); return; }
 this.act(() => ZD.post('/api/collector/payouts/' + row.wid + '/deliver'),
 row.amt + ' paid to ' + row.name + '.');
 },
 undo: null,
 tBg: '#FBF3D9', tFg: '#9A7410' };
 });
 const payLeft = payouts.length;

 // ---- ask for a payout (POST /api/withdrawals)
 // A collector only ever raises a REQUEST: it lands pending and the office approves and pays
 // it, the same as one the office typed in itself. See context.md §Withdrawals.
 const W = s.wdr; const setWdr = (o) => set({ wdr: { ...s.wdr, ...o } });
 const ws = W.sid != null ? savers[W.sid] : null;
 // Only cards with money on them can be drawn against.
 const wAccts = ws ? ws.accounts.filter((a) => a.available> 0) : [];
 const wAcct = ws ? (wAccts.find((a) => a.id === W.aid) || wAccts[0] || null) : null;
 const wAvail = wAcct ? wAcct.available : 0;
 const wAmt = W.amount === '' ? 0 : +W.amount;
 const wTransfer = W.method === 'Transfer';
 const wBankOk = !wTransfer || (W.bank.trim().length> 1 && W.acct.replace(/\D/g, '').length>= 10);
 const wOver = wAmt> wAvail;
 const wOk = !!wAcct && wAmt>= 1 && !wOver && wBankOk;

 // ---- add saver: four short steps, taken while standing in front of the person.
 // The office used to re-type all of this from a phone call; now it just checks it.
 const A = s.add; const setAdd = (o) => set({ add: { ...s.add, ...o } });
 const aNm = A.nm || {}; const aName = joinName(aNm);
 const STEPS = ['who', 'id', 'where', 'check'];
 const step = STEPS[A.step] || 'who';
 const digits = (v) => String(v || '').replace(/\D/g, '');
 const aPhone = digits(A.phone);
 // Every KYC field is optional: a trader with no BVN to hand must still be sendable, and the
 // office is shown exactly what is missing. A required field here is a saver nobody can onboard.
 const elevenBad = (v) => v !== '' && digits(v).length !== 11;
 const aBvnBad = elevenBad(A.bvn), aNinBad = elevenBad(A.nin);
 const whoOk = nameComplete(aNm) && aPhone.length>= 10;
 const idOk = !aBvnBad && !aNinBad;
 const stepOk = step === 'who' ? whoOk : step === 'id' ? idOk : true;
 // A disabled button whose label never changes reads as broken, not as unfinished. Name the
 // problem, and quote the number the validator actually uses.
 const whoLabel = !aName ? 'Add their name and phone'
   : !nameComplete(aNm) ? (String(aNm.first || '').trim() ? 'Add their surname' : 'Add their first name')
   : aPhone.length === 0 ? 'Add their phone number'
   : aPhone.length < 10 ? 'That phone number is too short'
   : 'Continue';
 const addOk = whoOk && idOk;

 // ---- savers list filter
 const sq = s.sq.trim().toLowerCase();
 const sList = savers.filter((v) => (s.sf === 'all' || (s.sf === 'quiet' && v.quiet) || (s.sf === 'paid' && v.paid)) && (!sq || (v.name + ' ' + v.id + ' ' + v.stall).toLowerCase().includes(sq)));
 const sh = s.sheet != null ? savers[s.sheet] : null;
 const shPays = sh ? (s.api.history || []).filter((q) => q.customer_id === sh.id2).slice(0, 6)
 .map((q) => ({ d: ZD.date(q.posted_at) + ', ' + timeOf(q.posted_at), a: '+' + ng(q.amount), st: stPill(q.status)[0] })) : [];

 const offSaved = s.queued.length;
 const emptyS = { i: 0, ini: '', name: '', first: '', id: '', stall: '', phone: '', tel: '', holds: '', bal: '', lastPaid: '', paidLabel: '', pBg: '', pFg: '', accounts: [], collect: null, open: null, paid: false, unpaid: true, quiet: false };
 const nav = [['today', 'Today'], ['savers', 'Savers'], ['history', 'History'], ['me', 'Me']];
 const tabsOn = {}; nav.forEach(([k]) => { tabsOn[k] = s.tab === k; });

 return {
 t: tabsOn, isToday: s.tab === 'today', isSavers: s.tab === 'savers', isHistory: s.tab === 'history', isMe: s.tab === 'me', isHand: s.tab === 'hand', isPay: s.tab === 'payouts',
 nv: (() => { const o = {}; nav.forEach(([k]) => { const on = s.tab === k; o[k] = { fg: on ? '#9A7410' : '#64748B', fw: on ? '700' : '500', cur: on ? 'page' : 'false', dot: on ? '#E3B93C' : 'transparent', go: () => set({ tab: k, ov: null, sheet: null }) }; }); return o; })(),
 navItems: nav.map(([k, label]) => ({ label, on: s.tab === k, fg: s.tab === k ? '#9A7410' : '#64748B', fw: s.tab === k ? '700' : '500', dot: s.tab === k ? '#E3B93C' : 'transparent', cur: s.tab === k ? 'page' : 'false', go: () => set({ tab: k, ov: null, sheet: null }) })),
 goTab: { today: () => set({ tab: 'today', ov: null }), savers: () => set({ tab: 'savers', ov: null }), history: () => set({ tab: 'history', ov: null }), me: () => set({ tab: 'me', ov: null }), hand: () => set({ tab: 'hand', ov: null }), payouts: () => set({ tab: 'payouts', ov: null }) },
 deskNav: [['today', 'Today', 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z'], ['savers', 'My savers', 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M17 11a2.5 2.5 0 1 0 0-5M16 14.2a5 5 0 0 1 5.5 5.3'], ['history', 'History', 'M12 7v5l3 2M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5'], ['hand', 'Hand in cash', 'M17 3l4 4-4 4M3 7h18M7 21l-4-4 4-4M21 17H3'], ['payouts', 'To deliver', 'M5 8h14l-1.5 12h-11zM9 8V6a3 3 0 0 1 6 0v2'], ['me', 'My profile', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0']]
 .map(([k, label, icon]) => ({ label, icon, bg: s.tab === k ? '#FFFFFF' : 'transparent', fg: s.tab === k ? '#9A7410' : '#334155', fw: s.tab === k ? '700' : '500', sh: s.tab === k ? '0 1px 2px rgba(13,13,13,0.06), 0 4px 12px rgba(13,13,13,0.06)' : 'none', cur: s.tab === k ? 'page' : 'false', badge: k === 'payouts' ? String(payLeft) : '', hasBadge: k === 'payouts' && payLeft> 0, go: () => set({ tab: k, ov: null, sheet: null }) })),
 deskTitle: { today: 'Today', savers: 'My savers', history: 'History', hand: 'Hand in cash', payouts: 'To deliver', me: 'My profile' }[s.tab],
 signOut: () => ZD.logout(),
 meName: (s.api.collector || {}).name || '',
 meIni: ZD.initials((s.api.collector || {}).name || ''),
 mePhone: (s.api.collector || {}).phone || '',
 meTarget: ng((s.api.collector || {}).target || 0),
 offNote: offSaved
 ? offSaved + (offSaved === 1 ? ' collection' : ' collections') + ' saved on this phone. Tap to send them now.'
 : 'Everything on this phone has reached the office.',
 meFirst: (((s.api.collector || {}).name || '').split(' ')[0]) || '',
 meCode: (s.api.collector || {}).code || '',
 meMarket: (s.api.collector || {}).market || '',
 // Viewing as somebody: a banner that cannot be missed, and nothing that invites a click
 // the server would refuse anyway.
 viewing: !!s.viewing,
 viewingLabel: s.viewing ? 'Viewing as ' + s.viewing.viewed + ' \u00b7 read only' : '',
 canWrite: !s.viewing,
 leaveView: () => { ZD.leaveView().catch((e) => set({ error: e.message })); },
 hasError: !!s.error, error: s.error, clearError: () => set({ error: '' }),
 greet: pcm ? 'How far' : (new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening'), greetHand: pcm ? 'Today go better!' : 'Small small, e go gather', todayDate: new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'short' })
 + ((s.api.collector && s.api.collector.market) ? ' \u00b7 ' + s.api.collector.market : ''),
 L: { visit: pcm ? 'People wey never pay' : 'Still to visit', collect: pcm ? 'Collect money' : 'Collect', hand: pcm ? 'Submit cash' : 'Hand in cash', add: pcm ? 'Add new saver' : 'Add saver', round: pcm ? 'Today’s round' : 'Today’s round' },
 got: ng(got), gotK: kf(got), target: ng(target), targetK: kf(target), pct: pct + '%', left: ng(Math.max(0, target - got)), paidN: String(paidN), totalN: String(totalN), paidText: paidN + ' of ' + totalN + ' savers paid',
 ring: 'conic-gradient(#E3B93C 0 ' + pct + '%, #F2EADA ' + pct + '% 100%)', cash: ng(cash), transfer: ng(transfer), handed: handed ? ng(handed) : '₦0', handPending: !!remittance && remittance.status === 'pending', handNot: !remittance,
 // Three states now. "Short" was never a status, only a number, and the office's count is
 // what settles a round — see context.md §Withdrawals and the remittance screen.
 handConfirmed: !!remittance && remittance.status === 'approved',
 handIssue: !!remittance && remittance.status === 'disputed',
 handIssueLabel: 'Disputed — talk to the office',
 unpaidList: savers.filter((v) => v.unpaid), unpaidN: String(savers.filter((v) => v.unpaid).length), moreUnpaid: String(totalN - paidN - savers.filter((v) => v.unpaid).length),
 payLeft: String(payLeft), hasPay: payLeft> 0, payouts,
 // savers
 sq: s.sq, onSq: (e) => set({ sq: e.target.value }), sList, sEmpty: sList.length === 0, added, hasAdded: added.length> 0,
 sFilters: [['all', 'All', savers.length], ['paid', 'Paid today', savers.filter((v) => v.paid).length], ['quiet', 'No payment in 7 days', savers.filter((v) => v.quiet).length]].map(([k, label, n]) => ({ label: label + ' ' + n, on: s.sf === k, off: s.sf !== k, pick: () => set({ sf: k }) })),
 hasSheet: !!sh, sh: sh || emptyS, shPays, closeSheet: () => set({ sheet: null }),
 // collect
 colOpen: s.ov === 'collect', openCollect: () => set({ ov: 'collect', sheet: null, col: { step: 'pick', sid: null, q: '', aid: null, method: 'Cash', days: '1' }, sms: false }), closeOv: () => set({ ov: null }),
 cPick: C.step === 'pick', cAmt: C.step === 'amount' && !!cs, cDone: C.step === 'done' && !!last,
 cq: C.q, onCq: (e) => setCol({ q: e.target.value }),
 pickList: pickList.map((v) => ({ ...v, pick: () => setCol({ step: 'amount', sid: v.i, aid: v.accounts.length ? v.accounts[0].id : null, amount: '' }) })), pickEmpty: pickList.length === 0,
 cs: cs || emptyS, cHasPkg: cAccts.length> 1,
 // Which card is being marked. A saver may be running several at once.
 cTargets: cAccts.map((a) => ({ label: a.card_no + ' \u00b7 ' + ng(a.daily_amount) + ' a day \u00b7 ' + a.days_left + ' left', ...seg(cAcct && a.id === cAcct.id), pick: () => setCol({ aid: a.id, step: 'amount' }) })),
 cAcctName: cAcct ? cAcct.card_no : '',
 // How many days the saver is paying for. Paying ahead is normal, so the chips go past one.
 cChips: [1, 2, 5, 7, 14].map((d) => ({ label: d === 1 ? '1 day' : d + ' days', bg: C.days == String(d) ? '#9A7410' : '#FFFFFF', fg: C.days == String(d) ? '#FFFFFF' : '#1A1205', bd: C.days == String(d) ? '#9A7410' : '#DDE3EA', pick: () => setCol({ days: String(d) }) })),
 cAmount: String(C.days == null ? '' : C.days), cAmountT: ng(camt || 0), onCAmount: (e) => setCol({ days: e.target.value.replace(/\D/g, '') }),
 cDown: () => setCol({ days: String(Math.max(1, cdays - 1)) }), cUp: () => setCol({ days: String(cdays + 1) }),
 cLeft: String(cLeft), cSpills, cTooMany,
 cTooManyNote: cAcct ? 'Up to ' + cAcct.cycle_days + ' days at a time.' : '',
 cSpillNote: cAcct ? 'Only ' + cLeft + ' left on this card \u2014 the rest goes on the next one.' : '',
 cMethods: ['Cash', 'Transfer'].map((m) => ({ label: m, ...seg(C.method === m), pick: () => setCol({ method: m }) })),
 cBack: () => setCol({ step: 'pick' }),
 cOk: !!cAcct && cdays> 0 && !cTooMany, cNotOk: !(cAcct && cdays> 0 && !cTooMany),
 cSummary: cs && cAcct ? cdays + (cdays === 1 ? ' day' : ' days') + ' on ' + cAcct.card_no + ' \u00b7 ' + ng(camt || 0) : '',
 // Write the collection to the device first, so a dead network never loses it.
 cPost: () => {
 if (!cs || !cAcct || !(cdays> 0) || cTooMany) return;
 // customer_id and amount are carried for the phone's own lists; the server works the
 // amount out again from the card and the days, and never trusts what is sent.
 ZD.queue.add({ card_id: cAcct.id, days: cdays, customer_id: cs.id2, amount: camt,
 method: C.method === 'Transfer' ? 'transfer' : 'cash' })
 .then((row) => { set({ col: { ...s.col, step: 'done' }, sms: false, lastRef: row.reference,
 lastShot: { name: cs.name, amount: camt, ref: row.reference } }); return this.flush(); })
 .catch((e) => set({ error: e.message }));
 },
 last: last ? { amt: ng(last.amount), ref: last.ref, name: last.name, into: cAcct ? cAcct.card_no : 'their card',
 method: C.method,
 st: stPill(last.saved ? 'saved' : 'pending')[0], sBg: stPill(last.saved ? 'saved' : 'pending')[1],
 sFg: stPill(last.saved ? 'saved' : 'pending')[2], offline: last.saved }
 : { amt: '', ref: '', name: '', into: '', method: '', days: '', st: '', sBg: '', sFg: '', offline: false },
 smsSent: s.sms, smsNot: !s.sms, sendSms: () => set({ sms: true }), collectNext: () => set({ col: { step: 'pick', sid: null, q: '', days: '1', method: 'Cash' }, sms: false, lastRef: null, lastShot: null }),
 // hand in
 handOpen: s.ov === 'hand', openHand: () => set({ tab: 'hand', ov: null }), openHandOv: () => set({ ov: 'hand' }),
 hMethods: ['Office cash', 'Bank transfer'].map((m) => ({ label: m, ...seg(s.hand.method === m), pick: () => set({ hand: { ...s.hand, method: m } }) })),
 hAmount: s.hand.amount === '' ? String(cash) : s.hand.amount, onHAmount: (e) => set({ hand: { ...s.hand, amount: e.target.value.replace(/\D/g, '') } }),
 hDiff: (() => { const a = s.hand.amount === '' ? cash : +s.hand.amount; const d = a - cash; return d === 0 ? 'Matches the cash you collected.' : d < 0 ? ng(-d) + ' short of the cash you collected. Admin will follow up.' : ng(d) + ' more than the cash you collected.'; })(),
 hDiffFg: (() => { const a = s.hand.amount === '' ? cash : +s.hand.amount; return a === cash ? '#9A7410' : '#C2410C'; })(),
 hSubmit: () => {
 if (!navigator.onLine) { set({ error: 'You need network to hand in. Your collections are safe on the phone.' }); return; }
 const amount = +(s.hand.amount === '' ? cash : s.hand.amount);
 set({ ov: null });
 this.act(() => ZD.post('/api/remittances', { handed_in: amount, method: s.hand.method === 'Bank transfer' ? 'transfer' : 'cash' }),
 'Sent. Waiting for the office to confirm the money.');
 },
 // Once it is in, only the office can change a remittance.
 hUndo: null,
 // ask for a payout
 wdrOpen: s.ov === 'wdr',
 wForm: !W.sent, wSent: W.sent,
 ws: ws || emptyS,
 wHasCards: wAccts.length> 0, wNoCards: wAccts.length === 0, wPickCard: wAccts.length> 1,
 wCards: wAccts.map((a) => ({ label: a.card_no + ' \u00b7 ' + ng(a.available) + ' on it', ...seg(wAcct && a.id === wAcct.id), pick: () => setWdr({ aid: a.id }) })),
 wCardName: wAcct ? wAcct.card_no : '', wAvail: ng(wAvail),
 wAmount: W.amount, onWAmount: (e) => setWdr({ amount: e.target.value.replace(/\D/g, '') }),
 wAll: () => setWdr({ amount: String(wAvail) }),
 wOver, wOverNote: 'That card has ' + ng(wAvail) + ' on it to take.',
 wWhole: wAmt>= 1 && wAmt === wAvail, wPart: wAmt>= 1 && wAmt < wAvail,
 wMethods: ['Cash', 'Transfer'].map((m) => ({ label: m, ...seg(W.method === m), pick: () => setWdr({ method: m }) })),
 wTransfer, wBank: W.bank, onWBank: (e) => setWdr({ bank: e.target.value }),
 wAcctNo: W.acct, onWAcctNo: (e) => setWdr({ acct: e.target.value.replace(/\D/g, '').slice(0, 10) }),
 wOk, wNotOk: !wOk,
 wSubmitLabel: wAmt>= 1 ? 'Send request for ' + ng(wAmt) : 'Send request',
 wRef: W.ref, wPayable: W.payable,
 wSentNote: (ws ? ws.first : 'The saver') + ' cannot be paid until the office approves it. It will show under To deliver once it is approved and the notice is up.',
 wSubmit: () => {
 if (!wOk || s.busy) return;
 // Money leaving the co-op is never queued on the phone: the office has to see it.
 if (!navigator.onLine) { set({ error: 'You need network to send a payout request to the office.' }); return; }
 this.setState({ busy: true, error: '' });
 ZD.post('/api/withdrawals', { card_id: wAcct.id, amount: wAmt,
 method: wTransfer ? 'transfer' : 'cash', bank_name: wTransfer ? W.bank : '', account_no: wTransfer ? W.acct : '' })
 .then((r) => { set({ wdr: { ...this.state.wdr, sent: true, ref: (r && r.reference) || '', payable: r && r.payable_from ? ZD.date(r.payable_from) : '' } }); return this.reload(); })
 .then(() => this.setState({ busy: false }))
 .catch((e) => this.setState({ busy: false, error: e.message }));
 },
 // add saver
 addOpen: s.ov === 'add',
 openAdd: () => set({ ov: 'add', add: { step: 0, nm: {}, phone: '', stall: '', trade: '', bvn: '', nin: '',
 origin: '', lga: '', residence: '', address: '', sent: false, offline: false, ref: '' } }),
 A, aNm, onANm: (part, text) => this.setState((st) => ({ add: { ...st.add, nm: { ...st.add.nm, [part]: text } } })), onAPhone: (e) => setAdd({ phone: e.target.value }),
 onAStall: (e) => setAdd({ stall: e.target.value }), onATrade: (e) => setAdd({ trade: e.target.value }),
 onABvn: (e) => setAdd({ bvn: digits(e.target.value).slice(0, 11) }),
 onANin: (e) => setAdd({ nin: digits(e.target.value).slice(0, 11) }),
 // Changing the state of origin clears the LGA under it, which no longer belongs to it.
 onAOrigin: (e) => setAdd({ origin: e.target.value, lga: '' }),
 onALga: (e) => setAdd({ lga: e.target.value }),
 onAResidence: (e) => setAdd({ residence: e.target.value }),
 onAAddress: (e) => setAdd({ address: e.target.value }),
 aStep: step, aStepNo: 'Step ' + (A.step + 1) + ' of 4',
 aWho: step === 'who', aId: step === 'id', aWhere: step === 'where', aCheck: step === 'check',
 aBack: A.step> 0 ? () => setAdd({ step: A.step - 1 }) : null, aHasBack: A.step> 0,
 aNext: () => { if (stepOk && A.step < 3) setAdd({ step: A.step + 1 }); },
 aStepOk: stepOk, aStepNotOk: !stepOk,
 aNextLabel: step === 'who' ? whoLabel
 : step === 'id' ? (aBvnBad || aNinBad ? 'Check the 11 digits above' : 'Continue')
 : 'Continue',
 aBvnBad, aNinBad, aElevenNote: (v) => digits(v).length + ' digits. A BVN or NIN is 11.',
 aBvnNote: digits(A.bvn).length + ' digits so far. A BVN is 11.',
 aNinNote: digits(A.nin).length + ' digits so far. A NIN is 11.',
 aStates: ZD.geo.states.map((x) => ({ v: x.name, label: x.name })),
 aLgas: (ZD.geo.lgasByState[A.origin] || []).map((x) => ({ v: x, label: x })),
 aHasOrigin: !!A.origin, aNoOrigin: !A.origin,
 // Read back every field, with the blanks said out loud rather than simply absent.
 aReview: [['First name', aNm.first], ['Middle name', aNm.middle], ['Surname', aNm.surname], ['Phone', A.phone], ['Stall or shop', A.stall], ['What they sell', A.trade],
 ['BVN', A.bvn], ['NIN', A.nin], ['State of origin', A.origin], ['LGA of origin', A.lga],
 ['State of residence', A.residence], ['Home address', A.address]]
 .map(([label, value]) => ({ label, value: String(value || '').trim() || 'Not given',
 muted: !String(value || '').trim() })),
 aOk: addOk, aNotOk: !addOk, aForm: !A.sent, aSent: A.sent,
 aSendLabel: s.offline || !navigator.onLine ? 'Save on this phone' : 'Send to the office',
 // The confirmation tells the truth about which of the two actually happened.
 aSentTitle: A.offline ? 'Saved on this phone' : 'Sent to the office',
 aSentNote: A.offline
 ? aName + " is saved here and goes to the office by itself once you have signal. Nothing is lost."
 : aName + ' is waiting for the office to check their phone and ID. You can start collecting once they are approved.',
 aSubmit: () => {
 if (!addOk) return;
 const kyc = { bvn: A.bvn || null, nin: A.nin || null, state_of_origin: A.origin || null,
 lga_of_origin: A.lga || null, state_of_residence: A.residence || null, home_address: A.address || null };
 const body = { ...nameBody(aNm), full_name: aName, phone: A.phone, stall: A.stall, trade: A.trade, kyc };
 // The market is exactly where there is no signal, so this queues rather than failing.
 ZD.queue.addSaver(body)
 .then((row) => { set({ add: { ...A, sent: true, offline: !navigator.onLine, ref: row.request_ref } });
 return this.flush(); })
 .catch((e) => set({ error: e.message }));
 },
 // offline + language + toast
 offline: s.offline, online: !s.offline, offSaved: String(offSaved), hasOffSaved: offSaved> 0,
 // Sync what the device is holding. Being offline is the browser's own state, not a switch.
 toggleOffline: () => {
 if (!navigator.onLine) { set({ toast: 'Still no network. Your collections are safe on the phone.' }); return; }
 set({ offline: false });
 this.flush();
 },
 offSwitch: { on: s.offline ? 'true' : 'false', track: s.offline ? '#E3B93C' : '#CBD5E1', just: s.offline ? 'flex-end' : 'flex-start' },
 langs: [['en', 'English'], ['pcm', 'Pidgin']].map(([k, label]) => ({ label, ...seg(s.lang === k), pick: () => set({ lang: k }) })),
 toastOn: !!s.toast, toast: s.toast, closeToast: () => set({ toast: '' }),
 changePin: () => set({ toast: 'Ask the office to reset your PIN. They can do it from Settings.' }),
 // history
 todayRows, histDays: histDays.map(([label, total, rows]) => ({ label, total: ng(total), rows })), todayTotal: ng(got),
 wline, warea: wline + ' L600 150 L0 150 Z', weekL: weekL.map((t) => ({ t })), wmk, weekAvg: ng(week.reduce((a, v) => a + v, 0) / week.length), weekBest: ng(Math.max(...week)), weekTotal: ng(week.reduce((a, v) => a + v, 0)),
 ICN
 };
 }
}

export default createView(Component, (v) => (
<>
{T(v.viewing) ? (<><div className="zd-view-bar" role="status"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"></path>
<circle cx="12" cy="12" r="3"></circle></svg>
<span className="zd-view-bar-text">{`${S(v.viewingLabel)}`}</span>
<button className="zd-view-bar-out" type="button" onClick={E(v.leaveView)}>{"Leave"}</button></div></>) : null}
{" "}
<div className="zd-shell zd-h3ac6f1f"><aside className="zd-only-wide zd-sidenav zd-heb44b0b"><div className="zd-h358cda1"><img className="zd-h2351638" src="/assets/img/site/logo.png" alt="Business Growers logo" />
<span className="zd-col"><span className="zd-h2ddde6b">{"Business Growers"}</span>
<span className="zd-ha7449c0">{"Collector"}</span></span></div>
{T(v.canWrite) ? (<><button className="zd-h6541bea" type="button" onClick={E(v.openCollect)}>{"Collect money"}
<span className="zd-hf2854b4"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></span></button></>) : null}
<nav className="zd-he799f88" aria-label="Collector">{L(v.deskNav).map((_n, $index) => (<Fragment key={$index}><button type="button" onClick={E(_n?.go)} aria-current={A(_n?.cur)} style={css(`border: 0; cursor: pointer; font: inherit; text-align: left; width: 100%; display: flex; align-items: center; gap: 12px; font-size: 14.5px; padding: 10px 12px; min-height: 42px; border-radius: 12px; background: ${S(_n?.bg)}; box-shadow: ${S(_n?.sh)}; color: ${S(_n?.fg)}; font-weight: ${S(_n?.fw)}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(_n?.icon)}></path></svg>
{`${S(_n?.label)}`}
{T(_n?.hasBadge) ? (<><span className="zd-he6a5439">{`${S(_n?.badge)}`}</span></>) : null}</button></Fragment>))}</nav>
<div className="zd-ha532492"><span className="zd-hand zd-ha97285c">{`${S(v.greetHand)}`}</span>
<span className="zd-he70fe46">{"Every naira you post is checked by the office before payouts move."}</span></div>
<div className="zd-hc8dc3ec"><span className="zd-h63e9fdf">{`${S(v.meIni)}`}</span>
<span className="zd-hd5803ef"><span className="zd-hc1f4ddc">{`${S(v.meName)}`}</span>
<span className="zd-h3cea530">{`${S(v.meCode)}`}</span></span>
<button className="zd-h559c0c2" type="button" onClick={E(v.signOut)} aria-label="Sign out"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"></path></svg></button></div></aside>
<div className="zd-shell zd-he1374a7">{T(v.offline) ? (<><div className="zd-h7e96bee zd-offline-bar" role="status"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.8M19 13a10 10 0 0 0-2-1.6M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8A15 15 0 0 0 11 5M12 20h.01"></path></svg>
<span className="zd-hd2dc0a7">{"You’re offline. Collections save on this phone."}</span>
{T(v.hasOffSaved) ? (<><span className="zd-h1b21b31">{`${S(v.offSaved)} saved`}</span></>) : null}</div></>) : null}
{T(v.hasError) ? (<><div className="zd-col-error" role="alert"><span>{`${S(v.error)}`}</span>
<button className="zd-col-error-x" type="button" onClick={E(v.clearError)} aria-label="Dismiss">{"×"}</button></div></>) : null}
<div className="zd-shell-main">{" "}
{T(v.isToday) ? (<><div className="zd-col"><div className="zd-h54c0ef1"><img className="zd-h178a115" src="/assets/img/market-woman-stall.jpg" alt="" />
<div className="zd-h04d2177"></div>
<div className="zd-h5f88678"><div className="zd-row-c-10"><img className="zd-h847b8a7" src="/assets/img/site/logo.png" alt="Business Growers logo" />
<span className="zd-h45375d0">{"Business Growers"}</span>
<button className="zd-h13803c5" type="button" onClick={E(v.goTab?.payouts)} aria-label="Things to deliver"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"></path></svg>
{T(v.hasPay) ? (<><span className="zd-h0f68737"></span></>) : null}</button>
<button className="zd-hb3cf201" type="button" onClick={E(v.goTab?.me)} aria-label="My profile">{"IE"}</button></div>
<span className="zd-he799f88"><span className="zd-hand zd-h0683ce2">{`${S(v.greetHand)}`}</span>
<span className="zd-serif zd-h51bed8f">{`${S(v.greet)}, ${S(v.meFirst)}`}</span>
<span className="zd-h7b04564">{`${S(v.todayDate)}`}</span></span></div></div>
<div className="zd-h24cf224"><div role="img" aria-label={`${S(v.pct)} of today’s target collected`} style={css(`width: 104px; height: 104px; border-radius: 50%; background: ${S(v.ring)}; display: flex; align-items: center; justify-content: center; flex: 0 0 auto`)}><div className="zd-hfb5a1cf"><span className="zd-serif zd-h02e6f43">{`${S(v.pct)}`}</span>
<span className="zd-head16a2">{"of target"}</span></div></div>
<div className="zd-h270016e"><span className="zd-h697c69a">{`${S(v.L?.round)}`}</span>
<span className="zd-serif zd-h62ff640">{`${S(v.got)}`}</span>
<span className="zd-hbe2acbf">{`of ${S(v.target)} · ${S(v.left)} to go`}</span>
<span className="zd-h3f82932">{`${S(v.paidText)}`}</span></div></div>
<div className="zd-h076c16c"><div className="zd-h9b4341e"><span className="zd-label-sm2">{"Cash in hand"}</span>
<span className="zd-h1c7b083">{`${S(v.cash)}`}</span>
<span className="zd-label-sm">{`+ ${S(v.transfer)} by transfer`}</span></div>
<button className="zd-hcbe03b5" type="button" onClick={E(v.goTab?.hand)}><span className="zd-label-sm2">{"Handed in"}</span>
<span className="zd-h1c7b083">{`${S(v.handed)}`}</span>
{T(v.handPending) ? (<><span className="zd-h06bf1e8">{"Waiting for admin"}</span></>) : null}
{T(v.handConfirmed) ? (<><span className="zd-hf10f318">{"Confirmed ✓"}</span></>) : null}
{T(v.handIssue) ? (<><span className="zd-h06bf1e8">{`${S(v.handIssueLabel)}`}</span></>) : null}
{T(v.handNot) ? (<><span className="zd-hf10f318">{"Hand in now →"}</span></>) : null}</button></div>
<div className="zd-actions zd-h8aa7d9d"><button className="zd-hfb6454a" type="button" onClick={E(v.openCollect)}><span className="zd-h86b0ec7" aria-hidden="true"></span>
<span className="zd-he570165" aria-hidden="true"></span>
<span className="zd-h9f73b44"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></span>
<span className="zd-h00326f3"><span className="zd-he4c3d41">{`${S(v.L?.collect)}`}</span>
<span className="zd-hbf00a5a">{`${S(v.left)} to go today`}</span></span>
<span className="zd-h5831b09"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></span></button>
{" "}
<button className="zd-h3197559" type="button" onClick={E(v.goTab?.hand)}><span className="zd-h2c5de55"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 3l4 4-4 4M3 7h18M7 21l-4-4 4-4M21 17H3"></path></svg></span>
<span className="zd-h764c033"><span className="zd-h53789ea">{`${S(v.L?.hand)}`}</span>
<span className="zd-label-sm2">{`${S(v.cash)} cash with you`}</span></span>
<span className="zd-h68c47ad"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></span></button>
{" "}
<button className="zd-h3197559" type="button" onClick={E(v.openAdd)}><span className="zd-h2c5de55"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"></circle>
<path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6"></path></svg></span>
<span className="zd-h764c033"><span className="zd-h53789ea">{`${S(v.L?.add)}`}</span>
<span className="zd-label-sm2">{"The office checks them before they start"}</span></span>
<span className="zd-h68c47ad"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></span></button></div>
{T(v.hasPay) ? (<><button className="zd-h01eca99" type="button" onClick={E(v.goTab?.payouts)}><span className="zd-ha78ca45"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l-1.5 12h-11zM9 8V6a3 3 0 0 1 6 0v2"></path></svg></span>
<span className="zd-h9ac825d"><span className="zd-h2031001">{`${S(v.payLeft)} things to deliver today`}</span>
<span className="zd-label-sm2">{"Payouts approved by the office"}</span></span>
<span className="zd-h75cfacc" aria-hidden="true">{"→"}</span></button></>) : null}
<div className="zd-h5842cc9"><div className="zd-hfc94dec"><span className="zd-he4c3d41">{`${S(v.L?.visit)}`}</span>
<span className="zd-hcaf8845">{`${S(v.unpaidN)} on this list`}</span></div>
<div className="zd-only-narrow">{L(v.unpaidList).map((_v, $index) => (<Fragment key={$index}><div className="zd-h22228c1"><button className="zd-h93f46f0" type="button" onClick={E(_v?.open)}><span className="zd-h18ceefa">{`${S(_v?.ini)}`}</span>
<span className="zd-h2fc19a7"><span className="zd-h36b89b4">{`${S(_v?.name)}`}</span>
<span className="zd-label-sm2">{`${S(_v?.stall)} · ${S(_v?.holds)}`}</span></span></button>
{" "}
<button className="zd-h15d3355" type="button" onClick={E(_v?.collect)}>{"Collect"}</button></div></Fragment>))}</div>
<div className="zd-only-wide zd-h89a1df4"><table className="zd-nowrap zd-table"><thead><tr className="zd-h9afc002"><th className="zd-h704e1dc">{"SAVER"}</th>
<th className="zd-h704e1dc">{"STALL"}</th>
<th className="zd-haeda9cf">{"HOLDS"}</th>
<th className="zd-h704e1dc">{"BALANCE"}</th>
<th className="zd-ha3cc6f4"><span className="zd-sr-only">{"Collect"}</span></th></tr></thead>
<tbody>{L(v.unpaidList).map((_v, $index) => (<Fragment key={$index}><tr><td className="zd-hf25a936"><button className="zd-h5214c67" type="button" onClick={E(_v?.openSav)}><span className="zd-h496c2ea">{`${S(_v?.ini)}`}</span>
<span className="zd-col"><span className="zd-h268c6a4">{`${S(_v?.name)}`}</span>
<span className="zd-label-sm">{`${S(_v?.phone)}`}</span></span></button></td>
<td className="zd-h0b07b03">{`${S(_v?.stall)}`}</td>
<td className="zd-h0ecffa3">{`${S(_v?.holds)}`}</td>
<td className="zd-hf25a936"><span className="zd-haf16f8e"><span className="zd-h654486f">{`${S(_v?.bal)}`}
<span className="zd-hbe6b65c">{" held"}</span></span></span></td>
<td className="zd-hffc3ac2"><button className="zd-hafff3f2" type="button" onClick={E(_v?.collect)}>{"Collect"}</button></td></tr></Fragment>))}</tbody></table></div>
<span className="zd-h2e0a275">{`+ ${S(v.moreUnpaid)} more savers further down the market`}</span></div></div></>) : null}
{" "}
{" "}
{T(v.isSavers) ? (<><div className="zd-h0e8bf78"><div className="zd-h80ebd54"><span className="zd-h697c69a">{"Balogun Market round"}</span>
<h1 className="zd-serif zd-h7091d4a">{"My savers"}</h1></div>
<label className="zd-hfa11101"><span className="zd-he8ea237"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle>
<path d="m20 20-3.5-3.5"></path></svg></span>
<span className="zd-sr-only">{"Search savers"}</span>
<input className="zd-h1173569" type="search" value={V(v.sq)} onChange={E(v.onSq)} placeholder="Search name, ID or stall" /></label>
<div className="zd-h6cae40e">{L(v.sFilters).map((_f, $index) => (<Fragment key={$index}>{T(_f?.on) ? (<><button className="zd-hfb37b13" type="button" onClick={E(_f?.pick)}>{`${S(_f?.label)}`}</button></>) : null}
{" "}
{T(_f?.off) ? (<><button className="zd-h61909c2" type="button" onClick={E(_f?.pick)}>{`${S(_f?.label)}`}</button></>) : null}</Fragment>))}</div>
<div className="zd-h126dfab"><div className="zd-only-narrow">{L(v.sList).map((_v, $index) => (<Fragment key={$index}><button className="zd-hca5898c" type="button" onClick={E(_v?.open)}><span className="zd-hd3a43c2"><svg className="zd-hd98eae6" width="42" height="42" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#EEF1F4" strokeWidth="2.4"></circle>
<circle cx="12" cy="12" r="9" fill="none" stroke="#E3B93C" strokeWidth="2.4" strokeLinecap="round" strokeDasharray={A(_v?.paidDash)}></circle></svg>
<span className="zd-hd4b1861">{`${S(_v?.ini)}`}</span></span>
{" "}
<span className="zd-h00b13b9"><span className="zd-h36b89b4">{`${S(_v?.name)}`}</span>
<span className="zd-label-sm2">{`${S(_v?.stall)} · ${S(_v?.holds)}`}</span></span>
{" "}
<span style={css(`font-size: 11.5px; font-weight: 700; padding: 4px 9px; border-radius: 999px; background: ${S(_v?.pBg)}; color: ${S(_v?.pFg)}; white-space: nowrap`)}>{`${S(_v?.paidLabel)}`}</span></button></Fragment>))}</div>
<div className="zd-only-wide zd-h89a1df4"><table className="zd-nowrap zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"SAVER"}</th>
<th className="zd-th">{"STALL"}</th>
<th className="zd-th">{"HOLDS"}</th>
<th className="zd-th-right">{"BALANCE"}</th>
<th className="zd-th">{"TODAY"}</th>
<th className="zd-hed70e47"><span className="zd-sr-only">{"Collect"}</span></th></tr></thead>
<tbody>{L(v.sList).map((_v, $index) => (<Fragment key={$index}><tr><td className="zd-hd7753e2"><button className="zd-hbde0eb4" type="button" onClick={E(_v?.open)}><span className="zd-ha451684">{`${S(_v?.ini)}`}</span>
<span className="zd-col"><span className="zd-h268c6a4">{`${S(_v?.name)}`}</span>
<span className="zd-label-sm">{`${S(_v?.id)}`}</span></span></button></td>
<td className="zd-h3af2465">{`${S(_v?.stall)}`}</td>
<td className="zd-h7b67a59">{`${S(_v?.holds)}`}</td>
<td className="zd-h7567817">{`${S(_v?.bal)}`}</td>
<td className="zd-hd7753e2"><span style={css(`font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: ${S(_v?.pBg)}; color: ${S(_v?.pFg)}`)}>{`${S(_v?.paidLabel)}`}</span></td>
<td className="zd-h7b67a59"><button className="zd-h88ebf2f" type="button" onClick={E(_v?.collect)}>{"Collect"}</button></td></tr></Fragment>))}</tbody></table></div>
{T(v.sEmpty) ? (<><span className="zd-hbd9f992">{"No saver matches that."}</span></>) : null}</div>
{T(v.hasAdded) ? (<><div className="zd-hd33f8eb"><span className="zd-h4f2dfa2">{"Sent for verification"}</span>
{" "}
{L(v.added).map((_a, $index) => (<Fragment key={$index}><div className="zd-h22228c1"><span className="zd-h3bfddbd">{`${S(_a?.ini)}`}</span>
<span className="zd-h9ac825d"><span className="zd-h36b89b4">{`${S(_a?.name)}`}</span>
<span className="zd-label-sm2">{`${S(_a?.note)}`}</span></span></div></Fragment>))}</div></>) : null}
{" "}
<button className="zd-h3d8dcb7" type="button" onClick={E(v.openAdd)}>{"+ Add a new saver"}</button></div></>) : null}
{" "}
{" "}
{T(v.isHistory) ? (<><div className="zd-h0e8bf78"><div className="zd-h80ebd54"><span className="zd-h697c69a">{"Your collections"}</span>
<h1 className="zd-serif zd-h7091d4a">{"History"}</h1></div>
<div className="zd-h3fa7021"><div className="zd-h7fdddf6"><span className="zd-col"><span className="zd-label-sm2">{"Last 6 market days"}</span>
<span className="zd-serif zd-h7180e3c">{`${S(v.weekTotal)}`}</span></span>
<span className="zd-h61848f0">{`Best day ${S(v.weekBest)}`}</span></div>
<div className="zd-h8180b0a" onMouseMove={E(v.wmk?.onMove)} onClick={E(v.wmk?.onMove)} onMouseLeave={E(v.wmk?.onLeave)}><svg className="zd-ha6aad21" viewBox="0 0 600 150" preserveAspectRatio="none" role="img" aria-label="Collections over the last six market days"><defs><linearGradient id="zdColWaveM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E3B93C" stopOpacity="0.35"></stop>
<stop offset="1" stopColor="#E3B93C" stopOpacity="0"></stop></linearGradient></defs>
<path d={A(v.warea)} fill="url(#zdColWaveM)"></path>
<path d={A(v.wline)} fill="none" stroke="#9A7410" strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke"></path></svg>
{" "}
{T(v.wmk?.hasMark) ? (<><span aria-hidden="true" style={css(`position: absolute; top: 0; bottom: 0; left: ${S(v.wmk?.mx)}; border-left: 1.5px dashed #9A7410; pointer-events: none`)}></span>
<span aria-hidden="true" style={css(`position: absolute; left: ${S(v.wmk?.mx)}; top: ${S(v.wmk?.my)}; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #FFFFFF; border: 3.5px solid #9A7410; box-sizing: border-box; pointer-events: none`)}></span>
<span role="status" style={css(`position: absolute; left: ${S(v.wmk?.tipL)}; top: ${S(v.wmk?.tipT)}; transform: translate(-50%, -100%); margin-top: -14px; background: #1A1205; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 9px; white-space: nowrap; pointer-events: none`)}><span className="zd-he592cb0">{`${S(v.wmk?.tipLabel)}`}</span>
{`${S(v.wmk?.tipVal)}`}</span></>) : null}</div>
<div className="zd-h2f6d2e3" aria-hidden="true">{L(v.weekL).map((_w, $index) => (<Fragment key={$index}><span>{`${S(_w?.t)}`}</span></Fragment>))}</div></div>
<div className="zd-h126dfab"><div className="zd-h030067f"><span className="zd-label-bold">{"Today"}</span>
<span className="zd-hcf2f30a">{`${S(v.todayTotal)}`}</span></div>
{L(v.todayRows).map((_r, $index) => (<Fragment key={$index}><div className="zd-hf7b75b6"><span className="zd-h00b13b9"><span className="zd-h48f8520">{`${S(_r?.name)}`}</span>
<span className="zd-label-sm">{`${S(_r?.time)} · ${S(_r?.method)}`}</span></span>
<span className="zd-h368ccb4"><span className="zd-label-bold">{`${S(_r?.amt)}`}</span>
<span style={css(`font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}; white-space: nowrap`)}>{`${S(_r?.st)}`}</span></span></div></Fragment>))}</div>
{L(v.histDays).map((_d, $index) => (<Fragment key={$index}><div className="zd-h126dfab"><div className="zd-h030067f"><span className="zd-label-bold">{`${S(_d?.label)}`}</span>
<span className="zd-hcf2f30a">{`${S(_d?.total)}`}</span></div>
{L(_d?.rows).map((_r, $index) => (<Fragment key={$index}><div className="zd-hf7b75b6"><span className="zd-h00b13b9"><span className="zd-h48f8520">{`${S(_r?.name)}`}</span>
<span className="zd-label-sm">{`${S(_r?.time)} · ${S(_r?.method)}`}</span></span>
<span className="zd-h368ccb4"><span className="zd-label-bold">{`${S(_r?.amt)}`}</span>
<span style={css(`font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: ${S(_r?.sBg)}; color: ${S(_r?.sFg)}; white-space: nowrap`)}>{`${S(_r?.st)}`}</span></span></div></Fragment>))}
{" "}
<span className="zd-h8c04d11">{"Showing a few of that day’s postings"}</span></div></Fragment>))}</div></>) : null}
{" "}
{" "}
{T(v.isMe) ? (<><div className="zd-h0e8bf78"><div className="zd-h2909d33"><img className="zd-ha4d4dfe" src="/assets/img/fruit-seller-naira.jpg" alt="" />
{" "}
<span className="zd-ha7f05a3">{"IE"}</span>
{" "}
<span className="zd-hdb6af3b"><span className="zd-serif zd-h2531787">{`${S(v.meName)}`}</span>
<span className="zd-h7b04564">{`Collector · ${S(v.meCode)}`}</span></span></div>
<div className="zd-hd16ba7f"><div className="zd-hb0bfd5b"><span className="zd-ink-muted">{"Market"}</span>
<span className="zd-fw-600">{`${S(v.meMarket)}`}</span></div>
<div className="zd-hb0bfd5b"><span className="zd-ink-muted">{"Daily target"}</span>
<span className="zd-fw-600">{`${S(v.meTarget)}`}</span></div>
<div className="zd-hb0bfd5b"><span className="zd-ink-muted">{"Savers on my round"}</span>
<span className="zd-fw-600">{`${S(v.totalN)}`}</span></div>
<div className="zd-h43e23db"><span className="zd-ink-muted">{"Phone"}</span>
<span className="zd-fw-600">{`${S(v.mePhone)}`}</span></div></div>
<div className="zd-hcf17324"><div className="zd-h60496a0"><span className="zd-label-bold">{"Language"}</span>
<div className="zd-h87afb81" role="group" aria-label="Language">{L(v.langs).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; padding: 10px; min-height: 42px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div></div>
<div className="zd-row-c-12"><span className="zd-h9ac825d"><span className="zd-label-bold">{"Waiting to send"}</span>
<span className="zd-label-sm2">{`${S(v.offNote)}`}</span></span>
<button type="button" role="switch" aria-checked={A(v.offSwitch?.on)} aria-label="Send the collections saved on this phone" onClick={E(v.toggleOffline)} style={css(`border: 0; cursor: pointer; width: 50px; height: 30px; border-radius: 999px; padding: 3px; background: ${S(v.offSwitch?.track)}; display: inline-flex; justify-content: ${S(v.offSwitch?.just)}; flex: 0 0 auto`)}><span className="zd-h6be5106"></span></button></div></div>
<button className="zd-hdfc47e7" type="button" onClick={E(v.changePin)}>{"Change my PIN"}</button>
{" "}
<button className="zd-h0acdbf2" type="button" onClick={E(v.signOut)}>{"Sign out"}</button></div></>) : null}
{" "}
{" "}
{T(v.isHand) ? (<><div className="zd-hd8168f5"><div className="zd-row-c-10"><button className="zd-h5ce9f5c" type="button" onClick={E(v.goTab?.today)} aria-label="Back to today">{"←"}</button>
<h1 className="zd-serif zd-h4e8c3e9">{"Hand in cash"}</h1></div>
<div className="zd-h47ef9bb"><span className="zd-h7b04564">{"Collected today"}</span>
<span className="zd-serif zd-hc10c142">{`${S(v.got)}`}</span>
<div className="zd-hb6a1447"><span className="zd-h743f3f5"><span className="zd-he62b6dd">{"Cash"}</span>
<span className="zd-h2b24b94">{`${S(v.cash)}`}</span></span>
<span className="zd-h743f3f5"><span className="zd-he62b6dd">{"Already by transfer"}</span>
<span className="zd-h2b24b94">{`${S(v.transfer)}`}</span></span></div></div>
{T(v.handNot) ? (<><div className="zd-hd3aa3a9"><div className="zd-h60496a0"><span className="zd-label-bold">{"How are you handing it in?"}</span>
<div className="zd-h87afb81" role="group" aria-label="How you hand it in">{L(v.hMethods).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; padding: 10px; min-height: 42px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div></div>
<label className="zd-hb3da2aa">{"Cash you’re handing in (₦)"}
<input className="zd-h58ab112" type="text" inputMode="numeric" value={V(v.hAmount)} onChange={E(v.onHAmount)} /></label>
{" "}
<span style={css(`font-size: 13px; font-weight: 600; color: ${S(v.hDiffFg)}`)}>{`${S(v.hDiff)}`}</span>
{" "}
<button className="zd-h5c03a6a" type="button" onClick={E(v.hSubmit)}>{"Send to the office"}</button></div></>) : null}
{" "}
{T(v.handPending) ? (<><div className="zd-h9d2ae60"><span className="zd-he4c3d41">{`${S(v.handed)} sent`}</span>
<span className="zd-hc9cb3e6">{"Waiting for the office to confirm they received it. You’ll get an SMS once it’s confirmed."}</span>
<button className="zd-h4a10c86" type="button" onClick={E(v.hUndo)} hidden>{"Made a mistake? Change it"}</button></div></>) : null}</div></>) : null}
{" "}
{" "}
{T(v.isPay) ? (<><div className="zd-hd8168f5"><div className="zd-row-c-10"><button className="zd-h5ce9f5c" type="button" onClick={E(v.goTab?.today)} aria-label="Back to today">{"←"}</button>
<h1 className="zd-serif zd-h4e8c3e9">{"To deliver"}</h1></div>
<span className="zd-hd5b2d18">{"The office approved these. Ask the saver for the 4-digit code we sent them by SMS before you hand over."}</span>
<div className="zd-only-narrow">{L(v.payouts).map((_p, $index) => (<Fragment key={$index}><div className="zd-h538912c"><div className="zd-row-c-10"><span className="zd-h9ac825d"><span className="zd-h3f0a047">{`${S(_p?.name)}`}</span>
<span className="zd-label-sm2">{`${S(_p?.stall)} · ${S(_p?.ref)}`}</span></span>
<span style={css(`font-size: 11.5px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: ${S(_p?.tBg)}; color: ${S(_p?.tFg)}`)}>{`${S(_p?.type)}`}</span></div>
<span className="zd-serif zd-h7180e3c">{`${S(_p?.amt)}`}</span>
{" "}
{T(_p?.todo) ? (<><div className="zd-h3e74176"><label className="zd-h54c91af">{"Saver’s code"}
<input className="zd-hd8b2d5d" type="text" inputMode="numeric" maxLength="4" value={V(_p?.code)} onChange={E(_p?.onCode)} placeholder="0000" /></label>
{T(_p?.codeOk) ? (<><button className="zd-hc44dfc3" type="button" onClick={E(_p?.deliver)}>{"Mark delivered"}</button></>) : null}
{T(_p?.codeBad) ? (<><button className="zd-h2c9825d" type="button" disabled>{"Mark delivered"}</button></>) : null}</div></>) : null}
{" "}
{T(_p?.done) ? (<><div className="zd-h3d633d2"><span>{"Delivered · code checked"}</span>
<button className="zd-h3724379" type="button" onClick={E(_p?.undo)}>{"Undo"}</button></div></>) : null}</div></Fragment>))}</div>
<div className="zd-only-wide zd-h89a1df4"><table className="zd-nowrap zd-table"><thead><tr className="zd-h9afc002"><th className="zd-th">{"SAVER"}</th>
<th className="zd-th">{"WHAT"}</th>
<th className="zd-th">{"AMOUNT"}</th>
<th className="zd-th">{"SAVER’S CODE"}</th>
<th className="zd-hed70e47"><span className="zd-sr-only">{"Action"}</span></th></tr></thead>
<tbody>{L(v.payouts).map((_p, $index) => (<Fragment key={$index}><tr><td className="zd-td"><span className="zd-col"><span className="zd-fw-600">{`${S(_p?.name)}`}</span>
<span className="zd-label-sm">{`${S(_p?.stall)} · ${S(_p?.id)}`}</span></span></td>
<td className="zd-td"><span style={css(`font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: ${S(_p?.tBg)}; color: ${S(_p?.tFg)}`)}>{`${S(_p?.type)}`}</span></td>
<td className="zd-he5aabfb">{`${S(_p?.amt)}`}</td>
<td className="zd-td">{T(_p?.todo) ? (<><input className="zd-h466f24f" type="text" inputMode="numeric" maxLength="4" aria-label="Saver’s code" value={V(_p?.code)} onChange={E(_p?.onCode)} placeholder="0000" /></>) : null}
{T(_p?.done) ? (<><span className="zd-h4374401">{"Checked"}</span></>) : null}</td>
<td className="zd-h7a41850">{T(_p?.todo) ? (<>{T(_p?.codeOk) ? (<><button className="zd-h00f5b61" type="button" onClick={E(_p?.deliver)}>{"Mark delivered"}</button></>) : null}
{T(_p?.codeBad) ? (<><button className="zd-h42b0f06" type="button" disabled>{"Mark delivered"}</button></>) : null}</>) : null}
{T(_p?.done) ? (<><span className="zd-h9956d4b"><span className="zd-he93de63">{"Delivered"}</span>
<button className="zd-h3724379" type="button" onClick={E(_p?.undo)}>{"Undo"}</button></span></>) : null}</td></tr></Fragment>))}</tbody></table></div></div></>) : null}</div>
<nav aria-label="Collector" className="zd-tabbar zd-hbb1d6ef"><button type="button" onClick={E(v.nv?.today?.go)} aria-current={A(v.nv?.today?.cur)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; display: flex; flex-direction: column; align-items: center; gap: 4px; min-height: 52px; justify-content: center; color: ${S(v.nv?.today?.fg)}; font-weight: ${S(v.nv?.today?.fw)}; font-size: 11.5px`)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"></path></svg>
{"Today"}
<span style={css(`width: 5px; height: 5px; border-radius: 50%; background: ${S(v.nv?.today?.dot)}`)}></span></button>
{" "}
<button type="button" onClick={E(v.nv?.savers?.go)} aria-current={A(v.nv?.savers?.cur)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; display: flex; flex-direction: column; align-items: center; gap: 4px; min-height: 52px; justify-content: center; color: ${S(v.nv?.savers?.fg)}; font-weight: ${S(v.nv?.savers?.fw)}; font-size: 11.5px`)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"></circle>
<path d="M2.5 20a6.5 6.5 0 0 1 13 0M17 11a2.5 2.5 0 1 0 0-5M16 14.2a5 5 0 0 1 5.5 5.3"></path></svg>
{"Savers"}
<span style={css(`width: 5px; height: 5px; border-radius: 50%; background: ${S(v.nv?.savers?.dot)}`)}></span></button>
{" "}
<span className="zd-h716ddb9">{T(v.canWrite) ? (<><button className="zd-h1ced5be" type="button" onClick={E(v.openCollect)} aria-label="Collect money"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></button></>) : null}</span>
{" "}
<button type="button" onClick={E(v.nv?.history?.go)} aria-current={A(v.nv?.history?.cur)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; display: flex; flex-direction: column; align-items: center; gap: 4px; min-height: 52px; justify-content: center; color: ${S(v.nv?.history?.fg)}; font-weight: ${S(v.nv?.history?.fw)}; font-size: 11.5px`)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 7v5l3 2M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"></path></svg>
{"History"}
<span style={css(`width: 5px; height: 5px; border-radius: 50%; background: ${S(v.nv?.history?.dot)}`)}></span></button>
{" "}
<button type="button" onClick={E(v.nv?.me?.go)} aria-current={A(v.nv?.me?.cur)} style={css(`border: 0; background: transparent; cursor: pointer; font: inherit; display: flex; flex-direction: column; align-items: center; gap: 4px; min-height: 52px; justify-content: center; color: ${S(v.nv?.me?.fg)}; font-weight: ${S(v.nv?.me?.fw)}; font-size: 11.5px`)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle>
<path d="M4 21a8 8 0 0 1 16 0"></path></svg>
{"Me"}
<span style={css(`width: 5px; height: 5px; border-radius: 50%; background: ${S(v.nv?.me?.dot)}`)}></span></button></nav>
{" "}
{T(v.hasSheet) ? (<><div className="zd-sheet zd-h1b4c9a9"><div role="dialog" aria-modal="true" aria-label="Saver details" className="zd-sheet-in zd-h235aafc"><span className="zd-h974808a" aria-hidden="true"></span>
<div className="zd-row-c-12"><span className="zd-h13e73d9">{`${S(v.sh?.ini)}`}</span>
<span className="zd-h9ac825d"><span className="zd-serif zd-h52a9726">{`${S(v.sh?.name)}`}</span>
<span className="zd-label-sm2">{`${S(v.sh?.id)} · ${S(v.sh?.stall)}`}</span></span>
<button className="zd-h2b9e202" type="button" onClick={E(v.closeSheet)} aria-label="Close">{"×"}</button></div>
<div className="zd-hb6a1447"><span className="zd-hdccffc9"><span className="zd-label-sm">{"Balance"}</span>
<span className="zd-hec8fd8d">{`${S(v.sh?.bal)}`}</span></span>
<span className="zd-hdccffc9"><span className="zd-label-sm">{"Holds"}</span>
<span className="zd-hec8fd8d">{`${S(v.sh?.holds)}`}</span></span></div>
<div className="zd-col-6"><span className="zd-h591f4eb"><span className="zd-fw-600">{"Last paid"}</span>
<span className="zd-ink-muted">{`${S(v.sh?.lastPaid)}`}</span></span></div>
<div className="zd-col"><span className="zd-h87ea855">{"Last payments"}</span>
{L(v.shPays).map((_p, $index) => (<Fragment key={$index}><div className="zd-hd0589eb"><span className="zd-col"><span className="zd-ink-slate">{`${S(_p?.d)}`}</span>
<span className="zd-hbe93f99">{`${S(_p?.st)}`}</span></span>
<span className="zd-h64db568">{`${S(_p?.a)}`}</span></div></Fragment>))}</div>
{T(v.sh?.canWdr) ? (<><button className="zd-h5bd6008" type="button" onClick={E(v.sh?.askWdr)}>{"Ask for a payout"}</button></>) : null}
{" "}
<div className="zd-hc1adcd7"><a className="zd-h86d9db0" href={A(v.sh?.tel)}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={A(v.ICN?.phone)}></path></svg>
{"Call"}</a>
<button className="zd-ha7cd6a7" type="button" onClick={E(v.sh?.collect)}>{"Collect money"}</button></div></div></div></>) : null}
{" "}
{" "}
{T(v.colOpen) ? (<><div role="dialog" aria-modal="true" aria-label="Collect money" className="zd-full zd-h9d03002"><div className="zd-h69e7406"><button className="zd-h99b3a6f" type="button" onClick={E(v.closeOv)} aria-label="Close">{"×"}</button>
<span className="zd-serif zd-h2531787">{"Collect money"}</span></div>
{T(v.cPick) ? (<><div className="zd-hab83a51"><label className="zd-hfa11101"><span className="zd-he8ea237"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#9A7410" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle>
<path d="m20 20-3.5-3.5"></path></svg></span>
<span className="zd-sr-only">{"Find a saver"}</span>
<input className="zd-h4eb0e18" type="search" value={V(v.cq)} onChange={E(v.onCq)} placeholder="Who is paying? Name, ID or stall" /></label>
{" "}
<span className="zd-label-sm2">{"Not paid today come first"}</span>
<div className="zd-hce2375b">{L(v.pickList).map((_v, $index) => (<Fragment key={$index}><button className="zd-h3c4aa14" type="button" onClick={E(_v?.pick)}><span className="zd-h3a269c3">{`${S(_v?.ini)}`}</span>
<span className="zd-h00b13b9"><span className="zd-h36b89b4">{`${S(_v?.name)}`}</span>
<span className="zd-label-sm2">{`${S(_v?.stall)} · ${S(_v?.holds)}`}</span></span>
<span style={css(`font-size: 11px; font-weight: 700; padding: 4px 9px; border-radius: 999px; background: ${S(_v?.pBg)}; color: ${S(_v?.pFg)}; white-space: nowrap`)}>{`${S(_v?.paidLabel)}`}</span></button></Fragment>))}
{" "}
{T(v.pickEmpty) ? (<><span className="zd-h88d8fe3">{"No saver matches that."}</span></>) : null}</div></div></>) : null}
{" "}
{T(v.cAmt) ? (<><div className="zd-h05b1f76"><div className="zd-h53572b6"><span className="zd-h3aa8aad">{`${S(v.cs?.ini)}`}</span>
<span className="zd-h9ac825d"><span className="zd-h3f0a047">{`${S(v.cs?.name)}`}</span>
<span className="zd-label-sm2">{`${S(v.cAcctName)} · ${S(v.cs?.daily)}`}</span></span>
<button className="zd-hfff00d2" type="button" onClick={E(v.cBack)}>{"Change"}</button></div>
{T(v.cHasPkg) ? (<><div className="zd-col-6"><span className="zd-label-bold">{"Which card?"}</span>
<div className="zd-hf5eff6b" role="group" aria-label="Which card">{L(v.cTargets).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; padding: 10px; min-height: 44px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div></div></>) : null}
{" "}
<div className="zd-col-6"><span className="zd-label-bold">{"How many days?"}</span>
<div className="zd-days-step"><button className="zd-days-btn" type="button" onClick={E(v.cDown)} aria-label="One day fewer">{"−"}</button>
<input className="zd-hbcf9dfa zd-days-input" type="text" inputMode="numeric" id="c-days" aria-label="Days" value={V(v.cAmount)} onChange={E(v.onCAmount)} />
<button className="zd-days-btn" type="button" onClick={E(v.cUp)} aria-label="One day more">{"+"}</button></div>
<span className="zd-days-total">{`${S(v.cAmountT)}`}</span>
{T(v.cSpills) ? (<><span className="zd-label-sm2">{`${S(v.cSpillNote)}`}</span></>) : null}
{T(v.cTooMany) ? (<><span className="zd-days-bad">{`${S(v.cTooManyNote)}`}</span></>) : null}</div>
<div className="zd-h60496a0"><span className="zd-label-bold">{"Quick picks"}</span>
<div className="zd-h9db353f">{L(v.cChips).map((_c, $index) => (<Fragment key={$index}><button type="button" onClick={E(_c?.pick)} style={css(`cursor: pointer; font: inherit; font-size: 13px; font-weight: 600; padding: 7px 12px; min-height: 36px; border-radius: 999px; border: 1px solid ${S(_c?.bd)}; background: ${S(_c?.bg)}; color: ${S(_c?.fg)}`)}>{`${S(_c?.label)}`}</button></Fragment>))}</div></div>
<div className="zd-col-6"><span className="zd-label-bold">{"How did they pay?"}</span>
<div className="zd-hf5eff6b" role="group" aria-label="Payment method">{L(v.cMethods).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; padding: 10px; min-height: 44px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div></div></div>
<div className="zd-hfa6542b"><span className="zd-hef3ca9a">{`${S(v.cSummary)}`}</span>
{T(v.cOk) ? (<><button className="zd-h5c03a6a" type="button" onClick={E(v.cPost)}>{`Collect ${S(v.cAmountT)}`}</button></>) : null}
{T(v.cNotOk) ? (<><button className="zd-hb42a9f6" type="button" disabled>{"Say how many days"}</button></>) : null}</div></>) : null}
{" "}
{T(v.cDone) ? (<><div className="zd-hec95725"><span className="zd-h1f2d9df"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg></span>
{" "}
<span className="zd-hand zd-h9789104">{"Money don enter!"}</span>
{" "}
<span className="zd-serif zd-h42bdace">{`${S(v.last?.amt)}`}</span>
{" "}
<span className="zd-h5cc15a5">{`from ${S(v.last?.name)}`}</span>
<div className="zd-h901a0c6"><div className="zd-h141a9d3"><span className="zd-ink-muted">{"Reference"}</span>
<span className="zd-fw-600">{`${S(v.last?.ref)}`}</span></div>
<div className="zd-h141a9d3"><span className="zd-ink-muted">{"Into"}</span>
<span className="zd-fw-600">{`${S(v.last?.into)}`}</span></div>
<div className="zd-h141a9d3"><span className="zd-ink-muted">{"Covers"}</span>
<span className="zd-fw-600">{`${S(v.last?.days)} · ${S(v.last?.method)}`}</span></div>
<div className="zd-h17202e9"><span className="zd-ink-muted">{"Status"}</span>
<span style={css(`font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 999px; background: ${S(v.last?.sBg)}; color: ${S(v.last?.sFg)}`)}>{`${S(v.last?.st)}`}</span></div></div>
{T(v.smsNot) ? (<><button className="zd-h5bd6008" type="button" onClick={E(v.sendSms)}>{`Send SMS receipt to ${S(v.cs?.first)}`}</button></>) : null}
{" "}
{T(v.smsSent) ? (<><span className="zd-h312cc41" role="status">{"Receipt sent by SMS"}</span></>) : null}
<div className="zd-hcd0bc51"><button className="zd-h57da7da" type="button" onClick={E(v.closeOv)}>{"Done"}</button>
<button className="zd-h1a74e07" type="button" onClick={E(v.collectNext)}>{"Collect next"}</button></div></div></>) : null}</div></>) : null}
{" "}
{" "}
{T(v.wdrOpen) ? (<><div role="dialog" aria-modal="true" aria-label="Ask for a payout" className="zd-full zd-h9d03002"><div className="zd-h69e7406"><button className="zd-h99b3a6f" type="button" onClick={E(v.closeOv)} aria-label="Close">{"\u00d7"}</button>
<span className="zd-serif zd-h2531787">{"Ask for a payout"}</span></div>
{T(v.wForm) ? (<><div className="zd-hcb8eee2"><div className="zd-h53572b6"><span className="zd-h3aa8aad">{`${S(v.ws?.ini)}`}</span>
<span className="zd-h9ac825d"><span className="zd-h3f0a047">{`${S(v.ws?.name)}`}</span>
<span className="zd-label-sm2">{`${S(v.ws?.id)} \u00b7 ${S(v.ws?.stall)}`}</span></span></div>
<span className="zd-hdfcc5dd">{"This goes to the office as a request. Nothing is paid until they approve it."}</span>
{T(v.wNoCards) ? (<><span className="zd-label-sm2">{"None of their cards has money on it yet."}</span></>) : null}
{" "}
{T(v.wPickCard) ? (<><div className="zd-col-6"><span className="zd-label-bold">{"Off which card?"}</span>
<div className="zd-hf5eff6b" role="group" aria-label="Which card">{L(v.wCards).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; padding: 10px; min-height: 44px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div></div></>) : null}
{" "}
{T(v.wHasCards) ? (<><div className="zd-col-6"><span className="zd-label-bold">{"How much?"}</span>
<input className="zd-h01a4431" type="text" inputMode="numeric" aria-label="Amount" value={V(v.wAmount)} onChange={E(v.onWAmount)} placeholder="0" />
<span className="zd-label-sm2">{`${S(v.wCardName)} has ${S(v.wAvail)} on it`}</span>
<button className="zd-h5bd6008" type="button" onClick={E(v.wAll)}>{`Take all \u2014 ${S(v.wAvail)}`}</button>
{T(v.wOver) ? (<><span className="zd-days-bad">{`${S(v.wOverNote)}`}</span></>) : null}
{T(v.wWhole) ? (<><span className="zd-label-sm2">{"This closes the card."}</span></>) : null}
{T(v.wPart) ? (<><span className="zd-label-sm2">{"The card keeps running with what is left."}</span></>) : null}</div>
{" "}
<div className="zd-col-6"><span className="zd-label-bold">{"How do they want it?"}</span>
<div className="zd-hf5eff6b" role="group" aria-label="Payout method">{L(v.wMethods).map((_o, $index) => (<Fragment key={$index}><button type="button" onClick={E(_o?.pick)} aria-pressed={A(_o?.pressed)} style={css(`flex: 1; border: 0; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; padding: 10px; min-height: 44px; border-radius: 9px; background: ${S(_o?.bg)}; color: ${S(_o?.fg)}; box-shadow: ${S(_o?.sh)}`)}>{`${S(_o?.label)}`}</button></Fragment>))}</div></div>
{" "}
{T(v.wTransfer) ? (<><label className="zd-h05ef46d">{"Bank"}
<input className="zd-h01a4431" type="text" value={V(v.wBank)} onChange={E(v.onWBank)} placeholder="e.g. First Bank" /></label>
{" "}
<label className="zd-h05ef46d">{"Account number"}
<input className="zd-h01a4431" type="text" inputMode="numeric" value={V(v.wAcctNo)} onChange={E(v.onWAcctNo)} placeholder="10 digits" /></label></>) : null}</>) : null}</div>
<div className="zd-h4d5e817">{T(v.hasError) ? (<><span className="zd-days-bad" role="alert">{`${S(v.error)}`}</span></>) : null}
{" "}
{T(v.wOk) ? (<><button className="zd-h02aa8e5" type="button" onClick={E(v.wSubmit)}>{`${S(v.wSubmitLabel)}`}</button></>) : null}
{T(v.wNotOk) ? (<><button className="zd-h3f3ded5" type="button" disabled>{`${S(v.wSubmitLabel)}`}</button></>) : null}</div></>) : null}
{" "}
{T(v.wSent) ? (<><div className="zd-hc3bc6f3"><span className="zd-h1f2d9df"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg></span>
<span className="zd-serif zd-h7180e3c">{"Sent to the office"}</span>
<div className="zd-h901a0c6"><div className="zd-h141a9d3"><span className="zd-ink-muted">{"Reference"}</span>
<span className="zd-fw-600">{`${S(v.wRef)}`}</span></div>
<div className="zd-h141a9d3"><span className="zd-ink-muted">{"Can be paid from"}</span>
<span className="zd-fw-600">{`${S(v.wPayable)}`}</span></div></div>
<span className="zd-h912ebb2">{`${S(v.wSentNote)}`}</span>
<button className="zd-hb43911e" type="button" onClick={E(v.closeOv)}>{"Done"}</button></div></>) : null}</div></>) : null}
{" "}
{T(v.addOpen) ? (<><div role="dialog" aria-modal="true" aria-label="Add a new saver" className="zd-full zd-h9d03002"><div className="zd-h69e7406"><button className="zd-h99b3a6f" type="button" onClick={E(v.closeOv)} aria-label="Close">{"\u00d7"}</button>
<span className="zd-serif zd-h2531787">{"Add a new saver"}</span>
{T(v.aForm) ? (<><span className="zd-wiz-step">{`${S(v.aStepNo)}`}</span></>) : null}</div>
{T(v.aForm) ? (<><div className="zd-hcb8eee2">{T(v.aWho) ? (<><span className="zd-hdfcc5dd">{"Take their details down here while you are with them. The office checks it and approves."}</span>
{" "}
<NameFields value={v.aNm} onChange={v.onANm} labelClass="zd-h05ef46d" inputClass="zd-h01a4431" />
{" "}
<label className="zd-h05ef46d">{"Phone number"}
<input className="zd-h01a4431" type="tel" inputMode="numeric" value={V(v.A?.phone)} onChange={E(v.onAPhone)} placeholder="0803 000 0000" /></label>
{" "}
<label className="zd-h05ef46d">{"Stall or shop"}
<input className="zd-h01a4431" type="text" value={V(v.A?.stall)} onChange={E(v.onAStall)} placeholder="e.g. Block C, Stall 14" /></label>
{" "}
<label className="zd-h05ef46d">{"What do they sell?"}
<input className="zd-h01a4431" type="text" value={V(v.A?.trade)} onChange={E(v.onATrade)} placeholder="e.g. Tomatoes" /></label></>) : null}
{" "}
{T(v.aId) ? (<><span className="zd-hdfcc5dd">{"Both are optional \u2014 send them without if they do not have them on them."}</span>
{" "}
<label className="zd-h05ef46d">{"BVN"}
<input className="zd-h01a4431" type="text" inputMode="numeric" value={V(v.A?.bvn)} onChange={E(v.onABvn)} placeholder="11 digits" /></label>
{T(v.aBvnBad) ? (<><span className="zd-days-bad">{`${S(v.aBvnNote)}`}</span></>) : null}
{" "}
<label className="zd-h05ef46d">{"NIN"}
<input className="zd-h01a4431" type="text" inputMode="numeric" value={V(v.A?.nin)} onChange={E(v.onANin)} placeholder="11 digits" /></label>
{T(v.aNinBad) ? (<><span className="zd-days-bad">{`${S(v.aNinNote)}`}</span></>) : null}
{" "}
<p className="zd-label-sm2">{"Their photograph is taken at the office, or here once you have signal \u2014 a picture is too big to keep on the phone."}</p></>) : null}
{" "}
{T(v.aWhere) ? (<><label className="zd-h05ef46d">{"State of origin"}
<select className="zd-h01a4431" value={V(v.A?.origin)} onChange={E(v.onAOrigin)}><option value="">{"Not given"}</option>
{L(v.aStates).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
{" "}
<label className="zd-h05ef46d">{"Local government of origin"}
<select className="zd-h01a4431" disabled={B(v.aNoOrigin)} value={V(v.A?.lga)} onChange={E(v.onALga)}><option value="">{"Not given"}</option>
{L(v.aLgas).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
{" "}
<label className="zd-h05ef46d">{"State of residence"}
<select className="zd-h01a4431" value={V(v.A?.residence)} onChange={E(v.onAResidence)}><option value="">{"Not given"}</option>
{L(v.aStates).map((_o, $index) => (<Fragment key={$index}><option value={A(_o?.v)}>{`${S(_o?.label)}`}</option></Fragment>))}</select></label>
{" "}
<label className="zd-h05ef46d">{"Home address"}
<input className="zd-h01a4431" type="text" value={V(v.A?.address)} onChange={E(v.onAAddress)} placeholder="Where they sleep, not the stall" /></label></>) : null}
{" "}
{T(v.aCheck) ? (<><span className="zd-hdfcc5dd">{"Read it back to them before you send it."}</span>
<div className="zd-wiz-review">{L(v.aReview).map((_r, $index) => (<Fragment key={$index}><div className="zd-wiz-row"><span className="zd-label-sm">{`${S(_r?.label)}`}</span>
<span style={css(`font-weight: 600; text-align: right; color: ${S(_r?.muted ? '#94A3B8' : '#1A1205')}`)}>{`${S(_r?.value)}`}</span></div></Fragment>))}</div></>) : null}</div>
<div className="zd-h4d5e817">{T(v.hasError) ? (<><span className="zd-days-bad" role="alert">{`${S(v.error)}`}</span></>) : null}
<div className="zd-wiz-foot">{T(v.aHasBack) ? (<><button className="zd-h5bd6008" type="button" onClick={E(v.aBack)}>{"Back"}</button></>) : null}
{T(v.aCheck) ? (<>{T(v.aOk) ? (<><button className="zd-h02aa8e5" type="button" onClick={E(v.aSubmit)}>{`${S(v.aSendLabel)}`}</button></>) : null}
{T(v.aNotOk) ? (<><button className="zd-h3f3ded5" type="button" disabled>{"Check their name and phone"}</button></>) : null}</>) : (<>{T(v.aStepOk) ? (<><button className="zd-h02aa8e5" type="button" onClick={E(v.aNext)}>{`${S(v.aNextLabel)}`}</button></>) : null}
{T(v.aStepNotOk) ? (<><button className="zd-h3f3ded5" type="button" disabled>{`${S(v.aNextLabel)}`}</button></>) : null}</>)}</div></div></>) : null}
{" "}
{T(v.aSent) ? (<><div className="zd-hc3bc6f3"><span className="zd-h1f2d9df"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg></span>
<span className="zd-serif zd-h7180e3c">{`${S(v.aSentTitle)}`}</span>
<span className="zd-h912ebb2">{`${S(v.aSentNote)}`}</span>
<button className="zd-hb43911e" type="button" onClick={E(v.closeOv)}>{"Done"}</button></div></>) : null}</div></>) : null}
{" "}
{T(v.toastOn) ? (<><div className="zd-ha9f1256 zd-toast" role="status"><span className="zd-hd2dc0a7">{`${S(v.toast)}`}</span>
<button className="zd-h8b80e4f" type="button" onClick={E(v.closeToast)} aria-label="Dismiss">{"×"}</button></div></>) : null}</div></div>
</>
), "/collector/login");
