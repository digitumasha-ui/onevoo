import React from 'react';
import { Link } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { PAGE_METADATA } from '../../seo/data/pageMetadata.js';

export default function ContentManagementPage() {
  const modules = [
    {
      title: 'Dynamic Production Builder',
      desc: 'Estimate shoot budgets, crew roles, camera packages, and deliverable scopes before committing to a campaign timeline.',
    },
    {
      title: 'Shoot-Day Digital Call Sheets',
      desc: 'Centralize shoot locations, call times, crew contacts, and emergency standby crew options in a single shareable brief.',
    },
    {
      title: 'Escrow Content Vault & Safe-Zone QA',
      desc: 'Submit 9:16 vertical cuts for admin and brand review, verify safe-zone compliance, and track milestone escrow states.',
    },
  ];

  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px' }}>
      <SEOHead
        title={PAGE_METADATA.contentManagement.title}
        description={PAGE_METADATA.contentManagement.description}
        path={PAGE_METADATA.contentManagement.path}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Creative OS', path: '/content-management' },
        ]}
      />

      <header style={{ marginBottom: '40px' }}>
        <span className="tech-label-mono">VIDEO CONTENT &amp; PRODUCTION OS</span>
        <h1 className="disp-title-h1" style={{ margin: '10px 0 14px' }}>
          ONEVOO <em>CREATIVE OS</em> FOR VIDEO PRODUCTION
        </h1>
        <p style={{ maxWidth: '680px', color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.65, marginBottom: '24px' }}>
          Manage short-video production from initial budget scoping to shoot-day coordination and milestone-protected delivery.
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/studio" className="btn-magnetic" style={{ padding: '14px 24px', fontSize: '12px' }}>
            OPEN CREATIVE OS STUDIO
          </Link>
          <Link to="/for-creators" className="btn btn-ghost" style={{ borderRadius: '99px', padding: '14px 24px', fontSize: '12px' }}>
            CREATOR WORKFLOW
          </Link>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
        {modules.map((mod) => (
          <article key={mod.title} className="satin-card" style={{ padding: '24px', borderRadius: '18px' }}>
            <h2 style={{ fontSize: '20px', margin: '0 0 10px', color: 'var(--accent-gold)' }}>{mod.title}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6, margin: 0 }}>{mod.desc}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
