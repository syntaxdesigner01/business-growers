// @ts-nocheck
/* eslint-disable */
"use client";
// Generated from views/CollectorLogin.html by scripts/convert-view.mjs. This file is the source from now on.
import { Fragment } from "react";
import { A, B, C, DCLogic, E, L, NOOP, R, S, T, V, createView, css } from "@/lib/client/dc";
import { ZD } from "@/lib/client/zd-api";
import "@/lib/client/zd-charts";

class Component extends DCLogic {
 constructor(props) {
 super(props);
 const resetToken = new URLSearchParams(location.search).get('reset');
 this.state = { step: resetToken ? 'confirmReset' : 'login', role: 'collector', showPw: false, email: '', password: '', phone: '', pin: ['', '', '', ''], error: '', busy: false, resetToken, crOtp: '', crPin: '', crError: '' };
 this.boxes = [];
 }
 crSubmit() {
 const s = this.state;
 if (s.busy) return;
 if (!s.crOtp || !s.crPin) { this.setState({ crError: 'Enter both the one-time code and your new PIN.' }); return; }
 this.setState({ busy: true, crError: '' });
 ZD.post('/api/auth/confirm-collector-reset', { token: s.resetToken, otp: s.crOtp, pin: s.crPin })
 .then(() => this.setState({ busy: false, step: 'confirmed' }))
 .catch((e) => this.setState({ busy: false, crError: e.message }));
 }
 // Admins sign in with email + password, collectors with phone + PIN.
 submit() {
 const s = this.state;
 if (s.busy) return;
 const admin = s.role === 'admin';
 const body = admin
 ? { email: s.email.trim(), password: s.password }
 : { email: s.email.trim(), pin: s.pin.join('') };
 const missing = admin ? (!body.email || !body.password) : (!body.email || body.pin.length < 4);
 if (missing) {
 this.setState({ error: admin ? 'Enter your email and password.' : 'Enter your email and your 4-character PIN.' });
 return;
 }
 this.setState({ busy: true, error: '' });
 ZD.login('collector', body)
 .then((data) => { ZD.rememberDoor(location.pathname); location.href = data.redirect; })
 .catch((e) => this.setState({ busy: false, error: e.message, pin: admin ? s.pin : ['', '', '', ''] }));
 }
 renderVals() {
 const s = this.state;
 const admin = s.role === 'admin';
 const go = (step) => () => this.setState({ step, error: '' });
 const typeDigit = (i) => (e) => {
 const digit = (e.target.value || '').replace(/[^a-zA-Z0-9]/g, '').slice(-1).toUpperCase();
 const pin = s.pin.slice();
 pin[i] = digit;
 this.setState({ pin: pin, error: '' });
 if (digit && this.boxes[i + 1]) this.boxes[i + 1].focus();
 if (digit && i === 3) this.submit();
 };
 const keyDigit = (i) => (e) => {
 if (e.key === 'Backspace' && !s.pin[i] && this.boxes[i - 1]) this.boxes[i - 1].focus();
 if (e.key === 'Enter') this.submit();
 };
 return {
 isLogin: s.step === 'login', isForgot: s.step === 'forgot', isSent: s.step === 'sent', isDone: s.step === 'done',
 isConfirmReset: s.step === 'confirmReset', isConfirmed: s.step === 'confirmed',
 isAdmin: admin, isCollector: !admin,
 crOtp: s.crOtp, crOnOtp: (e) => this.setState({ crOtp: e.target.value, crError: '' }),
 crPin: s.crPin, crOnPin: (e) => this.setState({ crPin: e.target.value.toUpperCase(), crError: '' }),
 crHasError: !!s.crError, crError: s.crError, crSubmitLabel: s.busy ? 'Confirming…' : 'Confirm and activate',
 crSubmit: () => this.crSubmit(),
 intro: admin ? 'Sign in to manage savers, collectors and payouts.' : 'Sign in to start today\u2019s collection round.',
 forgotLabel: admin ? 'Forgot password?' : 'Forgot PIN?',
 secureNote: admin ? 'Only office staff can sign in here. Savers never need an account.' : 'Every collection you record is checked by the office.',
 doneText: admin ? 'Taking you to the admin dashboard\u2026' : 'Taking you to today\u2019s collection route\u2026',
 pwType: s.showPw ? 'text' : 'password',
 pwLabel: s.showPw ? 'Hide password' : 'Show password',
 pwHidden: !s.showPw, pwShown: s.showPw,
 togglePw: () => this.setState({ showPw: !s.showPw }),
 email: s.email, password: s.password, phone: s.phone,
 setEmail: (e) => this.setState({ email: e.target.value, error: '' }),
 setPassword: (e) => this.setState({ password: e.target.value, error: '' }),
 setPhone: (e) => this.setState({ phone: e.target.value, error: '' }),
 pins: s.pin.map((value, i) => ({ value, type: typeDigit(i), key: keyDigit(i), ref: (el) => { this.boxes[i] = el; } })),
 onEnter: (e) => { if (e.key === 'Enter') this.submit(); },
 hasError: !!s.error, error: s.error,
 signInLabel: s.busy ? 'Signing in\u2026' : 'Sign in',
 signIn: () => this.submit(), goForgot: go('forgot'), sendReset: go('sent'), goLogin: go('login')
 };
 }
}

