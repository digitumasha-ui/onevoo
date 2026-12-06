import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

const NotificationContext = createContext();

export function formatRelativeTime(timestamp) {
  if (!timestamp) return "Just now";
  const diffMs = Date.now() - Number(timestamp);
  const diffSec = Math.max(0, Math.floor(diffMs / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(Number(timestamp)).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function getActiveUser() {
  try {
    const raw = localStorage.getItem("onevoo_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem("onevoo_notifications");
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      // Purge any legacy hardcoded demo notifications (notif-init-*)
      return Array.isArray(parsed)
        ? parsed.filter((n) => n && !String(n.id).startsWith("notif-init-"))
        : [];
    } catch {
      return [];
    }
  });

  const [toasts, setToasts] = useState([]);

  // Fetch real-time backend notifications from Neon PostgreSQL / server memory
  const refreshNotifications = useCallback(async () => {
    try {
      const user = getActiveUser();
      const query = user?.email ? `?email=${encodeURIComponent(user.email)}` : "";
      const res = await fetch(`/api/notifications${query}`);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.notifications)) {
        const formatted = data.notifications.map((n) => {
          const ts = n.created_at ? new Date(n.created_at).getTime() : Date.now();
          return {
            id: n.id,
            title: n.title,
            message: n.message,
            type: n.type || "reel_status",
            status: n.status || "UPDATE",
            badgeColor:
              n.badge_color ||
              (n.status === "NOT APPROVED" || n.status === "REJECTED"
                ? "var(--accent-rose)"
                : "var(--accent-green)"),
            time: formatRelativeTime(ts),
            timestamp: ts,
            isRead: Boolean(n.is_read),
            actionText: n.action_text || null,
            actionLink: n.action_link || null,
          };
        });

        setNotifications((prev) => {
          const localOnly = prev.filter(
            (p) =>
              !String(p.id).startsWith("notif-init-") &&
              !formatted.some((f) => String(f.id) === String(p.id) || (f.title === p.title && Math.abs(f.timestamp - p.timestamp) < 5000))
          );
          return [...formatted, ...localOnly].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        });
      }
    } catch {
      // ignore offline fallback
    }
  }, []);

  useEffect(() => {
    refreshNotifications();
    const interval = setInterval(refreshNotifications, 15000);
    const onFocus = () => refreshNotifications();
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onFocus);

    let eventSource = null;
    const activeUser = getActiveUser();
    if (activeUser?.email && typeof EventSource !== "undefined") {
      try {
        eventSource = new EventSource(
          `/api/notifications/stream?email=${encodeURIComponent(activeUser.email)}`
        );
        eventSource.addEventListener("notification", () => {
          refreshNotifications();
        });
      } catch {
        // SSE fallback handled by 15s polling
      }
    }

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", onFocus);
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [refreshNotifications]);

  useEffect(() => {
    try {
      localStorage.setItem("onevoo_notifications", JSON.stringify(notifications));
    } catch {
      // ignore
    }
  }, [notifications]);

  // Add notification & push instant toast
  const addNotification = ({
    title,
    message,
    type = "task",
    status = "QUEUED",
    badgeColor = "var(--accent-green)",
    actionText = null,
    actionLink = null,
  }) => {
    const now = Date.now();
    const newNotif = {
      id: `notif-${now}-${Math.floor(Math.random() * 1000)}`,
      title,
      message,
      type,
      status,
      badgeColor,
      time: "Just now",
      timestamp: now,
      isRead: false,
      actionText,
      actionLink,
    };

    setNotifications((prev) => [newNotif, ...prev]);

    // Push toast
    const toastId = `toast-${now}`;
    setToasts((prev) => [...prev, { id: toastId, ...newNotif }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== toastId));
    }, 4500);

    return newNotif;
  };

  const markAsRead = async (id) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
    );
    try {
      await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, { method: "PUT" });
    } catch {
      // ignore
    }
  };

  const markAllAsRead = async () => {
    const unreadIds = notifications.filter((n) => !n.isRead).map((n) => n.id);
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    try {
      await Promise.all(
        unreadIds.map((id) => fetch(`/api/notifications/${encodeURIComponent(id)}/read`, { method: "PUT" }))
      );
    } catch {
      // ignore
    }
  };

  const removeNotification = (id) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  };

  const clearAll = async () => {
    setNotifications([]);
    try {
      const user = getActiveUser();
      const token = localStorage.getItem("onevoo_token");
      await fetch("/api/notifications/clear", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ email: user?.email || null }),
      });
    } catch {
      // ignore
    }
  };

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        refreshNotifications,
        addNotification,
        markAsRead,
        markAllAsRead,
        removeNotification,
        clearAll,
      }}
    >
      {children}

      {/* Floating Toast Notification Stack */}
      <div
        className="toast-stack-container"
        style={{
          position: "fixed",
          bottom: "24px",
          right: "24px",
          zIndex: 99999,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          pointerEvents: "none",
          maxWidth: "380px",
          width: "100%",
        }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="toast-item satin-card"
            style={{
              padding: "14px 18px",
              borderRadius: "12px",
              background: "var(--satin-bg)",
              border: "1px solid var(--satin-border)",
              boxShadow: "0 14px 35px rgba(0,0,0,0.4)",
              pointerEvents: "auto",
              display: "flex",
              alignItems: "flex-start",
              gap: "12px",
              animation: "slideInRight 0.3s ease",
            }}
          >
            <div
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                background: t.badgeColor || "var(--accent-green)",
                marginTop: "6px",
                boxShadow: `0 0 10px ${t.badgeColor || "var(--accent-green)"}`,
              }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="mono" style={{ fontSize: "10px", color: t.badgeColor || "var(--accent-green)", fontWeight: 700 }}>
                  {t.status || "NOTIFICATION"}
                </span>
                <span className="mono" style={{ fontSize: "9px", color: "var(--text-muted)" }}>
                  Just now
                </span>
              </div>
              <h4 style={{ margin: "2px 0 4px", fontSize: "13px", fontWeight: 700, color: "var(--paper-soft)" }}>
                {t.title}
              </h4>
              <p style={{ margin: 0, fontSize: "11px", color: "var(--text-muted)", lineHeight: 1.4 }}>
                {t.message}
              </p>
            </div>
            <button
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              style={{
                background: "transparent",
                border: "none",
                color: "var(--text-muted)",
                cursor: "pointer",
                padding: "2px",
                fontSize: "12px",
              }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return context;
};

export default NotificationContext;
