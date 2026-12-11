/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
/** The photo call-to-action band above the footer. */
export function SiteCta({ id }: { id?: string }) {
  return (
    <section className="bg-cta" id={id}>
      <img src="/assets/img/site/cta.jpg" alt="A mother and daughter at their shop" />
      <div className="bg-wrap">
        <div className="bg-eyebrow bg-on">Small small, e go gather</div>
        <h2>
          Oya, start saving <em>tomorrow morning</em>
        </h2>
        <p className="bg-lead bg-cta-lead">Tell us where you dey work, and a Business Growers collector go come open your card.</p>
        <div className="bg-row">
          <Link className="bg-btn" href="/contact#form">Open an Account</Link>
          <Link className="bg-btn bg-ghost" href="/contact">Chat on WhatsApp</Link>
        </div>
      </div>
    </section>
  );
}