export default createView(Component, (v) => (
<>
<div className="zd-h3190350"><header className="zd-rail zd-h2e15202"><a className="zd-hf98e3f1" href="/"><img className="zd-hf80103e" src="/assets/img/logo-lady.png" alt={"Business Growers Thrift & Credit Co-operative Society logo"} />
<span className="zd-he2344b8"><span className="zd-haae3dfb">{"Business Growers"}</span>
<span className="zd-h96d0152">{"Thrift & Credit Co-op"}</span></span></a>
{" "}
<a className="zd-h3a80d4f" href="/"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg>
{"Website"}</a></header>
<div className="zd-only-narrow zd-h9245659"><img className="zd-h2562547" src="/assets/img/market-woman-stall.jpg" alt="Market woman arranging pepper and tomatoes at her stall" />
{" "}
<span className="zd-hb265047">{"500+ savers · 15 markets"}</span></div>
<main className="zd-rail zd-login zd-hc1eb229"><div className="zd-only-wide zd-login-art zd-h86a1d45"><svg className="zd-hffc7499" width="140" height="24" viewBox="0 0 140 24" fill="none" stroke="#0D0D0D" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M2 12c10-12 20 12 30 0s20 12 30 0 20 12 30 0 20 12 30 0 10-6 16-4"></path></svg>
{" "}
<img className="zd-hf6113f1" src="/assets/img/plantain-seller.jpg" alt="Plantain seller serving a customer at her stall" />
{" "}
<img className="zd-ha0c1395" src="/assets/img/fruit-seller-naira.jpg" alt="Fruit seller counting naira notes" />
<div className="zd-h12829a0"><span className="zd-h4bcc96e">{"Every naira, on record"}</span>
{" "}
<span className="zd-h33732bb"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"Recorded on the spot"}</span>
<span className="zd-h33732bb"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"Checked by the office daily"}</span>
<span className="zd-h33732bb"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"Payouts need approval"}</span></div>
<div className="zd-h2eb90c4">{"500+ savers · 15 markets"}</div></div>
<div className="zd-login-card zd-h1b62365">{T(v.isLogin) ? (<><form className="zd-h9926c03"><div className="zd-h60496a0"><span className="zd-h0a7d9e4"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"Staff sign in"}</span>
<h1 className="zd-h70d27d4">{"Welcome "}
<span className="zd-ink-green">{"back"}</span></h1>
<p className="zd-he96c39b">{`${S(v.intro)}`}</p></div>
<div className="zd-h4fdf40a"><label className="zd-h00f3e4a">{"Email address"}
<span className="zd-hfa11101"><span className="zd-hba79876"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect>
<path d="m3 7 9 6 9-6"></path></svg></span>
<input className="zd-h26c6dd8" type="email" placeholder="you@businessgrowers.local" autoComplete="username" value={V(v.email)} onInput={E(v.setEmail)} onKeyDown={E(v.onEnter)} onChange={NOOP} /></span></label>
<div className="zd-h60496a0"><span className="zd-h9583cf8">{"4-character PIN"}</span>
<div className="zd-he953ed3" role="group" aria-label="4-character PIN">{L(v.pins).map((_p, $index) => (<Fragment key={$index}><input className="zd-h98ee739" type="text" maxLength="1" aria-label="PIN character" value={V(_p?.value)} onInput={E(_p?.type)} onKeyDown={E(_p?.key)} ref={R(_p?.ref)} onChange={NOOP} /></Fragment>))}</div></div></div>
<div className="zd-h9ad1283"><label className="zd-h43b128e"><input className="zd-hc365689" type="checkbox" defaultChecked />
{"Remember me"}</label>
{" "}
<button className="zd-h63dbc11" type="button" onClick={E(v.goForgot)}>{`${S(v.forgotLabel)}`}</button></div>
{T(v.hasError) ? (<><div className="zd-h029b413" role="alert"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B42318" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="M12 8v5M12 16.5v.5"></path></svg>
{`${S(v.error)}`}</div></>) : null}
{" "}
<button className="zd-hdec578e" type="button" onClick={E(v.signIn)}>{`${S(v.signInLabel)}`}
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg></button>
<div className="zd-hc53de75"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3z"></path>
<path d="m9 12 2 2 4-4"></path></svg>
<span>{`${S(v.secureNote)}`}</span></div>
<p className="zd-hb181e8c">{"Office admin? "}
<a className="zd-fw-600" href="/staff/login">{"Sign in here"}</a>{" · Super admin? "}
<a className="zd-fw-600" href="/admin/login">{"Sign in here"}</a></p></form></>) : null}
{" "}
{T(v.isConfirmReset) ? (<><div className="zd-h9926c03"><span className="zd-h0a7d9e4"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"Confirm your reset"}</span>
<h2 className="zd-h6fafaff">{"Finish resetting your "}
<span className="zd-ink-green">{"PIN"}</span></h2>
<p className="zd-he96c39b">{"Enter the one-time code the office gave you by phone, and the new PIN from your email. Both are needed to activate it."}</p>
<div className="zd-h4fdf40a"><label className="zd-h00f3e4a">{"One-time code from the office"}
<input className="zd-h26c6dd8" type="text" inputMode="numeric" placeholder="6-digit code" value={V(v.crOtp)} onChange={E(v.crOnOtp)} /></label>
{" "}
<label className="zd-h00f3e4a">{"New PIN from your email"}
<input className="zd-h26c6dd8" type="text" placeholder="4-character PIN" value={V(v.crPin)} onChange={E(v.crOnPin)} /></label></div>
{T(v.crHasError) ? (<><div className="zd-h029b413" role="alert"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B42318" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="M12 8v5M12 16.5v.5"></path></svg>
{`${S(v.crError)}`}</div></>) : null}
{" "}
<button className="zd-hdec578e" type="button" onClick={E(v.crSubmit)}>{`${S(v.crSubmitLabel)}`}
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg></button></div></>) : null}
{" "}
{T(v.isConfirmed) ? (<><div className="zd-h09e0243"><span className="zd-ha3854e5"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg></span>
<h2 className="zd-hfcc9034">{"Your PIN is active"}</h2>
<p className="zd-h01caccd">{"Sign in with your email and the new PIN."}</p>
<button className="zd-hdec578e" type="button" onClick={E(v.goLogin)}>{"Back to sign in"}</button></div></>) : null}
{" "}
{T(v.isForgot) ? (<><div className="zd-h9926c03"><button className="zd-he6efd8d" type="button" onClick={E(v.goLogin)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg>
{"Back to sign in"}</button>
{" "}
{T(v.isAdmin) ? (<><div className="zd-h9926c03"><span className="zd-h0a7d9e4"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"No wahala"}</span>
<h2 className="zd-h6fafaff">{"Reset your "}
<span className="zd-ink-green">{"password"}</span></h2>
<p className="zd-he96c39b">{"Enter your admin email and we'll send you a link to set a new password."}</p>
<label className="zd-h00f3e4a">{"Email address"}
<span className="zd-hfa11101"><span className="zd-hba79876"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect>
<path d="m3 7 9 6 9-6"></path></svg></span>
<input className="zd-h26c6dd8" type="email" placeholder="admin@businessgrowers.com" /></span></label>
{" "}
<button className="zd-hdec578e" type="button" onClick={E(v.sendReset)}>{"Send reset link"}
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg></button></div></>) : null}
{" "}
{T(v.isCollector) ? (<><div className="zd-h9926c03"><span className="zd-h0a7d9e4"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"No wahala"}</span>
<h2 className="zd-h6fafaff">{"Forgot your "}
<span className="zd-ink-green">{"PIN?"}</span></h2>
<p className="zd-he96c39b">{"For your safety, only the office can reset a collector PIN. Call your supervisor or visit the office with your agent ID."}</p>
<a className="zd-h9a69f00" href="/contact"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"></path></svg>
{"Call the office"}</a>
{" "}
<span className="zd-hc43b492">{"[Office phone number] · Monday – Saturday"}</span></div></>) : null}</div></>) : null}
{" "}
{T(v.isSent) ? (<><div className="zd-h09e0243"><span className="zd-ha3854e5"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect>
<path d="m3 7 9 6 9-6"></path></svg></span>
<h2 className="zd-hfcc9034">{"Check your inbox"}</h2>
<p className="zd-h01caccd">{"If that email belongs to an admin account, a reset link is on its way. It expires in 30 minutes."}</p>
<button className="zd-hdec578e" type="button" onClick={E(v.goLogin)}>{"Back to sign in"}</button></div></>) : null}
{" "}
{T(v.isDone) ? (<><div className="zd-h09e0243"><span className="zd-ha3854e5"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg></span>
<h2 className="zd-hfcc9034">{"You don sign in!"}</h2>
<p className="zd-h01caccd">{`${S(v.doneText)}`}</p>
<div className="zd-hd7e0fd8"><div className="zd-h0915f28"></div></div>
{T(v.isCollector) ? (<><a className="zd-hf898cfb" href="/collector">{"Open my dashboard"}</a></>) : null}
<button className="zd-h63dbc11" type="button" onClick={E(v.goLogin)}>{"Back to sign in (demo)"}</button></div></>) : null}</div></main>
<p className="zd-h9d46d12">{"For staff only. Savers don't need an account."}
<br />
<a className="zd-ink-muted" href="/privacy">{"Privacy Policy"}</a>
{" · "}
<a className="zd-h185d3a7" href="/contact">{"Need help?"}</a></p></div>
</>
));
