/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useState } from "react";

export type SiteNavKey = "home" | "about" | "contact" | null;

const LINKS: { key: SiteNavKey; href: string; label: string }[] = [
  { key: "home", href: "/", label: "Home" },
  { key: "about", href: "/about", label: "About Us" },
  { key: null, href: "/#who", label: "Who can save" },
  { key: null, href: "/#card", label: "How it works" },
  { key: null, href: "/#faq", label: "FAQ" },
  { key: "contact", href: "/contact", label: "Contact" },
];

/** The logo, menu and Login button that sit on top of every page's photo header. */
export function SiteBar({ active = null }: { active?: SiteNavKey }) {
  const [open, setOpen] = useState(false);
  return (
    <header className={open ? "bg-bar bg-open" : "bg-bar"}>
      <Link className="bg-lock" href="/" aria-label="Business Growers">
        <img src="/assets/img/site/logo.png" alt="" />
        <span>
          Daily savings partner<i></i>
        </span>
      </Link>
      <nav className="bg-nav" aria-label="Main">
        {LINKS.map((l) => (
          <Link key={l.label} href={l.href} className={l.key && l.key === active ? "bg-on" : undefined}>
            {l.label}
          </Link>
        ))}
      </nav>
      <Link className="bg-login" href="/collector/login">
        Login
      </Link>
      <button
        className="bg-burger"
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M3 6h16M3 11h16M3 16h16" />
        </svg>
      </button>
      <div className="bg-mm">
        {LINKS.map((l) => (
          <Link key={l.label} href={l.href} onClick={() => setOpen(false)}>
            {l.label}
          </Link>
        ))}
        <Link href="/collector/login">Login</Link>
      </div>
    </header>
  );
}
