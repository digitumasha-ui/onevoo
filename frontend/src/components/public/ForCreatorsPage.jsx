import React from 'react';
import { Link } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { PAGE_METADATA } from '../../seo/data/pageMetadata.js';
import { trackEvent } from '../../utils/analytics.js';

export default function ForCreatorsPage() {
  const steps = [
    {
      step: '01',
      title: 'Create Your Creator Profile',
      desc: 'Sign up, set your handle, city, and niche, and build a public portfolio that showcases your short-form video work.',
    },
    {
      step: '02',
      title: 'Upload & Showcase Short Videos',
      desc: 'Publish approved brand shoot reels and creative clips so viewers and brands can discover your work across India.',
    },
    {
      step: '03',
      title: 'Scope Shoots & Protect Payouts',
      desc: 'Use Creative OS to build transparent production budgets, generate Digital Call Sheets, and lock milestone escrow.',
    },
  ];

  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px' }}>
      <SEOHead
        title={PAGE_METADATA.forCreators.title}
        description={PAGE_METADATA.forCreators.description}
        path={PAGE_METADATA.forCreators.path}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'For Creators', path: '/for-creators' },
        ]}
      />

      <header style={{ marginBottom: '40px' }}>
        <span className="tech-label-mono">FOR VIDEO CREATORS</span>
        <h1 className="disp-title-h1" style={{ margin: '10px 0 14px' }}>
          BUILD YOUR <em>CREATOR PORTFOLIO</em> &amp; GROW WITH ONEVOO
        </h1>
        <p style={{ maxWidth: '660px', color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.65, marginBottom: '24px' }}>
          Onevoo gives short-form video creators in India a dedicated home to showcase reels, connect with brand briefs, and manage shoots without scattered spreadsheets.
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link
            to="/auth"
            onClick={() => trackEvent('creator_signup_cta_click', { source: 'for_creators_hero' })}
            className="btn-magnetic"
            style={{ padding: '14px 24px', fontSize: '12px' }}
          >
            JOIN ONEVOO AS A CREATOR
          </Link>
          <Link to="/discover" className="btn btn-ghost" style={{ borderRadius: '99px', padding: '14px 24px', fontSize: '12px' }}>
            WATCH CREATOR REELS
          </Link>
        </div>
      </header>

      <section aria-label="Creator onboarding journey" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', marginBottom: '44px' }}>
        {steps.map((item) => (
          <article key={item.step} className="satin-card" style={{ padding: '24px', borderRadius: '18px' }}>
            <div className="mono" style={{ fontSize: '12px', color: 'var(--accent-gold)', marginBottom: '8px' }}>
              STEP {item.step}
            </div>
            <h2 style={{ fontSize: '20px', margin: '0 0 10px' }}>{item.title}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6, margin: 0 }}>{item.desc}</p>
          </article>
        ))}
      </section>

      <section className="satin-card" style={{ padding: '28px', borderRadius: '20px' }}>
        <h2 className="disp-title-h2" style={{ fontSize: '24px', margin: '0 0 10px' }}>
          LEARN &amp; IMPROVE YOUR CRAFT
        </h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '18px' }}>
          Explore practical guides on 9:16 safe zones, lighting, audio, and preparing for brand collaborations in our Creator Journal.
        </p>
        <Link to="/blog" className="btn btn-ghost">Read Creator Guides →</Link>
      </section>
    </main>
  );
}
