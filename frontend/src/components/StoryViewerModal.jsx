import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import SoundLibraryDrawer from "./audio/SoundLibraryDrawer.jsx";
import ReelCommentsDrawer from "./reels/ReelCommentsDrawer.jsx";

export const StoryViewerModal = ({ isOpen, onClose, stories = [], initialIndex = 0 }) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showSounds, setShowSounds] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    setCurrentIndex(initialIndex);
    setProgress(0);
    setLiked(false);
    setSaved(false);
  }, [initialIndex, isOpen]);

  const activeStory = stories[currentIndex] || stories[0];

  const handleNext = useCallback(() => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setProgress(0);
      setLiked(false);
    } else {
      onClose();
    }
  }, [currentIndex, stories.length, onClose]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setProgress(0);
      setLiked(false);
    }
  }, [currentIndex]);

  // Story Auto-Advance Timer (Pauses when comment drawer or sound library is open)
  useEffect(() => {
    if (!isOpen || isPaused || showComments || showSounds) return;

    const interval = setInterval(() => {
      setProgress((old) => {
        if (old >= 100) {
          handleNext();
          return 0;
        }
        return old + 2; // 50 steps * 100ms = 5000ms
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isOpen, isPaused, showComments, showSounds, handleNext]);

  // Keyboard navigation support
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (showComments || showSounds) return;
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleNext, handlePrev, onClose, showComments, showSounds]);

  if (!isOpen || !activeStory) return null;

  const handleJoinNetwork = () => {
    onClose();
    navigate("/auth");
  };

  const handleDoubleTap = () => {
    setLiked(true);
    setShowHeartBurst(true);
    setTimeout(() => setShowHeartBurst(false), 900);
  };

  const handleToggleSave = () => {
    const slug = activeStory.slug || String(activeStory.id);
    try {
      const existing = JSON.parse(localStorage.getItem("onevoo_saved_videos") || "[]");
      let updated;
      if (existing.includes(slug)) {
        updated = existing.filter((s) => s !== slug);
        setSaved(false);
      } else {
        updated = [...existing, slug];
        setSaved(true);
      }
      localStorage.setItem("onevoo_saved_videos", JSON.stringify(updated));
    } catch {
      setSaved(!saved);
    }
  };

  const handleShare = () => {
    const shareUrl = `${window.location.origin}/watch/${activeStory.slug || activeStory.id}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(0, 0, 0, 0.92)",
        backdropFilter: "blur(20px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
      onClick={onClose}
    >
      {/* Left Navigation Arrow */}
      {currentIndex > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handlePrev();
          }}
          style={{
            position: "absolute",
            left: "32px",
            top: "50%",
            transform: "translateY(-50%)",
            background: "rgba(255, 255, 255, 0.08)",
            border: "1px solid var(--satin-border)",
            color: "#fff",
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            cursor: "pointer",
            fontSize: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10,
            backdropFilter: "blur(8px)",
            transition: "all 0.2s ease",
          }}
          title="Previous Reel (Left Arrow)"
        >
          ←
        </button>
      )}

      {/* Main Reel Canvas */}
      <div
        className="satin-card story-viewer-phone"
        style={{
          width: "100%",
          maxWidth: "400px",
          maxHeight: "calc(100dvh - 32px)",
          height: "700px",
          borderRadius: "26px",
          position: "relative",
          overflow: "hidden",
          border: "2px solid rgba(255, 255, 255, 0.15)",
          boxShadow: "0 25px 80px rgba(0, 0, 0, 0.95), 0 0 50px rgba(167, 243, 107, 0.15)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={handleDoubleTap}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Story Video Player */}
        {activeStory?.videoUrl ? (
          <video
            key={activeStory.videoUrl}
            src={activeStory.videoUrl}
            poster={activeStory.bgImage}
            autoPlay
            loop
            playsInline
            muted={isMuted}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              zIndex: 0,
            }}
          />
        ) : (
          <img
            src={activeStory.bgImage}
            alt={activeStory.name}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              zIndex: 0,
            }}
          />
        )}

        {/* Double-Tap Heart Burst Animation */}
        {showHeartBurst && (
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%) scale(1.4)",
              zIndex: 20,
              fontSize: "80px",
              filter: "drop-shadow(0 0 30px #a7f36b)",
              animation: "heartBurst 0.85s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards",
              pointerEvents: "none",
            }}
          >
            ❤️
          </div>
        )}

        {/* Dark Linear Gradient Overlays */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to bottom, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.05) 30%, rgba(0,0,0,0.1) 60%, rgba(0,0,0,0.92) 100%)",
            zIndex: 1,
            pointerEvents: "none",
          }}
        />

        {/* Top Story Multi-Progress Bars */}
        <div style={{ position: "relative", zIndex: 2, padding: "14px 16px 8px" }}>
          <div style={{ display: "flex", gap: "4px", marginBottom: "12px" }}>
            {stories.map((_, idx) => (
              <div
                key={idx}
                style={{
                  flex: 1,
                  height: "3px",
                  borderRadius: "99px",
                  background: "rgba(255, 255, 255, 0.25)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    background: "var(--accent-lime, #a7f36b)",
                    width: idx < currentIndex ? "100%" : idx === currentIndex ? `${progress}%` : "0%",
                    transition: idx === currentIndex ? "width 0.1s linear" : "none",
                  }}
                />
              </div>
            ))}
          </div>

          {/* Top User Info Bar */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <img
                src={activeStory.avatar}
                alt={activeStory.name}
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  border: "2px solid var(--accent-lime, #a7f36b)",
                  objectFit: "cover",
                }}
              />
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ fontSize: "13px", fontWeight: 700, color: "#fff" }}>
                    @{activeStory.username}
                  </span>
                  <span
                    style={{
                      fontSize: "9px",
                      background: "rgba(167, 243, 107, 0.2)",
                      color: "var(--accent-lime, #a7f36b)",
                      padding: "1px 5px",
                      borderRadius: "4px",
                      fontWeight: 700,
                    }}
                  >
                    VERIFIED
                  </span>
                </div>
                <span className="mono" style={{ fontSize: "10px", color: "var(--text-muted)" }}>
                  📍 {activeStory.city}
                </span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                style={{
                  background: "rgba(0,0,0,0.5)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  color: "#fff",
                  borderRadius: "50%",
                  width: "32px",
                  height: "32px",
                  cursor: "pointer",
                  fontSize: "12px",
                }}
              >
                {isMuted ? "🔇" : "🔊"}
              </button>

              <button
                type="button"
                onClick={onClose}
                style={{
                  background: "rgba(0,0,0,0.5)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  color: "#fff",
                  borderRadius: "50%",
                  width: "32px",
                  height: "32px",
                  cursor: "pointer",
                  fontSize: "14px",
                }}
              >
                ✕
              </button>
            </div>
          </div>
        </div>

        {/* Floating Right-Side Engagement Dock (TikTok / Instagram style) */}
        <div
          style={{
            position: "absolute",
            right: "12px",
            bottom: "120px",
            zIndex: 10,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "18px",
          }}
        >
          {/* Like Button */}
          <button
            type="button"
            onClick={() => setLiked(!liked)}
            style={{
              background: "rgba(0,0,0,0.45)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,0.15)",
              color: liked ? "var(--accent-lime, #a7f36b)" : "#ffffff",
              borderRadius: "50%",
              width: "44px",
              height: "44px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              fontSize: "18px",
              boxShadow: liked ? "0 0 16px rgba(167, 243, 107, 0.4)" : "none",
              transition: "transform 0.15s ease",
            }}
          >
            <span>{liked ? "❤️" : "🤍"}</span>
          </button>

          {/* Comments Button */}
          <button
            type="button"
            onClick={() => setShowComments(true)}
            style={{
              background: "rgba(0,0,0,0.45)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,0.15)",
              color: "#ffffff",
              borderRadius: "50%",
              width: "44px",
              height: "44px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              fontSize: "18px",
            }}
          >
            💬
          </button>

          {/* Bookmark / Save Button */}
          <button
            type="button"
            onClick={handleToggleSave}
            style={{
              background: "rgba(0,0,0,0.45)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,0.15)",
              color: saved ? "var(--accent-lime, #a7f36b)" : "#ffffff",
              borderRadius: "50%",
              width: "44px",
              height: "44px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              fontSize: "18px",
            }}
          >
            {saved ? "🔖" : "🏷️"}
          </button>

          {/* Share Button */}
          <button
            type="button"
            onClick={handleShare}
            style={{
              background: "rgba(0,0,0,0.45)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,0.15)",
              color: "#ffffff",
              borderRadius: "50%",
              width: "44px",
              height: "44px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              fontSize: "16px",
            }}
          >
            {copiedShare ? "✓" : "🔗"}
          </button>
        </div>

        {/* Bottom Story Footer with Story Caption, Audio Track & Inspire CTA */}
        <div style={{ position: "relative", zIndex: 2, padding: "20px 18px" }}>
          {/* Audio Track Ticker */}
          <div
            onClick={() => setShowSounds(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "rgba(0,0,0,0.6)",
              backdropFilter: "blur(6px)",
              padding: "4px 10px",
              borderRadius: "99px",
              border: "1px solid rgba(255,255,255,0.12)",
              cursor: "pointer",
              marginBottom: "10px",
            }}
          >
            <span style={{ fontSize: "11px" }}>🎵</span>
            <span className="mono" style={{ fontSize: "10.5px", color: "var(--accent-lime, #a7f36b)", fontWeight: 700 }}>
              {activeStory.stickerText || "Indie Beats Original Audio"} • Tap for Sounds
            </span>
          </div>

          <p style={{ color: "var(--paper-soft)", fontSize: "13px", lineHeight: 1.45, margin: "0 0 14px", maxWidth: "80%" }}>
            "{activeStory.caption}"
          </p>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "12px",
              fontSize: "11px",
              color: "var(--text-muted)",
            }}
            className="mono"
          >
            <span>👁️ {activeStory.views} VIEWS</span>
            <span style={{ color: "var(--accent-lime, #a7f36b)" }}>⚡ 9:16 SAFE-ZONE PASSED</span>
          </div>

          {/* Inspiring Action CTA */}
          <button
            type="button"
            onClick={handleJoinNetwork}
            className="btn-magnetic"
            style={{
              width: "100%",
              padding: "12px",
              fontSize: "11.5px",
              justifyContent: "center",
              background: "var(--accent-lime, #a7f36b)",
              color: "#0b0d13",
              fontWeight: 800,
              border: "none",
              borderRadius: "99px",
              cursor: "pointer",
            }}
          >
            ⚡ GET BOOKED ON ONEVOO ESCROW →
          </button>
        </div>
      </div>

      {/* Right Navigation Arrow */}
      {currentIndex < stories.length - 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          style={{
            position: "absolute",
            right: "32px",
            top: "50%",
            transform: "translateY(-50%)",
            background: "rgba(255, 255, 255, 0.08)",
            border: "1px solid var(--satin-border)",
            color: "#fff",
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            cursor: "pointer",
            fontSize: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10,
            backdropFilter: "blur(8px)",
            transition: "all 0.2s ease",
          }}
          title="Next Reel (Right Arrow)"
        >
          →
        </button>
      )}

      {/* Comments Drawer */}
      <ReelCommentsDrawer
        isOpen={showComments}
        onClose={() => setShowComments(false)}
        reelId={activeStory.id}
        reelTitle={activeStory.stickerText}
      />

      {/* Sound Library Drawer */}
      <SoundLibraryDrawer
        isOpen={showSounds}
        onClose={() => setShowSounds(false)}
      />
    </div>
  );
};

export default StoryViewerModal;
