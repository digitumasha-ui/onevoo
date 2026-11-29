import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

/**
 * ==============================================================================
 * CREATIVE KICKSTART ONBOARDING WIZARD (SAAS-GRADE USER ONBOARDING)
 * ==============================================================================
 * A high-converting 3-step onboarding experience that activates new creators &
 * brands within 60 seconds of account creation.
 * ==============================================================================
 */

const PASSION_TAGS = [
  { id: "cinema", label: "Cinema & Filmmaking", emoji: "🎬" },
  { id: "culinary", label: "Gourmet & Street Food", emoji: "🍜" },
  { id: "music", label: "Indie Music & Audio", emoji: "🎵" },
  { id: "fashion", label: "Fashion & Editorial", emoji: "✨" },
  { id: "tech", label: "Cinematic Tech & AI", emoji: "⚡" },
  { id: "dance", label: "Dance & Choreography", emoji: "💃" },
  { id: "travel", label: "Travel & Heritage", emoji: "✈️" },
  { id: "fitness", label: "Fitness & Kinetic", emoji: "💪" },
  { id: "art", label: "Fine Art & Crafts", emoji: "🎨" },
  { id: "photography", label: "Portrait Photography", emoji: "📸" },
];

const CITIES = [
  "Mumbai, Maharashtra",
  "Bengaluru, Karnataka",
  "Delhi NCR",
  "Kolkata, West Bengal",
  "Hyderabad, Telangana",
  "Chennai, Tamil Nadu",
  "Pune, Maharashtra",
  "Jaipur, Rajasthan",
  "Goa",
  "Pan-India / Remote",
];

