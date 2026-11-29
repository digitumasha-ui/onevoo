import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

/* =========================================================
 * OnboardingModal — Gentle, self-paced onboarding
 * 4 steps: Welcome → Interests → Intent → Get Started
 * Stored in localStorage · Skippable at any step
 * ========================================================= */

const INTERESTS = [
  { id: "technology", label: "Technology", emoji: "💡" },
  { id: "music-dance", label: "Music & Dance", emoji: "🎵" },
  { id: "food", label: "Food & Recipes", emoji: "🍜" },
  { id: "travel", label: "Travel & Places", emoji: "✈️" },
  { id: "fashion", label: "Fashion & Style", emoji: "👗" },
  { id: "beauty", label: "Beauty & Wellness", emoji: "✨" },
  { id: "lifestyle", label: "Lifestyle", emoji: "🌿" },
  { id: "art", label: "Art & Photography", emoji: "🎨" },
];

const INTENTS = [
  { id: "viewer", title: "Watching & Discovering", desc: "I want to explore genuine short-form content and follow interesting creators.", icon: "👀" },
  { id: "creator", title: "Creating & Publishing", desc: "I create vertical videos and want to build my presence on my own terms.", icon: "🎬" },
  { id: "brand", title: "Partnering & Collaborating", desc: "I represent a brand or business looking for authentic creator collaborations.", icon: "🤝" },
];

