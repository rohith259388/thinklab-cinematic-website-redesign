import Link from "next/link";
import { CmsText, CmsLink } from "@/components/cms/Canvas";
import { ArrowUp } from "lucide-react";
import { PrimaryButton } from "@/components/ui/SiteButton";
import { BRAND, LOCAL_SERVICES, NAV, SERVICES } from "@/lib/content";
import { LANDING_PAGES } from "@/lib/landing-pages";
import "./footer.css";

const SOCIALS = [
  { label: "Instagram", href: "https://www.instagram.com/thinklab_digital_solutions" },
  { label: "LinkedIn", href: "https://au.linkedin.com/company/think-lab-digital-solutions" },
  { label: "Facebook", href: "https://www.facebook.com/share/1CL8BgY2jp/" },
];

const RESOURCES = [
  ...LANDING_PAGES.map((p) => ({ label: p.label, href: p.href })),
  ...LOCAL_SERVICES.map((s) => ({ label: s.title, href: `/services/${s.id}` })),
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <p className="footer-line">
          <CmsText global field="footer.cta.line1">
            Let’s grow
          </CmsText>{" "}
          <span>
            <CmsText global field="footer.cta.line2">
              your brand.
            </CmsText>
          </span>
        </p>
        <address className="footer-contact">
          <PrimaryButton href="/contact">Start Your Project</PrimaryButton>
          <CmsLink global field="footer.email" href={`mailto:${BRAND.email}`}>
            <CmsText global field="footer.email.label">
              {BRAND.email}
            </CmsText>
          </CmsLink>
          {BRAND.phones.map((p, i) => (
            <CmsLink global field={`footer.phone.${i}`} key={p.href} href={p.href}>
              <CmsText global field={`footer.phone.${i}.label`}>
                {p.label}
              </CmsText>
            </CmsLink>
          ))}
          <p>
            <CmsText global field="footer.location.1">
              Vijayawada, India
            </CmsText>
            {" · "}
            <CmsText global field="footer.location.2">
              Sydney, Australia
            </CmsText>
          </p>
        </address>
      </div>

      <div className="footer-cols">
        <nav aria-labelledby="footer-company">
          <h2 id="footer-company">Company</h2>
          <div>
            {NAV.map((n, i) =>
              n.href === "/" ? null : (
                <CmsLink global field={`nav.${i}`} key={n.href} href={n.href}>
                  <CmsText global field={`nav.${i}.label`}>
                    {n.label}
                  </CmsText>
                </CmsLink>
              ),
            )}
          </div>
        </nav>
        <nav aria-labelledby="footer-services">
          <h2 id="footer-services">Services</h2>
          <div>
            {SERVICES.map((s) => (
              <Link key={s.id} href={`/services/${s.id}`}>
                {s.title}
              </Link>
            ))}
          </div>
        </nav>
        <nav aria-labelledby="footer-resources" className="footer-resources">
          <h2 id="footer-resources">Resources</h2>
          <div>
            {RESOURCES.map((r) => (
              <Link key={r.href} href={r.href}>
                {r.label}
              </Link>
            ))}
          </div>
        </nav>
      </div>

      <div className="footer-baseline">
        <span>© {new Date().getFullYear()} Thinklab Digital Solutions</span>
        <div className="footer-social">
          {SOCIALS.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noreferrer">
              {s.label}
            </a>
          ))}
        </div>
        <a href="#main">
          Back to top <ArrowUp size="1em" aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
