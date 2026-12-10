// @ts-nocheck
/* eslint-disable */
"use client";
// Generated from views/Privacy.html by scripts/convert-view.mjs. This file is the source from now on.
import { Fragment } from "react";
import { A, B, C, DCLogic, E, L, NOOP, R, S, T, V, createView, css } from "@/lib/client/dc";
import { ZD } from "@/lib/client/zd-api";
import "@/lib/client/zd-charts";

class Component extends DCLogic {
 constructor(props) {
 super(props);
 this.state = { menu: false };
 }
 renderVals() {
 const s = this.state;
 return {
 menuOpen: s.menu,
 menuClosed: !s.menu,
 menuExpanded: s.menu ? 'true' : 'false',
 toggleMenu: () => this.setState({ menu: !s.menu }),
 closeMenu: () => this.setState({ menu: false }),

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
<a className="zd-link-slate" href="/contact">{"Contact"}</a></nav>
<div className="zd-only-wide zd-h5028739"><a className="zd-h6fab514" href="/collector/login">{"Login"}
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg></a></div>
{T(v.menuClosed) ? (<><button type="button" className="zd-only-narrow zd-h46b0783" onClick={E(v.toggleMenu)} aria-label="Open menu" aria-expanded={A(v.menuExpanded)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg></button></>) : null}</div>
{T(v.menuOpen) ? (<><button type="button" className="zd-only-narrow zd-h8e3f201" onClick={E(v.closeMenu)} aria-label="Close menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button>
<div className="zd-only-narrow zd-hebc8426"><a className="zd-h671e12e" href="/" onClick={E(v.closeMenu)}>{"Home"}</a>
<a className="zd-h671e12e" href="/about" onClick={E(v.closeMenu)}>{"About Us"}</a>
<a className="zd-h671e12e" href="/" onClick={E(v.closeMenu)}>{"Who can save"}</a>
<a className="zd-h671e12e" href="/" onClick={E(v.closeMenu)}>{"FAQ"}</a>
<a className="zd-h671e12e" href="/contact" onClick={E(v.closeMenu)}>{"Contact"}</a>
<a className="zd-h16cb1b0" href="/privacy" onClick={E(v.closeMenu)}>{"Privacy Policy"}</a>
{" "}
<a className="zd-hbea4346" href="/contact" onClick={E(v.closeMenu)}>{"Start saving"}</a></div></>) : null}</header>
<section className="zd-hc7ec7f7" id="top"><span className="zd-h3bd8bb0" aria-hidden="true"></span>
{" "}
<span className="zd-h846d58a" aria-hidden="true"></span>
<div className="zd-rail zd-head"><nav className="zd-h414f4ee" aria-label="Breadcrumb"><a className="zd-h371d2c9" href="/">{"Home"}</a>
<span aria-hidden="true">{"/"}</span>
<span className="zd-h185d3a7">{"Privacy Policy"}</span></nav>
<span className="zd-hfe30c73"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"Your data, your rights"}</span>
<h1 className="zd-h08a75be">{"Privacy "}
<span className="zd-ink-green">{"Policy"}</span></h1>
<p className="zd-hd84792e">{"How Business Growers collects, uses and protects your personal information when you save with us."}</p>
<div className="zd-hdc519df"><span className="zd-hf4ff0de">{"Last updated: [date]"}</span>
<span className="zd-hc6fe49d">{"Draft · legal review needed"}</span></div></div></section>
<section className="zd-rail zd-doc"><nav aria-label="On this page" className="zd-a-nav zd-h1c79fae"><span className="zd-h591e6d5">{"On this page"}</span>
{" "}
<a className="zd-ha0e5ffa" href="#intro"><span className="zd-h0f07322">{"01"}</span>
{"Introduction"}</a>
<a className="zd-ha0e5ffa" href="#collect"><span className="zd-h0f07322">{"02"}</span>
{"Information we collect"}</a>
<a className="zd-ha0e5ffa" href="#use"><span className="zd-h0f07322">{"03"}</span>
{"How we use your information"}</a>
<a className="zd-ha0e5ffa" href="#share"><span className="zd-h0f07322">{"04"}</span>
{"Who we share it with"}</a>
<a className="zd-ha0e5ffa" href="#protect"><span className="zd-h0f07322">{"05"}</span>
{"How we protect your information"}</a>
<a className="zd-ha0e5ffa" href="#keep"><span className="zd-h0f07322">{"06"}</span>
{"How long we keep it"}</a>
<a className="zd-ha0e5ffa" href="#rights"><span className="zd-h0f07322">{"07"}</span>
{"Your rights"}</a>
<a className="zd-ha0e5ffa" href="#contact"><span className="zd-h0f07322">{"08"}</span>
{"Contact us"}</a></nav>
<div className="zd-a-article zd-h901aaa1"><article className="zd-hbb906fe" id="intro"><h2 className="zd-h1b3d206"><span className="zd-haeec0e1">{"01"}</span>
{"Introduction"}</h2>
<p className="zd-he2b84bb">{"Business Growers Thrift & Credit Co-operative Society (\"Business Growers\", \"we\", \"us\") respects your privacy. This policy explains what personal information we collect when you save with us or use our website, how we use it, and the choices you have."}</p>
<p className="zd-he2b84bb">{"We handle personal information in line with the Nigeria Data Protection Act 2023 and other applicable laws."}</p></article>
<article className="zd-hbb906fe" id="collect"><h2 className="zd-h1b3d206"><span className="zd-haeec0e1">{"02"}</span>
{"Information we collect"}</h2>
<div className="zd-h20487c5"><p className="zd-h2120ecc"><strong>{"Details you give us:"}</strong>
{" your name, phone number, address, market or shop location, next of kin, ID details and signature when you open a savings card."}</p>
<p className="zd-h2120ecc"><strong>{"Savings records:"}</strong>
{" your daily contributions, plan length, withdrawals, payouts and service fees."}</p>
<p className="zd-h2120ecc"><strong>{"Contact and support:"}</strong>
{" messages you send us by WhatsApp, phone, email or our website forms."}</p>
<p className="zd-h2120ecc"><strong>{"Website data:"}</strong>
{" basic technical information such as your device type and pages visited. [Confirm whether you use analytics or cookies.]"}</p></div></article>
<article className="zd-hbb906fe" id="use"><h2 className="zd-h1b3d206"><span className="zd-haeec0e1">{"03"}</span>
{"How we use your information"}</h2>
<div className="zd-h20487c5"><p className="zd-h2120ecc">{"To open and manage your savings card and record every contribution."}</p>
<p className="zd-h2120ecc">{"To send payment confirmations and keep you updated about your balance."}</p>
<p className="zd-h2120ecc">{"To process payouts and early withdrawals with 48 hours notice."}</p>
<p className="zd-h2120ecc">{"To prevent fraud, reconcile collections daily and meet our legal and regulatory duties."}</p>
<p className="zd-h2120ecc">{"To respond to your questions and improve our service."}</p></div></article>
<article className="zd-hbb906fe" id="share"><h2 className="zd-h1b3d206"><span className="zd-haeec0e1">{"04"}</span>
{"Who we share it with"}</h2>
<p className="zd-he2b84bb">{"We do not sell your personal information."}</p>
<p className="zd-he2b84bb">{"We only share it where needed: with our staff and collectors who serve you, trusted service providers (for example SMS or software providers) who must keep it confidential, and authorities when the law requires it."}</p></article>
<article className="zd-hbb906fe" id="protect"><h2 className="zd-h1b3d206"><span className="zd-haeec0e1">{"05"}</span>
{"How we protect your information"}</h2>
<p className="zd-he2b84bb">{"Contributions are recorded in our system at the point of payment, and access is limited to authorised staff."}</p>
<p className="zd-he2b84bb">{"Collections are checked by our office every day, and payouts need approval before money moves."}</p>
<p className="zd-he2b84bb">{"[Describe any further safeguards, e.g. password-protected devices, encrypted backups.]"}</p></article>
<article className="zd-hbb906fe" id="keep"><h2 className="zd-h1b3d206"><span className="zd-haeec0e1">{"06"}</span>
{"How long we keep it"}</h2>
<p className="zd-he2b84bb">{"We keep your savings records for as long as you save with us and for [number] years afterwards, so we can answer questions about past payments and meet record-keeping requirements."}</p></article>
<article className="zd-hbb906fe" id="rights"><h2 className="zd-h1b3d206"><span className="zd-haeec0e1">{"07"}</span>
{"Your rights"}</h2>
<p className="zd-he2b84bb">{"You can ask to see the personal information we hold about you, correct anything that is wrong, or ask us to delete information we no longer need."}</p>
<p className="zd-he2b84bb">{"You can also object to how we use your information or withdraw consent for optional messages. To make a request, contact us using the details below."}</p></article>
<article className="zd-hbb906fe" id="contact"><h2 className="zd-h1b3d206"><span className="zd-haeec0e1">{"08"}</span>
{"Contact us"}</h2>
<p className="zd-he2b84bb">{"For any privacy question or request, reach us at [Email address], call [Phone number], or visit our office at [Office address], Lagos."}</p>
<p className="zd-he2b84bb">{"We may update this policy from time to time. The latest version will always be on this page, with the date it was last updated."}</p></article></div>
<div className="zd-a-card zd-h1d15c68"><span className="zd-hce4764a"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"></rect>
<path d="M8 10V7a4 4 0 0 1 8 0v3"></path></svg>
{"Privacy question?"}</span>
{" "}
<span className="zd-h12d2495">{"Email [Email address] or call [Phone number]."}</span>
{" "}
<a className="zd-h2e99a75" href="/contact">{"Contact us"}</a></div></section>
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
{" · [Registration details]"}</span></div></div></footer></div>
</>
));
