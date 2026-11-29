import React, { useEffect, useRef } from "react";
import { ClerkProvider, useUser, useClerk, useAuth as useClerkAuth } from "@clerk/react";
import { dark } from "@clerk/ui/themes";
import { useAuth } from "./AuthContext";

/* =========================================================
 * ClerkProviderWrapper — Manages Clerk Google OAuth & Gmail
 * Automatic synchronization with Onevoo Database (Neon / In-Memory)
 * ========================================================= */

const rawPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || "";
export const isClerkConfigured = Boolean(
  rawPublishableKey &&
  (rawPublishableKey.startsWith("pk_test_") || rawPublishableKey.startsWith("pk_live_")) &&
  !rawPublishableKey.includes("your-clerk-publishable-key") &&
  !rawPublishableKey.includes("your_clerk_publishable_key") &&
  !rawPublishableKey.includes("pk_test_placeholder")
);

// Inner component that synchronizes Clerk user to Onevoo DB & handles logout sync
function ClerkUserSynchronizer() {
  const { user: clerkUser, isLoaded, isSignedIn } = useUser();
  const { getToken } = useClerkAuth();
  const { signOut: clerkSignOut } = useClerk();
  const { user: onevooUser, syncClerkUser, isAuthenticated } = useAuth();
  const syncingRef = useRef(false);

  // Sign out of Clerk when Onevoo triggers logout
  useEffect(() => {
    const handleOnevooLogout = () => {
      if (isSignedIn) {
        clerkSignOut().catch(() => {});
      }
    };
    window.addEventListener("onevoo:logout", handleOnevooLogout);
    return () => window.removeEventListener("onevoo:logout", handleOnevooLogout);
  }, [isSignedIn, clerkSignOut]);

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

    getToken()
      .then((clerkToken) =>
        syncClerkUser({
          email,
          fullName,
          avatarUrl,
          clerkId,
          clerkToken,
          city: 'Mumbai',
          role: 'creator',
        })
      )
      .then((res) => {
        console.log("✅ Clerk user synchronized with Onevoo database:", res.user?.email);
      })
      .catch((err) => {
        console.warn("⚠️ Error synchronizing Clerk user with Onevoo:", err.message);
      })
      .finally(() => {
        syncingRef.current = false;
      });
  }, [isLoaded, isSignedIn, clerkUser, isAuthenticated, onevooUser, syncClerkUser, getToken]);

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
        theme: dark,
        variables: {
          colorPrimary: "#A7F36B",
          colorBackground: "#16181d",
          colorForeground: "#F4F3EF",
          colorMutedForeground: "#AEB3BF",
          colorInputBackground: "#202329",
          colorInputText: "#F4F3EF",
          colorText: "#F4F3EF",
          colorTextSecondary: "#AEB3BF",
          borderRadius: "14px",
        },
        elements: {
          card: {
            background: "#16181d",
            color: "#F4F3EF",
            border: "1px solid rgba(255, 255, 255, 0.14)",
            boxShadow: "0 24px 64px -16px rgba(0,0,0,0.8)",
          },
          userButtonPopoverCard: {
            background: "#16181d",
            color: "#F4F3EF",
            border: "1px solid rgba(255, 255, 255, 0.14)",
          },
          userPreviewMainIdentifier: {
            color: "#F4F3EF",
            fontWeight: 700,
          },
          userPreviewSecondaryIdentifier: {
            color: "#AEB3BF",
          },
          userButtonPopoverActionButton: {
            color: "#F4F3EF",
            "&:hover": {
              background: "rgba(255, 255, 255, 0.08)",
            },
          },
          userButtonPopoverActionButtonText: {
            color: "#F4F3EF",
          },
          userButtonPopoverActionButtonIcon: {
            color: "#AEB3BF",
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
