import React from "react";

/**
 * Onevoo3DLoader — Responsive 3D Logo Loading Animation
 * Uses GPU-accelerated CSS 3D transforms (perspective + preserve-3d + dual orbital rings)
 * Scales smoothly across phones, tablets, and laptops.
 */
export default function Onevoo3DLoader({
  label = "Loading Onevoo...",
  fullScreen = false,
  compact = false,
}) {
  return (
    <div
      className={`onevoo-3d-loader ${fullScreen ? "onevoo-3d-loader--fullscreen" : ""} ${
        compact ? "onevoo-3d-loader--compact" : ""
      }`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      {/* 3D Perspective Stage */}
      <div className="onevoo-3d-stage">
        {/* Ambient Glow */}
        <div className="onevoo-3d-glow" aria-hidden="true" />

        {/* Outer Gyroscopic 3D Ring */}
        <div className="onevoo-3d-ring onevoo-3d-ring--outer" aria-hidden="true" />

        {/* Inner Tilted 3D Ring */}
        <div className="onevoo-3d-ring onevoo-3d-ring--inner" aria-hidden="true" />

        {/* Floating 3D Emblem Coin */}
        <div className="onevoo-3d-coin">
          <div className="onevoo-3d-face onevoo-3d-face--front">
            <img
              src="/onevoo-icon.webp"
              alt="Onevoo Logo"
              width="72"
              height="72"
              className="onevoo-3d-logo-img"
            />
            <span className="onevoo-3d-sheen" aria-hidden="true" />
          </div>
          <div className="onevoo-3d-face onevoo-3d-face--back" aria-hidden="true">
            <img
              src="/onevoo-icon.webp"
              alt=""
              width="72"
              height="72"
              className="onevoo-3d-logo-img"
            />
          </div>
        </div>

        {/* 3D Floor Shadow */}
        <div className="onevoo-3d-shadow" aria-hidden="true" />
      </div>

      {/* Brand Wordmark & Shimmer Progress Bar */}
      {!compact && (
        <div className="onevoo-3d-caption">
          <div className="onevoo-3d-wordmark-wrap">
            <img
              src="/onevoo-logo.webp"
              alt="Onevoo"
              width="120"
              height="32"
              className="onevoo-3d-wordmark"
            />
          </div>
          <div className="onevoo-3d-progress-track" aria-hidden="true">
            <div className="onevoo-3d-progress-bar" />
          </div>
          <span className="mono onevoo-3d-label">{label}</span>
        </div>
      )}
    </div>
  );
}
