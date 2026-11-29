import React from "react";
import { Link } from "react-router-dom";

/* =========================================================
 * Section 2 — "Discover Your World"
 * Interest categories with icons, honest copy
 * No fake logos or stats
 * ========================================================= */

const CATEGORIES = [
  {
    emoji: "🎵",
    label: "Music & Dance",
    desc: "Tracks, moves, and artists shaping the sound.",
    slug: "music-dance",
  },
  {
    emoji: "🍜",
    label: "Food & Flavours",
    desc: "Recipes, reviews, and regional discoveries.",
    slug: "food",
  },
  {
    emoji: "✈️",
    label: "Travel & Places",
    desc: "Journeys, destinations, and local wonders.",
    slug: "travel",
  },
  {
    emoji: "💡",
    label: "Technology",
    desc: "Apps, gadgets, and digital ideas explored.",
    slug: "technology",
  },
  {
    emoji: "👗",
    label: "Fashion",
    desc: "Style, trends, and self-expression in motion.",
    slug: "fashion",
  },
  {
    emoji: "✨",
    label: "Beauty & Wellness",
    desc: "Skincare, routines, and everyday rituals.",
    slug: "beauty",
  },
  {
    emoji: "🌿",
    label: "Lifestyle",
    desc: "Stories about how people live and find joy.",
    slug: "lifestyle",
  },
  {
    emoji: "🎨",
    label: "Art & Creativity",
    desc: "Visual art, design, photography and more.",
    slug: "lifestyle",
  },
];

export default function BrandTrustCloud() {
  return (
    <section
      className="wrap"
      aria-labelledby="discover-world-heading"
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
          Your Interests
        </span>
        <h2
          id="discover-world-heading"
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
          Discover Your World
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
          Explore content that actually matches what you love. Browse by what
          interests you — not what an algorithm thinks you should watch.
        </p>
      </div>

      {/* Interest grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "14px",
          maxWidth: "960px",
          margin: "0 auto 36px",
        }}
      >
        {CATEGORIES.map(({ emoji, label, desc, slug }) => (
          <Link
            key={slug + label}
            to={`/category/${slug}`}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              background: "var(--graphite)",
              border: "1px solid var(--line)",
              borderRadius: "var(--radius-lg)",
              padding: "20px",
              textDecoration: "none",
              color: "var(--paper)",
              transition: "border-color var(--motion-component) var(--ease-snappy), background var(--motion-component) var(--ease-snappy), transform var(--motion-micro) var(--ease-snappy)",
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = "rgba(167,243,107,0.35)";
              e.currentTarget.style.background = "var(--graphite-light)";
              e.currentTarget.style.transform = "translateY(-2px)";
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = "var(--line)";
              e.currentTarget.style.background = "var(--graphite)";
              e.currentTarget.style.transform = "translateY(0)";
            }}
          >
            <span style={{ fontSize: "28px", lineHeight: 1 }} role="img" aria-label={label}>{emoji}</span>
            <span style={{ fontWeight: 700, fontSize: "15px", lineHeight: 1.3 }}>{label}</span>
            <span style={{ fontSize: "13px", color: "var(--mute)", lineHeight: 1.5 }}>{desc}</span>
          </Link>
        ))}
      </div>

      {/* CTA */}
      <div style={{ textAlign: "center" }}>
        <Link
          to="/discover"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            color: "var(--accent)",
            fontWeight: 600,
            fontSize: "14px",
            textDecoration: "none",
            letterSpacing: "0.02em",
            border: "1px solid rgba(167,243,107,0.3)",
            padding: "11px 24px",
            borderRadius: "999px",
            transition: "background var(--motion-component) var(--ease-snappy)",
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(167,243,107,0.08)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
        >
          Browse All Categories →
        </Link>
      </div>
    </section>
  );
}
