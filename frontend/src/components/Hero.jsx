import React from "react";
import { Link } from "react-router-dom";
import GlowingBallsBackground from "./GlowingBallsBackground";

/* =========================================================
 * Hero — "Your People. Your Passions. Your Pace."
 * Crisp Solid Typography + Glowing Animated Floating Orbs
 * ========================================================= */

export default function Hero() {
  const interests = [
    { emoji: "🎬", label: "Video" },
    { emoji: "🎵", label: "Music" },
    { emoji: "✈️", label: "Travel" },
    { emoji: "🍜", label: "Food" },
    { emoji: "💡", label: "Tech" },
    { emoji: "🎨", label: "Art" },
    { emoji: "📸", label: "Photography" },
    { emoji: "💃", label: "Dance" },
  ];

  return (
    <section
      className="hero-wrapper"
      style={{
        position: "relative",
        overflow: "hidden",
        minHeight: "85vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      aria-label="Welcome to Onevoo"
    >
      {/* Dynamic Animated Glowing Balls Moving Randomly Across the Screen */}
      <GlowingBallsBackground />

      {/* Subtle Matrix Vignette Grid for Visual Depth */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(255, 255, 255, 0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.02) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse 65% 55% at 50% 40%, black 20%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse 65% 55% at 50% 40%, black 20%, transparent 80%)",
          pointerEvents: "none",
          zIndex: 1,
        }}
      />

      <div
        className="wrap"
        style={{
          position: "relative",
          zIndex: 2,
          padding: "clamp(80px, 14vw, 140px) 24px clamp(50px, 8vw, 80px)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        {/* Category Badge Pill */}
        <div className="hero-badge-pill">
          <span className="hero-ping-dot-wrapper" aria-hidden="true">
            <span className="hero-ping-dot-ring" />
            <span className="hero-ping-dot-core" />
          </span>
          <span>Short-Form Video · Creator Platform · India 2026</span>
        </div>

        {/* Primary Headline with Crisp, Clean, Solid Typography (No Text Glow) */}
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "var(--font-size-hero)",
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: "-0.03em",
            color: "var(--paper)",
            margin: "0 0 24px",
            maxWidth: "14ch",
          }}
        >
          Your People.{" "}
          <span style={{ color: "var(--accent)" }}>
            Your Passions.
          </span>{" "}
          Your Pace.
        </h1>

        {/* Supporting Emotional Statement */}
        <p
          style={{
            fontSize: "clamp(1rem, 1.4vw + 0.5rem, 1.25rem)",
            lineHeight: 1.65,
            color: "var(--mute)",
            maxWidth: "580px",
            margin: "0 0 42px",
            fontWeight: 400,
          }}
        >
          Discover what moves you. Create what feels like you. Find a place
          where your interests and ideas have room to grow.
        </p>

        {/* Call-to-Action Row */}
        <div
          style={{
            display: "flex",
            gap: "14px",
            alignItems: "center",
            flexWrap: "wrap",
            justifyContent: "center",
            marginBottom: "52px",
          }}
        >
          <Link to="/discover" className="hero-btn-primary">
            <span>Explore Onevoo</span>
            <svg
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12l6-6M11 6H5M11 6v6" />
            </svg>
          </Link>

          <Link to="/auth" className="hero-btn-secondary">
            Join the Community
          </Link>
        </div>

        {/* Interactive Floating Interest Bubbles */}
        <div
          aria-label="Content categories on Onevoo"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            justifyContent: "center",
            maxWidth: "580px",
          }}
        >
          <span
            style={{
              fontSize: "12px",
              color: "var(--mute)",
              fontWeight: 500,
              alignSelf: "center",
              marginRight: "4px",
              letterSpacing: "0.04em",
            }}
          >
            Interests:
          </span>
          {interests.map(({ emoji, label }) => (
            <Link
              key={label}
              to={`/discover?q=${label.toLowerCase()}`}
              className="hero-interest-chip"
            >
              <span role="img" aria-label={label} style={{ fontSize: "14px" }}>
                {emoji}
              </span>
              <span>{label}</span>
            </Link>
          ))}
        </div>

        {/* Floating Scroll Cue */}
        <div
          aria-hidden="true"
          style={{
            marginTop: "52px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "6px",
            opacity: 0.5,
          }}
        >
          <span
            style={{
              fontSize: "11px",
              letterSpacing: "0.12em",
              color: "var(--mute)",
              fontFamily: "var(--font-mono)",
            }}
          >
            DISCOVER MORE
          </span>
          <svg
            width="20"
            height="20"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10 4v12M4 10l6 6 6-6" />
          </svg>
        </div>
      </div>
    </section>
  );
}
