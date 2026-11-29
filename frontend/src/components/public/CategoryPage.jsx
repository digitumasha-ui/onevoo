import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { VIDEO_CATEGORIES, getCategoryBySlug } from '../../seo/data/categories.js';
import { fetchPublicVideosCatalog } from '../../seo/data/publicCatalog.js';
import { handleImageError } from '../../utils/imageFallback.js';

export default function CategoryPage() {
  const { slug } = useParams();
  const category = getCategoryBySlug(slug);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPublicVideosCatalog().then((items) => {
      if (active) {
        setVideos(items.filter((v) => v.categorySlug === slug));
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [slug]);

  if (!category) {
    return (
      <main className="sec wrap" style={{ paddingTop: '120px', paddingBottom: '80px', textAlign: 'center' }}>
        <SEOHead
          title="Category Not Found"
          description="The requested video category does not exist on Onevoo."
          path={`/category/${slug}`}
          noIndex={true}
        />
        <h1 className="disp-title-h2">Category Not Found</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
          Explore active short-video categories on Onevoo Discover.
        </p>
        <Link to="/discover" className="btn btn-solid">
          Go to Discover
        </Link>
      </main>
    );
  }

  const pagePath = `/category/${category.slug}`;
  const isEmpty = !loading && videos.length === 0;

  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px' }}>
      <SEOHead
        title={category.title}
        description={category.description}
        path={pagePath}
        noIndex={isEmpty}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Discover', path: '/discover' },
          { name: category.name, path: pagePath },
        ]}
      />

      <header style={{ marginBottom: '32px' }}>
        <span className="tech-label-mono">VIDEO CATEGORY</span>
        <h1 className="disp-title-h1" style={{ margin: '10px 0 12px' }}>
          {category.name}
        </h1>
        <p style={{ maxWidth: '640px', color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.6 }}>
          {category.description}
        </p>
      </header>

      {loading ? (
        <div className="mono" style={{ color: 'var(--text-muted)' }}>Loading {category.name} videos...</div>
      ) : videos.length === 0 ? (
        <div className="satin-card" style={{ padding: '28px' }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
            No public videos are currently published in this category.
          </p>
          <Link to="/discover" className="btn btn-solid">Browse All Videos</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '20px' }}>
          {videos.map((video) => (
            <article key={video.id} className="satin-card" style={{ padding: 0, borderRadius: '18px', overflow: 'hidden' }}>
              <Link to={`/watch/${video.slug}`} style={{ display: 'block', textDecoration: 'none', color: 'var(--paper-soft)' }}>
                <img
                  src={video.thumbnailUrl}
                  alt={`${video.title} — ${category.name}`}
                  loading="lazy"
                  width="320"
                  height="420"
                  onError={(e) => handleImageError(e)}
                  style={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', display: 'block' }}
                />
                <div style={{ padding: '14px 16px' }}>
                  <h2 style={{ fontSize: '17px', margin: '0 0 6px' }}>{video.title}</h2>
                  <p className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>
                    {video.creatorName} • {video.city}
                  </p>
                </div>
              </Link>
            </article>
          ))}
        </div>
      )}

      {/* Related Categories */}
      <section aria-label="Other categories" style={{ marginTop: '48px' }}>
        <h2 className="disp-title-h2" style={{ fontSize: '22px', marginBottom: '14px' }}>
          OTHER CATEGORIES
        </h2>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {VIDEO_CATEGORIES.filter((c) => c.slug !== category.slug).map((c) => (
            <Link
              key={c.slug}
              to={`/category/${c.slug}`}
              className="btn btn-ghost"
              style={{ borderRadius: '99px', padding: '8px 16px', fontSize: '12px' }}
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
