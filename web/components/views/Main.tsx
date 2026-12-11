/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import { SiteBar } from "@/components/site/SiteBar";
import { SiteCta } from "@/components/site/SiteCta";
import { SiteFooter } from "@/components/site/SiteFooter";
import { CountUp, Reveal } from "@/components/site/Motion";

const IMG = "/assets/img/site";
const stroke = { fill: "none", stroke: "#E3B93C", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const FAQ = [
  ["What is the smallest amount I can save?", "₦200 a day. You can pick any amount from ₦200 and up, and keep the same amount for the whole card."],
  ["How does the 31-day card work?", "You pay your amount each day for 31 days. On day 31 you collect 30 days of your money. The co-op keeps one day's amount, once."],
  ["How do I join Business Growers?", "Call or WhatsApp us, visit our office, or tell any Business Growers collector you see in your market. We open your card for you."],
  ["Can I collect my money before day 31?", "Yes. You can collect any time. The co-op still keeps the same one day's amount, and nothing more."],
  ["Who comes to collect my money?", "Our collector walks your market every day, takes your payment and records it on the spot, so you always know your balance."],
  ["How do I know my money is safe?", "Every payment is recorded the moment you pay and checked by our office the same day."],
];

const COINS = Array.from({ length: 31 }, (_, i) => i + 1);

/** Home page. A server component: the only browser code is the menu, the count-up and the card reveal. */
export default function Main() {
  return (
    <div className="bg-site">
      <section className="bg-hero" id="top">
        <img className="bg-bg" src={`${IMG}/hero.jpg`} alt="A trader behind her stall of tomatoes and peppers in a Lagos market" />
        <div className="bg-shade"></div>
        <SiteBar active="home" />
        <div className="bg-hcopy">
          <h1>
            <span className="bg-l1">
              Your Trusted<span className="bg-rule" aria-hidden="true"></span>
            </span>
            Daily Savings<span className="bg-gold">Partner</span>
          </h1>
          <p>Our marketer comes to your stall, records every payment on the spot, and you check your balance any time.</p>
          <div className="bg-row">
            <a className="bg-btn" href="/contact#form">Open an Account</a>
            <a className="bg-btn bg-round" href="/contact#form" aria-label="Open an account">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 13 13 5M6 5h7v7" />
              </svg>
            </a>
          </div>
          <div className="bg-hbadges">
            <span><b>₦200</b> smallest daily amount</span>
            <span><b>31</b> days on one card</span>
            <span><b>15</b> markets</span>
          </div>
        </div>
      </section>

      <section className="bg-band" id="numbers">
        <div className="bg-in">
          <div className="bg-hand">Business Growers in numbers</div>
          <div className="bg-stats">
            <div className="bg-st">
              <span className="bg-ic">
                <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></svg>
              </span>
              <CountUp className="bg-n" to={500} suffix="+" />
              <span className="bg-l">Active savers</span>
              <span className="bg-s">Traders, riders and artisans</span>
            </div>
            <div className="bg-st">
              <span className="bg-ic">
                <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M3 9l1.5-5h15L21 9" /><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /><path d="M5 12v8h14v-8" /></svg>
              </span>
              <CountUp className="bg-n" to={15} />
              <span className="bg-l">Markets we visit</span>
              <span className="bg-s">Our collectors come to your stall</span>
            </div>
            <div className="bg-st">
              <span className="bg-ic">
                <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9 8v8M15 8v8M7 10.5h10M7 13.5h10" /></svg>
              </span>
              <CountUp className="bg-n" to={200} prefix="₦" />
              <span className="bg-l">Smallest daily amount</span>
              <span className="bg-s">Pick what fits your market day</span>
            </div>
            <div className="bg-st">
              <span className="bg-ic">
                <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18M9 15l2 2 4-4" /></svg>
              </span>
              <CountUp className="bg-n" to={31} />
              <span className="bg-l">Days on one card</span>
              <span className="bg-s">30 days come back to you</span>
            </div>
          </div>
        </div>
        <img className="bg-pano" src={`${IMG}/illo.png`} alt="A busy Lagos market street: traders at umbrella stalls, a bike rider, a seamstress and a collector with a card machine" />
      </section>

      <section className="bg-sec bg-who" id="who">
        <div className="bg-wrap">
          <div className="bg-whohead">
            <div>
              <div className="bg-eyebrow">Who can save</div>
              <h2>If you dey hustle every day, <em>you fit save.</em></h2>
            </div>
            <p className="bg-lead">Business Growers is for anyone who earns daily. Save from ₦200, and our collector comes to where you work.</p>
          </div>
          <div className="bg-cards3">
            <a className="bg-pc" href="/contact#form">
              <img src={`${IMG}/p1.jpg`} alt="A trader with tomatoes and peppers at her stall" />
              <span className="bg-tag">Market traders</span>
              <h3>Pepper, tomato &amp; provisions</h3>
              <p>If you sell for market, you fit save. Our collector goes to your stall every day.</p>
            </a>
            <a className="bg-pc" href="/contact#form">
              <img src={`${IMG}/p2.jpg`} alt="A woman grilling food at a roadside stall" />
              <span className="bg-tag">Food sellers</span>
              <h3>Suya, roadside food &amp; snacks</h3>
              <p>Turn today&apos;s sales into stock money for tomorrow. Small small, e go gather.</p>
            </a>
            <a className="bg-pc" href="/contact#form">
              <img src={`${IMG}/p3.jpg`} alt="A man pushing a loaded wheelbarrow" />
              <span className="bg-tag">Daily earners</span>
              <h3>Truck pushers, riders &amp; labourers</h3>
              <p>Okada, keke, wheelbarrow, loading work: if you earn daily, you fit save daily.</p>
            </a>
          </div>
          <div className="bg-also">
            <b>Also for:</b>
            {["Tailors", "Hairdressers", "Mechanics", "Carpenters", "Shop owners", "Families", "Students"].map((c) => (
              <span className="bg-chip" key={c}>{c}</span>
            ))}
            <a className="bg-btn bg-dark bg-also-btn" href="/contact#form">No you? Start saving</a>
          </div>
        </div>
      </section>

      <section className="bg-sec bg-dark bg-glowwrap" id="card">
        <div className="bg-glow bg-g1"></div>
        <div className="bg-glow bg-g2"></div>
        <div className="bg-wrap bg-rel">
          <div className="bg-eyebrow">How your card works</div>
          <h2>One card. 31 days. <em>You collect 30 days back.</em></h2>
          <p className="bg-lead">Pick any daily amount from ₦200 and up. Pay our collector each day. On day 31 we give you back 30 days of your money. The co-op keeps one day&apos;s amount, once.</p>
          <div className="bg-stage">
            <Reveal className="bg-cardwrap" id="cw">
              <div className="bg-card" role="img" aria-label="A 31-day savings card">
                <div className="bg-ch">
                  <div><small>Business Growers</small><b>31-day savings card</b></div>
                  <span className="bg-chp">₦300 / day</span>
                </div>
                <div className="bg-coins">
                  {COINS.map((n) =>
                    n === 31 ? (
                      <div className="bg-c bg-last" style={{ "--i": 31 } as CSSProperties} key={n}>Co-op</div>
                    ) : (
                      <div className="bg-c" style={{ "--i": n } as CSSProperties} key={n}>{n}</div>
                    ),
                  )}
                </div>
                <div className="bg-cf">
                  <div><span>You put in</span><b>₦9,300</b></div>
                  <div className="bg-tr"><span>You collect</span><b>₦9,000</b></div>
                </div>
              </div>
            </Reveal>
            <div className="bg-nums">
              <div className="bg-big bg-hot"><small>You collect on day 31</small><strong>₦9,000</strong><p>30 days of your own money, paid back in full.</p></div>
              <div className="bg-two">
                <div className="bg-big"><small>You pay each day</small><strong>₦300</strong></div>
                <div className="bg-big bg-stay"><small>Co-op keeps, once</small><strong>₦300</strong></div>
              </div>
              <div className="bg-big"><p className="bg-early"><b>Need it early?</b> Collect any time. The co-op still keeps the same one day (₦300 here) and nothing more.</p></div>
            </div>
          </div>
          <div className="bg-steps">
            <div className="bg-step"><h4>Pick your daily amount</h4><p>From ₦200 and up. Choose what fits your market day.</p></div>
            <div className="bg-step"><h4>Pay our collector daily</h4><p>He comes to your stall, takes your money and records it on the spot.</p></div>
            <div className="bg-step"><h4>Collect at day 31</h4><p>You get 30 days back. One day&apos;s amount stays with the co-op.</p></div>
          </div>
        </div>
      </section>

      <section className="bg-sec bg-faq" id="faq">
        <div className="bg-wrap">
          <div className="bg-eyebrow">Have questions?</div>
          <h2>Questions wey people <em>dey ask</em></h2>
          <div className="bg-faqgrid">
            <div className="bg-help">
              <h3>Still get question?</h3>
              <p>Chat with us, we dey reply fast.</p>
              <a className="bg-btn" href="/contact">WhatsApp [number]</a>
            </div>
            <div>
              {FAQ.map(([q, a], i) => (
                <details key={q} open={i === 0}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <SiteCta id="cta" />
      <SiteFooter />
    </div>
  );
}
