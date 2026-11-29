import React from 'react';
import { Link } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { PAGE_METADATA } from '../../seo/data/pageMetadata.js';
import { buildOrganizationSchema } from '../../seo/schemas/organizationSchema.js';

export default function AboutPage() {
  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px', maxWidth: '920px' }}>
      <SEOHead
        title={PAGE_METADATA.about.title}
        description={PAGE_METADATA.about.description}
        path={PAGE_METADATA.about.path}
        schema={buildOrganizationSchema()}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'About Onevoo', path: '/about' },
        ]}
      />

      <header style={{ marginBottom: '40px' }}>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: 'var(--accent)',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            display: 'block',
            marginBottom: '12px',
          }}
        >
          Established 2026 in India
        </span>
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--font-size-h1)',
            fontWeight: 800,
            lineHeight: 1.15,
            letterSpacing: '-0.02em',
            color: 'var(--paper)',
            margin: '0 0 16px',
          }}
        >
          Your People. Your Passions. Your Pace.
        </h1>
        <p style={{ color: 'var(--mute)', fontSize: '16px', lineHeight: 1.7, maxWidth: '680px' }}>
          Discover what moves you. Create what feels like you. Grow at your own pace.
          Onevoo is a digital space where people can be themselves, express their creativity,
          and connect with communities and collaborators who truly understand them.
        </p>
      </header>

      {/* Brand Philosophy Card */}
      <section
        style={{
          background: 'linear-gradient(145deg, var(--graphite) 0%, rgba(32, 35, 41, 0.6) 100%)',
          border: '1px solid rgba(167, 243, 107, 0.25)',
          borderRadius: 'var(--radius-xl)',
          padding: 'clamp(28px, 4vw, 40px)',
          marginBottom: '40px',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: 'var(--accent)',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            display: 'block',
            marginBottom: '10px',
          }}
        >
          Core Philosophy
        </span>
        <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--paper)', margin: '0 0 14px' }}>
          Different Stories. Different Journeys. One Place to Belong.
        </h2>
        <p style={{ color: 'var(--paper-soft)', fontSize: '14.5px', lineHeight: 1.7, margin: '0 0 20px' }}>
          People are different. Their interests are different. Their journeys are different.
          Onevoo doesn’t ask you to spend endless hours scrolling or compete for attention.
          It gives you space to organize what inspires you, publish without pressure, and discover
          content that speaks directly to what you care about.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', borderTop: '1px solid var(--line)', paddingTop: '20px' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--accent)', marginBottom: '4px' }}>You Belong Here</div>
            <div style={{ fontSize: '13px', color: 'var(--mute)', lineHeight: 1.5 }}>A welcoming space free from manufactured drama or algorithmic noise.</div>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--accent)', marginBottom: '4px' }}>Your Interests Matter</div>
            <div style={{ fontSize: '13px', color: 'var(--mute)', lineHeight: 1.5 }}>Explore food, music, travel, tech, art, and fashion on your own terms.</div>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--accent)', marginBottom: '4px' }}>Grow at Your Pace</div>
            <div style={{ fontSize: '13px', color: 'var(--mute)', lineHeight: 1.5 }}>Publish when you’re ready, manage your work cleanly, and collaborate with trust.</div>
          </div>
        </div>
      </section>

      {/* 3 Audiences */}
      <section aria-label="Who Onevoo serves" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '40px' }}>
        <article className="satin-card" style={{ padding: '24px', borderRadius: '18px' }}>
          <span style={{ fontSize: '24px', display: 'block', marginBottom: '10px' }}>👀</span>
          <div className="mono" style={{ fontSize: '11px', color: 'var(--accent)', marginBottom: '8px' }}>FOR VIEWERS</div>
          <h3 style={{ fontSize: '18px', margin: '0 0 10px', color: 'var(--paper)' }}>Discover What Moves You</h3>
          <p style={{ color: 'var(--mute)', fontSize: '13.5px', lineHeight: 1.6, marginBottom: '16px' }}>
            Browse curated short videos by topic, save inspiration to My Space, and follow creators without intrusive ad tracking.
          </p>
          <Link to="/discover" style={{ fontSize: '12.5px', color: 'var(--accent)', textDecoration: 'none', fontWeight: 700 }}>
            Explore Videos →
          </Link>
        </article>

        <article className="satin-card" style={{ padding: '24px', borderRadius: '18px' }}>
          <span style={{ fontSize: '24px', display: 'block', marginBottom: '10px' }}>🎬</span>
          <div className="mono" style={{ fontSize: '11px', color: 'var(--accent)', marginBottom: '8px' }}>FOR CREATORS</div>
          <h3 style={{ fontSize: '18px', margin: '0 0 10px', color: 'var(--paper)' }}>Make Space for Your Craft</h3>
          <p style={{ color: 'var(--mute)', fontSize: '13.5px', lineHeight: 1.6, marginBottom: '16px' }}>
            Build a clean public portfolio, utilize 9:16 safe-zone QA, and access production tools to plan and publish on your schedule.
          </p>
          <Link to="/for-creators" style={{ fontSize: '12.5px', color: 'var(--accent)', textDecoration: 'none', fontWeight: 700 }}>
            Creator Tools →
          </Link>
        </article>

        <article className="satin-card" style={{ padding: '24px', borderRadius: '18px' }}>
          <span style={{ fontSize: '24px', display: 'block', marginBottom: '10px' }}>🤝</span>
          <div className="mono" style={{ fontSize: '11px', color: 'var(--accent)', marginBottom: '8px' }}>FOR BRANDS</div>
          <h3 style={{ fontSize: '18px', margin: '0 0 10px', color: 'var(--paper)' }}>Grow Through Connection</h3>
          <p style={{ color: 'var(--mute)', fontSize: '13.5px', lineHeight: 1.6, marginBottom: '16px' }}>
            Discover regional Indian creators, scope shoot requirements transparently, and protect campaign budgets with milestone terms.
          </p>
          <Link to="/brands" style={{ fontSize: '12.5px', color: 'var(--accent)', textDecoration: 'none', fontWeight: 700 }}>
            Brand Collaborations →
          </Link>
        </article>
      </section>

      {/* Trust, Moderation, and Governance */}
      <section className="satin-card" style={{ padding: '28px', borderRadius: '20px' }}>
        <h2 style={{ fontSize: '20px', margin: '0 0 10px', color: 'var(--paper)' }}>Honest Technology &amp; Responsible Privacy</h2>
        <p style={{ color: 'var(--mute)', fontSize: '14px', lineHeight: 1.65, marginBottom: '18px' }}>
          We don’t manufacture metrics, simulate engagement, or publish AI stock portraits disguised as real creators.
          Onevoo is built on honest software engineering with real video uploads, transparent editorial review, and full adherence to ASCI disclosure guidelines.
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/press" className="btn btn-ghost" style={{ borderRadius: '99px', padding: '10px 20px', fontSize: '12px' }}>
            Press &amp; Media Kit
          </Link>
          <Link to="/privacy" className="btn btn-ghost" style={{ borderRadius: '99px', padding: '10px 20px', fontSize: '12px' }}>
            Privacy Policy
          </Link>
          <Link to="/terms" className="btn btn-ghost" style={{ borderRadius: '99px', padding: '10px 20px', fontSize: '12px' }}>
            Terms of Service
          </Link>
          <Link to="/contact" className="btn btn-solid" style={{ borderRadius: '99px', padding: '10px 20px', fontSize: '12px', background: 'var(--accent)', color: 'var(--accent-text)', border: 'none', fontWeight: 700 }}>
            Contact the Team
          </Link>
        </div>
      </section>
    </main>
  );
}
