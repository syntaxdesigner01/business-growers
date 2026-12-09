// @ts-nocheck
/* eslint-disable */
"use client";
// Generated from views/Main.html by scripts/convert-view.mjs. This file is the source from now on.
import { Fragment } from "react";
import { A, B, C, DCLogic, E, L, NOOP, R, S, T, V, createView, css } from "@/lib/client/dc";
import { ZD } from "@/lib/client/zd-api";
import "@/lib/client/zd-charts";

class Component extends DCLogic {
 constructor(props) {
 super(props);
 this.state = { menu: false, product: 'individual_savings', amount: 50000, term: 0, open: 0, faqCat: 'all', ti: 0, sp: 0 };
 }
 componentDidMount() {
 const start = () => {
 if (this._ran) return;
 this._ran = true;
 const t0 = performance.now();
 const tick = (now) => {
 const k = Math.min(1, (now - t0) / 1600);
 this.setState({ sp: 1 - Math.pow(1 - k, 3) });
 if (k < 1) this._raf = requestAnimationFrame(tick);
 };
 this._raf = requestAnimationFrame(tick);
 };
 if (this._statsEl && typeof IntersectionObserver !== 'undefined') {
 this._io = new IntersectionObserver((entries) => {
 if (entries.some((e) => e.isIntersecting)) { start(); this._io.disconnect(); }
 }, { threshold: 0.3 });
 this._io.observe(this._statsEl);
 } else {
 start();
 }
 this.startTestiAutoplay(3);
 }
 componentWillUnmount() {
 if (this._raf) cancelAnimationFrame(this._raf);
 if (this._io) this._io.disconnect();
 if (this._testiTimer) clearInterval(this._testiTimer);
 }
 startTestiAutoplay(count) {
 if (this._testiTimer) clearInterval(this._testiTimer);
 this._testiTimer = setInterval(() => {
 this.setState((s) => ({ ti: (s.ti + 1) % count }));
 this.playTestiAnim(1);
 }, 5000);
 }
 playTestiAnim(dir) {
 if (!this._tCard || typeof this._tCard.animate !== 'function') return;
 const dx = dir > 0 ? 40 : -40;
 this._tCard.animate([
 { transform: 'translateX(' + dx + 'px)', opacity: 0.45 },
 { transform: 'translateX(0)', opacity: 1 }
 ], { duration: 420, easing: 'cubic-bezier(.22,.61,.36,1)' });
 }
 renderVals() {
 const s = this.state;
 const fmt = (n) => '₦' + Math.round(n).toLocaleString('en-NG');
 // The eight products, with their terms and flat rates — the client's agreement,
 // the same figures as database/schema.sql's product_terms seed. There is no fee
 // anywhere: a saver collects their amount plus whatever interest the term earned.
 const PRODUCTS = [
 { k: 'individual_savings', name: 'Individual savings', blurb: 'Save any amount, any time. No agreed period, no interest.', terms: [[0, 0, 'At will']] },
 { k: 'group_savings', name: 'Group savings', blurb: 'A group saves together as one account. Keep it for a period and earn, or withdraw at will.', terms: [[0, 0, 'At will'], [6, 2, '6 months'], [12, 4, '1 year']] },
 { k: 'fixed_savings', name: 'Fixed savings', blurb: 'Save towards an agreed period: 6 months or 1 year.', terms: [[6, 2, '6 months'], [12, 4, '1 year']] },
 { k: 'target_savings', name: 'Target savings', blurb: 'Set the amount you are aiming for. No fixed period.', terms: [[0, 4, 'Until your target']] },
 { k: 'fixed_deposit', name: 'Fixed deposit', blurb: 'Put a lump sum down for 6 months or 1 year.', terms: [[6, 6, '6 months'], [12, 15, '1 year']] },
 { k: 'food_basket', name: 'Food basket', blurb: 'Save towards a basket of foodstuff and collect the items, or cash out in full.', terms: [[0, 0, 'Until paid']] },
 { k: 'micro_credit', name: 'Micro credit', blurb: 'A loan to you or your group, over an agreed period, 4% flat.', terms: [[0, 4, 'Agreed period']] },
 { k: 'business_goal', name: 'Business goal', blurb: 'We buy the commodity or property for you; you pay back in instalments.', terms: [[0, 50, 'Instalments']] }
 ];
 const product = PRODUCTS.find((p) => p.k === s.product) || PRODUCTS[0];
 const term = product.terms.find((t) => t[0] === s.term) || product.terms[0];
 const rate = term[1];
 const interest = Math.round(s.amount * rate / 100);
 const payout = s.amount + interest;
 const t = {
 heroTitle: 'Big dreams begin with small small savings',
 heroSub: 'Save wetin you like, anytime you like \u2014 or pick a plan with interest. Our collector go come your shop, record every naira, and you collect everything, no fee. No wahala.',
 cta1: 'START SAVING',
 cta3: 'Plan your savings',
 aboutA: 'Helping everyday people',
 aboutAccent: 'save',
 aboutB: 'and grow, small by small',
 calcA: 'See how small small go turn',
 calcAccent: 'big',
 calcB: 'at month end',
 plansTitle: 'A saving plan for every hustle',
 trustA: 'Every naira,',
 trustAccent: 'we write am down',
 testiA: 'Wetin our savers',
 testiAccent: 'dey talk',
 faqA: 'Questions wey people',
 faqAccent: 'dey ask',
 faqSub: 'Everything you need to know before you start saving with Business Growers.',
 marketsA: 'Markets our collectors',
 marketsAccent: 'dey visit',
 ctaTitle: 'Oya, start saving tomorrow morning'
 };
 // The eight real products, each paired with one of the four market photos already in
 // the design (a photo per product would need four more images than the canvas has).
 const planData = [
 ['1734255620882-77378ba420bb', 'Watermelon seller with a wheelbarrow', 'Individual savings', 'Save any amount, any time. No agreed period, no interest.', 'No interest', 0],
 ['1687422808289-e721259c9eb4', 'Tailor working at a sewing machine', 'Fixed savings', '6 months at 2%, or 1 year at 4% \u2014 flat.', '2\u20134%', 1],
 ['1688240817677-d28b8e232dd4', 'Carpenter shaping wood', 'Fixed deposit', 'Put a lump sum down for 6 months at 6%, or 1 year at 15%.', '6\u201315%', 2],
 ['1647616927583-1d44a79a38a5', 'Family of three smiling together', 'Group savings', 'Save together as one account. At will, or 6mo·2% / 1yr·4%.', 'Up to 4%', 3]
 ];
 const img = (id) => 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=700&q=75';
 const faqData = [
 ['start', 'What is the smallest amount I can save?', 'Save wetin you like, anytime you like. There is no agreed daily amount and no fixed day — you choose how much and when, and it can be different every time you pay.'],
 ['start', 'How do I join Business Growers?', 'Call or WhatsApp us, visit our office, or tell any Business Growers collector you see for your market. We go register you, and the office go help you open whichever of our eight products fit your need.'],
 ['start', 'Which product is for me?', 'Individual savings if you just want to keep money small small, no interest, withdraw anytime. Fixed savings or fixed deposit if you want a term and interest (6 months or 1 year). Target savings if you have an amount in mind, no deadline. Group savings if your union or group wants to save together. Food basket if you want foodstuff at the end. Micro credit or business goal if you need a loan.'],
 ['withdraw', 'When can I collect my money?', 'Individual, target and group savings, and food baskets, you fit collect any time. Fixed savings and fixed deposit pay out at the end of the agreed term — 6 months or 1 year — with the interest added, no deduction.'],
 ['withdraw', 'Can I withdraw before the term done?', 'Yes. Give us 48 hours notice through your collector or the office. If you take it before a fixed term is done, you go collect everything you put in, just without the interest — no penalty on top.'],
 ['withdraw', 'Can I roll it over instead of collecting?', 'Yes, no wahala. At the end of the term, tell us to roll it over into a new one. No fee for rolling over.'],
 ['fees', 'How much does it cost?', 'Nothing. There is no joining fee, no monthly fee, no cash-out fee and nothing is ever taken off your payout. The only thing we charge for is the SMS alert that tells you we received your money.'],
 ['fees', 'How do I know my money is safe?', 'Every payment is recorded by your collector the moment you pay, you get a confirmation, and our office checks all collections every day. You fit visit the office any time to see your records.']
 ];
 const tq = [
 { name: '[Saver’s name]', place: '[Market]', quote: '[Real quote from a trader — what they saved for and how the daily collector helped.]' },
 { name: '[Saver’s name]', place: '[Area]', quote: '[Real quote from an artisan saver — can be in Pidgin.]' },
 { name: '[Saver’s name]', place: '[Area]', quote: '[Real quote from a family saver — e.g. school fees or rent covered at month end.]' }
 ];
 const tn = tq.length;
 return {
 menuOpen: s.menu,
 menuClosed: !s.menu,
 menuExpanded: s.menu ? 'true' : 'false',
 toggleMenu: () => this.setState({ menu: !s.menu }),
 closeMenu: () => this.setState({ menu: false }),
 statsRef: (el) => { this._statsEl = el; },
 st: { a: String(Math.round(8 * s.sp)), b: Math.round(500 * s.sp) + '+', c: String(Math.round(15 * s.sp)) },
 tCur: tq[s.ti],
 tPrev: tq[(s.ti + tn - 1) % tn],
 tNext: tq[(s.ti + 1) % tn],
 tRef: (el) => { this._tCard = el; },
 prevT: () => { this.setState({ ti: (s.ti + tn - 1) % tn }); this.playTestiAnim(-1); this.startTestiAutoplay(tn); },
 nextT: () => { this.setState({ ti: (s.ti + 1) % tn }); this.playTestiAnim(1); this.startTestiAutoplay(tn); },
 tDots: tq.map((_, i) => ({ on: i === s.ti, off: i !== s.ti, pick: () => { this.setState({ ti: i }); this.playTestiAnim(i > s.ti ? 1 : -1); this.startTestiAutoplay(tn); } })),
 t,
 daily: s.amount,
 dailyLabel: fmt(s.amount),
 monthsLabel: term[0] ? 'after ' + term[2].toLowerCase() : (product.k === 'target_savings' ? 'once your target is reached' : 'whenever you take it out'),
 progressPct: Math.round((rate / 15) * 100) + '%',
 onDaily: (e) => this.setState({ amount: Number(e.target.value) }),
 dailyOpts: [10000, 50000, 200000, 500000].map((v) => ({ label: fmt(v), on: s.amount === v, off: s.amount !== v, pick: () => this.setState({ amount: v }) })),
 productOpts: PRODUCTS.map((p) => ({ label: p.name, on: s.product === p.k, off: s.product !== p.k, pick: () => this.setState({ product: p.k, term: p.terms[0][0] }) })),
 productBlurb: product.blurb,
 hasTerms: product.terms.length > 1,
 monthOpts: product.terms.map(([mo, , label]) => ({ label, on: s.term === mo, off: s.term !== mo, pick: () => this.setState({ term: mo }) })),
 rateLabel: rate > 0 ? rate + '% flat' : 'no interest',
 totalLabel: fmt(s.amount),
 feeLabel: fmt(interest),
 payoutLabel: fmt(payout),
 bars: Array.from({ length: 3 }, (_, i) => ({ h: Math.round(18 + 82 * (i + 1) / 3) + '%', c: i === 2 ? '#3DB54A' : 'rgba(255,255,255,0.22)' })),
 // Not wired into the current markup, but kept honest: a future plan-cards section
 // should read from here, not from invented 'Monthly saver'/'Quarter plan' tenors.
 plans: planData.map(([id, alt, title, desc, rateTag]) => ({ src: img(id), alt, title, desc, rateTag })),
 testis: [
 { initials: 'AB', trade: '[Trade · Market]', quote: '[Real quote from a saver — what they saved for and how the daily collector helped.]' },
 { initials: 'CD', trade: '[Artisan · Area]', quote: '[Real quote from an artisan saver — can be in Pidgin.]' },
 { initials: 'EF', trade: '[Occupation · Area]', quote: '[Real quote from a family saver — e.g. school fees or rent covered at month end.]' }
 ],
 faqTabs: [['all', 'All questions'], ['start', 'Getting started'], ['withdraw', 'Collecting your money'], ['fees', 'Charges & safety']].map(([k, label]) => ({ label, on: s.faqCat === k, off: s.faqCat !== k, pick: () => this.setState({ faqCat: k, open: faqData.findIndex((f) => k === 'all' || f[0] === k) }) })),
 faqs: faqData.map(([cat, q, a], i) => ({ cat, q, a, i })).filter((f) => s.faqCat === 'all' || f.cat === s.faqCat).map((f, n) => ({ q: f.q, a: f.a, num: String(n + 1).padStart(2, '0'), open: s.open === f.i, closed: s.open !== f.i, toggle: () => this.setState({ open: s.open === f.i ? -1 : f.i }) }))
 };
 }
}

