import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { PAGE_METADATA } from '../../seo/data/pageMetadata.js';
import { fetchPublicCreatorsCatalog } from '../../seo/data/publicCatalog.js';
import { handleImageError } from '../../utils/imageFallback.js';

export default function CreatorsDirectoryPage() {
  const [creators, setCreators] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPublicCreatorsCatalog().then((items) => {
      if (active) {
        setCreators(items);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return creators;
    return creators.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.bio.toLowerCase().includes(q)
    );
  }, [creators, query]);

  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px' }}>
      <SEOHead
        title={PAGE_METADATA.creators.title}
        description={PAGE_METADATA.creators.description}
        path={PAGE_METADATA.creators.path}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Creators', path: '/creators' },
        ]}
      />

      <header style={{ marginBottom: '28px' }}>
        <span className="tech-label-mono">PUBLIC CREATOR DIRECTORY</span>
        <h1 className="disp-title-h1" style={{ margin: '10px 0 12px' }}>
          MEET <em>INDIAN CREATORS</em> ON ONEVOO
        </h1>
        <p style={{ maxWidth: '640px', color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.6 }}>
          Explore verified short-video creators across India, view their public video portfolios, and connect for brand collaborations.
        </p>
      </header>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '28px', alignItems: 'center' }}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter creators by name, city, or niche..."
          aria-label="Filter creators"
          style={{
            flex: '1 1 280px',
            maxWidth: '420px',
            padding: '12px 16px',
            borderRadius: '12px',
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid var(--satin-border)',
            color: 'var(--paper-soft)',
            fontSize: '14px',
          }}
        />
        <Link to="/for-creators" className="btn-magnetic" style={{ padding: '12px 20px', fontSize: '11px' }}>
          CREATE YOUR PROFILE
        </Link>
      </div>

      {loading ? (
        <div className="mono" style={{ color: 'var(--text-muted)' }}>Loading creator directory...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
          {filtered.map((creator) => (
            <article key={creator.handle} className="satin-card" style={{ padding: '20px', borderRadius: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
                {creator.avatarUrl && (
                  <img
                    src={creator.avatarUrl}
                    alt={`${creator.name} (@${creator.handle})`}
                    loading="lazy"
                    width="56"
                    height="56"
                    onError={(e) => handleImageError(e)}
                    style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                )}
                <div>
                  <h2 style={{ fontSize: '18px', margin: '0 0 2px' }}>{creator.name}</h2>
                  <div className="mono" style={{ fontSize: '11px', color: 'var(--accent-gold)' }}>
                    @{creator.handle}
                  </div>
                </div>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: 1.5, marginBottom: '14px' }}>
                {creator.bio}
              </p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {creator.city}
                </span>
                <Link
                  to={`/creators/${creator.handle}`}
                  className="mono"
                  style={{ fontSize: '11px', color: 'var(--accent-purple)', textDecoration: 'none', fontWeight: 700 }}
                >
                  VIEW PORTFOLIO →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
