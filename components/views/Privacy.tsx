import Link from "next/link";
import { SiteBar } from "@/components/site/SiteBar";
import { SiteFooter } from "@/components/site/SiteFooter";

/** Privacy policy. The wording in [brackets] is for the office and a lawyer to fill in. */
export default function Privacy() {
  return (
    <div className="bg-site">
      <section className="bg-phero bg-short">
        <div className="bg-glow bg-g1"></div>
        <div className="bg-shade"></div>
        <SiteBar />
        <div className="bg-hcopy">
          <div className="bg-crumb"><Link href="/">Home</Link> / <b>Privacy policy</b></div>
          <div className="bg-eyebrow bg-on">Privacy policy</div>
          <h1>Your data, <span className="bg-gold">your rights</span></h1>
          <p>How Business Growers collects, uses and protects your personal information when you save with us.</p>
          <div className="bg-hbadges bg-hb20">
            <span>Last updated: <b>[date]</b></span>
            <span><b>Draft</b> · legal review needed</span>
          </div>
        </div>
      </section>

      <section className="bg-sec bg-who">
        <div className="bg-wrap bg-pgrid">
          <aside className="bg-toc">
            <b>On this page</b>
            <a href="#p1">Introduction</a>
            <a href="#p2">Information we collect</a>
            <a href="#p3">How we use your information</a>
            <a href="#p4">Who we share it with</a>
            <a href="#p5">How we protect your information</a>
            <a href="#p6">How long we keep it</a>
          </aside>
          <article className="bg-doc">
            <h3 id="p1">Introduction</h3>
            <p>We handle personal information in line with the Nigeria Data Protection Act 2023 and other applicable laws.</p>
            <h3 id="p2">Information we collect</h3>
            <ul>
              <li><b>Details you give us:</b> your name, phone number, address, market or shop location, next of kin, ID details and signature when you open a savings card.</li>
              <li><b>Savings records:</b> your daily payments, card amount, collections and payouts.</li>
              <li><b>Contact and support:</b> messages you send us by WhatsApp, phone, email or our website forms.</li>
              <li><b>Website data:</b> basic technical information such as your device type and pages visited. [Confirm whether you use analytics or cookies.]</li>
            </ul>
            <h3 id="p3">How we use your information</h3>
            <ul>
              <li>To open and manage your savings card and record every payment.</li>
              <li>To send payment confirmations and keep you updated about your balance.</li>
              <li>To process payouts and early collections.</li>
              <li>To prevent fraud, reconcile collections daily and meet our legal and regulatory duties.</li>
              <li>To respond to your questions and improve our service.</li>
            </ul>
            <h3 id="p4">Who we share it with</h3>
            <p>We do not sell your personal information. We only share it where needed: with our staff and collectors who serve you, trusted service providers (for example SMS or software providers) who must keep it confidential, and authorities when the law requires it.</p>
            <h3 id="p5">How we protect your information</h3>
            <p>Payments are recorded in our system at the point of payment, and access is limited to authorised staff. Collections are checked by our office every day, and payouts need approval before money moves. [Describe any further safeguards, e.g. password-protected devices, encrypted backups.]</p>
            <h3 id="p6">How long we keep it</h3>
            <p>We keep your savings records for as long as you save with us and for [number] years afterwards, so we can answer questions about past payments and meet record-keeping requirements.</p>
            <p>You can ask to see the personal information we hold about you, correct anything that is wrong, or ask us to delete information we no longer need. You can also object to how we use your information or withdraw consent for optional messages.</p>
            <p>For any privacy question or request, reach us at [Email address], call [Phone number], or visit our office at [Office address], Lagos. We may update this policy from time to time; the latest version will always be on this page, with the date it was last updated.</p>
            <div className="bg-pq">
              <div><b>Privacy question?</b><span>Email [Email address] or call [Phone number].</span></div>
              <Link className="bg-btn" href="/contact">Contact us</Link>
            </div>
          </article>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
