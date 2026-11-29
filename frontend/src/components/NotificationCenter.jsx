import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { useNotifications } from "../context/NotificationContext";

export default function NotificationCenter() {
  const { notifications, unreadCount, refreshNotifications, markAsRead, markAllAsRead, removeNotification, clearAll } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all"); // "all" | "task" | "escrow"
  const panelRef = useRef(null);

  const activeUser = (() => {
    try {
      const raw = localStorage.getItem("onevoo_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const suggestedActions = (() => {
    if (!activeUser) {
      return [
        {
          id: "sug-auth",
          badge: "GET STARTED",
          title: "Sign in or create your Onevoo account",
          description: "Unlock creator verification, milestone escrow deals, and real-time activity alerts.",
          to: "/auth",
          cta: "Sign in / Join",
        },
        {
          id: "sug-discover",
          badge: "EXPLORE",
          title: "Watch approved 9:16 creator reels",
          description: "Browse verified short-form video portfolios across India.",
          to: "/discover",
          cta: "Open Discover",
        },
      ];
    }

    const role = (activeUser.role || "creator").toLowerCase();
    if (role === "brand" || role === "agency" || role === "enterprise") {
      return [
        {
          id: "sug-creators",
          badge: "STEP 1",
          title: "Shortlist verified Indian creators",
          description: "Filter vetted talent by city, niche, and safe-zone quality.",
          to: "/creators",
          cta: "Browse Creators",
        },
        {
          id: "sug-escrow",
          badge: "STEP 2",
          title: "Initialize an escrow-protected campaign",
          description: "Lock campaign milestones before shoot day for guaranteed delivery.",
          to: "/brands",
          cta: "Start Campaign",
        },
      ];
    }

    const list = [];
    if (activeUser.verification_status !== "VERIFIED" && activeUser.kyc_state !== "VERIFIED") {
      list.push({
        id: "sug-kyc",
        badge: "ACTION REQUIRED",
        title: "Complete KYC & Digital E-Sign",
        description: "Verify your PAN/bank details in Command Center to unlock escrow payouts.",
        to: "/dashboard",
        cta: "Verify KYC",
      });
    }
    list.push({
      id: "sug-reel",
      badge: "NEXT STEP",
      title: "Upload your 9:16 commercial reel",
      description: "Submit a short-form reel for safe-zone review and public Discover listing.",
      to: "/dashboard",
      cta: "Upload Reel",
    });
    list.push({
      id: "sug-studio",
      badge: "CREATIVE OS",
      title: "Build a digital call sheet & shoot budget",
      description: "Scope crew, equipment, and deliverables before locking your next brand brief.",
      to: "/studio",
      cta: "Open Studio",
    });
    return list;
  })();

  // Close panel on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const filteredNotifications = notifications.filter((item) => {
    if (activeFilter === "task") return item.type === "task" || item.type === "submission" || item.type === "reel_status" || item.type === "kyc_submission";
    if (activeFilter === "escrow") return item.type === "escrow";
    return true;
  });

  return (
    <div className="notification-center-root" ref={panelRef} style={{ position: "relative" }}>
      {/* Bell Icon Trigger Button */}
      <button
        type="button"
        className="notification-bell-btn"
        onClick={() => {
          const next = !isOpen;
          setIsOpen(next);
          if (next) {
            refreshNotifications();
          }
        }}
        aria-label="Notification & Task Activity Center"
        title="Notification & Queued Task Center"
        style={{
          background: "rgba(255, 255, 255, 0.05)",
          border: "1px solid var(--satin-border)",
          color: "var(--paper-soft)",
          borderRadius: "50%",
          width: "38px",
          height: "38px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          position: "relative",
          transition: "all 0.2s ease",
        }}
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {/* Unread Counter Badge Pill */}
        {unreadCount > 0 && (
          <span
            className="mono notification-badge-pill"
            style={{
              position: "absolute",
              top: "-3px",
              right: "-3px",
              background: "var(--accent-rose)",
              color: "#ffffff",
              fontSize: "9px",
              fontWeight: 800,
              padding: "2px 5px",
              borderRadius: "99px",
              minWidth: "16px",
              textAlign: "center",
              boxShadow: "0 0 10px rgba(244, 63, 94, 0.6)",
              lineHeight: 1,
            }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="notification-backdrop"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Slide-out Flyout Panel */}
      {isOpen && (
        <div className="notification-flyout-panel">
          {/* Header */}
          <div className="notification-panel-header">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span className="pulse-emerald-ring" style={{ width: "6px", height: "6px" }} />
                <span className="mono" style={{ fontSize: "10px", color: "var(--accent-green)", fontWeight: 800 }}>
                  LIVE ACTIVITY CENTER
                </span>
              </div>
              <h3 className="notification-panel-title">
                Notifications & Tasks
              </h3>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="mono"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--accent-gold)",
                  fontSize: "10.5px",
                  cursor: "pointer",
                  fontWeight: 700,
                  textDecoration: "underline",
                }}
              >
                Mark all read
              </button>
            )}
          </div>

          {/* Filter Tabs */}
          <div className="notification-tabs-bar">
            {[
              { id: "all", label: `All (${notifications.length})` },
              { id: "task", label: "Tasks / Submissions" },
              { id: "escrow", label: "Escrow" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`mono ${activeFilter === tab.id ? "active" : ""}`}
                style={{
                  flex: 1,
                  padding: "6px 10px",
                  fontSize: "10px",
                  fontWeight: activeFilter === tab.id ? 800 : 600,
                  borderRadius: "6px",
                  border: activeFilter === tab.id ? "1px solid rgba(223, 182, 64, 0.4)" : "1px solid transparent",
                  background: activeFilter === tab.id ? "rgba(223, 182, 64, 0.15)" : "transparent",
                  color: activeFilter === tab.id ? "var(--accent-gold)" : "var(--text-muted)",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Notification List */}
          <div className="notification-list-body">
            {filteredNotifications.length > 0 ? (
              filteredNotifications.map((item) => {
                const s = (item.status || "").toUpperCase();
                let badgeBg = "rgba(223, 182, 64, 0.18)";
                let badgeColor = "#dfb640";
                let badgeBorder = "rgba(223, 182, 64, 0.4)";

                if (s.includes("APPROVED") || s.includes("FEATURED") || s.includes("SETTLED")) {
                  badgeBg = "rgba(16, 185, 129, 0.18)";
                  badgeColor = "#10b981";
                  badgeBorder = "rgba(16, 185, 129, 0.4)";
                } else if (s.includes("NOT APPROVED") || s.includes("REJECTED") || s.includes("DISPUTE")) {
                  badgeBg = "rgba(244, 63, 94, 0.18)";
                  badgeColor = "#f43f5e";
                  badgeBorder = "rgba(244, 63, 94, 0.4)";
                } else if (s.includes("ESCROW") || s.includes("FUNDS")) {
                  badgeBg = "rgba(56, 189, 248, 0.18)";
                  badgeColor = "#38bdf8";
                  badgeBorder = "rgba(56, 189, 248, 0.4)";
                }

                return (
                  <div
                    key={item.id}
                    onClick={() => markAsRead(item.id)}
                    className="notification-item"
                    style={{
                      padding: "12px 14px",
                      borderRadius: "12px",
                      background: item.isRead ? "rgba(255, 255, 255, 0.03)" : "rgba(255, 255, 255, 0.07)",
                      border: item.isRead ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(223, 182, 64, 0.4)",
                      position: "relative",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <span
                        className="mono"
                        style={{
                          fontSize: "9px",
                          padding: "2px 8px",
                          borderRadius: "99px",
                          background: badgeBg,
                          color: badgeColor,
                          border: `1px solid ${badgeBorder}`,
                          fontWeight: 800,
                          letterSpacing: "0.04em",
                        }}
                      >
                        {item.status || "UPDATE"}
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span className="mono" style={{ fontSize: "9.5px", color: "var(--text-muted)" }}>
                          {item.time}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeNotification(item.id);
                          }}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "var(--text-muted)",
                            fontSize: "12px",
                            cursor: "pointer",
                            padding: "0 4px",
                          }}
                          title="Dismiss"
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    <h4
                      style={{
                        margin: "2px 0 4px",
                        fontSize: "13px",
                        fontWeight: 700,
                        color: "#ffffff",
                        lineHeight: 1.35,
                        whiteSpace: "normal",
                        overflowWrap: "anywhere",
                        wordBreak: "break-word",
                      }}
                    >
                      {item.title}
                    </h4>

                    <p
                      style={{
                        margin: 0,
                        fontSize: "11.5px",
                        color: "#94a3b8",
                        lineHeight: 1.45,
                        whiteSpace: "normal",
                        overflowWrap: "anywhere",
                        wordBreak: "break-word",
                      }}
                    >
                      {item.message}
                    </p>

                    {item.actionText && (
                      <div style={{ marginTop: "8px" }}>
                        <Link
                          to={item.actionLink || "/opportunities"}
                          onClick={() => setIsOpen(false)}
                          className="mono"
                          style={{
                            fontSize: "10.5px",
                            color: "var(--accent-gold)",
                            fontWeight: 700,
                            textDecoration: "underline",
                          }}
                        >
                          {item.actionText} →
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div style={{ textAlign: "center", padding: "18px 12px 10px", color: "var(--text-muted)" }}>
                <div style={{ fontSize: "24px", marginBottom: "6px" }}>🔔</div>
                <p className="mono" style={{ fontSize: "11px", margin: "0 0 4px", whiteSpace: "normal" }}>
                  No real-time events yet.
                </p>
                <p style={{ fontSize: "11.5px", margin: 0, color: "var(--text-muted)", whiteSpace: "normal", lineHeight: 1.4 }}>
                  Live alerts appear here automatically as you submit KYC, upload reels, or lock escrow.
                </p>
              </div>
            )}

            {/* Actionable Next Steps / Suggestions */}
            {suggestedActions.length > 0 && (
              <div style={{ marginTop: "6px", paddingTop: "10px", borderTop: "1px dashed rgba(148, 163, 184, 0.25)" }}>
                <div
                  className="mono"
                  style={{
                    fontSize: "10px",
                    fontWeight: 800,
                    color: "var(--accent-green)",
                    letterSpacing: "0.08em",
                    marginBottom: "8px",
                  }}
                >
                  SUGGESTED NEXT STEPS
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {suggestedActions.map((sug) => (
                    <Link
                      key={sug.id}
                      to={sug.to}
                      onClick={() => setIsOpen(false)}
                      className="notification-item"
                      style={{
                        display: "block",
                        padding: "10px 12px",
                        borderRadius: "10px",
                        background: "rgba(16, 185, 129, 0.06)",
                        border: "1px solid rgba(16, 185, 129, 0.22)",
                        textDecoration: "none",
                        whiteSpace: "normal",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                        <span
                          className="mono"
                          style={{
                            fontSize: "9px",
                            fontWeight: 800,
                            color: "var(--accent-green)",
                            letterSpacing: "0.05em",
                          }}
                        >
                          {sug.badge}
                        </span>
                        <span className="mono" style={{ fontSize: "10px", color: "var(--accent-gold)", fontWeight: 700 }}>
                          {sug.cta} →
                        </span>
                      </div>
                      <h4 style={{ margin: "0 0 2px", fontSize: "12.5px", fontWeight: 700, lineHeight: 1.35, whiteSpace: "normal" }}>
                        {sug.title}
                      </h4>
                      <p style={{ margin: 0, fontSize: "11px", lineHeight: 1.4, whiteSpace: "normal" }}>
                        {sug.description}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="notification-panel-footer">
              <span className="mono" style={{ fontSize: "10px", color: "var(--text-muted)" }}>
                {notifications.length} total events logged
              </span>
              <button
                type="button"
                onClick={clearAll}
                className="mono"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--accent-rose)",
                  fontSize: "10px",
                  cursor: "pointer",
                  fontWeight: 700,
                }}
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