export default function OnboardingModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [selectedInterests, setSelectedInterests] = useState(() => {
    try {
      const stored = localStorage.getItem("onevoo_user_interests");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [selectedIntent, setSelectedIntent] = useState(() => {
    try {
      return localStorage.getItem("onevoo_user_role") || "viewer";
    } catch {
      return "viewer";
    }
  });

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        handleSkip();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const toggleInterest = (id) => {
    setSelectedInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleFinish = () => {
    try {
      localStorage.setItem("onevoo_user_interests", JSON.stringify(selectedInterests));
      localStorage.setItem("onevoo_user_role", selectedIntent);
      localStorage.setItem("onevoo_onboarded", "true");
    } catch (e) {
      console.warn("Could not save onboarding state", e);
    }
    onClose();

    if (selectedIntent === "creator") {
      navigate("/for-creators");
    } else if (selectedIntent === "brand") {
      navigate("/brands");
    } else {
      navigate("/discover");
    }
  };

  const handleSkip = () => {
    try {
      localStorage.setItem("onevoo_onboarded", "true");
    } catch (e) {
      console.warn("Could not save skip state", e);
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(10, 11, 13, 0.85)",
        backdropFilter: "blur(12px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
    >
      <div
        style={{
          background: "var(--ink-surface)",
          border: "1px solid var(--line-strong)",
          borderRadius: "var(--radius-xl)",
          padding: "clamp(28px, 4vw, 44px)",
          maxWidth: "560px",
          width: "100%",
          boxShadow: "0 28px 64px -16px rgba(0,0,0,0.8)",
          position: "relative",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        {/* Step indicator & Skip button */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "24px",
          }}
        >
          <div style={{ display: "flex", gap: "6px" }}>
            {[1, 2, 3].map((num) => (
              <span
                key={num}
                style={{
                  width: num === step ? "28px" : "8px",
                  height: "4px",
                  borderRadius: "2px",
                  background: num === step ? "var(--accent)" : "rgba(255,255,255,0.15)",
                  transition: "all var(--motion-component) var(--ease-snappy)",
                }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={handleSkip}
            style={{
              background: "transparent",
              border: "none",
              color: "var(--mute)",
              fontSize: "12px",
              cursor: "pointer",
              padding: "4px 8px",
            }}
          >
            Skip for now
          </button>
        </div>

        {/* STEP 1: Welcome & Belonging */}
        {step === 1 && (
          <div>
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                color: "var(--accent)",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                display: "block",
                marginBottom: "8px",
              }}
            >
              Step 1 of 3
            </span>
            <h2
              id="onboarding-modal-title"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "24px",
                fontWeight: 800,
                color: "var(--paper)",
                margin: "0 0 12px",
              }}
            >
              Welcome to Onevoo
            </h2>
            <p style={{ color: "var(--mute)", fontSize: "14px", lineHeight: 1.6, marginBottom: "28px" }}>
              A home for short-form video, creators, and genuine connections.
              You belong here, your interests matter, and you can explore at your own pace.
            </p>

            <div style={{ background: "rgba(167, 243, 107, 0.05)", border: "1px solid rgba(167, 243, 107, 0.2)", borderRadius: "var(--radius-lg)", padding: "18px", marginBottom: "28px" }}>
              <div style={{ fontSize: "13px", color: "var(--paper-soft)", lineHeight: 1.6 }}>
                &ldquo;People are different. Their journeys are different. But everyone deserves a place to express themselves and discover what they love.&rdquo;
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              style={{
                width: "100%",
                background: "var(--accent)",
                color: "var(--accent-text)",
                border: "none",
                borderRadius: "999px",
                padding: "14px",
                fontSize: "14px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Personalize My Experience →
            </button>
          </div>
        )}

        {/* STEP 2: Interests Selection */}
        {step === 2 && (
          <div>
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                color: "var(--accent)",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                display: "block",
                marginBottom: "8px",
              }}
            >
              Step 2 of 3
            </span>
            <h2
              id="onboarding-modal-title"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "24px",
                fontWeight: 800,
                color: "var(--paper)",
                margin: "0 0 8px",
              }}
            >
              What moves you?
            </h2>
            <p style={{ color: "var(--mute)", fontSize: "13.5px", lineHeight: 1.5, marginBottom: "20px" }}>
              Select a few topics to tailor your discovery feed. You can change these anytime in My Space.
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
                gap: "10px",
                marginBottom: "28px",
              }}
            >
              {INTERESTS.map(({ id, label, emoji }) => {
                const isSelected = selectedInterests.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleInterest(id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "12px 14px",
                      borderRadius: "var(--radius-md)",
                      border: isSelected ? "1px solid var(--accent)" : "1px solid var(--line)",
                      background: isSelected ? "rgba(167, 243, 107, 0.12)" : "var(--graphite)",
                      color: isSelected ? "var(--paper)" : "var(--paper-soft)",
                      fontSize: "13px",
                      fontWeight: isSelected ? 600 : 500,
                      cursor: "pointer",
                      textAlign: "left",
                      transition: "all var(--motion-micro) var(--ease-snappy)",
                    }}
                  >
                    <span style={{ fontSize: "16px" }}>{emoji}</span>
                    <span style={{ flex: 1 }}>{label}</span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setStep(1)}
                style={{
                  background: "transparent",
                  border: "1px solid var(--line)",
                  color: "var(--paper)",
                  borderRadius: "999px",
                  padding: "12px 20px",
                  fontSize: "13.5px",
                  cursor: "pointer",
                }}
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                style={{
                  flex: 1,
                  background: "var(--accent)",
                  color: "var(--accent-text)",
                  border: "none",
                  borderRadius: "999px",
                  padding: "12px 20px",
                  fontSize: "13.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Continue ({selectedInterests.length} selected) →
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Intent / Role */}
        {step === 3 && (
          <div>
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
                color: "var(--accent)",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                display: "block",
                marginBottom: "8px",
              }}
            >
              Step 3 of 3
            </span>
            <h2
              id="onboarding-modal-title"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "24px",
                fontWeight: 800,
                color: "var(--paper)",
                margin: "0 0 8px",
              }}
            >
              How do you plan to use Onevoo?
            </h2>
            <p style={{ color: "var(--mute)", fontSize: "13.5px", lineHeight: 1.5, marginBottom: "20px" }}>
              This helps us show you the most relevant tools first.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "28px" }}>
              {INTENTS.map(({ id, title, desc, icon }) => {
                const isSelected = selectedIntent === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedIntent(id)}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "14px",
                      padding: "16px",
                      borderRadius: "var(--radius-lg)",
                      border: isSelected ? "1px solid var(--accent)" : "1px solid var(--line)",
                      background: isSelected ? "rgba(167, 243, 107, 0.08)" : "var(--graphite)",
                      cursor: "pointer",
                      textAlign: "left",
                      transition: "all var(--motion-micro) var(--ease-snappy)",
                    }}
                  >
                    <span style={{ fontSize: "24px", lineHeight: 1 }}>{icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--paper)", marginBottom: "4px" }}>
                        {title}
                      </div>
                      <div style={{ fontSize: "12.5px", color: "var(--mute)", lineHeight: 1.5 }}>
                        {desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setStep(2)}
                style={{
                  background: "transparent",
                  border: "1px solid var(--line)",
                  color: "var(--paper)",
                  borderRadius: "999px",
                  padding: "12px 20px",
                  fontSize: "13.5px",
                  cursor: "pointer",
                }}
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleFinish}
                style={{
                  flex: 1,
                  background: "var(--accent)",
                  color: "var(--accent-text)",
                  border: "none",
                  borderRadius: "999px",
                  padding: "12px 20px",
                  fontSize: "13.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Start Exploring Onevoo 🚀
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
