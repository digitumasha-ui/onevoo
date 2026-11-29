import React from 'react';
import { Link } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { PAGE_METADATA } from '../../seo/data/pageMetadata.js';
import { BLOG_ARTICLES } from '../../seo/data/articles.js';
import { handleImageError } from '../../utils/imageFallback.js';

export default function BlogIndexPage() {
  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px' }}>
      <SEOHead
        title={PAGE_METADATA.blog.title}
        description={PAGE_METADATA.blog.description}
        path={PAGE_METADATA.blog.path}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
        ]}
      />

      <header style={{ marginBottom: '36px' }}>
        <span className="tech-label-mono">CREATOR &amp; BRAND JOURNAL</span>
        <h1 className="disp-title-h1" style={{ margin: '10px 0 12px' }}>
          SHORT-VIDEO &amp; <em>CREATOR GUIDES</em>
        </h1>
        <p style={{ maxWidth: '640px', color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.6 }}>
          Practical, researched guides on short-form video production, safe-zone framing, creator portfolios, and brand collaborations in India.
        </p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
        {BLOG_ARTICLES.map((article) => (
          <article key={article.slug} className="satin-card" style={{ padding: 0, borderRadius: '18px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <Link to={`/blog/${article.slug}`} style={{ display: 'block', textDecoration: 'none' }}>
              <img
                src={article.coverImage}
                alt={article.title}
                loading="lazy"
                width="480"
                height="270"
                onError={(e) => handleImageError(e)}
                style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }}
              />
            </Link>
            <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div className="mono" style={{ fontSize: '11px', color: 'var(--accent-gold)', marginBottom: '8px' }}>
                {article.category} • {article.readTime}
              </div>
              <h2 style={{ fontSize: '19px', margin: '0 0 10px', lineHeight: 1.3 }}>
                <Link to={`/blog/${article.slug}`} style={{ color: 'var(--paper-soft)', textDecoration: 'none' }}>
                  {article.title}
                </Link>
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.55, margin: '0 0 16px', flex: 1 }}>
                {article.description}
              </p>
              <Link to={`/blog/${article.slug}`} className="mono" style={{ fontSize: '11px', color: 'var(--accent-purple)', textDecoration: 'none', fontWeight: 700 }}>
                READ ARTICLE →
              </Link>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
