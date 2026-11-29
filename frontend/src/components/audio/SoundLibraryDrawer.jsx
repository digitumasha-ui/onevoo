import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

/**
 * ==============================================================================
 * ONEVOO TRENDING SOUND & AUDIO LIBRARY DRAWER
 * ==============================================================================
 * Discovers trending commercial & indie audio tracks for 9:16 reels.
 * ==============================================================================
 */

export const TRENDING_SOUNDS = [
  {
    id: "sound-1",
    title: "Monsoon Mumbai Rain Chill",
    artist: "Kabir Sen • Indie Beats",
    duration: "0:45",
    reelsCount: "1,420",
    cover: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=120&q=80",
    category: "Chill & Cinematic",
    audioPreviewUrl: "https://assets.mixkit.co/music/preview/mixkit-chill-bro-494.mp3",
  },
  {
    id: "sound-2",
    title: "Electro Kathak Kinetic",
    artist: "Aanya Verma • Fusion Studio",
    duration: "0:30",
    reelsCount: "3,890",
    cover: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=120&q=80",
    category: "Dance & High Energy",
    audioPreviewUrl: "https://assets.mixkit.co/music/preview/mixkit-tech-house-vibes-130.mp3",
  },
  {
    id: "sound-3",
    title: "Street Food Varanasi Ambient",
    artist: "Ravi Soundscapes",
    duration: "0:52",
    reelsCount: "840",
    cover: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=120&q=80",
    category: "Heritage & Culture",
    audioPreviewUrl: "https://assets.mixkit.co/music/preview/mixkit-serene-view-443.mp3",
  },
  {
    id: "sound-4",
    title: "Editorial Fashion Runway",
    artist: "Onevoo Sound Lab",
    duration: "0:38",
    reelsCount: "2,150",
    cover: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&q=80",
    category: "Fashion & Luxury",
    audioPreviewUrl: "https://assets.mixkit.co/music/preview/mixkit-cat-walk-371.mp3",
  },
];

export default function SoundLibraryDrawer({ isOpen, onClose, selectedSoundId, onSelectSound }) {
  const [playingId, setPlayingId] = useState(null);
  const [audioObj, setAudioObj] = useState(null);
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handlePlayToggle = (sound) => {
    if (playingId === sound.id) {
      if (audioObj) {
        audioObj.pause();
      }
      setPlayingId(null);
    } else {
      if (audioObj) {
        audioObj.pause();
      }
      const audio = new Audio(sound.audioPreviewUrl);
      audio.play().catch(() => {});
      audio.onended = () => setPlayingId(null);
      setAudioObj(audio);
      setPlayingId(sound.id);
    }
  };

  const handleUseSound = (sound) => {
    if (audioObj) audioObj.pause();
    if (onSelectSound) {
      onSelectSound(sound);
    }
    if (onClose) onClose();
    navigate(`/studio?sound=${encodeURIComponent(sound.title)}`);
  };

  const handleClose = () => {
    if (audioObj) audioObj.pause();
    if (onClose) onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(5, 7, 10, 0.8)",
        backdropFilter: "blur(10px)",
        display: "flex",
        justifyContent: "flex-end",
        animation: "fadeIn 0.2s ease-out",
      }}
      onClick={handleClose}
    >
      <div
        className="satin-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "460px",
          height: "100%",
          background: "#10131d",
          borderLeft: "1px solid rgba(255, 255, 255, 0.1)",
          padding: "28px 24px",
          display: "flex",
          flexDirection: "column",
          overflowY: "auto",
          boxShadow: "-10px 0 40px rgba(0, 0, 0, 0.7)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <div>
            <span className="mono" style={{ fontSize: "10px", color: "var(--accent-lime, #a7f36b)", fontWeight: 700 }}>
              AUDIO TRACK VAULT
            </span>
            <h2 style={{ fontSize: "20px", color: "#ffffff", margin: "2px 0 0", fontWeight: 800 }}>
              Trending Sounds for Reels
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            style={{
              background: "rgba(255, 255, 255, 0.08)",
              border: "none",
              color: "#fff",
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>

        <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: "0 0 20px", lineHeight: 1.4 }}>
          100% royalty-free commercial sound tracks cleared for Indian & global brand reels.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px", flex: 1 }}>
          {TRENDING_SOUNDS.map((sound) => {
            const isPlaying = playingId === sound.id;
            return (
              <div
                key={sound.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "14px",
                  padding: "12px 14px",
                  borderRadius: "14px",
                  background: isPlaying ? "rgba(167, 243, 107, 0.08)" : "rgba(255, 255, 255, 0.03)",
                  border: isPlaying
                    ? "1px solid var(--accent-lime, #a7f36b)"
                    : "1px solid rgba(255, 255, 255, 0.06)",
                  transition: "all 0.2s ease",
                }}
              >
                <div style={{ position: "relative", width: "48px", height: "48px", flexShrink: 0 }}>
                  <img
                    src={sound.cover}
                    alt={sound.title}
                    style={{ width: "100%", height: "100%", borderRadius: "10px", objectFit: "cover" }}
                  />
                  <button
                    type="button"
                    onClick={() => handlePlayToggle(sound)}
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: "rgba(0, 0, 0, 0.55)",
                      border: "none",
                      borderRadius: "10px",
                      color: "#fff",
                      fontSize: "16px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    {isPlaying ? "⏸" : "▶"}
                  </button>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong
                    style={{
                      fontSize: "13.5px",
                      color: isPlaying ? "var(--accent-lime, #a7f36b)" : "#ffffff",
                      display: "block",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {sound.title}
                  </strong>
                  <span style={{ fontSize: "11.5px", color: "var(--text-muted)", display: "block" }}>
                    {sound.artist} • {sound.duration}
                  </span>
                  <span className="mono" style={{ fontSize: "10px", color: "var(--accent-lime, #a7f36b)" }}>
                    🔥 {sound.reelsCount} reels
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleUseSound(sound)}
                  className="btn btn-solid"
                  style={{ fontSize: "11px", padding: "6px 12px", borderRadius: "99px", flexShrink: 0 }}
                >
                  Use Sound
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
