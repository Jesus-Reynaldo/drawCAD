import Link from "next/link";
import { Logo } from "@shared/components/Logo";
import { CADDecoration } from "@features/marketing/components/CADDecoration";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-(--bg-base) text-(--text-primary) flex flex-col" style={{ fontFamily: "var(--font-ui)" }}>

      {/* Nav */}
      <header className="px-10 h-14 flex items-center justify-between border-b border-(--border-faint) bg-(--bg-surface) sticky top-0 z-10">
        <Logo href="/" size="md" />
        <Link
          href="/dashboard"
          className="text-[13px] text-(--text-muted) no-underline transition-colors hover:text-(--text-primary)"
          style={{ fontFamily: "var(--font-ui)" }}
        >
          My Projects
        </Link>
      </header>

      {/* Hero */}
      <section className="flex-1 relative flex flex-col items-center justify-center px-10 py-20 overflow-hidden min-h-[520px]">
        <div className="absolute inset-0 pointer-events-none">
          <CADDecoration />
        </div>

        <div className="relative z-[1] flex flex-col items-center text-center max-w-[580px]">
          {/* Label */}
          <div className="lp-a lp-a1 flex items-center gap-2.5 mb-8">
            <span className="block w-5 h-px bg-(--accent) opacity-55" />
            <span className="text-[10px] tracking-[0.14em] uppercase text-(--text-muted)" style={{ fontFamily: "var(--font-mono)" }}>
              2D CAD · Browser
            </span>
            <span className="block w-5 h-px bg-(--accent) opacity-55" />
          </div>

          {/* Headline */}
          <h1
            className="lp-a lp-a2 lp-hero-h1 m-0 mb-[22px]"
            style={{
              fontFamily: "var(--font-logo)",
              fontSize: 76,
              fontWeight: 800,
              lineHeight: 1.0,
              letterSpacing: "-0.045em",
              color: "var(--text-primary)",
            }}
          >
            Draw with<br />
            <span style={{ color: "var(--accent-text)" }}>precision.</span>
          </h1>

          {/* Subtext */}
          <p className="lp-a lp-a3 text-[15px] text-(--text-secondary) leading-[1.65] m-0 mb-10 max-w-[380px]">
            A 2D CAD editor that runs in your browser. Lines, arcs, circles, layers, object snap, and DXF export. No install.
          </p>

          {/* CTAs */}
          <div className="lp-a lp-a4 flex gap-2.5 justify-center flex-wrap" style={{ fontFamily: "var(--font-ui)" }}>
            <Link href="/editor" className="lp-btn-primary">
              Start Drawing
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
                <path d="M2.5 6.5h8M8 3.5l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </Link>
            <Link href="/dashboard" className="lp-btn-secondary">
              My Projects
            </Link>
          </div>
        </div>

        {/* Keyboard shortcut strip */}
        <div className="lp-a lp-a5 relative z-[1] mt-[60px] flex items-center gap-1.5 flex-wrap justify-center">
          <span className="text-[9px] text-(--text-disabled) tracking-[0.10em] uppercase mr-1" style={{ fontFamily: "var(--font-mono)" }}>
            Keys
          </span>
          {["L", "C", "A", "P", "R", "Y", "M", "O", "F", "T"].map((k) => (
            <span key={k} className="lp-key">{k}</span>
          ))}
        </div>
      </section>

      {/* Capabilities */}
      <section className="px-10 pb-20 w-full max-w-[960px] mx-auto">
        <div className="lp-cap-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>

          <div className="lp-cap-card">
            <div className="mb-[18px]">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <line x1="4" y1="24" x2="24" y2="4" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round"/>
                <circle cx="20" cy="20" r="6" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5"/>
                <circle cx="6" cy="6" r="2" fill="var(--accent)" opacity="0.5"/>
              </svg>
            </div>
            <p className="text-[9px] tracking-[0.12em] uppercase text-(--text-disabled) m-0 mb-1.5" style={{ fontFamily: "var(--font-mono)" }}>Draw</p>
            <h3 className="text-[18px] font-bold text-(--text-primary) m-0 mb-2.5 tracking-[-0.02em]" style={{ fontFamily: "var(--font-logo)" }}>Build geometry</h3>
            <p className="text-[11px] text-(--text-muted) m-0 leading-[1.8]" style={{ fontFamily: "var(--font-mono)" }}>
              Line · Polyline · Circle<br />Arc · Rectangle · Ellipse
            </p>
          </div>

          <div className="lp-cap-card">
            <div className="mb-[18px]">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <rect x="3" y="3" width="10" height="10" rx="2" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5"/>
                <rect x="15" y="15" width="10" height="10" rx="2" stroke="var(--accent)" strokeWidth="1.5"/>
                <path d="M13 7h4M15 5v4M7 13v4M5 15h4" stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeLinecap="round"/>
              </svg>
            </div>
            <p className="text-[9px] tracking-[0.12em] uppercase text-(--text-disabled) m-0 mb-1.5" style={{ fontFamily: "var(--font-mono)" }}>Modify</p>
            <h3 className="text-[18px] font-bold text-(--text-primary) m-0 mb-2.5 tracking-[-0.02em]" style={{ fontFamily: "var(--font-logo)" }}>Transform shapes</h3>
            <p className="text-[11px] text-(--text-muted) m-0 leading-[1.8]" style={{ fontFamily: "var(--font-mono)" }}>
              Move · Copy · Rotate · Scale<br />Mirror · Offset · Trim · Fillet
            </p>
          </div>

          <div className="lp-cap-card">
            <div className="mb-[18px]">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <path d="M14 3v15" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round"/>
                <path d="M8 12l6 6 6-6" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M4 21v1.5A1.5 1.5 0 005.5 24h17a1.5 1.5 0 001.5-1.5V21" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
            <p className="text-[9px] tracking-[0.12em] uppercase text-(--text-disabled) m-0 mb-1.5" style={{ fontFamily: "var(--font-mono)" }}>Export</p>
            <h3 className="text-[18px] font-bold text-(--text-primary) m-0 mb-2.5 tracking-[-0.02em]" style={{ fontFamily: "var(--font-logo)" }}>Take it anywhere</h3>
            <p className="text-[11px] text-(--text-muted) m-0 leading-[1.8]" style={{ fontFamily: "var(--font-mono)" }}>
              DXF (AutoCAD R12) · PDF<br />Saved locally in your browser
            </p>
          </div>

        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-(--border-faint) py-4 px-10 flex justify-center items-center">
        <span className="text-[10px] text-(--text-disabled) tracking-[0.06em]" style={{ fontFamily: "var(--font-mono)" }}>
          drawCAD — {new Date().getFullYear()}
        </span>
      </footer>

    </div>
  );
}
