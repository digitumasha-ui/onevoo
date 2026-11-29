import React, { useState, useEffect } from "react";

/**
 * ==============================================================================
 * ONEVOO PWA INSTALL BANNER (NATIVE APP EXPERIENCE)
 * ==============================================================================
 * Enables seamless 1-click home screen installation on Android, iOS & Desktop.
 * ==============================================================================
 */

export default function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Check if app is already running in standalone PWA mode
    const isApp =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;

    setIsStandalone(isApp);

    if (isApp) return;

    // Check if dismissed in last 7 days
    const dismissedAt = localStorage.getItem("onevoo_pwa_dismissed");
    if (dismissedAt && Date.now() - Number(dismissedAt) < 7 * 24 * 60 * 60 * 1000) {
      return;
    }

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowBanner(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`[PWA] Install prompt outcome: ${outcome}`);

    setDeferredPrompt(null);
    setShowBanner(false);
  };

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem("onevoo_pwa_dismissed", String(Date.now()));
  };

  if (!showBanner || isStandalone) return null;

  return (
    <div
      role="banner"
      aria-label="Install Onevoo App"
      style={{
        position: "fixed",
        bottom: "20px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 9990,
        width: "calc(100% - 32px)",
        maxWidth: "520px",
        background: "linear-gradient(135deg, rgba(20, 24, 34, 0.98) 0%, rgba(12, 15, 22, 0.98) 100%)",
        border: "1px solid rgba(167, 243, 107, 0.3)",
        borderRadius: "16px",
        padding: "14px 18px",
        boxShadow: "0 16px 40px rgba(0, 0, 0, 0.6), 0 0 24px rgba(167, 243, 107, 0.12)",
        backdropFilter: "blur(12px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "14px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
        <img
          src="/onevoo-icon.png"
          alt="Onevoo icon"
          style={{ width: "36px", height: "36px", borderRadius: "8px", objectFit: "cover", flexShrink: 0 }}
        />
        <div style={{ minWidth: 0 }}>
          <strong style={{ fontSize: "13.5px", color: "#ffffff", display: "block", letterSpacing: "-0.01em" }}>
            Install Onevoo App
          </strong>
          <span style={{ fontSize: "11.5px", color: "var(--text-muted, #94a3b8)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "block" }}>
            Fast 60fps vertical reel playback & offline mode
          </span>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
        <button
          type="button"
          onClick={handleInstallClick}
          className="btn-magnetic"
          style={{
            background: "var(--accent-lime, #a7f36b)",
            color: "#0b0d13",
            border: "none",
            borderRadius: "99px",
            padding: "8px 16px",
            fontSize: "12px",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          Install
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss app install banner"
          style={{
            background: "transparent",
            border: "none",
            color: "var(--text-muted)",
            fontSize: "16px",
            cursor: "pointer",
            padding: "4px 8px",
          }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
