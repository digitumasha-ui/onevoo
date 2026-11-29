import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { PAGE_METADATA } from '../../seo/data/pageMetadata.js';
import { buildFaqSchema } from '../../seo/schemas/index.js';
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

  const CREATOR_FAQS = [
    {
      question: 'How much does it cost to join Onevoo as a creator?',
      answer: 'Joining Onevoo and launching your public media kit and rate card is 100% free with zero platform commission on standard collaborations.',
    },
    {
      question: 'How does Onevoo Milestone Escrow protect my payments?',
      answer: 'Before production begins, brand partners lock campaign funds into escrow. When agreed milestones (treatment, rough cut, final approved reel) are met, funds release immediately without payment delays.',
    },
    {
      question: 'Can I link my existing Instagram, YouTube and TikTok handles?',
      answer: 'Yes! Onevoo seamlessly showcases your cross-platform audience metrics, verified handles, and top 9:16 reels in one shareable media kit.',
    },
    {
      question: 'What is 9:16 Safe-Zone Moderation?',
      answer: 'Our automated compliance check ensures captions, action titles, and sponsor logos stay inside the 9:16 safe zone so native mobile UI overlays never cut off your content.',
    },
  ];

  const faqSchema = buildFaqSchema(CREATOR_FAQS);
  const [openFaq, setOpenFaq] = useState(null);

  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px' }}>
      <SEOHead
        title={PAGE_METADATA.forCreators.title}
        description={PAGE_METADATA.forCreators.description}
        path={PAGE_METADATA.forCreators.path}
        schema={faqSchema}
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

      {/* Frequently Asked Questions */}
      <section aria-label="Creator Frequently Asked Questions" style={{ marginBottom: '44px' }}>
        <div style={{ marginBottom: '24px' }}>
          <span className="tech-label-mono">FREQUENTLY ASKED QUESTIONS</span>
          <h2 className="disp-title-h2" style={{ fontSize: '26px', margin: '8px 0 0' }}>
            EVERYTHING YOU NEED TO KNOW ABOUT <em>ONEVOO</em>
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {CREATOR_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={faq.question}
                className="satin-card"
                style={{
                  borderRadius: '16px',
                  padding: '20px 24px',
                  cursor: 'pointer',
                  border: isOpen ? '1px solid var(--accent-gold)' : '1px solid rgba(255, 255, 255, 0.08)',
                  transition: 'all 0.2s ease',
                }}
                onClick={() => setOpenFaq(isOpen ? null : idx)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0, color: isOpen ? 'var(--accent-gold)' : '#fff' }}>
                    {faq.question}
                  </h3>
                  <span style={{ fontSize: '18px', color: 'var(--text-muted)', marginLeft: '12px' }}>
                    {isOpen ? '−' : '+'}
                  </span>
                </div>
                {isOpen && (
                  <p style={{ margin: '14px 0 0', color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.65 }}>
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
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
