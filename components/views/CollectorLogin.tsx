// @ts-nocheck
/* eslint-disable */
"use client";
// Generated from views/CollectorLogin.html by scripts/convert-view.mjs. This file is the source from now on.
import { Fragment } from "react";
import { A, B, C, DCLogic, E, L, NOOP, R, S, T, V, createView, css } from "@/lib/client/dc";
import { ZD } from "@/lib/client/zd-api";
import "@/lib/client/zd-charts";

// Collectors sign in with email + password now, the same as every other role — a 4-character
// PIN used to be the credential here, with recovery only possible through the office. This
// screen now shares the admin door's self-service reset-link flow end to end.
class Component extends DCLogic {
 constructor(props) {
 super(props);
 const resetToken = new URLSearchParams(location.search).get('reset');
 this.state = { step: resetToken ? 'setPassword' : 'login', showPw: false, email: '', password: '', error: '', busy: false,
   resetToken, fpEmail: '', fpError: '', fpBusy: false, spPassword: '', spConfirm: '', spError: '', canInstall: false,
   // Who is already signed in on this browser, if anyone — see lib/server/pages.ts.
   who: null };
 }
 componentDidMount() {
 ZD.pwa.registerServiceWorker();
 ZD.whoami().then((me) => { if (me && me.staff) this.setState({ who: me.staff }); }).catch(() => {});
 // Fires once, well before any render — captured globally in zd-api.ts too, but this listener
 // is what makes the button actually appear once the browser decides the app is installable.
 this._onInstallable = () => this.setState({ canInstall: true });
 window.addEventListener('beforeinstallprompt', this._onInstallable);
 }
 componentWillUnmount() {
 window.removeEventListener('beforeinstallprompt', this._onInstallable);
 }
 submit() {
 const s = this.state;
 if (s.busy) return;
 if (!s.email || !s.password) { this.setState({ error: 'Enter your email and password.' }); return; }
 this.setState({ busy: true, error: '' });
 ZD.login('collector', { email: s.email.trim(), password: s.password })
 .then((data) => { ZD.rememberDoor(location.pathname); location.href = data.redirect; })
 .catch((e) => this.setState({ busy: false, error: e.message }));
 }
 forgotSubmit() {
 const s = this.state;
 if (s.fpBusy) return;
 if (!s.fpEmail) { this.setState({ fpError: 'Enter your email address.' }); return; }
 this.setState({ fpBusy: true, fpError: '' });
 ZD.post('/api/auth/forgot-password', { email: s.fpEmail.trim() })
 .then(() => this.setState({ fpBusy: false, step: 'sent' }))
 .catch((e) => this.setState({ fpBusy: false, fpError: e.message }));
 }
 spSubmit() {
 const s = this.state;
 if (s.busy) return;
 const strength = ZD.passwordStrength(s.spPassword);
 if (strength.missing.length) { this.setState({ spError: 'Needs ' + strength.missing.join(', ') + '.' }); return; }
 if (s.spPassword !== s.spConfirm) { this.setState({ spError: 'Passwords do not match.' }); return; }
 this.setState({ busy: true, spError: '' });
 ZD.post('/api/auth/reset-password', { token: s.resetToken, password: s.spPassword })
 .then(() => this.setState({ busy: false, step: 'passwordSet' }))
 .catch((e) => this.setState({ busy: false, spError: e.message }));
 }
 renderVals() {
 const s = this.state;
 const go = (step) => () => this.setState({ step, error: '' });
 const strength = ZD.passwordStrength(s.spPassword);
 const segColor = strength.score <= 1 ? '#E2533B' : strength.score <= 3 ? '#F2B233' : '#1F8A3B';
 // iOS gives no install event at all, ever — the only way there is Safari's own Share sheet.
 const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
 const who = this.state.who;
 return {
 signedIn: !!who,
 signedInAs: who ? 'Signed in as ' + who.name + '.' : '',
 signedInNote: who ? 'Continue to your own screen, or sign in below as someone else.' : '',
 signedInHome: who ? (who.role === 'collector' ? '/collector' : '/admin') : '',
 showInstall: s.canInstall || isIOS,
 installLabel: isIOS ? 'Install: Share → Add to Home Screen' : 'Install app',
 installApp: isIOS ? null : () => ZD.pwa.promptInstall().then(() => this.setState({ canInstall: false })),
 isLogin: s.step === 'login', isForgot: s.step === 'forgot', isSent: s.step === 'sent', isDone: s.step === 'done',
 isSetPassword: s.step === 'setPassword', isPasswordSet: s.step === 'passwordSet',
 fpEmail: s.fpEmail, setFpEmail: (e) => this.setState({ fpEmail: e.target.value, fpError: '' }),
 fpHasError: !!s.fpError, fpError: s.fpError, sendResetLabel: s.fpBusy ? 'Sending…' : 'Send reset link',
 spPassword: s.spPassword, spOnPassword: (e) => this.setState({ spPassword: e.target.value, spError: '' }),
 spConfirm: s.spConfirm, spOnConfirm: (e) => this.setState({ spConfirm: e.target.value, spError: '' }),
 spHasError: !!s.spError, spError: s.spError, spSubmitLabel: s.busy ? 'Saving…' : 'Set password',
 spSubmit: () => this.spSubmit(),
 spHasValue: !!s.spPassword,
 pwSegs: [0, 1, 2, 3, 4].map((i) => ({ bg: i < strength.score ? segColor : '#E5E9EF' })),
 pwLabelText: strength.label, pwLabelColor: segColor,
 pwMissing: strength.missing.length ? 'Needs ' + strength.missing.join(', ') + '.' : 'Strong enough to use.',
 intro: 'Sign in to start today’s collection round.',
 secureNote: 'Every collection you record is checked by the office.',
 doneText: 'Taking you to today’s collection route…',
 pwType: s.showPw ? 'text' : 'password',
 pwLabel: s.showPw ? 'Hide password' : 'Show password',
 pwHidden: !s.showPw, pwShown: s.showPw,
 togglePw: () => this.setState({ showPw: !s.showPw }),
 email: s.email, password: s.password,
 setEmail: (e) => this.setState({ email: e.target.value, error: '' }),
 setPassword: (e) => this.setState({ password: e.target.value, error: '' }),
 onEnter: (e) => { if (e.key === 'Enter') this.submit(); },
 hasError: !!s.error, error: s.error,
 signInLabel: s.busy ? 'Signing in…' : 'Sign in',
 signIn: () => this.submit(), goForgot: go('forgot'), sendReset: () => this.forgotSubmit(), goLogin: go('login')
 };
 }
}

