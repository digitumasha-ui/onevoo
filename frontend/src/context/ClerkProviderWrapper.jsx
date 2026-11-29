import React, { useEffect, useRef } from "react";
import { ClerkProvider, useUser, useClerk } from "@clerk/clerk-react";
import { dark } from "@clerk/themes";
import { useAuth } from "./AuthContext";

/* =========================================================
 * ClerkProviderWrapper — Manages Clerk Google OAuth & Gmail
 * Automatic synchronization with Onevoo Database (Neon / In-Memory)
 * ========================================================= */

export const isClerkConfigured = Boolean(
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY &&
  !import.meta.env.VITE_CLERK_PUBLISHABLE_KEY.includes("your-clerk-publishable-key") &&
  !import.meta.env.VITE_CLERK_PUBLISHABLE_KEY.includes("pk_test_placeholder")
);

// Inner component that synchronizes Clerk user to Onevoo DB
function ClerkUserSynchronizer() {
  const { user: clerkUser, isLoaded, isSignedIn } = useUser();
  const { user: onevooUser, syncClerkUser, isAuthenticated } = useAuth();
  const syncingRef = useRef(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !clerkUser || syncingRef.current) return;

    const email = clerkUser.primaryEmailAddress?.emailAddress;
    if (!email) return;

    // If already authenticated with matching email, skip sync
    if (isAuthenticated && onevooUser?.email?.toLowerCase() === email.toLowerCase()) {
      return;
    }

    syncingRef.current = true;
    const fullName = clerkUser.fullName || `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || 'Creator';
    const avatarUrl = clerkUser.imageUrl;
    const clerkId = clerkUser.id;

    syncClerkUser({
      email,
      fullName,
      avatarUrl,
      clerkId,
      city: 'Mumbai',
      role: 'creator',
    })
      .then((res) => {
        console.log("✅ Clerk user synchronized with Onevoo database:", res.user?.email);
      })
      .catch((err) => {
        console.warn("⚠️ Error synchronizing Clerk user with Onevoo:", err.message);
      })
      .finally(() => {
        syncingRef.current = false;
      });
  }, [isLoaded, isSignedIn, clerkUser, isAuthenticated, onevooUser, syncClerkUser]);

  return null;
}

export default function ClerkProviderWrapper({ children }) {
  const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

  if (!isClerkConfigured || !publishableKey) {
    // If Clerk is not configured yet, pass through children without crashing
    return <>{children}</>;
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      appearance={{
        baseTheme: dark,
        variables: {
          colorPrimary: "#A7F36B",
          colorBackground: "#16181d",
          colorInputBackground: "#202329",
          colorInputText: "#F4F3EF",
          colorText: "#F4F3EF",
          colorTextSecondary: "#AEB3BF",
          borderRadius: "14px",
        },
        elements: {
          card: {
            background: "var(--ink-surface)",
            border: "1px solid var(--line-strong)",
            boxShadow: "0 24px 64px -16px rgba(0,0,0,0.8)",
          },
          formButtonPrimary: {
            background: "var(--accent)",
            color: "#0f1a06",
            fontWeight: 700,
            "&:hover": {
              background: "var(--accent-hover)",
            },
          },
          socialButtonsBlockButton: {
            border: "1px solid var(--line)",
            background: "var(--graphite)",
            color: "var(--paper)",
            "&:hover": {
              background: "var(--graphite-light)",
              borderColor: "rgba(167, 243, 107, 0.4)",
            },
          },
        },
      }}
    >
      <ClerkUserSynchronizer />
      {children}
    </ClerkProvider>
  );
}
