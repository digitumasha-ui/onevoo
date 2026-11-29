import React from "react";
import { Link } from "react-router-dom";

/* =========================================================
 * Section 5 — "Your Own Rhythm"
 * Creator tools overview — no fake KPIs
 * ========================================================= */

const CREATOR_TOOLS = [
  {
    icon: "📁",
    title: "Organize Your Content",
    desc: "Keep all your videos, drafts, and ideas in one place. Your creative space, your structure.",
  },
  {
    icon: "🗓️",
    title: "Plan at Your Pace",
    desc: "Schedule when you want to publish. No pressure, no arbitrary deadlines — your content, your calendar.",
  },
  {
    icon: "👁️",
    title: "See What's Working",
    desc: "Understand how your content performs. Clear insights, without overwhelming numbers.",
  },
  {
    icon: "🤝",
    title: "Connect with Brands",
    desc: "When you're ready, discover collaboration opportunities that align with your content and values.",
  },
];

export default function CreatorPayoutsDashboard() {
  return (
    <section
      className="wrap"
      aria-labelledby="creator-rhythm-heading"
      style={{
        padding: "clamp(48px, 8vw, 96px) 24px",
        position: "relative",
      }}
    >
      {/* Subtle lime accent line */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "50%",
          top: 0,
          transform: "translateX(-50%)",
          width: "1px",
          height: "clamp(32px, 5vw, 48px)",
          background: "linear-gradient(to bottom, transparent, var(--accent))",
          opacity: 0.4,
        }}
      />

      {/* Section header */}
      <div style={{ textAlign: "center", marginBottom: "clamp(32px, 5vw, 56px)", paddingTop: "clamp(32px, 5vw, 48px)" }}>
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
          For Creators
        </span>
        <h2
          id="creator-rhythm-heading"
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
          Your Own Rhythm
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
          Your ideas deserve more than a forgotten draft. Onevoo gives creators
          the tools to publish, organize, and grow — at their own pace, without pressure.
        </p>
      </div>

      {/* Tools grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
          gap: "16px",
          maxWidth: "960px",
          margin: "0 auto 36px",
        }}
      >
        {CREATOR_TOOLS.map((tool) => (
          <article
            key={tool.title}
            style={{
              background: "var(--graphite)",
              border: "1px solid var(--line)",
              borderRadius: "var(--radius-lg)",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <span style={{ fontSize: "28px", lineHeight: 1 }} role="img" aria-label={tool.title}>{tool.icon}</span>
            <h3
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "16px",
                fontWeight: 700,
                color: "var(--paper)",
                margin: 0,
              }}
            >
              {tool.title}
            </h3>
            <p style={{ fontSize: "13.5px", color: "var(--mute)", lineHeight: 1.6, margin: 0 }}>{tool.desc}</p>
          </article>
        ))}
      </div>

      {/* CTA */}
      <div style={{ textAlign: "center", display: "flex", gap: "14px", justifyContent: "center", flexWrap: "wrap" }}>
        <Link
          to="/for-creators"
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
          Creator Overview →
        </Link>
        <Link
          to="/auth"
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
          Join as Creator
        </Link>
      </div>
    </section>
  );
}
