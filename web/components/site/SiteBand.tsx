/* eslint-disable @next/next/no-img-element */
import { CountUp } from "@/components/site/Motion";

const stroke = { fill: "none", stroke: "#E3B93C", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** The gold "Business Growers in numbers" band with the market-street illustration. */
export function SiteBand() {
  return (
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
      <img className="bg-pano" src="/assets/img/site/illo.png" alt="A busy Lagos market street: traders at umbrella stalls, a bike rider, a seamstress and a collector with a card machine" />
    </section>
  );
}
