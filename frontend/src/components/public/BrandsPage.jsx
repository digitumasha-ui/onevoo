import React from 'react';
import { Link } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { PAGE_METADATA } from '../../seo/data/pageMetadata.js';
import { trackEvent } from '../../utils/analytics.js';

export default function BrandsPage() {
  const pillars = [
    {
      title: 'Discover Vetted Indian Creators',
      desc: 'Browse creator portfolios by city, niche, and visual style across Mumbai, Delhi NCR, Bengaluru, Jaipur, Kolkata, and Hyderabad.',
    },
    {
      title: 'Structured Production Briefs & Budgets',
      desc: 'Scope deliverables, crew, and studio requirements transparently using Onevoo’s Production Builder and Digital Call Sheets.',
    },
    {
      title: 'Safe-Zone QA & Milestone Escrow',
      desc: 'Verify 9:16 vertical safe-zone compliance before release and protect campaign budgets with milestone-based escrow.',
    },
  ];

  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px' }}>
      <SEOHead
        title={PAGE_METADATA.brands.title}
        description={PAGE_METADATA.brands.description}
        path={PAGE_METADATA.brands.path}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'For Brands', path: '/brands' },
        ]}
      />

      <header style={{ marginBottom: '40px' }}>
        <span className="tech-label-mono">BRAND COLLABORATIONS &amp; CAMPAIGNS</span>
        <h1 className="disp-title-h1" style={{ margin: '10px 0 14px' }}>
          PARTNER WITH <em>SHORT-VIDEO CREATORS</em> ACROSS INDIA
        </h1>
        <p style={{ maxWidth: '660px', color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.65, marginBottom: '24px' }}>
          Onevoo helps brands and marketing teams discover short-video creators, align on production deliverables, and manage campaign execution from brief to final cut.
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link
            to="/contact"
            onClick={() => trackEvent('brand_inquiry_cta_click', { source: 'brands_hero' })}
            className="btn-magnetic"
            style={{ padding: '14px 24px', fontSize: '12px' }}
          >
            START A BRAND INQUIRY
          </Link>
          <Link to="/creators" className="btn btn-ghost" style={{ borderRadius: '99px', padding: '14px 24px', fontSize: '12px' }}>
            BROWSE CREATORS
          </Link>
        </div>
      </header>

      <section aria-label="Brand collaboration capabilities" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', marginBottom: '44px' }}>
        {pillars.map((item) => (
          <article key={item.title} className="satin-card" style={{ padding: '24px', borderRadius: '18px' }}>
            <h2 style={{ fontSize: '20px', margin: '0 0 10px', color: 'var(--accent-gold)' }}>{item.title}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6, margin: 0 }}>{item.desc}</p>
          </article>
        ))}
      </section>

      <section className="satin-card" style={{ padding: '28px', borderRadius: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
        <div>
          <h2 className="disp-title-h2" style={{ fontSize: '26px', margin: '0 0 8px' }}>
            READY TO LAUNCH A <em>CREATOR CAMPAIGN</em>?
          </h2>
          <p style={{ color: 'var(--text-muted)', margin: 0, maxWidth: '540px' }}>
            Share your campaign goals or book a walkthrough of Onevoo’s Creative OS and escrow workflow.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/book-demo" className="btn btn-solid">Book a Demo</Link>
          <Link to="/contact" className="btn btn-ghost">Contact Partnerships</Link>
        </div>
      </section>
    </main>
  );
}
