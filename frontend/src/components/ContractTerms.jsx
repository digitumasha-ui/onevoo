import React from "react";
import { Link } from "react-router-dom";

/* =========================================================
 * Section 6 — "Grow Through Connection"
 * Brand collaboration overview — honest, no fake logos
 * ========================================================= */

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Define What You're Looking For",
    desc: "Brands share their campaign goals. Creators outline their content style. Clear from the start.",
  },
  {
    step: "02",
    title: "Find the Right Match",
    desc: "Browse creator profiles or campaign opportunities. Filter by category, audience, and format.",
  },
  {
    step: "03",
    title: "Agree on Clear Terms",
    desc: "Deliverables, timelines, and usage rights are defined upfront — no surprises mid-project.",
  },
  {
    step: "04",
    title: "Create and Publish",
    desc: "Creators make great content. Brands review through a structured workflow. Everyone stays aligned.",
  },
];

const PRINCIPLES = [
  {
    icon: "🤝",
    title: "Honest Agreements",
    desc: "Template-based collaboration terms that both creators and brands can read and understand.",
  },
  {
    icon: "📋",
    title: "Clear Deliverables",
    desc: "What gets created, in what format, by when — documented before work begins.",
  },
  {
    icon: "🛡️",
    title: "ASCI Compliance",
    desc: "Disclosure guidelines (#Ad, #Collab) aligned with India's advertising standards.",
  },
];

export default function ContractTerms() {
  return (
    <section
      className="wrap"
      aria-labelledby="brand-collab-heading"
      style={{ padding: "clamp(48px, 8vw, 96px) 24px", position: "relative" }}
    >
      {/* Section header */}
      <div style={{ textAlign: "center", marginBottom: "clamp(32px, 5vw, 56px)" }}>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            letterSpacing: "0.14em",
            color: "var(--accent)",
            textTransform: "uppercase",
            display: "block",
            marginBottom: "12px",
          }}
        >
          For Brands & Creators
        </span>
        <h2
          id="brand-collab-heading"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "var(--font-size-h2)",
            fontWeight: 800,
            lineHeight: 1.12,
            letterSpacing: "-0.02em",
            color: "var(--paper)",
            margin: "0 0 16px",
          }}
        >
          Grow Through Connection
        </h2>
        <p
          style={{
            color: "var(--mute)",
            fontSize: "clamp(0.95rem, 1vw + 0.5rem, 1.1rem)",
            maxWidth: "520px",
            margin: "0 auto",
            lineHeight: 1.65,
          }}
        >
          Good ideas grow when the right people come together. Onevoo helps
          creators and brands find each other — and work together clearly.
        </p>
      </div>

      {/* How it works steps */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "16px",
          maxWidth: "960px",
          margin: "0 auto 48px",
        }}
      >
        {HOW_IT_WORKS.map((item) => (
          <article
            key={item.step}
            style={{
              background: "var(--graphite)",
              border: "1px solid var(--line)",
              borderRadius: "var(--radius-lg)",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              position: "relative",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                color: "var(--accent)",
                letterSpacing: "0.1em",
                fontWeight: 600,
              }}
            >
              STEP {item.step}
            </span>
            <h3
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "16px",
                fontWeight: 700,
                color: "var(--paper)",
                margin: 0,
                lineHeight: 1.3,
              }}
            >
              {item.title}
            </h3>
            <p style={{ fontSize: "13.5px", color: "var(--mute)", lineHeight: 1.6, margin: 0 }}>{item.desc}</p>
          </article>
        ))}
      </div>

      {/* Principles row */}
      <div
        style={{
          display: "flex",
          gap: "16px",
          flexWrap: "wrap",
          justifyContent: "center",
          maxWidth: "800px",
          margin: "0 auto 40px",
          padding: "28px",
          background: "rgba(167, 243, 107, 0.04)",
          border: "1px solid rgba(167, 243, 107, 0.15)",
          borderRadius: "var(--radius-xl)",
        }}
      >
        {PRINCIPLES.map((p) => (
          <div
            key={p.title}
            style={{
              flex: "1 1 200px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              alignItems: "flex-start",
            }}
          >
            <span style={{ fontSize: "24px" }} role="img" aria-label={p.title}>{p.icon}</span>
            <span style={{ fontWeight: 700, fontSize: "15px", color: "var(--paper)" }}>{p.title}</span>
            <span style={{ fontSize: "13px", color: "var(--mute)", lineHeight: 1.5 }}>{p.desc}</span>
          </div>
        ))}
      </div>

      {/* CTAs */}
      <div style={{ textAlign: "center", display: "flex", gap: "14px", justifyContent: "center", flexWrap: "wrap" }}>
        <Link
          to="/brands"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            background: "var(--accent)",
            color: "var(--accent-text)",
            fontWeight: 700,
            fontSize: "14px",
            padding: "13px 26px",
            borderRadius: "999px",
            textDecoration: "none",
            transition: "background var(--motion-component) var(--ease-snappy)",
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "var(--accent-hover)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "var(--accent)"; }}
        >
          For Brands →
        </Link>
        <Link
          to="/creators"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            color: "var(--paper)",
            fontWeight: 600,
            fontSize: "14px",
            padding: "12px 24px",
            borderRadius: "999px",
            border: "1px solid rgba(255,255,255,0.14)",
            textDecoration: "none",
            transition: "border-color var(--motion-component) var(--ease-snappy), background var(--motion-component) var(--ease-snappy)",
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(167,243,107,0.4)"; e.currentTarget.style.background = "rgba(167,243,107,0.06)"; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.14)"; e.currentTarget.style.background = "transparent"; }}
        >
          Discover Creators
        </Link>
      </div>
    </section>
  );
}
