import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import SEOHead from "../../seo/components/SEOHead.jsx";
import { getBaselinePublicVideos } from "../../seo/data/publicCatalog.js";
import CreativeKickstartModal from "../onboarding/CreativeKickstartModal.jsx";

/* =========================================================
 * MySpace — "Make Space for What Matters"
 * Viewer collection, saved videos, liked items, interests
 * Autonomy & competence for the viewer & creator
 * ========================================================= */

const INTEREST_OPTIONS = [
  { id: "technology", label: "Technology", emoji: "💡" },
  { id: "music-dance", label: "Music & Dance", emoji: "🎵" },
  { id: "food", label: "Food & Recipes", emoji: "🍜" },
  { id: "travel", label: "Travel & Places", emoji: "✈️" },
  { id: "fashion", label: "Fashion & Style", emoji: "👗" },
  { id: "beauty", label: "Beauty & Wellness", emoji: "✨" },
  { id: "lifestyle", label: "Lifestyle", emoji: "🌿" },
  { id: "art", label: "Art & Creativity", emoji: "🎨" },
];

export default function MySpace() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState("saved"); // saved | liked | interests
  const [savedSlugs, setSavedSlugs] = useState([]);
  const [likedSlugs, setLikedSlugs] = useState([]);
  const [userInterests, setUserInterests] = useState([]);
  const [catalogVideos, setCatalogVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showKickstart, setShowKickstart] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    // Check if user has completed first-time onboarding
    if (user?.id) {
      const isOnboarded = localStorage.getItem(`onevoo_onboarded_${user.id}`);
      if (!isOnboarded) {
        setShowKickstart(true);
      }
    }
  }, [user]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("onevoo_saved_videos") || "[]");
      const liked = JSON.parse(localStorage.getItem("onevoo_liked_videos") || "[]");
      const interests = JSON.parse(localStorage.getItem("onevoo_user_interests") || "[]");
      setSavedSlugs(saved);
      setLikedSlugs(liked);
      setUserInterests(interests);
    } catch {
      // ignore
    }

    // Load available videos to display saved/liked
    fetch("/api/public/videos")
      .then((res) => res.json())
      .then((data) => {
        if (data.videos && data.videos.length > 0) {
          setCatalogVideos(data.videos);
        } else {
          setCatalogVideos(getBaselinePublicVideos());
        }
      })
      .catch(() => {
        setCatalogVideos(getBaselinePublicVideos());
      })
      .finally(() => setLoading(false));
  }, []);

  const handleCopyMediaKitUrl = () => {
    const handleName = (profile?.handle || user?.email?.split("@")[0] || "creator").replace(/^@/, "");
    const fullUrl = `${window.location.origin}/creators/${handleName}`;
    navigator.clipboard?.writeText(fullUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const toggleInterest = (id) => {
    const updated = userInterests.includes(id)
      ? userInterests.filter((item) => item !== id)
      : [...userInterests, id];
    setUserInterests(updated);
    try {
      localStorage.setItem("onevoo_user_interests", JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const removeSaved = (slug, e) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = savedSlugs.filter((s) => s !== slug);
    setSavedSlugs(updated);
    try {
      localStorage.setItem("onevoo_saved_videos", JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const savedVideos = catalogVideos.filter((v) => savedSlugs.includes(v.slug || String(v.id)));
  const likedVideos = catalogVideos.filter((v) => likedSlugs.includes(v.slug || String(v.id)));

  return (
    <div className="wrap" style={{ padding: "clamp(40px, 6vw, 72px) 24px clamp(60px, 8vw, 100px)", minHeight: "80vh" }}>
      <SEOHead
        title="My Space — Saved Videos & Preferences"
        description="Your personal collection on Onevoo: saved videos, liked reels, and interest preferences."
        path="/my-space"
        noIndex={true}
      />

      {/* Header */}
      <div style={{ marginBottom: "36px" }}>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            color: "var(--accent)",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            display: "block",
            marginBottom: "8px",
          }}
        >
          Your Personal Hub
        </span>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "var(--font-size-h2)",
            fontWeight: 800,
            color: "var(--paper)",
            margin: "0 0 10px",
          }}
        >
          My Space
        </h1>
        <p style={{ color: "var(--mute)", fontSize: "14.5px", maxWidth: "560px", lineHeight: 1.6, margin: 0 }}>
          Make space for what matters. Your saved inspiration, favorite creators, and custom feed preferences in one place.
        </p>
      </div>

      {/* Creator Readiness & Vanity Media Kit Action Hub */}
      {user && (
        <div
          className="satin-card"
          style={{
            padding: "24px 28px",
            borderRadius: "18px",
            marginBottom: "32px",
            background: "linear-gradient(135deg, rgba(20, 24, 34, 0.95) 0%, rgba(13, 16, 23, 0.98) 100%)",
            border: "1px solid rgba(167, 243, 107, 0.2)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "20px",
          }}
        >
          <div style={{ flex: "1 1 340px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
              <span className="mono" style={{ fontSize: "10px", color: "var(--accent-lime, #a7f36b)", fontWeight: 700 }}>
                CREATOR READINESS SCORE: 85%
              </span>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>• Verified Status Active</span>
            </div>
            <h3 style={{ margin: "0 0 6px", fontSize: "16px", color: "#ffffff", fontWeight: 700 }}>
              {profile?.full_name || user?.full_name || "Creator"}'s Public Media Kit & Rate Card
            </h3>
            <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)", lineHeight: 1.4 }}>
              Your verified portfolio is live at{" "}
              <strong style={{ color: "var(--accent-lime, #a7f36b)" }}>
                onevoo.in/creators/{(profile?.handle || user?.email?.split("@")[0] || "creator").replace(/^@/, "")}
              </strong>
            </p>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              onClick={handleCopyMediaKitUrl}
              className="btn btn-ghost"
              style={{ fontSize: "12px", padding: "10px 16px" }}
            >
              {copiedLink ? "✓ Link Copied!" : "📋 Copy Media Kit Link"}
            </button>
            <Link
              to={`/creators/${(profile?.handle || user?.email?.split("@")[0] || "creator").replace(/^@/, "")}`}
              className="btn btn-solid"
              style={{ fontSize: "12px", padding: "10px 18px" }}
            >
              View Public Kit ↗
            </Link>
            <button
              type="button"
              onClick={() => setShowKickstart(true)}
              style={{
                background: "transparent",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                color: "var(--paper-soft)",
                borderRadius: "99px",
                padding: "10px 16px",
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              ⚙ Edit Onboarding
            </button>
          </div>
        </div>
      )}

      {/* Onboarding Wizard Modal */}
      <CreativeKickstartModal
        isOpen={showKickstart}
        onClose={() => setShowKickstart(false)}
      />

      {/* Tab Navigation */}
      <div
        role="tablist"
        aria-label="My Space Sections"
        style={{
          display: "flex",
          gap: "8px",
          borderBottom: "1px solid var(--line)",
          marginBottom: "32px",
          overflowX: "auto",
        }}
      >
        {[
          { id: "saved", label: `Saved Videos (${savedSlugs.length})`, icon: "🔖" },
          { id: "liked", label: `Liked (${likedSlugs.length})`, icon: "❤️" },
          { id: "interests", label: `My Interests (${userInterests.length})`, icon: "✨" },
        ].map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "12px 20px",
              background: "transparent",
              border: "none",
              borderBottom: activeTab === tab.id ? "2px solid var(--accent)" : "2px solid transparent",
              color: activeTab === tab.id ? "var(--paper)" : "var(--mute)",
              fontWeight: activeTab === tab.id ? 700 : 500,
              fontSize: "13.5px",
              cursor: "pointer",
              transition: "all var(--motion-micro) var(--ease-snappy)",
              whiteSpace: "nowrap",
            }}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB CONTENT: Saved Videos */}
      {activeTab === "saved" && (
        <div>
          {loading ? (
            <div style={{ textAlign: "center", padding: "48px", color: "var(--mute)" }}>Loading your collection...</div>
          ) : savedVideos.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "64px 24px",
                background: "var(--graphite)",
                borderRadius: "var(--radius-xl)",
                border: "1px solid var(--line)",
                maxWidth: "600px",
                margin: "0 auto",
              }}
            >
              <span style={{ fontSize: "36px", display: "block", marginBottom: "14px" }}>🔖</span>
              <h2 style={{ fontSize: "18px", fontWeight: 700, color: "var(--paper)", margin: "0 0 8px" }}>
                Nothing saved yet
              </h2>
              <p style={{ color: "var(--mute)", fontSize: "14px", lineHeight: 1.6, marginBottom: "24px" }}>
                When you discover a video or creator that inspires you, tap the Bookmark icon on any watch page to save it here for later.
              </p>
              <Link
                to="/discover"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "var(--accent)",
                  color: "var(--accent-text)",
                  fontWeight: 700,
                  fontSize: "13.5px",
                  padding: "12px 24px",
                  borderRadius: "999px",
                  textDecoration: "none",
                }}
              >
                Discover Videos →
              </Link>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                gap: "20px",
              }}
            >
              {savedVideos.map((video) => (
                <div
                  key={video.slug || video.id}
                  style={{
                    background: "var(--graphite)",
                    border: "1px solid var(--line)",
                    borderRadius: "var(--radius-lg)",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    position: "relative",
                  }}
                >
                  <Link to={`/watch/${video.slug || video.id}`} style={{ textDecoration: "none", color: "inherit" }}>
                    <div style={{ aspectRatio: "9/14", background: "var(--ink)", position: "relative" }}>
                      {video.thumbnailUrl ? (
                        <img
                          src={video.thumbnailUrl}
                          alt={video.title}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--mute)" }}>
                          ▶
                        </div>
                      )}
                      <span
                        style={{
                          position: "absolute",
                          bottom: "10px",
                          left: "10px",
                          background: "rgba(0,0,0,0.6)",
                          padding: "4px 8px",
                          borderRadius: "4px",
                          fontSize: "11px",
                          color: "#fff",
                        }}
                      >
                        {video.category || "Video"}
                      </span>
                    </div>
                    <div style={{ padding: "16px" }}>
                      <h3 style={{ fontSize: "14.5px", fontWeight: 700, color: "var(--paper)", margin: "0 0 6px", lineHeight: 1.3 }}>
                        {video.title}
                      </h3>
                      <p style={{ fontSize: "12.5px", color: "var(--mute)", margin: 0 }}>
                        {video.creatorName || video.creatorHandle}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={(e) => removeSaved(video.slug || String(video.id), e)}
                    style={{
                      position: "absolute",
                      top: "10px",
                      right: "10px",
                      background: "rgba(0,0,0,0.7)",
                      border: "none",
                      borderRadius: "50%",
                      width: "32px",
                      height: "32px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#fff",
                      cursor: "pointer",
                    }}
                    title="Remove from saved"
                    aria-label={`Remove ${video.title} from saved`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: Liked Videos */}
      {activeTab === "liked" && (
        <div>
          {likedVideos.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "64px 24px",
                background: "var(--graphite)",
                borderRadius: "var(--radius-xl)",
                border: "1px solid var(--line)",
                maxWidth: "600px",
                margin: "0 auto",
              }}
            >
              <span style={{ fontSize: "36px", display: "block", marginBottom: "14px" }}>❤️</span>
              <h2 style={{ fontSize: "18px", fontWeight: 700, color: "var(--paper)", margin: "0 0 8px" }}>
                No liked videos yet
              </h2>
              <p style={{ color: "var(--mute)", fontSize: "14px", lineHeight: 1.6, marginBottom: "24px" }}>
                Tap the heart on videos you appreciate. They will appear right here for easy replay.
              </p>
              <Link
                to="/discover"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "var(--accent)",
                  color: "var(--accent-text)",
                  fontWeight: 700,
                  fontSize: "13.5px",
                  padding: "12px 24px",
                  borderRadius: "999px",
                  textDecoration: "none",
                }}
              >
                Browse Videos →
              </Link>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                gap: "20px",
              }}
            >
              {likedVideos.map((video) => (
                <Link
                  key={video.slug || video.id}
                  to={`/watch/${video.slug || video.id}`}
                  style={{
                    textDecoration: "none",
                    background: "var(--graphite)",
                    border: "1px solid var(--line)",
                    borderRadius: "var(--radius-lg)",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div style={{ aspectRatio: "9/14", background: "var(--ink)", position: "relative" }}>
                    {video.thumbnailUrl && (
                      <img src={video.thumbnailUrl} alt={video.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    )}
                  </div>
                  <div style={{ padding: "16px" }}>
                    <h3 style={{ fontSize: "14.5px", fontWeight: 700, color: "var(--paper)", margin: "0 0 6px", lineHeight: 1.3 }}>
                      {video.title}
                    </h3>
                    <p style={{ fontSize: "12.5px", color: "var(--mute)", margin: 0 }}>
                      {video.creatorName || video.creatorHandle}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: Interests Customizer */}
      {activeTab === "interests" && (
        <div style={{ maxWidth: "680px" }}>
          <h2 style={{ fontSize: "18px", fontWeight: 700, color: "var(--paper)", margin: "0 0 8px" }}>
            Your Topic Preferences
          </h2>
          <p style={{ color: "var(--mute)", fontSize: "14px", lineHeight: 1.6, marginBottom: "24px" }}>
            Select topics you are curious about. Onevoo uses these to prioritize content on your Discover feed.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
              gap: "12px",
              marginBottom: "32px",
            }}
          >
            {INTEREST_OPTIONS.map(({ id, label, emoji }) => {
              const isSelected = userInterests.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleInterest(id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "14px 16px",
                    borderRadius: "var(--radius-md)",
                    border: isSelected ? "1px solid var(--accent)" : "1px solid var(--line)",
                    background: isSelected ? "rgba(167, 243, 107, 0.12)" : "var(--graphite)",
                    color: isSelected ? "var(--paper)" : "var(--paper-soft)",
                    fontSize: "13.5px",
                    fontWeight: isSelected ? 600 : 500,
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all var(--motion-micro) var(--ease-snappy)",
                  }}
                >
                  <span style={{ fontSize: "18px" }}>{emoji}</span>
                  <span style={{ flex: 1 }}>{label}</span>
                  {isSelected && <span style={{ color: "var(--accent)", fontSize: "14px" }}>✓</span>}
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: "12px" }}>
            <Link
              to="/discover"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                background: "var(--accent)",
                color: "var(--accent-text)",
                fontWeight: 700,
                fontSize: "14px",
                padding: "12px 24px",
                borderRadius: "999px",
                textDecoration: "none",
              }}
            >
              Explore Tailored Feed →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
