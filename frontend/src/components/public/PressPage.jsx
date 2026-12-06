import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { PAGE_METADATA } from '../../seo/data/pageMetadata.js';
import { SITE_CONFIG } from '../../seo/config/siteConfig.js';

export default function PressPage() {
  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const pressReleaseSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${SITE_CONFIG.domain}/press#webpage`,
    name: PAGE_METADATA.press.title,
    description: PAGE_METADATA.press.description,
    url: `${SITE_CONFIG.domain}/press`,
    inLanguage: 'en-IN',
    publisher: {
      '@type': 'Organization',
      name: SITE_CONFIG.brandName,
      url: SITE_CONFIG.domain,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_CONFIG.domain}/onevoo-logo.webp`,
      },
    },
  };

  const soundbites = [
    {
      id: 'market-thesis',
      label: 'Market Thesis (Business & Creator Economy)',
      quote:
        'India’s creator economy is ready to move beyond informal DM negotiations and 90-day invoice delays. Onevoo was founded in 2026 to turn short-form video production into a structured, escrow-backed asset class where creators get paid on milestone delivery and brands receive guaranteed 9:16 safe-zone compliance.',
    },
    {
      id: 'escrow-model',
      label: 'Milestone Escrow & Creator Protection',
      quote:
        'Before a single frame is filmed, campaign funds are locked in Onevoo Milestone Escrow. When the creator delivers the approved cut, settlement triggers automatically—eliminating payment chasing and dispute friction across Tier-1 and Tier-2 Indian cities.',
    },
    {
      id: 'creative-os',
      label: 'Creative OS Infrastructure',
      quote:
        'Onevoo Creative OS unifies dynamic production budgeting, digital call sheets, standby crew dispatch, and 9:16 safe-zone moderation in one browser-native workspace built specifically for mobile-first commercial shoots.',
    },
  ];

  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px', maxWidth: '1040px' }}>
      <SEOHead
        title={PAGE_METADATA.press.title}
        description={PAGE_METADATA.press.description}
        path={PAGE_METADATA.press.path}
        schema={pressReleaseSchema}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Press & Media Kit', path: '/press' },
        ]}
      />

      <header style={{ marginBottom: '44px' }}>
        <span className="tech-label-mono">PRESS ROOM &amp; EDITORIAL MEDIA KIT • INDIA 2026</span>
        <h1 className="disp-title-h1" style={{ margin: '10px 0 16px' }}>
          ONEVOO IN THE <em>PRESS</em>
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '16px', lineHeight: 1.7, maxWidth: '760px' }}>
          Official company background, founder narrative, verified platform architecture facts, and high-resolution WebP brand assets for journalists, analysts, and business publications covering India’s creator economy.
        </p>
      </header>

      {/* Executive Summary / Forbes Pitch */}
      <section className="satin-card" style={{ padding: '32px', borderRadius: '24px', marginBottom: '36px' }}>
        <span className="tech-label-mono" style={{ color: 'var(--accent-gold)' }}>COMPANY BACKGROUNDER</span>
        <h2 className="disp-title-h2" style={{ fontSize: '24px', margin: '10px 0 14px' }}>
          Solving India’s Creator Payment Delays Through Milestone Escrow
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.75, marginBottom: '16px' }}>
          Established in 2026 in India, <strong>Onevoo</strong> is a creator operating system and short-form video marketplace engineered to standardize commercial brand-creator collaborations. Across Mumbai, Delhi NCR, Bengaluru, Jaipur, Kolkata, and Hyderabad, creators historically faced fragmented briefs, unverified usage rights, and 60-to-120-day payment cycles.
        </p>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.75, margin: 0 }}>
          Onevoo replaces informal spreadsheets and WhatsApp negotiations with three core pillars: <strong>Milestone Escrow Protection</strong> (locking brand funds before production begins), <strong>Creative OS</strong> (digital call sheets and transparent shoot budgeting), and <strong>Automated 9:16 Safe-Zone QA</strong> so commercial deliverables pass brand review on the first cut.
        </p>
      </section>

      {/* Editorial Soundbites */}
      <section style={{ marginBottom: '40px' }}>
        <div style={{ marginBottom: '20px' }}>
          <span className="tech-label-mono">APPROVED EDITORIAL QUOTES</span>
          <h2 className="disp-title-h2" style={{ fontSize: '22px', margin: '8px 0 0' }}>
            Citable Soundbites for <em>Media Features</em>
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {soundbites.map((item) => (
            <article key={item.id} className="satin-card" style={{ padding: '24px', borderRadius: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '10px' }}>
                <span className="mono" style={{ fontSize: '11px', color: 'var(--accent-gold)' }}>
                  {item.label}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.quote)}
                  className="btn btn-ghost"
                  style={{ fontSize: '11px', padding: '6px 14px', borderRadius: '99px' }}
                >
                  {copiedId === item.id ? '✓ COPIED QUOTE' : 'COPY QUOTE'}
                </button>
              </div>
              <blockquote style={{ margin: 0, fontSize: '15px', lineHeight: 1.7, color: 'var(--paper-soft)', fontStyle: 'italic' }}>
                “{item.quote}”
              </blockquote>
            </article>
          ))}
        </div>
      </section>

      {/* Brand Assets */}
      <section style={{ marginBottom: '40px' }}>
        <div style={{ marginBottom: '20px' }}>
          <span className="tech-label-mono">OFFICIAL BRAND ASSETS</span>
          <h2 className="disp-title-h2" style={{ fontSize: '22px', margin: '8px 0 0' }}>
            High-Resolution <em>WebP Marks</em>
          </h2>
        </div>

        <div className="bento-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          <div className="satin-card" style={{ padding: '24px', borderRadius: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
            <div style={{ background: '#0b0c10', padding: '24px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '120px' }}>
              <img
                src="/onevoo-logo.webp"
                alt="Onevoo Primary Wordmark Logo"
                width="180"
                height="48"
                loading="lazy"
                style={{ maxWidth: '100%', height: 'auto', objectFit: 'contain' }}
              />
            </div>
            <div>
              <h3 style={{ fontSize: '15px', margin: '0 0 6px' }}>Onevoo Primary Wordmark (WebP)</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 14px' }}>
                Optimized dark-background wordmark for editorial articles and digital features.
              </p>
              <a href="/onevoo-logo.webp" download="onevoo-logo.webp" className="btn btn-ghost" style={{ fontSize: '11px', padding: '8px 16px', borderRadius: '99px', display: 'inline-block' }}>
                DOWNLOAD WEBP LOGO
              </a>
            </div>
          </div>

          <div className="satin-card" style={{ padding: '24px', borderRadius: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
            <div style={{ background: '#0b0c10', padding: '24px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '120px' }}>
              <img
                src="/onevoo-icon.webp"
                alt="Onevoo Square App Icon Mark"
                width="72"
                height="72"
                loading="lazy"
                style={{ objectFit: 'contain', borderRadius: '14px' }}
              />
            </div>
            <div>
              <h3 style={{ fontSize: '15px', margin: '0 0 6px' }}>Onevoo Emblem / App Icon (WebP)</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 14px' }}>
                Square emblem for publication author cards, directory listings, and social previews.
              </p>
              <a href="/onevoo-icon.webp" download="onevoo-icon.webp" className="btn btn-ghost" style={{ fontSize: '11px', padding: '8px 16px', borderRadius: '99px', display: 'inline-block' }}>
                DOWNLOAD WEBP ICON
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Media Contact */}
      <section className="satin-card" style={{ padding: '28px', borderRadius: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
        <div>
          <span className="tech-label-mono">MEDIA &amp; INTERVIEW REQUESTS</span>
          <h2 className="disp-title-h2" style={{ fontSize: '20px', margin: '8px 0 6px' }}>
            Journalist &amp; Editorial Desk
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', margin: 0 }}>
            Direct press inquiries, founder interviews, and creator economy data requests: <strong style={{ color: '#fff' }}>press@onevoo.in</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <a href="mailto:press@onevoo.in?subject=Media%20Inquiry%20-%20Onevoo" className="btn-magnetic" style={{ padding: '12px 20px', fontSize: '11px' }}>
            EMAIL PRESS DESK
          </a>
          <Link to="/about" className="btn btn-ghost" style={{ padding: '12px 20px', fontSize: '11px', borderRadius: '99px' }}>
            ABOUT ONEVOO
          </Link>
        </div>
      </section>
    </main>
  );
}