export default function CreativeKickstartModal({ isOpen, onClose }) {
  const { user, profile, updateProfile } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [role, setRole] = useState(user?.role || "creator");
  const [selectedPassions, setSelectedPassions] = useState(["cinema", "music"]);
  const [handle, setHandle] = useState(
    profile?.handle?.replace(/^@/, "") ||
      user?.email?.split("@")[0]?.replace(/[^a-z0-9]/g, ".") ||
      "creator"
  );
  const [city, setCity] = useState(profile?.city || "Mumbai, Maharashtra");
  const [bio, setBio] = useState(
    profile?.bio || "Creating cinematic short-form stories on Onevoo."
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (profile?.handle) {
      setHandle(profile.handle.replace(/^@/, ""));
    }
    if (profile?.city) {
      setCity(profile.city);
    }
  }, [profile]);

  if (!isOpen) return null;

  const togglePassion = (id) => {
    if (selectedPassions.includes(id)) {
      if (selectedPassions.length > 1) {
        setSelectedPassions(selectedPassions.filter((p) => p !== id));
      }
    } else {
      setSelectedPassions([...selectedPassions, id]);
    }
  };

  const handleComplete = async () => {
    setSubmitting(true);
    try {
      if (updateProfile) {
        await updateProfile({
          handle: `@${handle.toLowerCase().replace(/[^a-z0-9.]/g, "")}`,
          city,
          bio,
          niche: selectedPassions
            .map((p) => PASSION_TAGS.find((tag) => tag.id === p)?.label)
            .filter(Boolean)
            .join(" • "),
        });
      }

      // Mark user as onboarded in localStorage
      if (user?.id) {
        localStorage.setItem(`onevoo_onboarded_${user.id}`, "true");
      }
      localStorage.setItem("onevoo_active_passions", JSON.stringify(selectedPassions));

      if (onClose) onClose();

      // Smooth transition to My Space
      navigate("/my-space");
    } catch (err) {
      console.warn("Could not save onboarding preferences:", err);
      if (onClose) onClose();
      navigate("/my-space");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        background: "rgba(5, 7, 10, 0.85)",
        backdropFilter: "blur(12px)",
        animation: "fadeIn 0.25s ease-out",
      }}
    >
      <div
        className="satin-card"
        style={{
          width: "100%",
          maxWidth: "580px",
          background: "linear-gradient(145deg, #161a26 0%, #10131d 100%)",
          border: "1px solid rgba(167, 243, 107, 0.25)",
          borderRadius: "24px",
          padding: "36px 32px",
          boxShadow: "0 25px 60px rgba(0, 0, 0, 0.7), 0 0 40px rgba(167, 243, 107, 0.08)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Top Progress Track */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "24px" }}>
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              style={{
                flex: 1,
                height: "4px",
                borderRadius: "99px",
                background: s <= step ? "var(--accent-lime, #a7f36b)" : "rgba(255, 255, 255, 0.1)",
                transition: "background 0.3s ease",
              }}
            />
          ))}
        </div>

        {/* Header */}
        <div style={{ marginBottom: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
            <span
              className="mono"
              style={{
                fontSize: "10.5px",
                color: "var(--accent-lime, #a7f36b)",
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              STEP {step} OF 3 · WELCOME TO ONEVOO
            </span>
          </div>
          <h2 style={{ fontSize: "24px", margin: "0 0 6px", color: "#ffffff", fontWeight: 800, letterSpacing: "-0.02em" }}>
            {step === 1 && "Choose Your Platform Identity"}
            {step === 2 && "Pick What Inspires You"}
            {step === 3 && "Finalize Your Creator Space"}
          </h2>
          <p style={{ margin: 0, fontSize: "13.5px", color: "var(--text-muted, #94a3b8)", lineHeight: 1.5 }}>
            {step === 1 && "Select how you want to experience and utilize Onevoo's creator ecosystem."}
            {step === 2 && "We will customize your video feed and brand deal suggestions based on your passions."}
            {step === 3 && "Your unique URL and creator presence across India's creative community."}
          </p>
        </div>

        {/* STEP 1: IDENTITY SELECTION */}
        {step === 1 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "28px" }}>
            {[
              {
                id: "creator",
                title: "Creator / Visual Artist",
                badge: "CREATOR",
                desc: "Publish 9:16 reels, build your rate card, and collaborate directly with verified brands.",
                icon: "🎬",
              },
              {
                id: "brand",
                title: "Brand / Agency Partner",
                badge: "ENTERPRISE",
                desc: "Post campaign briefs, discover vetted creators, and manage milestone escrow payments.",
                icon: "🏢",
              },
              {
                id: "explorer",
                title: "Cultural Explorer",
                badge: "COMMUNITY",
                desc: "Discover fresh talent, curate inspiring video collections, and follow indie creators.",
                icon: "✨",
              },
            ].map((opt) => {
              const selected = role === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => setRole(opt.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "16px",
                    padding: "16px 18px",
                    borderRadius: "14px",
                    cursor: "pointer",
                    background: selected ? "rgba(167, 243, 107, 0.08)" : "rgba(255, 255, 255, 0.02)",
                    border: selected
                      ? "1.5px solid var(--accent-lime, #a7f36b)"
                      : "1px solid rgba(255, 255, 255, 0.08)",
                    transition: "all 0.2s ease",
                  }}
                >
                  <span style={{ fontSize: "28px" }}>{opt.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "3px" }}>
                      <strong style={{ fontSize: "15px", color: selected ? "#ffffff" : "#e2e8f0" }}>
                        {opt.title}
                      </strong>
                      <span
                        className="mono"
                        style={{
                          fontSize: "9px",
                          padding: "2px 6px",
                          borderRadius: "4px",
                          background: selected ? "rgba(167, 243, 107, 0.2)" : "rgba(255, 255, 255, 0.06)",
                          color: selected ? "var(--accent-lime, #a7f36b)" : "var(--text-muted)",
                          fontWeight: 700,
                        }}
                      >
                        {opt.badge}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: "12px", color: "var(--text-muted, #94a3b8)", lineHeight: 1.4 }}>
                      {opt.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* STEP 2: PASSION TAGS */}
        {step === 2 && (
          <div style={{ marginBottom: "28px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", maxHeight: "280px", overflowY: "auto" }}>
              {PASSION_TAGS.map((tag) => {
                const active = selectedPassions.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => togglePassion(tag.id)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "10px 16px",
                      borderRadius: "99px",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      border: active
                        ? "1.5px solid var(--accent-lime, #a7f36b)"
                        : "1px solid rgba(255, 255, 255, 0.1)",
                      background: active ? "rgba(167, 243, 107, 0.15)" : "rgba(255, 255, 255, 0.03)",
                      color: active ? "#ffffff" : "var(--paper-soft, #cbd5e1)",
                      transition: "all 0.18s ease",
                    }}
                  >
                    <span>{tag.emoji}</span>
                    <span>{tag.label}</span>
                    {active && <span style={{ color: "var(--accent-lime, #a7f36b)" }}>✓</span>}
                  </button>
                );
              })}
            </div>
            <p className="mono" style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "12px" }}>
              Selected: {selectedPassions.length} passions (minimum 1 required)
            </p>
          </div>
        )}

        {/* STEP 3: HANDLE, CITY & BIO */}
        {step === 3 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginBottom: "28px" }}>
            <div>
              <label
                className="mono"
                style={{ display: "block", fontSize: "11px", color: "var(--text-muted)", marginBottom: "6px" }}
              >
                PUBLIC CREATOR HANDLE
              </label>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  background: "rgba(0, 0, 0, 0.4)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: "10px",
                  padding: "0 14px",
                }}
              >
                <span className="mono" style={{ color: "var(--accent-lime, #a7f36b)", fontWeight: 700, marginRight: "4px" }}>
                  onevoo.in/@
                </span>
                <input
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9.]/g, ""))}
                  placeholder="yourhandle"
                  style={{
                    flex: 1,
                    background: "transparent",
                    border: "none",
                    outline: "none",
                    color: "#ffffff",
                    fontSize: "14px",
                    padding: "12px 0",
                    fontFamily: "monospace",
                  }}
                />
              </div>
            </div>

            <div>
              <label
                className="mono"
                style={{ display: "block", fontSize: "11px", color: "var(--text-muted)", marginBottom: "6px" }}
              >
                PRIMARY CITY / BASE
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                style={{
                  width: "100%",
                  background: "#0c0f17",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: "10px",
                  color: "#ffffff",
                  fontSize: "13.5px",
                  padding: "12px 14px",
                  outline: "none",
                }}
              >
                {CITIES.map((c) => (
                  <option key={c} value={c} style={{ background: "#12151e" }}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                className="mono"
                style={{ display: "block", fontSize: "11px", color: "var(--text-muted)", marginBottom: "6px" }}
              >
                SHORT CREATIVE BIO
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
                maxLength={160}
                style={{
                  width: "100%",
                  background: "rgba(0, 0, 0, 0.4)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: "10px",
                  color: "#ffffff",
                  fontSize: "13.5px",
                  padding: "10px 14px",
                  outline: "none",
                  resize: "none",
                  boxBox: "border-box",
                }}
              />
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="btn btn-ghost"
              style={{ fontSize: "13px", padding: "10px 18px" }}
            >
              ← Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              style={{
                background: "transparent",
                border: "none",
                color: "var(--text-muted)",
                fontSize: "12px",
                cursor: "pointer",
                padding: "8px",
              }}
            >
              Skip for now
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="btn btn-solid"
              style={{ fontSize: "13px", padding: "12px 24px" }}
            >
              Continue →
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleComplete}
              className="btn-magnetic"
              style={{
                background: "var(--accent-lime, #a7f36b)",
                color: "#0b0d13",
                fontWeight: 800,
                fontSize: "13px",
                padding: "13px 26px",
                borderRadius: "99px",
                border: "none",
                cursor: "pointer",
              }}
            >
              {submitting ? "Activating..." : "Launch My Space 🚀"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
