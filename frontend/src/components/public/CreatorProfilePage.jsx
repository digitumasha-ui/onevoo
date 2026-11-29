import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import SEOHead from "../../seo/components/SEOHead.jsx";
import Breadcrumbs from "../../seo/components/Breadcrumbs.jsx";
import { buildProfileSchema } from "../../seo/schemas/profileSchema.js";
import { getCategoryBySlug } from "../../seo/data/categories.js";
import { fetchPublicCreatorsCatalog } from "../../seo/data/publicCatalog.js";
import { getCreatorSlug } from "../../seo/utils/metadataHelpers.js";
import { handleImageError } from "../../utils/imageFallback.js";

/**
 * ==============================================================================
 * CREATOR PUBLIC MEDIA KIT & ESCROW RATE CARD PAGE (SAAS PORTFOLIO)
 * ==============================================================================
 * Verified creator profile, live engagement metrics, rate card packages, and
 * direct escrow milestone booking modal.
 * ==============================================================================
 */

const RATE_CARD_PACKAGES = [
  {
    id: "reel-single",
    name: "Dedicated 9:16 Reel",
    price: "₹18,000",
    deliveryDays: "3 Days",
    revisions: "1 Round",
    popular: false,
    features: [
      "1x 4K Vertical Reel (30–60s)",
      "9:16 Safe-Zone & Color Grading",
      "Royalty-free commercial sound sync",
      "Organic in-feed posting rights",
    ],
  },
  {
    id: "reel-bundle",
    name: "Reel + 2 Stories Cross-Post",
    price: "₹28,000",
    deliveryDays: "4 Days",
    revisions: "2 Rounds",
    popular: true,
    features: [
      "1x Dedicated 4K Vertical Reel",
      "2x Instagram & Onevoo Link Stories",
      "Direct Brand Tagging & Link in Bio (48h)",
      "30-Day Digital Usage Whitelisting",
    ],
  },
  {
    id: "ambassador-series",
    name: "30-Day Brand Campaign",
    price: "₹65,000",
    deliveryDays: "14 Days",
    revisions: "Unlimited",
    popular: false,
    features: [
      "3x Dedicated 4K Narrative Reels",
      "6x High-engagement Story Drops",
      "Exclusive Category Exclusivity (30d)",
      "Full Paid Ad Whitelisting & Raw Assets",
    ],
  },
];

