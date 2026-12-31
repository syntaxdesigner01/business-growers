// @ts-nocheck
/* eslint-disable */
"use client";
// Generated from views/AdminLogin.html by scripts/convert-view.mjs. This file is the source from now on.
import { Fragment } from "react";
import { A, B, C, DCLogic, E, L, NOOP, R, S, T, V, createView, css } from "@/lib/client/dc";
import { ZD } from "@/lib/client/zd-api";
import "@/lib/client/zd-charts";

class Component extends DCLogic {
 constructor(props) {
 super(props);
 const resetToken = new URLSearchParams(location.search).get('reset');
 // One screen, two doors. The path says whose: /admin/login is the owner's, /staff/login the
 // office's. The server checks the same thing again and refuses a mismatch.
 const superAdmin = location.pathname.indexOf('/admin/login') === 0;
 // A signed-out visitor to /admin is SENT to the staff door, because the server cannot know
 // whose account it is; if this device last signed in through the owner's door, move them on.
 //
 // Only when they were sent here — `?next=` is added by requireRole precisely when it bounced
 // somebody, so it is what tells "you were forwarded" from "you typed this". Without that test
 // the rewrite hijacked a deliberate /staff/login forever, on a key nothing ever cleared, which
 // is what made the address bar look stuck.
 const sentHere = new URLSearchParams(location.search).has('next');
 if (!superAdmin && sentHere && !resetToken && ZD.lastDoor() === '/admin/login') {
 location.replace('/admin/login' + location.search);
 }
 this.state = { step: resetToken ? 'setPassword' : 'login', role: superAdmin ? 'super_admin' : 'admin', showPw: false, email: '', password: '', phone: '', pin: ['', '', '', ''], error: '', busy: false,
   resetToken, fpEmail: '', fpError: '', fpBusy: false, spPassword: '', spConfirm: '', spError: '',
   // Who is already signed in on this browser, if anyone. A door is never barred now, so the
   // screen has to say why it is showing a sign-in form to somebody who is already in.
   who: null };
 this.boxes = [];
 }
 componentDidMount() {
 ZD.whoami()
   .then((me) => { if (me && me.staff) this.setState({ who: me.staff }); })
   .catch(() => {});
 }
 // Admins sign in with email + password, collectors with phone + PIN.
 submit() {
 const s = this.state;
 if (s.busy) return;
 const admin = s.role !== 'collector';
 const body = admin
 ? { email: s.email.trim(), password: s.password }
 : { email: s.email.trim(), pin: s.pin.join('') };
 const missing = admin ? (!body.email || !body.password) : (!body.email || body.pin.length < 4);
 if (missing) {
 this.setState({ error: admin ? 'Enter your email and password.' : 'Enter your email and your 4-character PIN.' });
 return;
 }
 this.setState({ busy: true, error: '' });
 // The route is /api/login/super-admin; the role is super_admin. Spelled out rather than
 // transformed, so a reader can see which address each door posts to.
 ZD.login(s.role === 'super_admin' ? 'super-admin' : 'admin', body)
 .then((data) => { ZD.rememberDoor(location.pathname); location.href = data.redirect; })
 .catch((e) => this.setState({ busy: false, error: e.message, pin: admin ? s.pin : ['', '', '', ''] }));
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
 // This screen is never the collector's door, so "admin" here means "not a collector" —
 // the super admin uses the same email + password form as an office admin.
 const admin = s.role !== 'collector';
 const strength = ZD.passwordStrength(s.spPassword);
 const segColor = strength.score <= 1 ? '#E2533B' : strength.score <= 3 ? '#F2B233' : '#1F8A3B';
 const go = (step) => () => this.setState({ step, error: '' });
 const typeDigit = (i) => (e) => {
 const digit = (e.target.value || '').replace(/\D/g, '').slice(-1);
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
 // A door is never barred now, so somebody already signed in can reach one. Say so, rather
 // than showing them a sign-in form with no explanation.
 const who = s.who;
 return {
 signedIn: !!who,
 signedInAs: who ? 'Signed in as ' + who.name + '.' : '',
 signedInNote: who ? 'Continue to your console, or sign in below as someone else.' : '',
 signedInHome: who ? (who.role === 'collector' ? '/collector' : '/admin') : '',
 isLogin: s.step === 'login', isForgot: s.step === 'forgot', isSent: s.step === 'sent', isDone: s.step === 'done',
 isSetPassword: s.step === 'setPassword', isPasswordSet: s.step === 'passwordSet',
 isAdmin: admin, isCollector: !admin,
 fpEmail: s.fpEmail, setFpEmail: (e) => this.setState({ fpEmail: e.target.value, fpError: '' }),
 fpHasError: !!s.fpError, fpError: s.fpError, sendResetLabel: s.fpBusy ? 'Sending…' : 'Send reset link',
 spPassword: s.spPassword, spOnPassword: (e) => this.setState({ spPassword: e.target.value, spError: '' }),
 spConfirm: s.spConfirm, spOnConfirm: (e) => this.setState({ spConfirm: e.target.value, spError: '' }),
 spHasError: !!s.spError, spError: s.spError, spSubmitLabel: s.busy ? 'Saving…' : 'Set new password',
 spSubmit: () => this.spSubmit(),
 spHasValue: !!s.spPassword,
 pwSegs: [0, 1, 2, 3, 4].map((i) => ({ bg: i < strength.score ? segColor : '#E5E9EF' })),
 pwLabelText: strength.label, pwLabelColor: segColor,
 pwMissing: strength.missing.length ? 'Needs ' + strength.missing.join(', ') + '.' : 'Strong enough to use.',
 intro: s.role === 'super_admin'
 ? 'The owner\u2019s sign-in. Everything in the co-op, including staff and settings.'
 : 'Sign in to manage savers, collectors and payouts.',
 forgotLabel: admin ? 'Forgot password?' : 'Forgot PIN?',
 secureNote: s.role === 'super_admin'
 ? 'The super admin account only. Admins sign in at the staff page.'
 : 'Office admins sign in here. Savers never need an account.',
 doneText: 'Taking you to the admin dashboard\u2026',
 eyebrow: s.role === 'super_admin' ? 'Super admin sign in' : 'Staff sign in',
 isSuper: s.role === 'super_admin', isStaff: s.role === 'admin',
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
{`${S(v.eyebrow)}`}</span>
<h1 className="zd-h70d27d4">{"Welcome "}
<span className="zd-ink-green">{"back"}</span></h1>
<p className="zd-he96c39b">{`${S(v.intro)}`}</p>
{T(v.signedIn) ? (<><div className="zd-signed-in" role="note"><span className="zd-signed-in-who">{`${S(v.signedInAs)}`}</span>
<span>{`${S(v.signedInNote)}`}</span>
<a className="zd-signed-in-go" href={A(v.signedInHome)}>{"Continue to your console"}</a></div></>) : null}</div>
<div className="zd-h4fdf40a"><label className="zd-h00f3e4a">{"Email address"}
<span className="zd-hfa11101"><span className="zd-hba79876"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect>
<path d="m3 7 9 6 9-6"></path></svg></span>
<input className="zd-h26c6dd8" type="email" placeholder="admin@businessgrowers.com" autoComplete="username" value={V(v.email)} onInput={E(v.setEmail)} onKeyDown={E(v.onEnter)} onChange={NOOP} /></span></label>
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
<p className="zd-hb181e8c">{T(v.isStaff) ? (<><span>{"Super admin? "}
<a className="zd-fw-600" href="/admin/login">{"Sign in here"}</a>{" · "}</span></>) : null}
{T(v.isSuper) ? (<><span>{"Office admin? "}
<a className="zd-fw-600" href="/staff/login">{"Sign in here"}</a>{" · "}</span></>) : null}
{"Collecting in the market? "}
<a className="zd-fw-600" href="/collector/login">{"Sign in here"}</a></p></form></>) : null}
{" "}
{T(v.isSetPassword) ? (<><div className="zd-h9926c03"><span className="zd-h0a7d9e4"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E3B93C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle>
<path d="m8 12 3 3 5-6"></path></svg>
{"Set a new password"}</span>
<h2 className="zd-h6fafaff">{"Choose a new "}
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
<h2 className="zd-hfcc9034">{"Password updated"}</h2>
<p className="zd-h01caccd">{"Sign in with your email and the new password."}</p>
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
<input className="zd-h26c6dd8" type="email" placeholder="admin@businessgrowers.com" value={V(v.fpEmail)} onInput={E(v.setFpEmail)} onChange={NOOP} /></span></label>
{" "}
{T(v.fpHasError) ? (<><div className="zd-h029b413" role="alert">{`${S(v.fpError)}`}</div></>) : null}
{" "}
<button className="zd-hdec578e" type="button" onClick={E(v.sendReset)}>{`${S(v.sendResetLabel)}`}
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
<p className="zd-h01caccd">{"If that email belongs to an account, a reset link is on its way. It expires in 10 minutes."}</p>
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
