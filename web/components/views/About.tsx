/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { SiteBand } from "@/components/site/SiteBand";
import { SiteBar } from "@/components/site/SiteBar";
import { SiteCta } from "@/components/site/SiteCta";
import { SiteFooter } from "@/components/site/SiteFooter";

const IMG = "/assets/img/site";
const ic = { fill: "none", stroke: "#E3B93C", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" {...ic} aria-hidden="true">{children}</svg>
);

/** About page. */
export default function About() {
  return (
    <div className="bg-site">
      <section className="bg-phero">
        <img className="bg-bg bg-pos" src={`${IMG}/hero.jpg`} alt="" />
        <div className="bg-shade"></div>
        <SiteBar active="about" />
        <div className="bg-hcopy">
          <div className="bg-crumb"><Link href="/">Home</Link> / <b>About us</b></div>
          <div className="bg-eyebrow bg-on">About Business Growers</div>
          <h1>Helping everyday people <span className="bg-gold">save, small by small</span></h1>
          <p>Business Growers Thrift &amp; Credit Co-operative Society helps traders, artisans and families build savings one day at a time, with a collector who comes to you and records you can trust.</p>
          <div className="bg-row">
            <Link className="bg-btn" href="/contact#form">Start saving</Link>
            <Link className="bg-btn bg-ghost" href="/#faq">Read our FAQ</Link>
          </div>
        </div>
      </section>

      <section className="bg-sec">
        <div className="bg-wrap bg-split2">
          <div className="bg-photo">
            <img src={`${IMG}/p1.jpg`} alt="A trader at her stall" />
            <span className="bg-float"><b>500+</b>savers trust us</span>
          </div>
          <div>
            <div className="bg-eyebrow">Our story</div>
            <h2>Built for people wey dey <em>hustle every day</em></h2>
            <p className="bg-lead">Most market people and artisans earn in small daily amounts. Keeping that money at home is risky, and banks are not always close by or patient with small deposits. Business Growers started to close that gap: a trusted thrift and credit co-operative that brings saving to your stall, your workshop and your door.</p>
            <p className="bg-lead">Every day, our collectors visit markets across Lagos, record each payment on the spot, and our office checks every naira. At day 31 of your card, you collect your money.</p>
            <div className="bg-also">
              <span className="bg-chip">Founded [year]</span>
              <span className="bg-chip">[Office area], Lagos</span>
              <span className="bg-chip">[Registration no.]</span>
            </div>
          </div>
        </div>
      </section>

      <SiteBand />

      <section className="bg-sec bg-dark bg-glowwrap">
        <div className="bg-glow bg-g1"></div>
        <div className="bg-wrap bg-rel">
          <div className="bg-eyebrow">What drives us</div>
          <h2>Our mission, vision <em>and values</em></h2>
          <div className="bg-cards3 bg-mv">
            <div className="bg-mvc">
              <span className="bg-ic"><Icon><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" /></Icon></span>
              <h3>Our mission</h3>
              <p>To make daily saving easy, safe and dignified for traders, artisans and families who earn every day.</p>
            </div>
            <div className="bg-mvc">
              <span className="bg-ic"><Icon><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></Icon></span>
              <h3>Our vision</h3>
              <p>A community where every hardworking person has savings to fall back on and money to grow their business.</p>
            </div>
            <div className="bg-mvc">
              <span className="bg-ic"><Icon><path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1l1.7 1.7L12 21l7.1-6.6 1.7-1.7a5 5 0 0 0 0-7.1z" /></Icon></span>
              <h3>Our values</h3>
              <p>Trust, transparency and discipline. We record every naira, explain every rule and treat every saver with respect.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-sec">
        <div className="bg-wrap">
          <div className="bg-eyebrow">How we work</div>
          <h2>Three steps. <em>No wahala.</em></h2>
          <div className="bg-steps3">
            <div className="bg-s3"><span className="bg-num">01</span><h4>Choose what fit you</h4><p>Pick any daily amount from ₦200 and up. That is your card for 31 days.</p></div>
            <div className="bg-s3"><span className="bg-num">02</span><h4>Pay in every day</h4><p>Our collector visits your market or shop daily. You can also pay at our office.</p></div>
            <div className="bg-s3"><span className="bg-num">03</span><h4>Collect on day 31</h4><p>You collect 30 days of your money. Need it early? You can collect any time.</p></div>
          </div>
        </div>
      </section>

      <section className="bg-sec bg-who">
        <div className="bg-wrap">
          <div className="bg-eyebrow">Why savers trust us</div>
          <h2>Your money dey <em>safe with us</em></h2>
          <p className="bg-lead">Every payment is recorded, confirmed and checked, so you can save with peace of mind from the first day to day 31.</p>
          <div className="bg-trust">
            <div className="bg-tt">
              <span className="bg-ic"><Icon><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h7M9 17h7" /></Icon></span>
              <h4>Recorded on the spot</h4><p>Your collector logs every naira in our system the moment you pay. No more lost cards.</p>
            </div>
            <div className="bg-tt">
              <span className="bg-ic"><Icon><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icon></span>
              <h4>Proof every time</h4><p>You get confirmation for every payment, so you always sabi your balance.</p>
            </div>
            <div className="bg-tt">
              <span className="bg-ic"><Icon><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></Icon></span>
              <h4>Checked every day</h4><p>Our office reconciles collections daily, and no payout moves without approval.</p>
            </div>
            <div className="bg-tt">
              <span className="bg-ic"><Icon><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10M10 20v-6h4v6" /></Icon></span>
              <h4>A real office</h4><p>Come check your records any day. Our door dey open, Monday to Saturday.</p>
            </div>
          </div>
        </div>
      </section>

      <SiteCta />
      <SiteFooter />
    </div>
  );
}
