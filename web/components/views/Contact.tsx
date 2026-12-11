/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ContactForm } from "@/components/site/ContactForm";
import { SiteBar } from "@/components/site/SiteBar";
import { SiteCta } from "@/components/site/SiteCta";
import { SiteFooter } from "@/components/site/SiteFooter";

const IMG = "/assets/img/site";
const ic = { fill: "none", stroke: "#E3B93C", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" {...ic} aria-hidden="true">{children}</svg>
);
const Arrow = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 15 15 5M6 5h9v9" />
  </svg>
);

/** Contact page. The numbers and address are placeholders until the office gives the real ones. */
export default function Contact() {
  return (
    <div className="bg-site">
      <section className="bg-phero">
        <img className="bg-bg bg-pos" src={`${IMG}/contact-hero.jpg`} alt="" />
        <div className="bg-shade"></div>
        <SiteBar active="contact" />
        <div className="bg-hcopy">
          <div className="bg-crumb"><Link href="/">Home</Link> / <b>Contact</b></div>
          <div className="bg-eyebrow bg-on">Contact us</div>
          <h1>We dey here to <span className="bg-gold">help you save</span></h1>
          <p>Want to open a savings card, ask about your balance or plan a collection? Chat with us, call, or send a message and a collector go come meet you.</p>
          <div className="bg-row">
            <a className="bg-btn" href="#form">Chat on WhatsApp</a>
            <a className="bg-btn bg-ghost" href="#form">Send a request</a>
          </div>
        </div>
      </section>

      <section className="bg-sec bg-who">
        <div className="bg-wrap">
          <div className="bg-reach">
            <div className="bg-board">
              <div className="bg-eyebrow bg-on">Reach us fast</div>
              <h2 className="bg-bh">Talk to a real person <em>today</em></h2>
              <a className="bg-rw bg-hot" href="#form">
                <span className="bg-ic"><Icon><path d="M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.4A8 8 0 1 1 21 12z" /></Icon></span>
                <span className="bg-tx"><small>WhatsApp · fastest reply</small><b>[WhatsApp number]</b></span>
                <span className="bg-go"><Arrow /></span>
              </a>
              <a className="bg-rw" href="#form">
                <span className="bg-ic"><Icon><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></Icon></span>
                <span className="bg-tx"><small>Call the office · Mon – Sat</small><b>[Phone number]</b></span>
                <span className="bg-go"><Arrow /></span>
              </a>
              <a className="bg-rw" href="#form">
                <span className="bg-ic"><Icon><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 8l9 6 9-6" /></Icon></span>
                <span className="bg-tx"><small>Partnerships and documents</small><b>[Email address]</b></span>
                <span className="bg-go"><Arrow /></span>
              </a>
              <p className="bg-bn">We reply during opening hours. Collectors dey market Monday to Saturday.</p>
            </div>
            <div className="bg-visit">
              <div className="bg-vt">
                <span className="bg-vpin"><Icon><path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></Icon></span>
                <div className="bg-vk">Visit our office</div>
                <h3>Walk in any day</h3>
                <p>[Office address], Lagos. Open a card or come check your records.</p>
                <div className="bg-hrs">
                  <div><span>Monday – Friday</span><b>[8:00am – 6:00pm]</b></div>
                  <div><span>Saturday</span><b>[9:00am – 4:00pm]</b></div>
                </div>
                <a className="bg-btn bg-dark" href="#form">Get directions</a>
              </div>
              <img className="bg-street" src={`${IMG}/illo.png`} alt="A busy Lagos market street" />
            </div>
          </div>
          <div className="bg-fsplit" id="form">
            <aside className="bg-fpitch">
              <div className="bg-glow bg-g1"></div>
              <img src={`${IMG}/logo.png`} alt="" />
              <div className="bg-eyebrow bg-on">Ask a collector to visit</div>
              <h3>A collector go call you within one working day</h3>
              <ul>
                <li><i></i>Pick any daily amount from ₦200</li>
                <li><i></i>We open your card for you</li>
                <li><i></i>Collect 30 days of your money on day 31</li>
              </ul>
            </aside>
            <ContactForm />
          </div>
        </div>
      </section>

      <SiteCta />
      <SiteFooter />
    </div>
  );
}
