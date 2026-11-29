import React, { useState } from "react";
import { Link } from "react-router-dom";
import { trackEvent } from "../utils/analytics.js";

/* =========================================================
 * Section 7 — Final CTA: "There's room for your story here"
 * Warm, inviting, honest call-to-action
 * Connected to /api/public/contact
 * ========================================================= */

export default function ComingSoon() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Community Member",
          email: email.trim(),
          inquiryType: "waitlist",
          message: "Requested Onevoo community updates.",
        }),
      });
      if (!res.ok) throw new Error("Unable to register email right now. Please try again later.");
      trackEvent("waitlist_signup", { source: "homepage_final_cta" });
      setSubmitted(true);
    } catch (err) {
      setError(err.message || "Submission failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      id="community-join"
      className="wrap"
      aria-labelledby="final-cta-heading"
      style={{
        position: "relative",
        padding: "clamp(60px, 10vw, 120px) 24px",
      }}
    >
      <div
        style={{
          position: "relative",
          zIndex: 1,
          padding: "clamp(40px, 6vw, 72px) clamp(24px, 4vw, 56px)",
          borderRadius: "var(--radius-xl)",
          background: "linear-gradient(145deg, var(--graphite) 0%, rgba(32, 35, 41, 0.6) 100%)",
          border: "1px solid rgba(167, 243, 107, 0.22)",
          textAlign: "center",
          maxWidth: "880px",
          margin: "0 auto",
          boxShadow: "0 24px 64px -16px rgba(0, 0, 0, 0.6)",
        }}
      >
        <span
          style={{
            color: "var(--accent)",
            fontSize: "11px",
            letterSpacing: "0.15em",
            display: "inline-block",
            marginBottom: "16px",
            fontFamily: "var(--font-mono)",
            textTransform: "uppercase",
            fontWeight: 600,
          }}
        >
          Different Stories · One Place to Belong
        </span>

        <h2
          id="final-cta-heading"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "var(--font-size-h2)",
            fontWeight: 800,
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
            color: "var(--paper)",
            marginBottom: "18px",
          }}
        >
          There&apos;s Room for Your Story Here
        </h2>

        <p
          style={{
            color: "var(--mute)",
            fontSize: "clamp(0.95rem, 1vw + 0.5rem, 1.15rem)",
            maxWidth: "560px",
            margin: "0 auto 36px",
            lineHeight: 1.65,
          }}
        >
          Whether you&apos;re here to watch what moves you, publish what feels like you,
          or find creators who share your vision — you belong on Onevoo.
        </p>

        {/* Primary CTA Buttons */}
        <div
          style={{
            display: "flex",
            gap: "14px",
            justifyContent: "center",
            flexWrap: "wrap",
            marginBottom: "40px",
          }}
        >
          <Link
            to="/discover"
            style={{
              background: "var(--accent)",
              color: "var(--accent-text)",
              fontWeight: 700,
              fontSize: "14px",
              padding: "14px 30px",
              borderRadius: "999px",
              textDecoration: "none",
              transition: "background var(--motion-component) var(--ease-snappy)",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--accent-hover)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--accent)"; }}
          >
            Explore Videos
          </Link>

          <Link
            to="/auth"
            style={{
              background: "transparent",
              color: "var(--paper)",
              fontWeight: 600,
              fontSize: "14px",
              padding: "13px 28px",
              borderRadius: "999px",
              border: "1px solid rgba(255, 255, 255, 0.16)",
              textDecoration: "none",
              transition: "border-color var(--motion-component) var(--ease-snappy), background var(--motion-component) var(--ease-snappy)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "rgba(167,243,107,0.5)";
              e.currentTarget.style.background = "rgba(167,243,107,0.06)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "rgba(255,255,255,0.16)";
              e.currentTarget.style.background = "transparent";
            }}
          >
            Join Onevoo
          </Link>
        </div>

        {/* Stay In The Loop Form */}
        <div style={{ maxWidth: "480px", margin: "0 auto", borderTop: "1px solid var(--line)", paddingTop: "28px" }}>
          <p style={{ fontSize: "12.5px", color: "var(--mute)", marginBottom: "16px" }}>
            Prefer to hear about new tools and creator opportunities as they launch?
          </p>

          {submitted ? (
            <div
              style={{
                color: "var(--accent)",
                fontSize: "13.5px",
                fontWeight: 600,
                fontFamily: "var(--font-mono)",
                padding: "12px",
                background: "rgba(167, 243, 107, 0.08)",
                borderRadius: "var(--radius-md)",
              }}
            >
              ✓ Thank you! We&apos;ll keep you posted with meaningful updates.
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              style={{
                display: "flex",
                gap: "10px",
                flexWrap: "wrap",
                justifyContent: "center",
              }}
            >
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                aria-label="Email for platform updates"
                style={{
                  flex: "1 1 240px",
                  padding: "12px 18px",
                  borderRadius: "999px",
                  background: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid var(--line)",
                  color: "var(--paper)",
                  fontSize: "13.5px",
                  outline: "none",
                }}
              />
              <button
                type="submit"
                disabled={busy}
                style={{
                  borderRadius: "999px",
                  padding: "12px 22px",
                  fontSize: "13px",
                  fontWeight: 600,
                  background: "var(--graphite-light)",
                  border: "1px solid var(--line)",
                  color: "var(--paper)",
                  cursor: busy ? "not-allowed" : "pointer",
                  transition: "background var(--motion-micro) var(--ease-snappy)",
                }}
              >
                {busy ? "Sending..." : "Subscribe"}
              </button>
            </form>
          )}
          {error && <p style={{ color: "var(--c-red)", fontSize: "13px", marginTop: "10px" }}>{error}</p>}
        </div>
      </div>
    </section>
  );
}
