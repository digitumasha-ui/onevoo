export const FEATURES = [
  {
    id: "brand-collabs",
    title: "Brand Collaborations",
    desc: "Outreach, briefs, and delivery timeline management covered so you can focus on making videos.",
    icon: "🤝"
  },
  {
    id: "shoot-opportunities",
    title: "Shoot Opportunities",
    desc: "Paid studio calls, lookbooks, and campaign shoots filtered directly by city and niche.",
    icon: "📸"
  },
  {
    id: "steady-sponsors",
    title: "Long-term Sponsors",
    desc: "Steady recurring sponsor placements instead of stressfully chasing one-off deals.",
    icon: "💰"
  },
  {
    id: "financial-legal",
    title: "Legal & Invoicing Support",
    desc: "Automated billing, transparent commission, and professional legal contract reviews.",
    icon: "⚖️"
  }
];

export const MARQUEE_ITEMS = [
  "ONEVOO MANAGED CREATORS",
  "BRAND COLLABORATIONS",
  "STEADY SPONSORSHIPS",
  "STUDIO CONTENT DAYS",
  "2 - 7 YEAR CONTRACTS",
  "ON-TIME AUTOMATED PAYOUTS",
];

export const BEFORE_AFTER = {
  before: {
    title: "Solo",
    subtitle: "Creator",
    tag: "Traditional Route",
    product: "Chaotic outreach, manual invoicing, late payments, and unstable income.",
    bg: "linear-gradient(135deg, #181410 0%, #0d0a08 100%)",
    accent: "#ff8c00",
    buttonText: "Standard Gigs",
    textColor: "#f3f1ec"
  },
  after: {
    title: "Onevoo",
    subtitle: "Managed",
    tag: "Onevoo Route",
    product: "Dedicated manager, steady sponsor campaigns, recurring content days, and guaranteed payouts.",
    bg: "linear-gradient(135deg, #130f1e 0%, #08050f 100%)",
    accent: "#7c5cff",
    buttonText: "Join Onevoo",
    textColor: "#f3f1ec"
  }
};

import { GIGS } from './gigs.js';

export const OPPORTUNITIES = GIGS.map((g) => ({
  id: g.id,
  title: g.title,
  subtitle: g.description ? (g.description.slice(0, 48) + "...") : "Enterprise Creator Campaign",
  tag: g.format === "Commercial Shoot" ? "Shoot Opportunity" : g.format === "30-Day Campaign" ? "Sponsor Gig" : "Brand Collab",
  city: g.city,
  payout: g.payout,
  theme: g.id % 2 === 0 ? "dark" : "light",
  format: "story",
  bgGradient: g.accent ? `linear-gradient(135deg, ${g.accent}22 0%, #101518 100%)` : "linear-gradient(135deg, #181410 0%, #0d0a08 100%)",
  accent: g.accent || "#ff8c00",
  image: g.image,
  brand: g.brand,
  description: g.description,
  requirements: g.requirements,
  deliverables: g.deliverables,
  timeline: "August - October 2026"
}));

export const CITIES = [
  "All Cities",
  "Mumbai",
  "Delhi NCR",
  "Bengaluru",
  "Kolkata",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Jaipur",
  "Goa",
  "Kochi",
  "Manali",
  "Nashik"
];

export const TERMS = {
  5: {
    label: "5-Year Term",
    points: [
      "Standard management commission",
      "Priority access to brand collaborations",
      "Annual renegotiation checkpoint",
      "Exit clause after year 3 with notice period",
    ],
  },
  7: {
    label: "7-Year Term",
    points: [
      "Reduced management commission (long-term rate)",
      "First-look on sponsor placements + shoot calls",
      "Dedicated account manager",
      "Guaranteed minimum booking volume per year",
    ],
  },
};

// Live creator stories are loaded exclusively from verified, admin-approved reels in Neon PostgreSQL (/api/public/videos).
// No synthetic or AI-generated placeholder creators are published.
export const CREATOR_STORIES = [];
