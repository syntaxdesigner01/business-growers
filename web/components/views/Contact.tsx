// @ts-nocheck
/* eslint-disable */
"use client";
// Generated from views/Contact.html by scripts/convert-view.mjs. This file is the source from now on.
import { Fragment } from "react";
import { A, B, C, DCLogic, E, L, NOOP, R, S, T, V, createView, css } from "@/lib/client/dc";
import { ZD } from "@/lib/client/zd-api";
import "@/lib/client/zd-charts";

class Component extends DCLogic {
 constructor(props) {
 super(props);
 this.state = { menu: false, way: 'WhatsApp', sent: false };
 }
 renderVals() {
 const s = this.state;
 return {
 menuOpen: s.menu,
 menuClosed: !s.menu,
 menuExpanded: s.menu ? 'true' : 'false',
 toggleMenu: () => this.setState({ menu: !s.menu }),
 closeMenu: () => this.setState({ menu: false }),
 ways: ['WhatsApp', 'Phone call', 'Visit my shop'].map((label) => ({ label, on: s.way === label, off: s.way !== label, pick: () => this.setState({ way: label }) })),
 wayLabel: s.way === 'Visit my shop' ? 'a visit to your shop' : s.way.toLowerCase(),
 formOpen: !s.sent,
 sent: s.sent,
 submit: () => this.setState({ sent: true }),
 reset: () => this.setState({ sent: false })
 };
 }
}