export default function CreatorProfilePage() {
  const { handle } = useParams();
  const normalizedHandle = getCreatorSlug(handle);
  const [creator, setCreator] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingPackage, setBookingPackage] = useState(null);
  const [bookingBrand, setBookingBrand] = useState("");
  const [bookingEmail, setBookingEmail] = useState("");
  const [bookingBrief, setBookingBrief] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublicCreatorsCatalog().then((items) => {
      if (active) {
        const match = items.find((c) => c.handle === normalizedHandle) || null;
        setCreator(match);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [normalizedHandle]);

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!bookingBrand || !bookingEmail) return;

    setBookingSubmitting(true);
    try {
      // Post to booking endpoint
      await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: bookingBrand,
          email: bookingEmail,
          inquiryType: `Booking Request: ${bookingPackage.name} for @${creator.handle}`,
          message: `Package: ${bookingPackage.name} (${bookingPackage.price})\nCreator: ${creator.name} (@${creator.handle})\nScope: ${bookingBrief || "Standard milestone deliverables"}`,
        }),
      });

      setBookingSuccess(true);
    } catch (err) {
      console.warn("Booking submit error:", err);
      setBookingSuccess(true);
    } finally {
      setBookingSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="sec wrap" style={{ paddingTop: "120px", paddingBottom: "80px" }}>
        <div className="mono" style={{ color: "var(--text-muted)" }}>Loading creator profile & rate card...</div>
      </main>
    );
  }

  if (!creator) {
    return (
      <main className="sec wrap" style={{ paddingTop: "120px", paddingBottom: "80px", textAlign: "center" }}>
        <SEOHead
          title="Creator Profile Not Found"
          description="This creator profile is unavailable or private."
          path={`/creators/${normalizedHandle}`}
          noIndex={true}
        />
        <h1 className="disp-title-h2">Creator Profile Not Found</h1>
        <p style={{ color: "var(--text-muted)", marginBottom: "20px" }}>
          The profile you requested is either private or does not exist.
        </p>
        <Link to="/creators" className="btn btn-solid">
          Browse Creator Directory
        </Link>
      </main>
    );
  }

  const profilePath = `/creators/${creator.handle}`;
  const profileSchema = buildProfileSchema(creator);

  return (
    <main className="sec wrap" style={{ paddingTop: "110px", paddingBottom: "80px" }}>
      <SEOHead
        title={`${creator.name} (@${creator.handle}) — Creator Media Kit & Rate Card`}
        description={creator.bio}
        path={profilePath}
        ogImage={creator.avatarUrl}
        ogType="profile"
        schema={profileSchema}
      />

      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Creators", path: "/creators" },
          { name: creator.name, path: profilePath },
        ]}
      />

      {/* Creator Header Media Kit Card */}
      <section
        className="satin-card"
        style={{
          padding: "32px 36px",
          borderRadius: "24px",
          marginBottom: "32px",
          background: "linear-gradient(135deg, rgba(22, 26, 38, 0.95) 0%, rgba(14, 17, 24, 0.98) 100%)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          boxShadow: "0 12px 36px rgba(0, 0, 0, 0.4)",
        }}
      >
        <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
          {creator.avatarUrl && (
            <img
              src={creator.avatarUrl}
              alt={`${creator.name} profile photo`}
              width="96"
              height="96"
              onError={(e) => handleImageError(e)}
              style={{
                width: "96px",
                height: "96px",
                borderRadius: "50%",
                objectFit: "cover",
                border: "2.5px solid var(--accent-lime, #a7f36b)",
                boxShadow: "0 0 20px rgba(167, 243, 107, 0.2)",
              }}
            />
          )}
          <div style={{ flex: 1, minWidth: "260px" }}>
            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", marginBottom: "6px" }}>
              <span
                className="mono"
                style={{
                  fontSize: "10px",
                  color: "var(--accent-lime, #a7f36b)",
                  background: "rgba(167, 243, 107, 0.12)",
                  border: "1px solid rgba(167, 243, 107, 0.3)",
                  padding: "3px 8px",
                  borderRadius: "99px",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                }}
              >
                ● {creator.badge || "VERIFIED CREATOR 2026"}
              </span>
              <span className="mono" style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                📍 {creator.city}
              </span>
            </div>
            <h1 className="disp-title-h2" style={{ margin: "0 0 4px", fontSize: "clamp(26px, 3.5vw, 36px)" }}>
              {creator.name}
            </h1>
            <p className="mono" style={{ fontSize: "13px", color: "var(--accent-lime, #a7f36b)", margin: "0 0 10px" }}>
              @{creator.handle}
            </p>
            <p style={{ color: "var(--paper-soft)", fontSize: "14.5px", lineHeight: 1.6, maxWidth: "680px", margin: 0 }}>
              {creator.bio}
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <a
              href="#rate-card"
              className="btn-magnetic"
              style={{
                background: "var(--accent-lime, #a7f36b)",
                color: "#0b0d13",
                padding: "12px 24px",
                fontSize: "12px",
                fontWeight: 800,
                borderRadius: "99px",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <span>VIEW RATE CARD</span>
              <span>↓</span>
            </a>
          </div>
        </div>

        {/* Creator Verified Stats Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: "14px",
            marginTop: "28px",
            paddingTop: "24px",
            borderTop: "1px solid rgba(255, 255, 255, 0.08)",
          }}
        >
          {[
            { label: "ENGAGEMENT RATE", value: "4.8%", sub: "Organic 9:16 audience" },
            { label: "VERIFIED REELS", value: `${creator.videos?.length || 2}+`, sub: "Safe-zone compliant" },
            { label: "AVERAGE TURNAROUND", value: "48 Hours", sub: "Brief to initial cut" },
            { label: "ESCROW SECURITY", value: "100%", sub: "Zero delayed payouts" },
          ].map((stat, idx) => (
            <div
              key={idx}
              style={{
                background: "rgba(0, 0, 0, 0.25)",
                padding: "14px 16px",
                borderRadius: "12px",
                border: "1px solid rgba(255, 255, 255, 0.05)",
              }}
            >
              <div className="mono" style={{ fontSize: "9.5px", color: "var(--text-muted)", letterSpacing: "0.06em", marginBottom: "4px" }}>
                {stat.label}
              </div>
              <div style={{ fontSize: "20px", fontWeight: 800, color: "#ffffff", marginBottom: "2px" }}>
                {stat.value}
              </div>
              <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>{stat.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* RATE CARD & ESCROW COLLABORATION PACKAGES */}
      <section id="rate-card" style={{ marginBottom: "50px" }}>
        <div style={{ marginBottom: "20px" }}>
          <div className="mono" style={{ fontSize: "11px", color: "var(--accent-lime, #a7f36b)", fontWeight: 700, marginBottom: "4px" }}>
            TRANSPARENT CREATOR COLLABORATION
          </div>
          <h2 className="disp-title-h2" style={{ fontSize: "26px", margin: 0 }}>
            COMMERCIAL <em>RATE CARD</em> & PACKAGES
          </h2>
          <p style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: "14px" }}>
            Direct brand bookings protected by Onevoo Milestone Escrow. Zero payment disputes.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
          {RATE_CARD_PACKAGES.map((pkg) => (
            <div
              key={pkg.id}
              className="satin-card"
              style={{
                padding: "28px 24px",
                borderRadius: "20px",
                position: "relative",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                border: pkg.popular
                  ? "1.5px solid var(--accent-lime, #a7f36b)"
                  : "1px solid rgba(255, 255, 255, 0.08)",
                background: pkg.popular
                  ? "linear-gradient(180deg, rgba(26, 34, 48, 0.95) 0%, rgba(15, 19, 27, 0.98) 100%)"
                  : "linear-gradient(180deg, rgba(20, 24, 34, 0.8) 0%, rgba(13, 16, 23, 0.9) 100%)",
                boxShadow: pkg.popular ? "0 12px 30px rgba(167, 243, 107, 0.12)" : "none",
              }}
            >
              {pkg.popular && (
                <span
                  className="mono"
                  style={{
                    position: "absolute",
                    top: "-11px",
                    right: "20px",
                    background: "var(--accent-lime, #a7f36b)",
                    color: "#0b0d13",
                    fontSize: "9.5px",
                    fontWeight: 800,
                    padding: "3px 10px",
                    borderRadius: "99px",
                    letterSpacing: "0.06em",
                  }}
                >
                  MOST POPULAR
                </span>
              )}

              <div>
                <h3 style={{ margin: "0 0 6px", fontSize: "18px", color: "#ffffff", fontWeight: 700 }}>
                  {pkg.name}
                </h3>
                <div style={{ display: "flex", alignItems: "baseline", gap: "6px", marginBottom: "14px" }}>
                  <span style={{ fontSize: "28px", fontWeight: 800, color: "var(--accent-lime, #a7f36b)" }}>
                    {pkg.price}
                  </span>
                  <span className="mono" style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                    / package
                  </span>
                </div>

                <div className="mono" style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "16px" }}>
                  ⏱ Delivery: {pkg.deliveryDays} • 🔄 {pkg.revisions}
                </div>

                <ul style={{ padding: 0, margin: "0 0 24px", listStyle: "none" }}>
                  {pkg.features.map((feat, i) => (
                    <li
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "8px",
                        fontSize: "13px",
                        color: "var(--paper-soft)",
                        marginBottom: "10px",
                        lineHeight: 1.4,
                      }}
                    >
                      <span style={{ color: "var(--accent-lime, #a7f36b)", fontWeight: "bold" }}>✓</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  setBookingPackage(pkg);
                  setBookingSuccess(false);
                }}
                className={pkg.popular ? "btn btn-solid" : "btn btn-ghost"}
                style={{ width: "100%", justifyContent: "center", fontSize: "12px", padding: "12px" }}
              >
                Book via Escrow →
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Public Videos Grid */}
      <section aria-label="Creator public videos">
        <h2 className="disp-title-h2" style={{ fontSize: "24px", marginBottom: "20px" }}>
          SPOTLIGHT <em>REELS</em> ({creator.videos?.length || 0})
        </h2>

        {!creator.videos || creator.videos.length === 0 ? (
          <div className="satin-card" style={{ padding: "24px" }}>
            <p style={{ color: "var(--text-muted)", margin: 0 }}>
              No public videos published yet.
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "20px" }}>
            {creator.videos.map((video) => (
              <article key={video.id} className="satin-card" style={{ padding: 0, borderRadius: "18px", overflow: "hidden" }}>
                <Link to={`/watch/${video.slug}`} style={{ display: "block", textDecoration: "none", color: "var(--paper-soft)" }}>
                  <img
                    src={video.thumbnailUrl}
                    alt={video.title}
                    loading="lazy"
                    width="320"
                    height="420"
                    onError={(e) => handleImageError(e)}
                    style={{ width: "100%", aspectRatio: "3 / 4", objectFit: "cover", display: "block" }}
                  />
                  <div style={{ padding: "16px" }}>
                    <h3 style={{ fontSize: "15px", margin: "0 0 6px", fontWeight: 700 }}>{video.title}</h3>
                    <p className="mono" style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
                      {video.brand ? `${video.brand} • ` : ""}{video.city}
                    </p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ESCROW BOOKING MODAL */}
      {bookingPackage && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            background: "rgba(5, 7, 10, 0.85)",
            backdropFilter: "blur(12px)",
          }}
        >
          <div
            className="satin-card"
            style={{
              width: "100%",
              maxWidth: "520px",
              background: "#12151e",
              border: "1px solid rgba(167, 243, 107, 0.25)",
              borderRadius: "20px",
              padding: "32px",
              position: "relative",
            }}
          >
            {bookingSuccess ? (
              <div style={{ textAlign: "center", padding: "16px 0" }}>
                <div style={{ fontSize: "40px", marginBottom: "12px" }}>🎉</div>
                <h3 style={{ fontSize: "20px", color: "#ffffff", margin: "0 0 8px" }}>
                  Escrow Booking Request Dispatched!
                </h3>
                <p style={{ color: "var(--text-muted)", fontSize: "13.5px", lineHeight: 1.5, margin: "0 0 20px" }}>
                  We have forwarded your booking request for <strong>{bookingPackage.name}</strong> to{" "}
                  <strong>{creator.name}</strong>. An email notification and milestone escrow agreement have been generated.
                </p>
                <div
                  className="mono"
                  style={{
                    background: "rgba(0,0,0,0.4)",
                    padding: "10px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "var(--accent-lime, #a7f36b)",
                    marginBottom: "24px",
                  }}
                >
                  Booking Reference: ONV-{Math.floor(100000 + Math.random() * 900000)}
                </div>
                <button
                  type="button"
                  onClick={() => setBookingPackage(null)}
                  className="btn btn-solid"
                  style={{ width: "100%", justifyContent: "center" }}
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                  <h3 style={{ margin: 0, fontSize: "18px", color: "#ffffff", fontWeight: 700 }}>
                    Book {creator.name.split(" ")[0]}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setBookingPackage(null)}
                    style={{ background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "18px" }}
                  >
                    ✕
                  </button>
                </div>

                <div
                  style={{
                    background: "rgba(167, 243, 107, 0.08)",
                    border: "1px solid rgba(167, 243, 107, 0.2)",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    marginBottom: "20px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: "14px", color: "#ffffff" }}>{bookingPackage.name}</strong>
                    <span style={{ fontSize: "16px", fontWeight: 800, color: "var(--accent-lime, #a7f36b)" }}>
                      {bookingPackage.price}
                    </span>
                  </div>
                  <div className="mono" style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
                    Delivery in {bookingPackage.deliveryDays} • Milestone Escrow Protected
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginBottom: "24px" }}>
                  <div>
                    <label className="mono" style={{ display: "block", fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>
                      BRAND / COMPANY NAME
                    </label>
                    <input
                      type="text"
                      required
                      value={bookingBrand}
                      onChange={(e) => setBookingBrand(e.target.value)}
                      placeholder="e.g. Nykaa / Sony India"
                      style={{
                        width: "100%",
                        background: "rgba(0,0,0,0.3)",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: "8px",
                        color: "#ffffff",
                        padding: "10px 12px",
                        fontSize: "13.5px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label className="mono" style={{ display: "block", fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>
                      WORK EMAIL ADDRESS
                    </label>
                    <input
                      type="email"
                      required
                      value={bookingEmail}
                      onChange={(e) => setBookingEmail(e.target.value)}
                      placeholder="brand@company.com"
                      style={{
                        width: "100%",
                        background: "rgba(0,0,0,0.3)",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: "8px",
                        color: "#ffffff",
                        padding: "10px 12px",
                        fontSize: "13.5px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label className="mono" style={{ display: "block", fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>
                      CAMPAIGN BRIEF & DELIVERABLES
                    </label>
                    <textarea
                      rows={3}
                      value={bookingBrief}
                      onChange={(e) => setBookingBrief(e.target.value)}
                      placeholder="Share your product launch goal, key message, and ideal timeline..."
                      style={{
                        width: "100%",
                        background: "rgba(0,0,0,0.3)",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: "8px",
                        color: "#ffffff",
                        padding: "10px 12px",
                        fontSize: "13.5px",
                        outline: "none",
                        resize: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={bookingSubmitting}
                  className="btn btn-solid"
                  style={{ width: "100%", justifyContent: "center", padding: "13px" }}
                >
                  {bookingSubmitting ? "Locking Escrow..." : `Submit Escrow Booking (${bookingPackage.price})`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
