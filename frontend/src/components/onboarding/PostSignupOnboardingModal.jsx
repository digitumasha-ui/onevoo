import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";

const CITIES = [
  "Mumbai",
  "Delhi NCR",
  "Bengaluru",
  "Hyderabad",
  "Pune",
  "Jaipur",
  "Kolkata",
  "Chennai",
  "Ahmedabad",
];

const NICHES = [
  "Lifestyle & Video Creator",
  "Beauty & Skincare",
  "Fashion & Editorial",
  "Consumer Tech & Reviews",
  "Food & Culinary",
  "Travel & Culture",
  "Fitness & Wellness",
  "Brand / D2C Marketing",
];

export default function PostSignupOnboardingModal() {
  const { user, profile, isAuthenticated, needsOnboarding, completeOnboarding, updateProfile } = useAuth();

  const [role, setRole] = useState("creator");
  const [city, setCity] = useState("Mumbai");
  const [handle, setHandle] = useState("");
  const [niche, setNiche] = useState("Lifestyle & Video Creator");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user || profile) {
      if (user?.role === "brand") setRole("brand");
      if (profile?.city || user?.city) setCity(profile?.city || user?.city);
      if (profile?.handle) setHandle(profile.handle.replace(/^@/, ""));
      else if (user?.email) setHandle(user.email.split("@")[0].replace(/[^a-zA-Z0-9._]/g, ""));
      if (profile?.niche) setNiche(profile.niche);
    }
  }, [user, profile]);

  if (!isAuthenticated || !needsOnboarding) {
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const cleanHandle = handle.trim().replace(/^@+/, "");
      await updateProfile({
        role,
        city,
        handle: cleanHandle ? `@${cleanHandle}` : undefined,
        niche: role === "brand" ? "Brand / D2C Marketing" : niche,
      });
      completeOnboarding();
    } catch (err) {
      setError(err.message || "Could not save onboarding details. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 999999,
        background: "rgba(7, 8, 11, 0.78)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        className="satin-card"
        style={{
          width: "100%",
          maxWidth: "520px",
          borderRadius: "22px",
          padding: "28px",
          background: "#14161b",
          border: "1px solid rgba(167, 243, 107, 0.28)",
          boxShadow: "0 28px 80px rgba(0, 0, 0, 0.75)",
          color: "#f4f3ef",
        }}
      >
        <div style={{ marginBottom: "18px" }}>
          <span className="tech-label-mono" style={{ color: "var(--accent)", fontSize: "10.5px" }}>
            WELCOME TO ONEVOO • QUICK SETUP
          </span>
          <h2 id="onboarding-modal-title" className="disp-title-h2" style={{ margin: "6px 0 6px", fontSize: "24px", color: "#fff" }}>
            Choose Your <em>Workspace Mode</em>
          </h2>
          <p style={{ margin: 0, fontSize: "13.5px", color: "#aeb3bf", lineHeight: 1.5 }}>
            Personalize your account so we show the right tools, briefs, and escrow workflow for you.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* Role Selection Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            {[
              {
                id: "creator",
                icon: "🎬",
                title: "Creator",
                desc: "Upload 9:16 reels, apply to briefs & get paid via escrow.",
              },
              {
                id: "brand",
                icon: "🏢",
                title: "Brand / Agency",
                desc: "Discover Indian creators & launch escrow-backed briefs.",
              },
            ].map((opt) => {
              const active = role === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRole(opt.id)}
                  style={{
                    textAlign: "left",
                    padding: "14px",
                    borderRadius: "14px",
                    cursor: "pointer",
                    background: active ? "rgba(167, 243, 107, 0.12)" : "rgba(255, 255, 255, 0.03)",
                    border: active ? "1.5px solid #a7f36b" : "1px solid rgba(255, 255, 255, 0.12)",
                    color: "#f4f3ef",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div style={{ fontSize: "20px", marginBottom: "6px" }}>{opt.icon}</div>
                  <div style={{ fontSize: "14px", fontWeight: 700, marginBottom: "4px", color: active ? "#a7f36b" : "#fff" }}>
                    {opt.title}
                  </div>
                  <div style={{ fontSize: "11.5px", color: "#aeb3bf", lineHeight: 1.4 }}>{opt.desc}</div>
                </button>
              );
            })}
          </div>

          {/* Handle & City */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label htmlFor="onboard-handle" className="mono" style={{ display: "block", fontSize: "10.5px", color: "#aeb3bf", marginBottom: "6px" }}>
                {role === "brand" ? "BRAND / STUDIO HANDLE" : "CREATOR HANDLE"}
              </label>
              <input
                id="onboard-handle"
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="e.g. aarav.creates"
                required
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "#1e2128",
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                  color: "#fff",
                  fontSize: "13.5px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label htmlFor="onboard-city" className="mono" style={{ display: "block", fontSize: "10.5px", color: "#aeb3bf", marginBottom: "6px" }}>
                PRIMARY CITY
              </label>
              <select
                id="onboard-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "#1e2128",
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                  color: "#fff",
                  fontSize: "13.5px",
                  boxSizing: "border-box",
                }}
              >
                {CITIES.map((c) => (
                  <option key={c} value={c} style={{ background: "#14161b", color: "#fff" }}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Niche (for Creators) */}
          {role === "creator" && (
            <div>
              <label htmlFor="onboard-niche" className="mono" style={{ display: "block", fontSize: "10.5px", color: "#aeb3bf", marginBottom: "6px" }}>
                PRIMARY CONTENT NICHE
              </label>
              <select
                id="onboard-niche"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "#1e2128",
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                  color: "#fff",
                  fontSize: "13.5px",
                  boxSizing: "border-box",
                }}
              >
                {NICHES.map((n) => (
                  <option key={n} value={n} style={{ background: "#14161b", color: "#fff" }}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          )}

          {error && (
            <div style={{ padding: "10px 12px", borderRadius: "10px", background: "rgba(244, 63, 94, 0.15)", border: "1px solid rgba(244, 63, 94, 0.35)", color: "#fda4af", fontSize: "12.5px" }}>
              {error}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginTop: "4px" }}>
            <button
              type="button"
              onClick={completeOnboarding}
              className="btn btn-ghost"
              style={{ fontSize: "12px", padding: "10px 16px", borderRadius: "99px" }}
            >
              Skip for now
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-magnetic"
              style={{ padding: "11px 22px", fontSize: "12px", fontWeight: 700 }}
            >
              {saving ? "SAVING..." : "SAVE & CONTINUE →"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
