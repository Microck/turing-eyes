import { BayerHorizon } from "./BayerPageGraphics";
import type { ReactNode } from "react";
import { SITE_LINKS } from "../data/content";
import { BrandLockup, ChromeIcon, FirefoxIcon, PlatformIcon } from "./Icons";
import "../styles/pages.css";

const NAV = [
  { id: "platforms", href: "/#platforms", label: "Platforms" },
  { id: "benchmarks", href: "/benchmarks/", label: "Benchmarks" },
  { id: "pangram", href: "/vs/pangram/", label: "vs Pangram" },
  { id: "webgpu", href: "/webgpu/", label: "WebGPU" },
  { id: "pricing", href: "/pricing/", label: "Pricing" },
  { id: "privacy", href: "/privacy/", label: "Privacy" },
] as const;

type Route = "home" | "benchmarks" | "pricing" | "pangram" | "webgpu" | "privacy" | "manifesto";

const FOOTER = [
  { title: "Extension", links: [
    ["Platforms", "/#platforms"], ["Requirements", "/#requirements"], ["Pricing", "/pricing/"], ["Privacy", "/privacy/"],
  ] },
  { title: "Research", links: [
    ["Benchmarks", "/benchmarks/"], ["vs Pangram", "/vs/pangram/"], ["WebGPU", "/webgpu/"], ["Manifesto", "/manifesto/"],
  ] },
  { title: "Install", links: [
    ["Add to Chrome", SITE_LINKS.chrome], ["Add to Firefox", SITE_LINKS.firefox], ["GitHub", SITE_LINKS.github],
  ] },
] as const;

export function ExternalLink({
  href,
  children,
  className,
  "aria-label": label,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} aria-label={label}>
      {children}
    </a>
  );
}

export function SiteLayout({ route, children }: { route: Route; children: ReactNode }) {
  const links = NAV.map(({ id, href, label }) => (
    <a key={id} href={href} aria-current={route === id ? "page" : undefined}>{label}</a>
  ));
  return (
    <div className="site-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <a href={route === "home" ? "#top" : "/"} className="brand-link" aria-label="Turing Eyes home">
            <BrandLockup size="header" />
          </a>

          <nav className="site-nav" aria-label="Primary">{links}</nav>
          <div className="header-actions">
            <button type="button" className="menu-toggle" popoverTarget="mobile-menu">Menu</button>
            <nav id="mobile-menu" popover="auto" aria-label="Mobile" onClick={(event) => event.currentTarget.hidePopover()}>
              {links}
            </nav>
            <ExternalLink
              href={SITE_LINKS.github}
              className="btn-header-icon"
              aria-label="Turing Eyes on GitHub"
            >
              <PlatformIcon id="github" size={16} />
            </ExternalLink>
            <ExternalLink href={SITE_LINKS.firefox} className="btn-header-secondary">
              <FirefoxIcon size={15} />
              <span>Firefox</span>
            </ExternalLink>
            <ExternalLink href={SITE_LINKS.chrome} className="btn-header-install">
              <ChromeIcon size={15} />
              <span>Chrome</span>
            </ExternalLink>
          </div>
        </div>
      </header>

      <main id="main-content">
        {children}
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <a href="/" aria-label="Turing Eyes home"><BrandLockup size="footer" /></a>
            <p>Open-source browser extension for local AI writing detection.</p>
          </div>
          {FOOTER.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              {links.map(([label, href]) => href.startsWith("https:") ? (
                <ExternalLink key={href} href={href}>{label}</ExternalLink>
              ) : (
                <a key={href} href={href}>{label}</a>
              ))}
            </nav>
          ))}
        </div>
      </footer>
    </div>
  );
}

export function InstallButtons() {
  return (
    <div className="install-buttons">
      <ExternalLink href={SITE_LINKS.chrome} className="btn-primary">
        <ChromeIcon />
        Add to Chrome
      </ExternalLink>
      <ExternalLink href={SITE_LINKS.firefox} className="btn-secondary">
        <FirefoxIcon />
        Add to Firefox
      </ExternalLink>
    </div>
  );
}

/** Facts in ruled rows: a short name, then a line or two about it. */
export function SpecRows({
  rows,
}: {
  rows: readonly (readonly [name: string, detail: ReactNode] | readonly [name: string, detail: ReactNode, label: ReactNode])[];
}) {
  return (
    <dl className="spec-rows">
      {rows.map(([name, detail, label]) => (
        <div key={name}>
          <dt>{label ?? name}</dt>
          <dd>{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Three or four readings in one ruled strip along the bottom edge of a hero. */
export function FactStrip({ label, facts }: { label: string; facts: readonly (readonly [string, string])[] }) {
  return (
    <div className="fact-strip">
      <dl className="container" aria-label={label}>
        {facts.map(([value, meaning]) => (
          <div key={value}>
            <dt>{value}</dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The dark opening of every subpage. `plate` takes the right column on wide screens. */
export function PageHero({
  title,
  plate,
  after,
  children,
}: {
  title: ReactNode;
  plate?: ReactNode;
  /** A FactStrip or a figure, across the full width under the intro. */
  after?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="page-hero">
      <BayerHorizon />
      <div className={`container page-hero-grid${plate ? " has-plate" : ""}`}>
        <div className="page-hero-copy">
          <h1 className="display">{title}</h1>
          {children}
        </div>
        {plate}
      </div>
      {after}
    </section>
  );
}

/** One ruled row of a page: the heading on the left, the text or table beside or below it. */
export function DossierEntry({
  title,
  wide = false,
  fold = false,
  children,
}: {
  title: string;
  wide?: boolean;
  fold?: boolean;
  children: ReactNode;
}) {
  if (fold) {
    return (
      <details className="results-details">
        <summary>{title}</summary>
        <div className="entry-body">{children}</div>
      </details>
    );
  }
  return (
    <section className={`entry${wide ? " entry--wide" : ""}`}>
      <h2 className="title">{title}</h2>
      <div className="entry-body">{children}</div>
    </section>
  );
}

export function Dossier({ children }: { children: ReactNode }) {
  return (
    <div className="band">
      <div className="container dossier">{children}</div>
    </div>
  );
}
