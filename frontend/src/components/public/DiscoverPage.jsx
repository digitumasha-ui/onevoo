import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { PAGE_METADATA } from '../../seo/data/pageMetadata.js';
import { VIDEO_CATEGORIES, getCategoryBySlug } from '../../seo/data/categories.js';
import { fetchPublicVideosCatalog } from '../../seo/data/publicCatalog.js';
import { handleImageError } from '../../utils/imageFallback.js';

export default function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPublicVideosCatalog().then((items) => {
      if (active) {
        setVideos(items);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const hasSearchQuery = Boolean(searchParams.get('q')?.trim());

  const filteredVideos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return videos.filter((v) => {
      const catMatch = selectedCategory === 'all' || v.categorySlug === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.creatorName.toLowerCase().includes(q) ||
        v.creatorHandle.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q) ||
        v.categorySlug.toLowerCase().includes(q)
      );
    });
  }, [videos, query, selectedCategory]);

  const handleSearchChange = (val) => {
    setQuery(val);
    if (val.trim()) {
      setSearchParams({ q: val.trim() }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px' }}>
      <SEOHead
        title={PAGE_METADATA.discover.title}
        description={PAGE_METADATA.discover.description}
        path={PAGE_METADATA.discover.path}
        noIndex={hasSearchQuery}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Discover', path: '/discover' },
        ]}
      />

      <header style={{ marginBottom: '32px' }}>
        <span className="tech-label-mono">SHORT-FORM VIDEO DISCOVERY</span>
        <h1 className="disp-title-h1" style={{ margin: '10px 0 12px' }}>
          DISCOVER <em>SHORT VIDEOS</em> &amp; CREATORS
        </h1>
        <p style={{ maxWidth: '640px', color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.6 }}>
          Explore curated short-form videos across fashion, beauty, technology, food, travel, music, and lifestyle from verified creators across India.
        </p>
      </header>

      {/* Search & Category Controls */}
      <section aria-label="Filter videos" style={{ marginBottom: '32px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="search"
            value={query}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by creator, title, city, or topic..."
            aria-label="Search short videos and creators"
            style={{
              flex: '1 1 280px',
              maxWidth: '460px',
              padding: '12px 16px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid var(--satin-border)',
              color: 'var(--paper-soft)',
              fontSize: '14px',
            }}
          />
          <Link to="/creators" className="btn btn-ghost" style={{ borderRadius: '99px', padding: '10px 20px', fontSize: '12px' }}>
            BROWSE CREATORS →
          </Link>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`studio-tab-btn ${selectedCategory === 'all' ? 'active' : ''}`}
          >
            All Categories ({videos.length})
          </button>
          {VIDEO_CATEGORIES.map((cat) => {
            const count = videos.filter((v) => v.categorySlug === cat.slug).length;
            if (count === 0) return null;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`studio-tab-btn ${selectedCategory === cat.slug ? 'active' : ''}`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {/* Crawlable Category Links */}
      <nav aria-label="Video categories" style={{ marginBottom: '28px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', alignSelf: 'center' }}>
          EXPLORE PAGES:
        </span>
        {VIDEO_CATEGORIES.map((cat) => (
          <Link
            key={cat.slug}
            to={`/category/${cat.slug}`}
            className="mono"
            style={{
              fontSize: '11px',
              color: 'var(--accent-gold)',
              textDecoration: 'none',
              padding: '4px 10px',
              borderRadius: '99px',
              border: '1px solid rgba(223, 182, 64, 0.25)',
            }}
          >
            {cat.name}
          </Link>
        ))}
      </nav>

      {/* Video Grid */}
      {loading ? (
        <div className="mono" style={{ color: 'var(--text-muted)', padding: '40px 0' }}>
          Loading curated short videos...
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="satin-card" style={{ padding: '32px', textAlign: 'center' }}>
          <h2 style={{ marginBottom: '8px' }}>No matching videos found</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
            Try clearing your search filter or browsing another category.
          </p>
          <button
            type="button"
            onClick={() => {
              handleSearchChange('');
              setSelectedCategory('all');
            }}
            className="btn btn-solid"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '22px',
          }}
        >
          {filteredVideos.map((video) => {
            const cat = getCategoryBySlug(video.categorySlug);
            return (
              <article
                key={video.id}
                className="satin-card"
                style={{
                  borderRadius: '18px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  padding: 0,
                }}
              >
                <Link
                  to={`/watch/${video.slug}`}
                  style={{ display: 'block', position: 'relative', aspectRatio: '9 / 14', overflow: 'hidden', textDecoration: 'none' }}
                >
                  <img
                    src={video.thumbnailUrl}
                    alt={`${video.title} — short video by ${video.creatorName}`}
                    loading="lazy"
                    width="360"
                    height="560"
                    onError={(e) => handleImageError(e)}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(to bottom, transparent 45%, rgba(6, 6, 12, 0.92) 100%)',
                    }}
                  />
                  {cat && (
                    <span
                      className="mono"
                      style={{
                        position: 'absolute',
                        top: '12px',
                        left: '12px',
                        fontSize: '10px',
                        padding: '4px 10px',
                        borderRadius: '99px',
                        background: 'rgba(10, 10, 18, 0.85)',
                        color: 'var(--accent-gold)',
                        border: '1px solid rgba(255, 255, 255, 0.14)',
                      }}
                    >
                      {cat.name}
                    </span>
                  )}
                  <div style={{ position: 'absolute', bottom: '14px', left: '14px', right: '14px' }}>
                    <h2 style={{ fontSize: '17px', margin: '0 0 6px', color: '#fff', lineHeight: 1.25 }}>
                      {video.title}
                    </h2>
                    <p className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>
                      {video.city} {video.views ? `• ${video.views} views` : ''}
                    </p>
                  </div>
                </Link>

                <div style={{ padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                  <Link
                    to={`/creators/${video.creatorHandle}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      textDecoration: 'none',
                      color: 'var(--paper-soft)',
                      fontSize: '13px',
                      fontWeight: 600,
                    }}
                  >
                    {video.creatorAvatar && (
                      <img
                        src={video.creatorAvatar}
                        alt={video.creatorName}
                        width="26"
                        height="26"
                        loading="lazy"
                        style={{ width: '26px', height: '26px', borderRadius: '50%', objectFit: 'cover' }}
                      />
                    )}
                    <span>{video.creatorName}</span>
                  </Link>
                  <Link
                    to={`/watch/${video.slug}`}
                    className="mono"
                    style={{ fontSize: '11px', color: 'var(--accent-purple)', textDecoration: 'none', fontWeight: 700 }}
                  >
                    WATCH →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
