import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { buildVideoSchema } from '../../seo/schemas/videoSchema.js';
import { getCategoryBySlug } from '../../seo/data/categories.js';
import { fetchPublicVideosCatalog, normalizePublicVideo } from '../../seo/data/publicCatalog.js';
import { buildCanonicalUrl } from '../../seo/utils/canonicalUrl.js';
import { trackEvent } from '../../utils/analytics.js';
import { handleImageError } from '../../utils/imageFallback.js';

export default function WatchPage() {
  const { slug } = useParams();
  const [video, setVideo] = useState(null);
  const [relatedVideos, setRelatedVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isLiked, setIsLiked] = useState(false);

  useEffect(() => {
    if (!video) return;
    try {
      const saved = JSON.parse(localStorage.getItem('onevoo_saved_videos') || '[]');
      const liked = JSON.parse(localStorage.getItem('onevoo_liked_videos') || '[]');
      setIsSaved(saved.includes(video.slug || String(video.id)));
      setIsLiked(liked.includes(video.slug || String(video.id)));
    } catch {
      // ignore
    }
  }, [video]);

  const toggleSave = () => {
    if (!video) return;
    const key = video.slug || String(video.id);
    try {
      const saved = JSON.parse(localStorage.getItem('onevoo_saved_videos') || '[]');
      let updated;
      if (saved.includes(key)) {
        updated = saved.filter((s) => s !== key);
        setIsSaved(false);
      } else {
        updated = [...saved, key];
        setIsSaved(true);
        trackEvent('video_save', { video_slug: video.slug });
      }
      localStorage.setItem('onevoo_saved_videos', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const toggleLike = () => {
    if (!video) return;
    const key = video.slug || String(video.id);
    try {
      const liked = JSON.parse(localStorage.getItem('onevoo_liked_videos') || '[]');
      let updated;
      if (liked.includes(key)) {
        updated = liked.filter((s) => s !== key);
        setIsLiked(false);
      } else {
        updated = [...liked, key];
        setIsLiked(true);
        trackEvent('video_like', { video_slug: video.slug });
      }
      localStorage.setItem('onevoo_liked_videos', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);

    async function load() {
      let found = null;
      try {
        const res = await fetch(`/api/public/videos/${encodeURIComponent(slug)}`);
        if (res.ok) {
          const data = await res.json();
          if (data?.video) {
            found = normalizePublicVideo({ ...data.video, isLiveApproved: true });
          }
        }
      } catch {
        // Fallback to catalog lookup below
      }

      const catalog = await fetchPublicVideosCatalog();
      if (!found) {
        found = catalog.find((v) => v.slug === slug || v.id === slug) || null;
      }

      if (active) {
        setVideo(found);
        if (found) {
          setRelatedVideos(
            catalog
              .filter((item) => item.slug !== found.slug)
              .sort((a, b) => (a.categorySlug === found.categorySlug ? -1 : b.categorySlug === found.categorySlug ? 1 : 0))
              .slice(0, 4)
          );
        }
        setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="sec wrap" style={{ paddingTop: '120px', paddingBottom: '80px' }}>
        <div className="mono" style={{ color: 'var(--text-muted)' }}>Loading video...</div>
      </main>
    );
  }

  if (!video) {
    return (
      <main className="sec wrap" style={{ paddingTop: '120px', paddingBottom: '80px', textAlign: 'center' }}>
        <SEOHead
          title="Video Not Available"
          description="This video is unavailable, private, or has been removed."
          path={`/watch/${slug}`}
          noIndex={true}
        />
        <h1 className="disp-title-h2">Video Unavailable</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
          This short video may be private, pending review, or no longer available.
        </p>
        <Link to="/discover" className="btn btn-solid">
          Explore Public Videos
        </Link>
      </main>
    );
  }

  const category = getCategoryBySlug(video.categorySlug);
  const watchPath = `/watch/${video.slug}`;
  const canonicalUrl = buildCanonicalUrl(watchPath);
  const videoSchema = buildVideoSchema(video);
  const shareText = encodeURIComponent(`${video.title} by ${video.creatorName} on Onevoo`);
  const shareUrl = encodeURIComponent(canonicalUrl);

  const handleCopy = () => {
    navigator.clipboard?.writeText(canonicalUrl).then(() => {
      setCopied(true);
      trackEvent('video_share', { method: 'copy_link', video_slug: video.slug });
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px' }}>
      <SEOHead
        title={`${video.title} — ${video.creatorName}`}
        description={video.description}
        path={watchPath}
        ogImage={video.thumbnailUrl}
        ogType="video.other"
        schema={videoSchema}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Discover', path: '/discover' },
          ...(category ? [{ name: category.name, path: `/category/${category.slug}` }] : []),
          { name: video.title, path: watchPath },
        ]}
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '32px',
          alignItems: 'start',
        }}
      >
        {/* Prominent Video Player / Visual */}
        <div
          className="satin-card"
          style={{
            padding: 0,
            borderRadius: '20px',
            overflow: 'hidden',
            maxWidth: '420px',
            width: '100%',
            margin: '0 auto',
            aspectRatio: '9 / 16',
            background: '#08080e',
          }}
        >
          {video.contentUrl ? (
            <video
              src={video.contentUrl}
              poster={video.thumbnailUrl}
              controls
              playsInline
              preload="metadata"
              onPlay={() => trackEvent('video_play', { video_slug: video.slug, category: video.categorySlug })}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <img
              src={video.thumbnailUrl}
              alt={`${video.title} by ${video.creatorName}`}
              width="420"
              height="746"
              onError={(e) => handleImageError(e)}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          )}
        </div>

        {/* Video Metadata & Creator Attribution */}
        <article className="satin-card" style={{ padding: '28px', borderRadius: '20px' }}>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
            {category && (
              <Link
                to={`/category/${category.slug}`}
                className="mono"
                style={{
                  fontSize: '11px',
                  padding: '4px 12px',
                  borderRadius: '99px',
                  background: 'rgba(112, 37, 225, 0.2)',
                  color: 'var(--paper-soft)',
                  textDecoration: 'none',
                  border: '1px solid rgba(112, 37, 225, 0.45)',
                }}
              >
                {category.name}
              </Link>
            )}
            <span className="mono" style={{ fontSize: '11px', color: 'var(--accent-gold)', alignSelf: 'center' }}>
              {video.city}
            </span>
          </div>

          <h1 className="disp-title-h2" style={{ margin: '0 0 14px' }}>
            {video.title}
          </h1>

          <p style={{ color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.65, marginBottom: '20px' }}>
            {video.description}
          </p>

          {/* Creator Attribution */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '14px',
              borderRadius: '14px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--satin-border)',
              marginBottom: '22px',
              flexWrap: 'wrap',
            }}
          >
            <Link
              to={`/creators/${video.creatorHandle}`}
              style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none', color: 'var(--paper-soft)' }}
            >
              {video.creatorAvatar && (
                <img
                  src={video.creatorAvatar}
                  alt={video.creatorName}
                  width="44"
                  height="44"
                  style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover' }}
                />
              )}
              <div>
                <div style={{ fontWeight: 700, fontSize: '15px' }}>{video.creatorName}</div>
                <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  @{video.creatorHandle}
                </div>
              </div>
            </Link>
            <Link to={`/creators/${video.creatorHandle}`} className="btn btn-ghost" style={{ borderRadius: '99px', padding: '8px 16px', fontSize: '11px' }}>
              VIEW PROFILE
            </Link>
          </div>

          {/* Interactive Actions: Like, Save to My Space */}
          <div
            style={{
              display: 'flex',
              gap: '12px',
              marginBottom: '24px',
              padding: '12px 16px',
              background: 'var(--graphite)',
              borderRadius: 'var(--radius-md)',
              alignItems: 'center',
            }}
          >
            <button
              type="button"
              onClick={toggleLike}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: isLiked ? 'rgba(240, 108, 117, 0.15)' : 'transparent',
                border: isLiked ? '1px solid var(--c-red)' : '1px solid var(--line)',
                color: isLiked ? 'var(--c-red)' : 'var(--paper)',
                padding: '8px 16px',
                borderRadius: '999px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
              aria-label={isLiked ? 'Unlike video' : 'Like video'}
            >
              <span>{isLiked ? '❤️' : '🤍'}</span>
              <span>{isLiked ? 'Liked' : 'Like'}</span>
            </button>

            <button
              type="button"
              onClick={toggleSave}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: isSaved ? 'rgba(167, 243, 107, 0.15)' : 'transparent',
                border: isSaved ? '1px solid var(--accent)' : '1px solid var(--line)',
                color: isSaved ? 'var(--accent)' : 'var(--paper)',
                padding: '8px 16px',
                borderRadius: '999px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
              aria-label={isSaved ? 'Remove from My Space' : 'Save to My Space'}
            >
              <span>🔖</span>
              <span>{isSaved ? 'Saved in My Space' : 'Save to My Space'}</span>
            </button>

            <Link
              to="/my-space"
              style={{
                marginLeft: 'auto',
                fontSize: '12px',
                color: 'var(--mute)',
                textDecoration: 'none',
              }}
            >
              View My Space →
            </Link>
          </div>

          {/* Social Share Actions */}
          <div style={{ marginBottom: '24px' }}>
            <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '10px' }}>
              SHARE THIS VIDEO
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <a
                href={`https://wa.me/?text=${shareText}%20${shareUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('video_share', { method: 'whatsapp', video_slug: video.slug })}
                className="btn btn-ghost"
                style={{ borderRadius: '99px', padding: '8px 14px', fontSize: '12px' }}
              >
                WhatsApp
              </a>
              <a
                href={`https://x.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('video_share', { method: 'x', video_slug: video.slug })}
                className="btn btn-ghost"
                style={{ borderRadius: '99px', padding: '8px 14px', fontSize: '12px' }}
              >
                X / Twitter
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('video_share', { method: 'linkedin', video_slug: video.slug })}
                className="btn btn-ghost"
                style={{ borderRadius: '99px', padding: '8px 14px', fontSize: '12px' }}
              >
                LinkedIn
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="btn btn-solid"
                style={{ borderRadius: '99px', padding: '8px 14px', fontSize: '12px' }}
              >
                {copied ? 'Link Copied' : 'Copy Link'}
              </button>
            </div>
          </div>

          {/* Conversion CTA */}
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/for-creators" className="btn-magnetic" style={{ padding: '12px 20px', fontSize: '11px' }}>
              JOIN AS A CREATOR
            </Link>
            <Link to="/brands" className="btn btn-ghost" style={{ borderRadius: '99px', padding: '12px 20px', fontSize: '11px' }}>
              COLLABORATE WITH CREATORS
            </Link>
          </div>
        </article>
      </div>

      {/* Related Videos */}
      {relatedVideos.length > 0 && (
        <section aria-label="Related short videos" style={{ marginTop: '56px' }}>
          <h2 className="disp-title-h2" style={{ fontSize: '26px', marginBottom: '20px' }}>
            MORE <em>SHORT VIDEOS</em>
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '18px' }}>
            {relatedVideos.map((rel) => (
              <Link
                key={rel.id}
                to={`/watch/${rel.slug}`}
                className="satin-card"
                style={{ textDecoration: 'none', padding: 0, borderRadius: '16px', overflow: 'hidden', color: 'var(--paper-soft)' }}
              >
                <img
                  src={rel.thumbnailUrl}
                  alt={rel.title}
                  loading="lazy"
                  width="240"
                  height="320"
                  onError={(e) => handleImageError(e)}
                  style={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', display: 'block' }}
                />
                <div style={{ padding: '12px' }}>
                  <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '4px' }}>{rel.title}</div>
                  <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {rel.creatorName} • {rel.city}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
