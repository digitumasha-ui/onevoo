import React, { useState } from "react";
import { useClerk } from "@clerk/react";
import { isClerkConfigured } from "../context/ClerkProviderWrapper";

/* =========================================================
 * GoogleOAuthButton — High-conversion Google OAuth Sign-In / Sign-Up
 * Triggers Clerk Google OAuth + Gmail verification
 * ========================================================= */

function ClerkGoogleOAuthButton({ text, mode = "signin" }) {
  const clerk = useClerk();

  const handleClick = (e) => {
    e.preventDefault();
    const modalOptions = {
      appearance: {
        variables: {
          colorPrimary: "#A7F36B",
          colorBackground: "#16181d",
        },
      },
    };
    if (mode === "signup") {
      clerk.openSignUp(modalOptions);
    } else {
      clerk.openSignIn(modalOptions);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
        padding: "12px 16px",
        borderRadius: "10px",
        background: "var(--graphite)",
        border: "1px solid var(--line)",
        color: "var(--paper)",
        fontWeight: 600,
        fontSize: "14px",
        cursor: "pointer",
        transition: "all 0.2s ease",
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#EA4335" d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.31 0 3.25 2.69 1.28 6.6l3.66 2.84C5.8 6.86 8.66 5 12 5z" />
        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-2 3.72-4.92 3.72-8.69z" />
        <path fill="#FBBC05" d="M4.94 14.56c-.22-.66-.35-1.36-.35-2.06s.13-1.4.35-2.06L1.28 7.6C.47 9.21 0 11.05 0 13s.47 3.79 1.28 5.4l3.66-2.84z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.7-2.87c-1.08.72-2.45 1.16-4.23 1.16-3.34 0-6.2-1.86-7.06-4.44l-3.66 2.84C3.25 21.31 7.31 24 12 24z" />
      </svg>
      <span>{text}</span>
    </button>
  );
}

export default function GoogleOAuthButton({ text = "Continue with Google", mode = "signin" }) {
  const [showHelper, setShowHelper] = useState(false);

  if (isClerkConfigured) {
    return <ClerkGoogleOAuthButton text={text} mode={mode} />;
  }

  const handleClick = (e) => {
    e.preventDefault();
    setShowHelper(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "12px",
          padding: "13px 20px",
          borderRadius: "999px",
          background: "var(--graphite)",
          border: "1px solid var(--line)",
          color: "var(--paper)",
          fontSize: "14px",
          fontWeight: 600,
          cursor: "pointer",
          transition: "all var(--motion-micro) var(--ease-snappy)",
          boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "var(--graphite-light)";
          e.currentTarget.style.borderColor = "rgba(167, 243, 107, 0.4)";
          e.currentTarget.style.transform = "translateY(-1px)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "var(--graphite)";
          e.currentTarget.style.borderColor = "var(--line)";
          e.currentTarget.style.transform = "translateY(0)";
        }}
        title="Sign in with your Google / Gmail account"
      >
        {/* Google G Logo */}
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
        </svg>
        <span>{text}</span>
      </button>

      {/* Helper Modal if Clerk Key is missing */}
      {showHelper && (
        <div
          role="dialog"
          aria-modal="true"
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
              padding: "32px",
              maxWidth: "520px",
              width: "100%",
              boxShadow: "0 28px 64px -16px rgba(0,0,0,0.8)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <span className="mono" style={{ color: "var(--accent)", fontSize: "11px", letterSpacing: "0.12em" }}>
                CLERK AUTHENTICATION SETUP
              </span>
              <button
                type="button"
                onClick={() => setShowHelper(false)}
                style={{ background: "transparent", border: "none", color: "var(--mute)", cursor: "pointer", fontSize: "16px" }}
              >
                ✕
              </button>
            </div>

            <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--paper)", margin: "0 0 12px" }}>
              Connect Your Clerk Google OAuth Keys
            </h3>

            <p style={{ color: "var(--mute)", fontSize: "13.5px", lineHeight: 1.6, marginBottom: "18px" }}>
              Onevoo is fully wired for Clerk Gmail verification and Google OAuth user creation. To activate it:
            </p>

            <ol style={{ color: "var(--paper-soft)", fontSize: "13px", lineHeight: 1.7, paddingLeft: "20px", margin: "0 0 20px" }}>
              <li>Visit <a href="https://dashboard.clerk.com" target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)" }}>dashboard.clerk.com</a> and create/open your app.</li>
              <li>Under <strong>User &amp; Authentication &rarr; Social Connections</strong>, toggle <strong>Google</strong> on.</li>
              <li>Under <strong>Email, Phone, Username</strong>, ensure <strong>Email verification code</strong> is enabled.</li>
              <li>Copy your <strong>Publishable key</strong> (starts with <code>pk_test_...</code> or <code>pk_live_...</code>).</li>
              <li>Add it to your <code>.env</code> file:</li>
            </ol>

            <div
              style={{
                background: "var(--ink)",
                border: "1px solid var(--line)",
                borderRadius: "var(--radius-md)",
                padding: "12px",
                fontFamily: "var(--font-mono)",
                fontSize: "12px",
                color: "var(--accent)",
                marginBottom: "24px",
                overflowX: "auto",
              }}
            >
              VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
            </div>

            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setShowHelper(false)}
                style={{
                  background: "var(--accent)",
                  color: "var(--accent-text)",
                  border: "none",
                  borderRadius: "999px",
                  padding: "10px 22px",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