export default createView(Component, (v) => (
<>
<div className="zd-h201eb07"><div className="zd-only-wide zd-h4250f46"><div className="zd-he7038f1"><div className="zd-hf290e12"><span className="zd-row-c-6"><img className="zd-icon-img" src="/assets/img/icons/pin-location.svg" width="14" height="14" alt="" aria-hidden="true" />
{"[Office address], Lagos"}</span>
{" "}
<span className="zd-row-c-6"><img className="zd-icon-img" src="/assets/img/icons/mail-envelope.svg" width="14" height="14" alt="" aria-hidden="true" />
{"[email address]"}</span></div>
<div className="zd-h1aee345"><span className="zd-row-c-6"><img className="zd-icon-img" src="/assets/img/icons/phone-call.svg" width="14" height="14" alt="" aria-hidden="true" />
{"[Phone number]"}</span>
<div className="zd-hf964682"><a className="zd-hacfd6af" href="#contact" aria-label="WhatsApp"><span className="zd-icon-whatsapp" aria-hidden="true"></span></a>
{" "}
<a className="zd-hacfd6af" href="#contact" aria-label="Facebook"><span className="zd-icon-facebook" aria-hidden="true"></span></a>
{" "}
<a className="zd-hacfd6af" href="#contact" aria-label="Instagram"><span className="zd-icon-instagram" aria-hidden="true"></span></a></div></div></div></div>
<header className="zd-navwrap zd-h73a1051"><div className="zd-navbar zd-h9d48bf2"><a className="zd-h306d4bc" href="#top"><img className="zd-hf80103e" src="/assets/img/logo.png" alt={"Business Growers Thrift & Credit Co-operative Society logo"} />
<span className="zd-he2344b8"><span className="zd-h1ab5b6b">{"Business Growers"}</span>
<span className="zd-h96d0152">{"Thrift & Credit Co-op"}</span></span></a>
<nav aria-label="Main" className="zd-only-wide zd-h1b4e49a"><a className="zd-h5109fd0" href="#top">{"Home"}</a>
{" "}
<a className="zd-link-slate" href="/about">{"About Us"}</a>
{" "}
<a className="zd-link-slate" href="#markets">{"Who can save"}</a>
{" "}
<a className="zd-link-slate" href="#faq">{"FAQ"}</a>
{" "}
<a className="zd-link-slate" href="/contact">{"Contact"}</a></nav>
<div className="zd-only-wide zd-h5028739"><a className="zd-h6fab514" href="/collector/login">{"Login"}
<span className="zd-icon-arrow-up-right" aria-hidden="true"></span></a></div>
{T(v.menuClosed) ? (<><button type="button" className="zd-only-narrow zd-h46b0783" onClick={E(v.toggleMenu)} aria-label="Open menu" aria-expanded={A(v.menuExpanded)}><span className="zd-icon-menu" aria-hidden="true"></span></button></>) : null}</div>
{T(v.menuOpen) ? (<><button type="button" className="zd-only-narrow zd-h8e3f201" onClick={E(v.closeMenu)} aria-label="Close menu"><span className="zd-icon-close" aria-hidden="true"></span></button>
<div className="zd-only-narrow zd-hebc8426"><a className="zd-h671e12e" href="/about" onClick={E(v.closeMenu)}>{"About Us"}</a>
<a className="zd-h671e12e" href="#markets" onClick={E(v.closeMenu)}>{"Who can save"}</a>
<a className="zd-h671e12e" href="#faq" onClick={E(v.closeMenu)}>{"FAQ"}</a>
<a className="zd-h671e12e" href="/contact" onClick={E(v.closeMenu)}>{"Contact"}</a>
{" "}
<a className="zd-hbea4346" href="#contact" onClick={E(v.closeMenu)}>{"Start saving"}</a></div></>) : null}</header>
<section className="zd-rail zd-hero zd-h4407e5a" id="top"><div className="zd-hero-text"><h1 className="zd-h44a07ac">{`${S(v.t?.heroTitle)}`}</h1>
<p className="zd-he0a1138">{`${S(v.t?.heroSub)}`}</p>
<div className="zd-h55e48f7"><a className="zd-h5e1c276" href="#contact"><span className="zd-h072af42"></span>
{`${S(v.t?.cta1)}`}</a>
{" "}
<a className="zd-h4d84310" href="#calculator">{`${S(v.t?.cta3)}`}</a></div></div>
<div className="zd-hero-art zd-h2702bb7"><span className="zd-hbbf2e21" aria-hidden="true"></span>
{" "}
<span className="zd-hd09c07a" aria-hidden="true"></span>
{" "}
<span className="zd-hc48725d" aria-hidden="true"></span>
{" "}
<span className="zd-h51e3891" aria-hidden="true"></span>
{" "}
<svg className="zd-h024490b" viewBox="0 0 560 600" role="img" aria-label="Map of Africa filled with photos of Nigerian market women: a pepper seller, a woman carrying a calabash, and a plantain seller serving a customer"><defs><clipPath id="zd-africa"><path d="M140 50 C180 35 220 28 255 32 C290 36 320 60 355 55 C390 52 420 58 435 80 C450 110 465 150 485 185 C500 205 520 210 518 225 C490 255 465 280 460 320 C455 370 440 410 420 440 C410 480 390 520 350 545 C320 560 290 555 278 530 C265 490 252 440 242 395 C235 360 238 325 250 300 C245 278 225 268 200 272 C170 278 135 272 105 262 C75 250 45 225 38 190 C34 150 50 120 80 95 C100 75 120 60 140 50 Z"></path>
<ellipse cx="490" cy="440" rx="13" ry="38" transform="rotate(-18 490 440)"></ellipse></clipPath></defs>
<path d="M40 70 C90 30 170 10 250 18 C310 24 360 8 420 20 C480 32 530 70 548 120 C556 150 540 175 520 190 C500 160 470 120 445 95 C420 70 380 62 345 66 C300 70 270 46 235 44 C190 42 140 52 105 78 C75 100 50 130 44 160 C30 130 25 95 40 70 Z" fill="#EEF1F5"></path>
<g clipPath="url(#zd-africa)"><rect x="0" y="0" width="560" height="600" fill="#F28C28"></rect>
<image href="/assets/img/pepper-seller.jpg" x="250" y="30" width="300" height="300" preserveAspectRatio="xMidYMid slice"></image>
<image href="/assets/img/calabash-woman.jpg" x="20" y="10" width="270" height="340" preserveAspectRatio="xMidYMid slice"></image>
<image href="/assets/img/plantain-seller.jpg" x="170" y="285" width="380" height="315" preserveAspectRatio="xMidYMin slice"></image></g></svg></div></section>
<section className="zd-rail zd-haaae4e1"><div className="zd-hf07eac3"><div className="zd-h353539e"><h2 className="zd-h6e9a138">{"Example account"}</h2>
<div className="zd-col-6"><div className="zd-h3aaa098">{"60%"}</div>
<div className="zd-he2b3ea0"><div className="zd-h1a90206"></div></div></div>
<div className="zd-h38d71a4"><div className="zd-col"><span className="zd-h645e823">{"Saved so far"}</span>
<span className="zd-h3b95e11">{"₦9,000"}</span></div>
<div className="zd-he937496"><span className="zd-h645e823">{"Target"}</span>
<span className="zd-h3b95e11">{"₦15,000"}</span></div></div></div>
<div className="zd-h50eab0a"><span className="zd-h40464a7">{"Flat interest, no fees"}</span>
<h2 className="zd-hab820a7">{"Collect it all — nothing deducted"}</h2>
<p className="zd-h29f021c">{"Your money stays safe until you need it. Pick a term and earn flat interest, or save at will with no term at all. Need it early? 48 hours notice and you still collect everything you put in."}</p></div></div></section>
<section className="zd-rail zd-h222b190"><div className="zd-hc3ddf19" ref={R(v.statsRef)}><div className="zd-hc8db986"><span className="zd-he2df17f"><img className="zd-icon-img" src="/assets/img/icons/stat-icon-savings.svg" width="22" height="22" alt="" aria-hidden="true" /></span>
<span className="zd-h9cc65b8">{`${S(v.st?.a)}`}</span>
<span className="zd-had879a1">{"Products to choose from"}</span></div>
<div className="zd-hc8db986"><span className="zd-he2df17f"><img className="zd-icon-img" src="/assets/img/icons/stat-icon-users.svg" width="22" height="22" alt="" aria-hidden="true" /></span>
<span className="zd-h9cc65b8">{`${S(v.st?.b)}`}</span>
<span className="zd-had879a1">{"Active savers"}</span></div>
<div className="zd-hc8db986"><span className="zd-he2df17f"><img className="zd-icon-img" src="/assets/img/icons/stat-icon-market.svg" width="22" height="22" alt="" aria-hidden="true" /></span>
<span className="zd-h9cc65b8">{`${S(v.st?.c)}`}</span>
<span className="zd-had879a1">{"Markets we visit"}</span></div>
<div className="zd-hc8db986"><span className="zd-he2df17f"><img className="zd-icon-img" src="/assets/img/icons/stat-calendar.svg" width="22" height="22" alt="" aria-hidden="true" /></span>
<span className="zd-h9cc65b8">{"48 hours"}</span>
<span className="zd-had879a1">{"Notice for early withdrawal"}</span></div></div></section>
<section className="zd-rail zd-h882ddde" id="about"><div className="zd-hc97e43b"><img className="zd-only-wide zd-about-squiggle" src="/assets/img/icons/about-squiggle.svg" width="140" height="24" alt="" aria-hidden="true" />
{" "}
<img className="zd-h46fc0f5" src="/assets/img/market-woman-stall.jpg" alt="Market woman arranging pepper and tomatoes at her stall under a POS umbrella" />
{" "}
<img className="zd-h52ba73a" src="/assets/img/fruit-seller-naira.jpg" alt="Fruit seller counting naira notes at his stall" /></div>
<div className="zd-about-copy"><span className="zd-hfe30c73"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"About Business Growers"}</span>
<h2 className="zd-h0e6a23f">{`${S(v.t?.aboutA)} `}
<span className="zd-ink-green">{`${S(v.t?.aboutAccent)}`}</span>
{` ${S(v.t?.aboutB)}`}</h2>
<p className="zd-hfcae8ae">{"Business Growers is a daily contribution service for people who earn every day. Our collectors visit your market or shop, record your savings on the spot, and our office keeps every naira safe until you collect."}</p>
<div className="zd-h04430df">{"“Small money wey you save every day, na him go move your business forward.”"}</div>
<div className="zd-h20f0bce"><span className="zd-row-c-10"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"Save any amount, any time"}</span>
<span className="zd-row-c-10"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"Collector comes to you"}</span>
<span className="zd-row-c-10"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"Every payment recorded"}</span>
<span className="zd-row-c-10"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"Pay by transfer or at the office"}</span>
<span className="zd-row-c-10"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"No fees, ever"}</span>
<span className="zd-row-c-10"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"48 hours notice to withdraw early"}</span></div>
<a className="zd-h5456a1d" href="/about">{"About Us"}
<span className="zd-icon-arrow-up-right" aria-hidden="true"></span></a></div></section>
<section className="zd-rail zd-hadc3f4c" id="markets"><span className="zd-hfe30c73"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"Who can save money"}</span>
<div className="zd-markets-head"><h2 className="zd-h0e6a23f">{"If you dey hustle every day, "}
<span className="zd-ink-green">{"you fit save"}</span></h2>
<p className="zd-hfcae8ae zd-markets-sub">{"Business Growers is for anyone who earns daily. Save any amount, and our collector comes to where you work."}</p></div>
<div className="zd-cards"><div className="zd-markets-card"><div className="zd-markets-photo"><img className="zd-markets-img" src="/assets/img/pepper-seller.jpg" alt="Market woman behind baskets of fresh pepper and tomatoes" />
{" "}
<span className="zd-markets-pill">{"Market traders"}</span></div>
<div className="zd-markets-body"><h3 className="zd-markets-title">{"Pepper, tomato & provisions"}</h3>
<p className="zd-markets-desc">{"If you dey sell for market, you fit save. Our collector go meet you for your stall every day."}</p></div></div>
<div className="zd-markets-card"><div className="zd-markets-photo"><img className="zd-markets-img" src="/assets/img/food-seller-grill.jpg" alt="Food seller turning grilled meat at a roadside stall" />
{" "}
<span className="zd-markets-pill">{"Food sellers"}</span></div>
<div className="zd-markets-body"><h3 className="zd-markets-title">{"Suya, roadside food & snacks"}</h3>
<p className="zd-markets-desc">{"Turn today’s sales into stock money for tomorrow. Small small, e go gather."}</p></div></div>
<div className="zd-markets-card"><div className="zd-markets-photo"><img className="zd-markets-img" src="/assets/img/wheelbarrow.jpg" alt="Young man pushing a loaded wheelbarrow past parked cars" />
{" "}
<span className="zd-markets-pill">{"Daily earners"}</span></div>
<div className="zd-markets-body"><h3 className="zd-markets-title">{"Truck pushers, riders & labourers"}</h3>
<p className="zd-markets-desc">{"Okada, keke, wheelbarrow, loading work: if you earn daily, you fit save daily."}</p></div></div></div>
<div className="zd-markets-foot"><span className="zd-hee7a269">{"Also for:"}</span>
<div className="zd-h9a317d9"><span className="zd-h034702f">{"Tailors"}</span>
<span className="zd-h034702f">{"Hairdressers"}</span>
<span className="zd-h034702f">{"Mechanics"}</span>
<span className="zd-h034702f">{"Carpenters"}</span>
<span className="zd-h034702f">{"Shop owners"}</span>
<span className="zd-h034702f">{"Families"}</span>
<span className="zd-h034702f">{"Students"}</span></div>
<a className="zd-h05bc5a7 zd-markets-cta" href="#contact">{"Na you? Start saving"}
<span className="zd-icon-arrow-up-right" aria-hidden="true"></span></a></div></section>
<section className="zd-hdb3d8a2" id="calculator"><div className="zd-rail zd-h882ddde"><span className="zd-hfe30c73"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"Plan your savings"}</span>
<h2 className="zd-h0e6a23f">{`${S(v.t?.calcA)} `}
<span className="zd-ink-green">{`${S(v.t?.calcAccent)}`}</span>
{` ${S(v.t?.calcB)}`}</h2>
<p className="zd-hfcae8ae">{"Pick which one fit you, how much you want put, and for how long. No fee dey anywhere — we go show you exactly wetin you go collect."}</p>
<div className="zd-ha37ef1d"><div className="zd-hd735d7b"><div className="zd-hbb54950"><span className="zd-hd17bb26">{"Which one fit you?"}</span>
<div className="zd-hdc519df">{L(v.productOpts).map((_o, $index) => (<Fragment key={$index}>{T(_o?.on) ? (<><button className="zd-h2c80634" type="button" onClick={E(_o?.pick)}>{`${S(_o?.label)}`}</button></>) : null}
{" "}
{T(_o?.off) ? (<><button className="zd-h207db80" type="button" onClick={E(_o?.pick)}>{`${S(_o?.label)}`}</button></>) : null}</Fragment>))}</div>
<span className="zd-hbe2acbf">{`${S(v.productBlurb)}`}</span></div>
<div className="zd-hbb54950"><label className="zd-hd17bb26" htmlFor="daily-m">{"How much you wan put?"}</label>
<div className="zd-h10a3564"><span className="zd-h22820c3">{`${S(v.dailyLabel)}`}</span>
<span className="zd-ha5e900e">{"no minimum, no maximum"}</span></div>
<input className="zd-hacd05d0" id="daily-m" type="range" min="1000" max="2000000" step="1000" value={V(v.daily)} onChange={E(v.onDaily)} />
<div className="zd-hdc519df">{L(v.dailyOpts).map((_o, $index) => (<Fragment key={$index}>{T(_o?.on) ? (<><button className="zd-h2c80634" type="button" onClick={E(_o?.pick)}>{`${S(_o?.label)}`}</button></>) : null}
{" "}
{T(_o?.off) ? (<><button className="zd-h207db80" type="button" onClick={E(_o?.pick)}>{`${S(_o?.label)}`}</button></>) : null}</Fragment>))}</div></div>
{T(v.hasTerms) ? (<><div className="zd-hbb54950"><span className="zd-hd17bb26">{"For how long?"}</span>
<div className="zd-hdc519df">{L(v.monthOpts).map((_m, $index) => (<Fragment key={$index}>{T(_m?.on) ? (<><button className="zd-h2c80634" type="button" onClick={E(_m?.pick)}>{`${S(_m?.label)}`}</button></>) : null}
{" "}
{T(_m?.off) ? (<><button className="zd-h207db80" type="button" onClick={E(_m?.pick)}>{`${S(_m?.label)}`}</button></>) : null}</Fragment>))}</div>
<span className="zd-hbe2acbf">{"Need am before the term done? No wahala — 48 hours notice and you go collect your money, no interest, no penalty."}</span></div></>) : null}</div>
<div className="zd-haa47ea8"><div className="zd-col-6"><span className="zd-h4ae421e">{"You go collect"}</span>
<span className="zd-h3a9d2bf">{`${S(v.payoutLabel)}`}</span>
<span className="zd-hde6c552">{`${S(v.monthsLabel)}`}</span></div>
<div className="zd-hf548411" aria-hidden="true">{L(v.bars).map((_b, $index) => (<Fragment key={$index}><div style={css(`flex: 1; height: ${S(_b?.h)}; background: ${S(_b?.c)}; border-radius: 5px 5px 2px 2px`)}></div></Fragment>))}</div>
<div className="zd-hc4f8304"><div className="zd-h92efceb"><span className="zd-hf9c8054">{"You put in"}</span>
<span className="zd-fw-600">{`${S(v.totalLabel)}`}</span></div>
<div className="zd-h92efceb"><span className="zd-hf9c8054">{`Interest at ${S(v.rateLabel)}`}</span>
<span className="zd-fw-600">{`+${S(v.feeLabel)}`}</span></div>
<div className="zd-h92efceb"><span className="zd-hf9c8054">{"Charges"}</span>
<span className="zd-fw-600">{"₦0"}</span></div></div>
<a className="zd-h88a2107" href="#contact">{"Start this plan"}</a>
{" "}
<span className="zd-h347d617">{"No fees anywhere. The only thing we charge for is the SMS alert."}</span></div></div></div></section>
<section className="zd-rail zd-h3c53431"><span className="zd-hfe30c73"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"Testimonials"}</span>
<h2 className="zd-h0e6a23f">{`${S(v.t?.testiA)} `}
<span className="zd-ink-green">{`${S(v.t?.testiAccent)}`}</span></h2>
<div className="zd-testi-row"><button className="zd-he276713 zd-testi-arrow" type="button" onClick={E(v.prevT)} aria-label="Previous testimonial"><span className="zd-icon-chevron-left" aria-hidden="true"></span></button>
<div className="zd-testi-track"><figure className="zd-testi-card zd-testi-side" aria-hidden="true"><blockquote className="zd-h39387e9">{`“${S(v.tPrev?.quote)}”`}</blockquote>
{" "}
<figcaption className="zd-h2031001">{`${S(v.tPrev?.name)} · `}
<span className="zd-hc29afbe">{`${S(v.tPrev?.place)}`}</span></figcaption></figure>
<figure className="zd-h550c4ea zd-testi-card" ref={R(v.tRef)}><div className="zd-hab4f71f" role="img" aria-label="5 out of 5 stars"><img className="zd-icon-img" src="/assets/img/icons/star-filled.svg" width="20" height="20" alt="" aria-hidden="true" />
<img className="zd-icon-img" src="/assets/img/icons/star-filled.svg" width="20" height="20" alt="" aria-hidden="true" />
<img className="zd-icon-img" src="/assets/img/icons/star-filled.svg" width="20" height="20" alt="" aria-hidden="true" />
<img className="zd-icon-img" src="/assets/img/icons/star-filled.svg" width="20" height="20" alt="" aria-hidden="true" />
<img className="zd-icon-img" src="/assets/img/icons/star-filled.svg" width="20" height="20" alt="" aria-hidden="true" /></div>
<blockquote className="zd-h39387e9">{`“${S(v.tCur?.quote)}”`}</blockquote>
{" "}
<figcaption className="zd-h2031001">{`${S(v.tCur?.name)} · `}
<span className="zd-hc29afbe">{`${S(v.tCur?.place)}`}</span></figcaption>
{" "}
<span className="zd-h93b681b" aria-hidden="true">{"”"}</span></figure>
<figure className="zd-testi-card zd-testi-side" aria-hidden="true"><blockquote className="zd-h39387e9">{`“${S(v.tNext?.quote)}”`}</blockquote>
{" "}
<figcaption className="zd-h2031001">{`${S(v.tNext?.name)} · `}
<span className="zd-hc29afbe">{`${S(v.tNext?.place)}`}</span></figcaption></figure></div>
<button className="zd-he276713 zd-testi-arrow" type="button" onClick={E(v.nextT)} aria-label="Next testimonial"><span className="zd-icon-chevron-right" aria-hidden="true"></span></button></div>
<div className="zd-h4caa5b0">{L(v.tDots).map((_d, $index) => (<Fragment key={$index}>{T(_d?.on) ? (<><button type="button" className="zd-h19415bc zd-testi-dot" onClick={E(_d?.pick)} aria-label="Go to testimonial"></button></>) : null}
{" "}
{T(_d?.off) ? (<><button type="button" className="zd-h92f8e9d zd-testi-dot" onClick={E(_d?.pick)} aria-label="Go to testimonial"></button></>) : null}</Fragment>))}</div></section>
<section className="zd-hdb3d8a2" id="faq"><div className="zd-rail zd-h882ddde"><div className="zd-h574e02e"><span className="zd-hfe30c73"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"Have questions?"}</span>
<h2 className="zd-h0e6a23f">{`${S(v.t?.faqA)} `}
<span className="zd-ink-green">{`${S(v.t?.faqAccent)}`}</span></h2>
<p className="zd-hfcae8ae">{`${S(v.t?.faqSub)}`}</p></div>
<div className="zd-h07c36c9" role="group" aria-label="Question topics">{L(v.faqTabs).map((_c, $index) => (<Fragment key={$index}>{T(_c?.on) ? (<><button className="zd-h0da9d8b" type="button" onClick={E(_c?.pick)}>{`${S(_c?.label)}`}</button></>) : null}
{" "}
{T(_c?.off) ? (<><button className="zd-he69b0ad" type="button" onClick={E(_c?.pick)}>{`${S(_c?.label)}`}</button></>) : null}</Fragment>))}</div>
<div className="zd-h20487c5">{L(v.faqs).map((_f, $index) => (<Fragment key={$index}>{T(_f?.open) ? (<><div className="zd-h4ea6ced"><button className="zd-he628f8c" type="button" onClick={E(_f?.toggle)} aria-expanded="true"><span className="zd-hd1dd591">{`${S(_f?.num)}`}</span>
<span className="zd-hb078505">{`${S(_f?.q)}`}</span>
<span className="zd-h5357dcf"><img className="zd-icon-img" src="/assets/img/icons/minus-icon.svg" width="14" height="14" alt="" aria-hidden="true" /></span></button>
<p className="zd-hc35fde2">{`${S(_f?.a)}`}</p></div></>) : null}
{" "}
{T(_f?.closed) ? (<><div className="zd-h4988a53"><button className="zd-he628f8c" type="button" onClick={E(_f?.toggle)} aria-expanded="false"><span className="zd-hb26dfc6">{`${S(_f?.num)}`}</span>
<span className="zd-h6973d1d">{`${S(_f?.q)}`}</span>
<span className="zd-h33b1651"><img className="zd-icon-img" src="/assets/img/icons/plus-icon.svg" width="14" height="14" alt="" aria-hidden="true" /></span></button></div></>) : null}</Fragment>))}</div>
<div className="zd-h03a41ce"><img className="zd-h0798272" src="/assets/img/mother-daughter-shop.jpg" alt="Mother sitting at her shop front with her daughter's arms around her" />
{" "}
<img className="zd-h6684560" src="/assets/img/tailor.jpg" alt="Tailor cutting thread with scissors at his worktable" /></div>
<div className="zd-hcb045a5"><div className="zd-row-c-12"><span className="zd-hb06e8b7"><img className="zd-icon-img" src="/assets/img/icons/whatsapp-solid.svg" width="20" height="20" alt="" aria-hidden="true" /></span>
<span className="zd-col"><span className="zd-h2b24b94">{"Still get question?"}</span>
<span className="zd-hb23f95a">{"Chat with us, we dey reply fast."}</span></span></div>
<a className="zd-h676a773" href="#contact">{"WhatsApp [number]"}</a></div></div></section>
<footer className="zd-h4366ed0" id="contact"><div className="zd-rail zd-footin"><div className="zd-foot-top"><div className="zd-h3e7f6ac"><div className="zd-row-c-12"><img className="zd-hc7276ad" src="/assets/img/logo.png" alt="Business Growers logo" />
<span className="zd-col"><span className="zd-h41a888d">{"Business Growers"}</span>
<span className="zd-hd0e0766">{"Thrift & Credit Co-operative Society"}</span></span></div>
<p className="zd-h5b43569">{"Helping traders, artisans and families save small small every day, and collect am complete for month end."}</p>
<div className="zd-foot-social"><a className="zd-foot-social-ic" href="#faq" aria-label="Message us"><span className="zd-icon-whatsapp"></span></a>
<a className="zd-foot-social-ic" href="/contact" aria-label="Find our office"><span className="zd-icon-pin-location"></span></a>
<a className="zd-foot-social-ic" href="/contact" aria-label="Instagram"><span className="zd-icon-instagram"></span></a></div></div>
<div className="zd-foot-cols"><div className="zd-hbb54950"><span className="zd-foot-heading"><img className="zd-icon-img" src="/assets/img/icons/save-coin.svg" width="15" height="15" alt="" aria-hidden="true" />
<span className="zd-h16fd329">{"Save with us"}</span></span>
<a className="zd-he97f566" href="#calculator">{"Daily savings"}</a>
<a className="zd-he97f566" href="#calculator">{"Savings calculator"}</a>
<a className="zd-he97f566" href="#markets">{"Who can save"}</a>
<a className="zd-he97f566" href="/about">{"Why savers trust us"}</a></div>
<div className="zd-hbb54950"><span className="zd-foot-heading"><img className="zd-icon-img" src="/assets/img/icons/company-house.svg" width="15" height="15" alt="" aria-hidden="true" />
<span className="zd-h16fd329">{"Company"}</span></span>
<a className="zd-he97f566" href="/about">{"About us"}</a>
<a className="zd-he97f566" href="/contact">{"Our office"}</a>
<a className="zd-he97f566" href="#faq">{"FAQ"}</a>
<a className="zd-he97f566" href="/about">{"Testimonials"}</a></div>
<div className="zd-h93ccd7b zd-foot-contact-col"><span className="zd-foot-heading"><img className="zd-icon-img" src="/assets/img/icons/message-bubble.svg" width="15" height="15" alt="" aria-hidden="true" />
<span className="zd-hdd521c4">{"Get in touch"}</span></span>
<span>{"[Office address], Lagos"}</span>
<span>{"[Phone number]"}</span>
<span>{"[WhatsApp number]"}</span>
<span>{"[Email address]"}</span></div></div></div>
<div className="zd-hc9f994f"><span className="zd-foot-bottom-left"><span>{"© 2026 Business Growers. All rights reserved."}</span>
<span className="zd-row-c-8"><span className="zd-h960857a"></span>
{"Collectors dey market, Mon – Sat"}</span></span>
{" "}
<span><a className="zd-h619dc8d" href="/privacy">{"Privacy Policy"}</a>
{" · "}
<a className="zd-h619dc8d" href="/privacy">{"Terms of Savings"}</a>
{" · [Registration details]"}</span></div></div></footer></div>
</>
));