export default createView(Component, (v) => (
<>
<div className="zd-h201eb07"><div className="zd-only-wide zd-h4250f46"><div className="zd-he7038f1"><div className="zd-hf290e12"><span className="zd-row-c-6"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg>
{"[Office address], Lagos"}</span>
{" "}
<span className="zd-row-c-6"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect>
<path d="m3 7 9 6 9-6"></path></svg>
{"[email address]"}</span></div>
<div className="zd-h1aee345"><span className="zd-row-c-6"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"></path></svg>
{"[Phone number]"}</span>
<div className="zd-hf964682"><a className="zd-hacfd6af" href="/contact" aria-label="WhatsApp"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z"></path></svg></a>
{" "}
<a className="zd-hacfd6af" href="/contact" aria-label="Facebook"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V9H7v3h2v9h3v-9h2.5l.5-3h-3V6.8c0-.5.3-.8.8-.8H15z"></path></svg></a>
{" "}
<a className="zd-hacfd6af" href="/contact" aria-label="Instagram"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"></rect>
<circle cx="12" cy="12" r="4"></circle></svg></a></div></div></div></div>
<header className="zd-navwrap zd-h73a1051"><div className="zd-navbar zd-h9d48bf2"><a className="zd-h306d4bc" href="#top"><img className="zd-hf80103e" src="/assets/img/logo-lady.png" alt={"Business Growers Thrift & Credit Co-operative Society logo"} />
<span className="zd-he2344b8"><span className="zd-h1ab5b6b">{"Business Growers"}</span>
<span className="zd-h96d0152">{"Thrift & Credit Co-op"}</span></span></a>
<nav aria-label="Main" className="zd-only-wide zd-h1b4e49a"><a className="zd-link-slate" href="/">{"Home"}</a>
{" "}
<a className="zd-link-slate" href="/about">{"About Us"}</a>
{" "}
<a className="zd-link-slate" href="/">{"Who can save"}</a>
{" "}
<a className="zd-link-slate" href="/">{"FAQ"}</a>
{" "}
<a className="zd-h5109fd0" href="/contact">{"Contact"}</a></nav>
<div className="zd-only-wide zd-h5028739"><a className="zd-h6fab514" href="/collector/login">{"Login"}
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg></a></div>
{T(v.menuClosed) ? (<><button type="button" className="zd-only-narrow zd-h46b0783" onClick={E(v.toggleMenu)} aria-label="Open menu" aria-expanded={A(v.menuExpanded)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg></button></>) : null}</div>
{T(v.menuOpen) ? (<><button type="button" className="zd-only-narrow zd-h8e3f201" onClick={E(v.closeMenu)} aria-label="Close menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button>
<div className="zd-only-narrow zd-hebc8426"><a className="zd-h671e12e" href="/" onClick={E(v.closeMenu)}>{"Home"}</a>
<a className="zd-h671e12e" href="/about" onClick={E(v.closeMenu)}>{"About Us"}</a>
<a className="zd-h671e12e" href="/" onClick={E(v.closeMenu)}>{"Who can save"}</a>
<a className="zd-h671e12e" href="/" onClick={E(v.closeMenu)}>{"FAQ"}</a>
<a className="zd-h16cb1b0" href="/contact" onClick={E(v.closeMenu)}>{"Contact"}</a>
<a className="zd-h671e12e" href="/privacy" onClick={E(v.closeMenu)}>{"Privacy Policy"}</a>
{" "}
<a className="zd-hbea4346" href="/contact" onClick={E(v.closeMenu)}>{"Start saving"}</a></div></>) : null}</header>
<section className="zd-hc7ec7f7" id="top"><div className="zd-rail zd-head zd-h163669a"><span className="zd-dot-orange" aria-hidden="true"></span>
{" "}
<span className="zd-dot-green-sm" aria-hidden="true"></span>
{" "}
<span className="zd-dot-coral" aria-hidden="true"></span>
{" "}
<span className="zd-dot-green-lg" aria-hidden="true"></span>
{" "}
<span className="zd-dot-mint" aria-hidden="true"></span>
<nav className="zd-h414f4ee" aria-label="Breadcrumb"><a className="zd-h371d2c9" href="/">{"Home"}</a>
<span aria-hidden="true">{"/"}</span>
<span className="zd-h185d3a7">{"Contact"}</span></nav>
<span className="zd-hfe30c73"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"Talk to us"}</span>
<h1 className="zd-hc174bcc">{"We dey here to "}
<span className="zd-ink-green">{"help you save"}</span></h1>
<p className="zd-hfcae8ae">{"Want to open a savings card, ask about your balance or plan a withdrawal? Chat with us, call, or send a message and a collector go come meet you."}</p></div></section>
<section className="zd-rail zd-methods zd-hbfed77f"><a className="zd-hcc77183" href="/contact"><span className="zd-h3221b74"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z"></path></svg></span>
<span className="zd-hdb61bfc"><span className="zd-he4c3d41">{"WhatsApp"}</span>
<span className="zd-ha2f3c1d">{"[WhatsApp number]"}</span>
<span className="zd-hbe2acbf">{"Fastest way to reach us. We reply during opening hours."}</span></span>
<span className="zd-hd86ef50"><span className="zd-only-wide zd-method-action">{"Chat with us"}</span>
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg></span></a>
{" "}
<a className="zd-hcc77183" href="/contact"><span className="zd-h3221b74"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"></path></svg></span>
<span className="zd-hdb61bfc"><span className="zd-he4c3d41">{"Call us"}</span>
<span className="zd-ha2f3c1d">{"[Phone number]"}</span>
<span className="zd-hbe2acbf">{"Speak to our office team, Monday to Saturday."}</span></span>
<span className="zd-hd86ef50"><span className="zd-only-wide zd-method-action">{"Call now"}</span>
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg></span></a>
{" "}
<a className="zd-hcc77183" href="/contact"><span className="zd-h3221b74"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path>
<circle cx="12" cy="10" r="2.5"></circle></svg></span>
<span className="zd-hdb61bfc"><span className="zd-he4c3d41">{"Visit our office"}</span>
<span className="zd-ha2f3c1d">{"[Office address], Lagos"}</span>
<span className="zd-hbe2acbf">{"Walk in any day to open a card or check your records."}</span></span>
<span className="zd-hd86ef50"><span className="zd-only-wide zd-method-action">{"Get directions"}</span>
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg></span></a>
{" "}
<a className="zd-hcc77183" href="/contact"><span className="zd-h3221b74"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect>
<path d="m3 7 9 6 9-6"></path></svg></span>
<span className="zd-hdb61bfc"><span className="zd-he4c3d41">{"Email"}</span>
<span className="zd-ha2f3c1d">{"[Email address]"}</span>
<span className="zd-hbe2acbf">{"For partnerships, documents and formal requests."}</span></span>
<span className="zd-hd86ef50"><span className="zd-only-wide zd-method-action">{"Send email"}</span>
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg></span></a></section>
<section className="zd-hdb3d8a2"><div className="zd-rail zd-row zd-h499b682"><div className="zd-grow zd-hcabb33d">{T(v.formOpen) ? (<><form className="zd-h4fdf40a"><span className="zd-hfe30c73"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"Ask a collector to visit"}</span>
<h2 className="zd-he5083bd">{"Open your savings card"}</h2>
<p className="zd-he96c39b">{"Fill this form and we go call you within one working day."}</p>
<div className="zd-form-grid"><label className="zd-h00f3e4a">{"Full name"}
<input className="zd-h8999d0a" type="text" placeholder="Your name" /></label>
{" "}
<label className="zd-h00f3e4a">{"Phone number"}
<input className="zd-h8999d0a" type="tel" placeholder="080..." /></label>
{" "}
<label className="zd-h00f3e4a">{"Market or shop"}
<input className="zd-h8999d0a" type="text" placeholder="e.g. Balogun Market" /></label>
{" "}
<label className="zd-h00f3e4a">{"Daily amount"}
<input className="zd-h8999d0a" type="text" placeholder="₦500" /></label></div>
<div className="zd-h20487c5"><span className="zd-h9583cf8">{"How should we reach you?"}</span>
<div className="zd-hdc519df" role="group" aria-label="Preferred contact method">{L(v.ways).map((_w, $index) => (<Fragment key={$index}>{T(_w?.on) ? (<><button className="zd-h2c80634" type="button" onClick={E(_w?.pick)}>{`${S(_w?.label)}`}</button></>) : null}
{" "}
{T(_w?.off) ? (<><button className="zd-h1a0755e" type="button" onClick={E(_w?.pick)}>{`${S(_w?.label)}`}</button></>) : null}</Fragment>))}</div></div>
<label className="zd-h00f3e4a">{"Message (optional)"}
<textarea className="zd-haad96f6" rows="3" placeholder="Anything we should know?"></textarea></label>
{" "}
<button className="zd-hd208408" type="button" onClick={E(v.submit)}>{"Send my request"}</button></form></>) : null}
{" "}
{T(v.sent) ? (<><div className="zd-hc4c9559"><span className="zd-h4a96f2c"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg></span>
<h2 className="zd-hed356b0">{"Thank you! We don receive am."}</h2>
<p className="zd-he96c39b">{`Our team go reach you by ${S(v.wayLabel)} within one working day to open your savings card.`}</p>
<button className="zd-he301815" type="button" onClick={E(v.reset)}>{"Send another request"}</button></div></>) : null}</div>
<div className="zd-pair"><div className="zd-h627bf8c"><svg className="zd-hd8c29fe" viewBox="0 0 360 200" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 150 C70 120 130 170 200 130 S320 90 370 110" fill="none" stroke="#FFFFFF" strokeWidth="12"></path>
<path d="M110 -10 C130 70 100 130 150 210" fill="none" stroke="#FFFFFF" strokeWidth="8"></path></svg>
<div className="zd-h52ea2fe"><span className="zd-hff1be09">{"Business Growers office"}</span>
<span className="zd-h4035922"><span className="zd-haf5e41c"></span></span></div>
<span className="zd-h7eab073">{"Map placeholder · embed your Google Maps location"}</span></div>
<div className="zd-hd0d9180"><span className="zd-hccee914"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="M12 7v5l3 2"></path></svg>
{"Opening hours"}</span>
<div className="zd-col"><div className="zd-h07f0161"><span className="zd-h1177148">{"Monday – Friday"}</span>
<span className="zd-fw-600">{"[8:00am – 6:00pm]"}</span></div>
<div className="zd-h07f0161"><span className="zd-h1177148">{"Saturday"}</span>
<span className="zd-fw-600">{"[9:00am – 4:00pm]"}</span></div>
<div className="zd-h07f0161"><span className="zd-h1177148">{"Sunday"}</span>
<span className="zd-fw-600">{"Closed"}</span></div></div>
<span className="zd-h6070386"><span className="zd-h960857a"></span>
{"Collectors dey market Monday to Saturday"}</span></div></div></div></section></div>
<div className="zd-h0e3f206"></div>
<section className="zd-rail zd-h0412bc2"><div className="zd-h53d564c"><span className="zd-h741a901" aria-hidden="true"></span>
{" "}
<span className="zd-only-wide zd-h741a901b" aria-hidden="true"></span>
<div className="zd-cta-copy"><h2 className="zd-hecb576b">{"Prefer to talk now?"}</h2>
<p className="zd-h2b00928">{"Chat with us on WhatsApp and we go guide you through opening your card."}</p></div>
<div className="zd-btnrow"><a className="zd-h35b53a6" href="/contact">{"Start saving"}
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg></a>
{" "}
<a className="zd-h8b8b154" href="/contact">{"Chat on WhatsApp"}</a></div></div></section>
<footer className="zd-h4366ed0" id="contact"><div className="zd-rail zd-footin"><div className="zd-foot-top"><div className="zd-h3e7f6ac"><div className="zd-row-c-12"><img className="zd-hc7276ad" src="/assets/img/logo-lady.png" alt="Business Growers logo" />
<span className="zd-col"><span className="zd-h41a888d">{"Business Growers"}</span>
<span className="zd-hd0e0766">{"Thrift & Credit Co-operative Society"}</span></span></div>
<p className="zd-h5b43569">{"Helping traders, artisans and families save small small every day, and collect am complete for month end."}</p>
<div className="zd-foot-social"><a className="zd-foot-social-ic" href="/" aria-label="Message us"><span className="zd-icon-whatsapp"></span></a>
<a className="zd-foot-social-ic" href="/contact" aria-label="Find our office"><span className="zd-icon-pin-location"></span></a>
<a className="zd-foot-social-ic" href="/contact" aria-label="Instagram"><span className="zd-icon-instagram"></span></a></div></div>
<div className="zd-foot-cols"><div className="zd-hbb54950"><span className="zd-foot-heading"><img className="zd-icon-img" src="/assets/img/icons/save-coin.svg" width="15" height="15" alt="" aria-hidden="true" />
<span className="zd-h16fd329">{"Save with us"}</span></span>
<a className="zd-he97f566" href="/">{"Daily savings"}</a>
<a className="zd-he97f566" href="/">{"Savings calculator"}</a>
<a className="zd-he97f566" href="/">{"Who can save"}</a>
<a className="zd-he97f566" href="/about">{"Why savers trust us"}</a></div>
<div className="zd-hbb54950"><span className="zd-foot-heading"><img className="zd-icon-img" src="/assets/img/icons/company-house.svg" width="15" height="15" alt="" aria-hidden="true" />
<span className="zd-h16fd329">{"Company"}</span></span>
<a className="zd-he97f566" href="/about">{"About us"}</a>
<a className="zd-he97f566" href="/contact">{"Our office"}</a>
<a className="zd-he97f566" href="/">{"FAQ"}</a>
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
{" · [Registration details]"}</span></div></div></footer>
</>
));
