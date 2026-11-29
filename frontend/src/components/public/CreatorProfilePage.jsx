import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { buildProfileSchema } from '../../seo/schemas/profileSchema.js';
import { getCategoryBySlug } from '../../seo/data/categories.js';
import { fetchPublicCreatorsCatalog } from '../../seo/data/publicCatalog.js';
import { getCreatorSlug } from '../../seo/utils/metadataHelpers.js';
import { handleImageError } from '../../utils/imageFallback.js';

export default function CreatorProfilePage() {
  const { handle } = useParams();
  const normalizedHandle = getCreatorSlug(handle);
  const [creator, setCreator] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublicCreatorsCatalog().then((items) => {
      if (active) {
        const match = items.find((c) => c.handle === normalizedHandle) || null;
        setCreator(match);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [normalizedHandle]);

  if (loading) {
    return (
      <main className="sec wrap" style={{ paddingTop: '120px', paddingBottom: '80px' }}>
        <div className="mono" style={{ color: 'var(--text-muted)' }}>Loading creator profile...</div>
      </main>
    );
  }

  if (!creator) {
    return (
      <main className="sec wrap" style={{ paddingTop: '120px', paddingBottom: '80px', textAlign: 'center' }}>
        <SEOHead
          title="Creator Profile Not Found"
          description="This creator profile is unavailable or private."
          path={`/creators/${normalizedHandle}`}
          noIndex={true}
        />
        <h1 className="disp-title-h2">Creator Profile Not Found</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
          The profile you requested is either private or does not exist.
        </p>
        <Link to="/creators" className="btn btn-solid">
          Browse Creator Directory
        </Link>
      </main>
    );
  }

  const profilePath = `/creators/${creator.handle}`;
  const profileSchema = buildProfileSchema(creator);

  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px' }}>
      <SEOHead
        title={`${creator.name} (@${creator.handle}) — Creator Portfolio`}
        description={creator.bio}
        path={profilePath}
        ogImage={creator.avatarUrl}
        ogType="profile"
        schema={profileSchema}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Creators', path: '/creators' },
          { name: creator.name, path: profilePath },
        ]}
      />

      {/* Creator Header Card */}
      <section className="satin-card" style={{ padding: '28px', borderRadius: '20px', marginBottom: '36px' }}>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
          {creator.avatarUrl && (
            <img
              src={creator.avatarUrl}
              alt={`${creator.name} profile photo`}
              width="88"
              height="88"
              onError={(e) => handleImageError(e)}
              style={{ width: '88px', height: '88px', borderRadius: '50%', objectFit: 'cover' }}
            />
          )}
          <div style={{ flex: 1, minWidth: '240px' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '6px' }}>
              <span className="mono" style={{ fontSize: '11px', color: 'var(--accent-gold)' }}>
                {creator.badge || 'Verified Creator'}
              </span>
              <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                • {creator.city}
              </span>
            </div>
            <h1 className="disp-title-h2" style={{ margin: '0 0 6px' }}>
              {creator.name}
            </h1>
            <p className="mono" style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 12px' }}>
              @{creator.handle}
            </p>
            <p style={{ color: 'var(--paper-soft)', fontSize: '15px', lineHeight: 1.6, maxWidth: '640px', margin: 0 }}>
              {creator.bio}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Link to="/brands" className="btn-magnetic" style={{ padding: '12px 20px', fontSize: '11px' }}>
              COLLABORATE WITH {creator.name.split(' ')[0].toUpperCase()}
            </Link>
          </div>
        </div>

        {creator.categories?.length > 0 && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '18px' }}>
            {creator.categories.map((catSlug) => {
              const cat = getCategoryBySlug(catSlug);
              if (!cat) return null;
              return (
                <Link
                  key={catSlug}
                  to={`/category/${cat.slug}`}
                  className="mono"
                  style={{
                    fontSize: '11px',
                    padding: '4px 12px',
                    borderRadius: '99px',
                    border: '1px solid var(--satin-border)',
                    color: 'var(--paper-soft)',
                    textDecoration: 'none',
                  }}
                >
                  {cat.name}
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Public Videos */}
      <section aria-label="Creator public videos">
        <h2 className="disp-title-h2" style={{ fontSize: '26px', marginBottom: '20px' }}>
          PUBLIC <em>VIDEOS</em> ({creator.videos?.length || 0})
        </h2>

        {!creator.videos || creator.videos.length === 0 ? (
          <div className="satin-card" style={{ padding: '24px' }}>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              No public videos published yet.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '20px' }}>
            {creator.videos.map((video) => (
              <article key={video.id} className="satin-card" style={{ padding: 0, borderRadius: '18px', overflow: 'hidden' }}>
                <Link to={`/watch/${video.slug}`} style={{ display: 'block', textDecoration: 'none', color: 'var(--paper-soft)' }}>
                  <img
                    src={video.thumbnailUrl}
                    alt={video.title}
                    loading="lazy"
                    width="320"
                    height="420"
                    onError={(e) => handleImageError(e)}
                    style={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', display: 'block' }}
                  />
                  <div style={{ padding: '14px 16px' }}>
                    <h3 style={{ fontSize: '16px', margin: '0 0 6px' }}>{video.title}</h3>
                    <p className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>
                      {video.brand ? `${video.brand} • ` : ''}{video.city}
                    </p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
