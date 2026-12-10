// @ts-nocheck
/* eslint-disable */
"use client";
// Generated from views/About.html by scripts/convert-view.mjs. This file is the source from now on.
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
<div className="zd-h201eb07"><div className="zd-only-wide zd-h4250f46"><div className="zd-he7038f1"><div className="zd-hf290e12"><span className="zd-row-c-6"><img className="zd-icon-img" src="/assets/img/icons/pin-location.svg" width="14" height="14" alt="" aria-hidden="true" />
{"[Office address], Lagos"}</span>
{" "}
<span className="zd-row-c-6"><img className="zd-icon-img" src="/assets/img/icons/mail-envelope.svg" width="14" height="14" alt="" aria-hidden="true" />
{"[email address]"}</span></div>
<div className="zd-h1aee345"><span className="zd-row-c-6"><img className="zd-icon-img" src="/assets/img/icons/phone-call.svg" width="14" height="14" alt="" aria-hidden="true" />
{"[Phone number]"}</span>
<div className="zd-hf964682"><a className="zd-hacfd6af" href="/contact" aria-label="WhatsApp"><span className="zd-icon-whatsapp" aria-hidden="true"></span></a>
{" "}
<a className="zd-hacfd6af" href="/contact" aria-label="Facebook"><span className="zd-icon-facebook" aria-hidden="true"></span></a>
{" "}
<a className="zd-hacfd6af" href="/contact" aria-label="Instagram"><span className="zd-icon-instagram" aria-hidden="true"></span></a></div></div></div></div>
<header className="zd-navwrap zd-h73a1051"><div className="zd-navbar zd-h9d48bf2"><a className="zd-h306d4bc" href="#top"><img className="zd-hf80103e" src="/assets/img/logo-lady.png" alt={"Business Growers Thrift & Credit Co-operative Society logo"} />
<span className="zd-he2344b8"><span className="zd-h1ab5b6b">{"Business Growers"}</span>
<span className="zd-h96d0152">{"Thrift & Credit Co-op"}</span></span></a>
<nav aria-label="Main" className="zd-only-wide zd-h1b4e49a"><a className="zd-link-slate" href="/">{"Home"}</a>
{" "}
<a className="zd-h5109fd0" href="/about">{"About Us"}</a>
{" "}
<a className="zd-link-slate" href="/">{"Who can save"}</a>
{" "}
<a className="zd-link-slate" href="/">{"FAQ"}</a>
{" "}
<a className="zd-link-slate" href="/contact">{"Contact"}</a></nav>
<div className="zd-only-wide zd-h5028739"><a className="zd-h6fab514" href="/collector/login">{"Login"}
<span className="zd-icon-arrow-up-right" aria-hidden="true"></span></a></div>
{T(v.menuClosed) ? (<><button type="button" className="zd-only-narrow zd-h46b0783" onClick={E(v.toggleMenu)} aria-label="Open menu" aria-expanded={A(v.menuExpanded)}><span className="zd-icon-menu" aria-hidden="true"></span></button></>) : null}</div>
{T(v.menuOpen) ? (<><button type="button" className="zd-only-narrow zd-h8e3f201" onClick={E(v.closeMenu)} aria-label="Close menu"><span className="zd-icon-close" aria-hidden="true"></span></button>
<div className="zd-only-narrow zd-hebc8426"><a className="zd-h671e12e" href="/" onClick={E(v.closeMenu)}>{"Home"}</a>
<a className="zd-h16cb1b0" href="/about" onClick={E(v.closeMenu)}>{"About Us"}</a>
<a className="zd-h671e12e" href="/" onClick={E(v.closeMenu)}>{"Who can save"}</a>
<a className="zd-h671e12e" href="/" onClick={E(v.closeMenu)}>{"FAQ"}</a>
<a className="zd-h671e12e" href="/contact" onClick={E(v.closeMenu)}>{"Contact"}</a>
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
<span className="zd-h185d3a7">{"About us"}</span></nav>
<span className="zd-hfe30c73"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"About Business Growers"}</span>
<h1 className="zd-hc174bcc">{"Helping everyday people "}
<span className="zd-ink-green">{"save"}</span>
{", small by small"}</h1>
<p className="zd-hfcae8ae">{"Business Growers Thrift & Credit Co-operative Society helps traders, artisans and families build savings one day at a time, with a collector who comes to you and records you can trust."}</p>
<div className="zd-btnrow-wrap zd-h3fc044c"><a className="zd-h06db254" href="/contact">{"Start saving"}
<span className="zd-icon-arrow-up-right" aria-hidden="true"></span></a>
<a className="zd-h1275de7" href="/">{"Read our FAQ"}</a></div></div></section>
<section className="zd-rail zd-h9e7c299" id="story"><div className="zd-h0dcfb67"><img className="zd-hbf8dad5" src="/assets/img/market-woman-stall.jpg" alt="Market woman arranging pepper and tomatoes at her stall" />
{" "}
<img className="zd-had78633" src="/assets/img/fruit-seller-naira.jpg" alt="Fruit seller counting naira notes" />
<div className="zd-hc39ecd0"><span className="zd-hec8fd8d">{"500+"}</span>
<span className="zd-label-sm">{"savers trust us"}</span></div></div>
<div className="zd-story-copy"><span className="zd-hfe30c73"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"Our story"}</span>
<h2 className="zd-h0e6a23f">{"Built for people wey dey"}
<br />
<span className="zd-ink-green">{"hustle every day"}</span></h2>
<p className="zd-hfcae8ae">{"Most market people and artisans earn in small daily amounts. Keeping that money at home is risky, and banks are not always close by or patient with small deposits. Business Growers started to close that gap: a trusted thrift and credit co-operative that brings saving to your stall, your workshop and your door."}</p>
<p className="zd-hfcae8ae">{"Every day, our collectors visit markets across Lagos, record each contribution on the spot, and our office checks every naira. At the end of the month, you collect your money in full, or roll it over and let it grow."}</p>
<div className="zd-h9a317d9"><span className="zd-h1955340"><img className="zd-icon-img" src="/assets/img/icons/stat-calendar.svg" width="16" height="16" alt="" aria-hidden="true" />
{"Founded [year]"}</span>
<span className="zd-h1955340"><img className="zd-icon-img" src="/assets/img/icons/icon-pin-dark.svg" width="16" height="16" alt="" aria-hidden="true" />
{"[Office area], Lagos"}</span>
<span className="zd-h1955340"><img className="zd-icon-img" src="/assets/img/icons/icon-shield-check.svg" width="16" height="16" alt="" aria-hidden="true" />
{"[Registration no.]"}</span></div></div></section>
<section className="zd-rail zd-h0412bc2"><div className="zd-hc3ddf19"><div className="zd-hc8db986"><span className="zd-he2df17f"><img className="zd-icon-img" src="/assets/img/icons/stat-icon-savings.svg" width="22" height="22" alt="" aria-hidden="true" /></span>
<span className="zd-h2186b49">{"8"}</span>
<span className="zd-h4943ca8">{"Products to choose from"}</span></div>
<div className="zd-hc8db986"><span className="zd-he2df17f"><img className="zd-icon-img" src="/assets/img/icons/stat-icon-users.svg" width="22" height="22" alt="" aria-hidden="true" /></span>
<span className="zd-h2186b49">{"500+"}</span>
<span className="zd-h4943ca8">{"Active savers"}</span></div>
<div className="zd-hc8db986"><span className="zd-he2df17f"><img className="zd-icon-img" src="/assets/img/icons/stat-icon-market.svg" width="22" height="22" alt="" aria-hidden="true" /></span>
<span className="zd-h2186b49">{"15"}</span>
<span className="zd-h4943ca8">{"Markets we visit"}</span></div>
<div className="zd-hc8db986"><span className="zd-he2df17f"><img className="zd-icon-img" src="/assets/img/icons/stat-calendar.svg" width="22" height="22" alt="" aria-hidden="true" /></span>
<span className="zd-h2186b49">{"48 hours"}</span>
<span className="zd-h4943ca8">{"Notice for early withdrawal"}</span></div></div></section>
<section className="zd-hdb3d8a2"><div className="zd-rail zd-hc264ff4"><div className="zd-mission-head"><div className="zd-col-6"><span className="zd-hfe30c73"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"What drives us"}</span>
<h2 className="zd-h0e6a23f">{"Our mission, vision "}
<span className="zd-ink-green">{"and values"}</span></h2></div>
<p className="zd-mission-sub">{"Simple promises we keep to every saver, from the first naira to the last payout."}</p></div>
<div className="zd-h4c61059"><span className="zd-h63d6a9f"><img className="zd-icon-img" src="/assets/img/icons/icon-target.svg" width="26" height="26" alt="" aria-hidden="true" /></span>
<h3 className="zd-h746221c">{"Our mission"}</h3>
<p className="zd-he96c39b">{"To make daily saving easy, safe and dignified for traders, artisans and families who earn every day."}</p></div>
<div className="zd-h4c61059"><span className="zd-h63d6a9f"><img className="zd-icon-img" src="/assets/img/icons/icon-eye.svg" width="26" height="26" alt="" aria-hidden="true" /></span>
<h3 className="zd-h746221c">{"Our vision"}</h3>
<p className="zd-he96c39b">{"A community where every hardworking person has savings to fall back on and money to grow their business."}</p></div>
<div className="zd-h4c61059"><span className="zd-h63d6a9f"><img className="zd-icon-img" src="/assets/img/icons/icon-heart.svg" width="26" height="26" alt="" aria-hidden="true" /></span>
<h3 className="zd-h746221c">{"Our values"}</h3>
<p className="zd-he96c39b">{"Trust, transparency and discipline. We record every naira, explain every fee and treat every saver with respect."}</p></div></div></section>
<section className="zd-rail zd-hc264ff4"><span className="zd-hfe30c73"><img className="zd-icon-img" src="/assets/img/icons/checkmark-circle.svg" width="18" height="18" alt="" aria-hidden="true" />
{"How we work"}</span>
<h2 className="zd-h0e6a23f">{"Three steps. "}
<span className="zd-ink-green">{"No wahala."}</span></h2>
<div className="zd-h7f4980a"><span className="zd-h73dd66d">{"1"}</span>
<div className="zd-col-6"><span className="zd-hc7be1bb">{"Choose what fit you"}</span>
<span className="zd-hbccf2f4">{"Save any amount, any time, or pick a term and earn flat interest. Pick how long you want to save: 1, 3, 4, 5 or the whole year."}</span></div></div>
<div className="zd-h7f4980a"><span className="zd-h73dd66d">{"2"}</span>
<div className="zd-col-6"><span className="zd-hc7be1bb">{"Pay in every day"}</span>
<span className="zd-hbccf2f4">{"Our collector visits your market or shop daily. You can also pay at our office or by bank transfer."}</span></div></div>
<div className="zd-h7f4980a"><span className="zd-h73dd66d">{"3"}</span>
<div className="zd-col-6"><span className="zd-hc7be1bb">{"Collect when it suits you"}</span>
<span className="zd-hbccf2f4">{"Take everything at the end of your term, no fee deducted, or roll it over. Need it early? Just give us one week notice."}</span></div></div></section>
<section className="zd-h8664c07" id="trust"><span className="zd-trust-blob-tr" aria-hidden="true"></span>
{" "}
<span className="zd-trust-blob-bl" aria-hidden="true"></span>
<div className="zd-rail zd-hc264ff4"><div className="zd-trust-head"><span className="zd-h16fa2c8">{"Why savers trust us"}</span>
<h2 className="zd-h0e6a23f">{"Your money dey safe with us"}</h2>
<p className="zd-trust-sub">{"Every contribution is recorded, confirmed and checked, so you can save with peace of mind from the first day to month end."}</p></div>
<div className="zd-trust-grid"><div className="zd-hc3c2990"><span className="zd-h2dfb240"><span className="zd-h019b327"><img className="zd-icon-img" src="/assets/img/icons/icon-document-lines.svg" width="52" height="52" alt="" aria-hidden="true" /></span></span>
<div className="zd-col-6"><span className="zd-h2b24b94">{"Recorded on the spot"}</span>
<span className="zd-h7fc8b8e">{"Your collector logs every naira in our system the moment you pay. No more lost cards."}</span></div></div>
<div className="zd-hc3c2990"><span className="zd-h2dfb240"><span className="zd-h019b327"><img className="zd-icon-img" src="/assets/img/icons/icon-phone-dark.svg" width="52" height="52" alt="" aria-hidden="true" /></span></span>
<div className="zd-col-6"><span className="zd-h2b24b94">{"Proof every time"}</span>
<span className="zd-h7fc8b8e">{"You get confirmation for every payment, so you always sabi your balance."}</span></div></div>
<div className="zd-hc3c2990"><span className="zd-h2dfb240"><span className="zd-h019b327"><img className="zd-icon-img" src="/assets/img/icons/icon-shield-check-dark.svg" width="52" height="52" alt="" aria-hidden="true" /></span></span>
<div className="zd-col-6"><span className="zd-h2b24b94">{"Checked every day"}</span>
<span className="zd-h7fc8b8e">{"Our office reconciles collections daily, and no payout moves without approval."}</span></div></div>
<div className="zd-hc3c2990"><span className="zd-h2dfb240"><span className="zd-h019b327"><img className="zd-icon-img" src="/assets/img/icons/icon-market-dark.svg" width="52" height="52" alt="" aria-hidden="true" /></span></span>
<div className="zd-col-6"><span className="zd-h2b24b94">{"A real office"}</span>
<span className="zd-h7fc8b8e">{"Come check your records any day. Our door dey open, Monday to Saturday."}</span></div></div></div></div></section>
<div className="zd-h3c3184a"></div>
<section className="zd-rail zd-h0412bc2"><div className="zd-h53d564c"><span className="zd-h741a901" aria-hidden="true"></span>
<h2 className="zd-h64a7c08">{"Oya, start saving tomorrow morning"}</h2>
<p className="zd-h2b00928">{"Tell us where you dey work and a Business Growers collector go come open your card."}</p>
<div className="zd-btnrow"><a className="zd-h35b53a6" href="/contact">{"Start saving"}
<span className="zd-icon-arrow-up-right" aria-hidden="true"></span></a>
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
{" · [Registration details]"}</span></div></div></footer></div>
</>
));