export default createView(Component, (v) => (
<>
<div className="zd-h3190350"><header className="zd-rail zd-h2e15202"><a className="zd-hf98e3f1" href="/"><img className="zd-hf80103e" src="/assets/img/logo-lady.png" alt={"Business Growers Thrift & Credit Co-operative Society logo"} />
<span className="zd-he2344b8"><span className="zd-haae3dfb">{"Business Growers"}</span>
<span className="zd-h96d0152">{"Thrift & Credit Co-op"}</span></span></a>
{" "}
<div className="zd-header-right">{T(v.showInstall) ? (<><button className="zd-install-btn" type="button" onClick={E(v.installApp)} disabled={B(!v.installApp)} title={A(v.installLabel)}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"></path></svg>
{`${S(v.installLabel)}`}</button></>) : null}
<a className="zd-h3a80d4f" href="/"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg>
{"Website"}</a></div></header>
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
<p className="zd-he96c39b">{`${S(v.intro)}`}</p>
{T(v.signedIn) ? (<><div className="zd-signed-in" role="note"><span className="zd-signed-in-who">{`${S(v.signedInAs)}`}</span>
<span>{`${S(v.signedInNote)}`}</span>
<a className="zd-signed-in-go" href={A(v.signedInHome)}>{"Continue"}</a></div></>) : null}</div>
<div className="zd-h4fdf40a"><label className="zd-h00f3e4a">{"Email address"}
<span className="zd-hfa11101"><span className="zd-hba79876"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect>
<path d="m3 7 9 6 9-6"></path></svg></span>
<input className="zd-h26c6dd8" type="email" placeholder="you@businessgrowers.local" autoComplete="username" value={V(v.email)} onInput={E(v.setEmail)} onKeyDown={E(v.onEnter)} onChange={NOOP} /></span></label>
{" "}
<label className="zd-h00f3e4a">{"Password"}
<span className="zd-hfa11101"><span className="zd-hba79876"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"></rect>
<path d="M8 10V7a4 4 0 0 1 8 0v3"></path></svg></span>
<input className="zd-h9204f8a" type={A(v.pwType)} placeholder="Enter your password" autoComplete="current-password" value={V(v.password)} onInput={E(v.setPassword)} onKeyDown={E(v.onEnter)} onChange={NOOP} />
<button className="zd-h2e6dcda" type="button" onClick={E(v.togglePw)} aria-label={A(v.pwLabel)}>{T(v.pwHidden) ? (<><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"></path>
<circle cx="12" cy="12" r="3"></circle></svg></>) : null}
{T(v.pwShown) ? (<><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18"></path>
<path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17.4 17.4 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"></path>
<path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"></path></svg></>) : null}</button></span></label></div>
<div className="zd-h9ad1283"><label className="zd-h43b128e"><input className="zd-hc365689" type="checkbox" defaultChecked />
{"Remember me"}</label>
{" "}
<button className="zd-h63dbc11" type="button" onClick={E(v.goForgot)}>{"Forgot password?"}</button></div>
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
{T(v.isSetPassword) ? (<><div className="zd-h9926c03"><span className="zd-h0a7d9e4"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"Set your password"}</span>
<h2 className="zd-h6fafaff">{"Choose a "}
<span className="zd-ink-green">{"password"}</span></h2>
<p className="zd-he96c39b">{"At least 8 characters, with an uppercase letter, a lowercase letter, a number and a special character."}</p>
<div className="zd-h4fdf40a"><label className="zd-h00f3e4a">{"New password"}
<input className="zd-h26c6dd8" type="password" placeholder="Choose a strong password" value={V(v.spPassword)} onInput={E(v.spOnPassword)} onChange={NOOP} /></label>
{T(v.spHasValue) ? (<><div className="zd-pwmeter"><div className="zd-pwmeter-bar">{L(v.pwSegs).map((_seg, $index) => (<Fragment key={$index}><div className="zd-pwmeter-seg" style={css(`background:${S(_seg?.bg)}`)}></div></Fragment>))}</div>
<span className="zd-pwmeter-label" style={css(`color:${S(v.pwLabelColor)}`)}>{`${S(v.pwLabelText)}`}</span>
<p className="zd-pwmeter-missing">{`${S(v.pwMissing)}`}</p></div></>) : null}
{" "}
<label className="zd-h00f3e4a">{"Confirm password"}
<input className="zd-h26c6dd8" type="password" placeholder="Type it again" value={V(v.spConfirm)} onInput={E(v.spOnConfirm)} onChange={NOOP} /></label></div>
{T(v.spHasError) ? (<><div className="zd-h029b413" role="alert">{`${S(v.spError)}`}</div></>) : null}
{" "}
<button className="zd-hdec578e" type="button" onClick={E(v.spSubmit)}>{`${S(v.spSubmitLabel)}`}
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg></button></div></>) : null}
{" "}
{T(v.isPasswordSet) ? (<><div className="zd-h09e0243"><span className="zd-ha3854e5"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg></span>
<h2 className="zd-hfcc9034">{"Password set"}</h2>
<p className="zd-h01caccd">{"Sign in with your email and the new password."}</p>
<button className="zd-hdec578e" type="button" onClick={E(v.goLogin)}>{"Back to sign in"}</button></div></>) : null}
{" "}
{T(v.isForgot) ? (<><div className="zd-h9926c03"><button className="zd-he6efd8d" type="button" onClick={E(v.goLogin)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg>
{"Back to sign in"}</button>
{" "}
<div className="zd-h9926c03"><span className="zd-h0a7d9e4"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"No wahala"}</span>
<h2 className="zd-h6fafaff">{"Reset your "}
<span className="zd-ink-green">{"password"}</span></h2>
<p className="zd-he96c39b">{"Enter your email and we'll send you a link to set a new password — no need to call the office."}</p>
<label className="zd-h00f3e4a">{"Email address"}
<span className="zd-hfa11101"><span className="zd-hba79876"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect>
<path d="m3 7 9 6 9-6"></path></svg></span>
<input className="zd-h26c6dd8" type="email" placeholder="you@businessgrowers.local" value={V(v.fpEmail)} onInput={E(v.setFpEmail)} onChange={NOOP} /></span></label>
{" "}
{T(v.fpHasError) ? (<><div className="zd-h029b413" role="alert">{`${S(v.fpError)}`}</div></>) : null}
{" "}
<button className="zd-hdec578e" type="button" onClick={E(v.sendReset)}>{`${S(v.sendResetLabel)}`}
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg></button></div></div></>) : null}
{" "}
{T(v.isSent) ? (<><div className="zd-h09e0243"><span className="zd-ha3854e5"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect>
<path d="m3 7 9 6 9-6"></path></svg></span>
<h2 className="zd-hfcc9034">{"Check your inbox"}</h2>
<p className="zd-h01caccd">{"If that email belongs to an account, a reset link is on its way. It expires in 10 minutes."}</p>
<button className="zd-hdec578e" type="button" onClick={E(v.goLogin)}>{"Back to sign in"}</button></div></>) : null}
{" "}
{T(v.isDone) ? (<><div className="zd-h09e0243"><span className="zd-ha3854e5"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg></span>
<h2 className="zd-hfcc9034">{"You don sign in!"}</h2>
<p className="zd-h01caccd">{`${S(v.doneText)}`}</p>
<div className="zd-hd7e0fd8"><div className="zd-h0915f28"></div></div>
<a className="zd-hf898cfb" href="/collector">{"Open my dashboard"}</a>
<button className="zd-h63dbc11" type="button" onClick={E(v.goLogin)}>{"Back to sign in (demo)"}</button></div></>) : null}</div></main>
<p className="zd-h9d46d12">{"For staff only. Savers don't need an account."}
<br />
<a className="zd-ink-muted" href="/privacy">{"Privacy Policy"}</a>
{" · "}
<a className="zd-h185d3a7" href="/contact">{"Need help?"}</a></p></div>
</>
));
