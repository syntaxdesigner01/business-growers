/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
/** The black footer shared by every marketing page. */
export function SiteFooter() {
  return (
    <footer className="bg-foot">
      <div className="bg-wrap">
        <div className="bg-fgrid">
          <div className="bg-fbrand">
            <img src="/assets/img/site/logo.png" alt="Business Growers" />
            <span>Helping traders, artisans and families save small small every day, and collect am at the end of the month.</span>
          </div>
          <div>
            <h5>Save with us</h5>
            <ul>
              <li><Link href="/#card">Daily savings card</Link></li>
              <li><Link href="/#who">Who can save</Link></li>
              <li><Link href="/#numbers">Our markets</Link></li>
            </ul>
          </div>
          <div>
            <h5>Company</h5>
            <ul>
              <li><Link href="/about">About us</Link></li>
              <li><Link href="/#faq">FAQ</Link></li>
              <li><Link href="/privacy">Privacy policy</Link></li>
            </ul>
          </div>
          <div>
            <h5>Get in touch</h5>
            <ul>
              <li>[Office address], Lagos</li>
              <li>[Phone number]</li>
              <li>[WhatsApp number]</li>
              <li>[Email address]</li>
            </ul>
          </div>
        </div>
        <div className="bg-fbot">
          <span>© 2026 Business Growers. All rights reserved.</span>
          <span>Collectors dey market, Mon – Sat</span>
        </div>
      </div>
    </footer>
  );
}
