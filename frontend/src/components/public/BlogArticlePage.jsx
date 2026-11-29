import React from 'react';
import { Link, useParams } from 'react-router-dom';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { getArticleBySlug, BLOG_ARTICLES } from '../../seo/data/articles.js';
import { buildArticleSchema } from '../../seo/schemas/articleSchema.js';
import { getCategoryBySlug } from '../../seo/data/categories.js';
import { handleImageError } from '../../utils/imageFallback.js';

export default function BlogArticlePage() {
  const { slug } = useParams();
  const article = getArticleBySlug(slug);

  if (!article) {
    return (
      <main className="sec wrap" style={{ paddingTop: '120px', paddingBottom: '80px', textAlign: 'center' }}>
        <SEOHead
          title="Article Not Found"
          description="The requested article could not be found."
          path={`/blog/${slug}`}
          noIndex={true}
        />
        <h1 className="disp-title-h2">Article Not Found</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
          Browse our latest creator and brand collaboration guides.
        </p>
        <Link to="/blog" className="btn btn-solid">Back to Journal</Link>
      </main>
    );
  }

  const articlePath = `/blog/${article.slug}`;
  const articleSchema = buildArticleSchema(article);
  const relatedCat = getCategoryBySlug(article.relatedCategory);
  const otherArticles = BLOG_ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 2);

  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px', maxWidth: '860px' }}>
      <SEOHead
        title={article.title}
        description={article.description}
        path={articlePath}
        ogImage={article.coverImage}
        ogType="article"
        schema={articleSchema}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: article.title, path: articlePath },
        ]}
      />

      <article>
        <header style={{ marginBottom: '28px' }}>
          <div className="mono" style={{ fontSize: '11px', color: 'var(--accent-gold)', marginBottom: '10px' }}>
            {article.category} • {article.readTime} • {article.author}
          </div>
          <h1 className="disp-title-h2" style={{ margin: '0 0 14px' }}>
            {article.title}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '16px', lineHeight: 1.65 }}>
            {article.description}
          </p>
        </header>

        {article.coverImage && (
          <img
            src={article.coverImage}
            alt={article.title}
            width="860"
            height="484"
            onError={(e) => handleImageError(e)}
            style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: '18px', marginBottom: '32px' }}
          />
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {article.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 style={{ fontSize: '22px', margin: '0 0 10px', color: 'var(--paper-soft)' }}>{sec.heading}</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.75, margin: 0 }}>{sec.body}</p>
            </section>
          ))}
        </div>

        {/* Contextual CTA & Internal Links */}
        <aside className="satin-card" style={{ padding: '24px', borderRadius: '18px', marginTop: '40px' }}>
          <h2 style={{ fontSize: '18px', margin: '0 0 8px' }}>Put This Into Practice on Onevoo</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '16px' }}>
            Explore public short-form videos, build your creator portfolio, or connect with brands.
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Link to="/for-creators" className="btn-magnetic" style={{ padding: '10px 18px', fontSize: '11px' }}>
              JOIN AS CREATOR
            </Link>
            <Link to="/discover" className="btn btn-ghost" style={{ borderRadius: '99px', padding: '10px 18px', fontSize: '11px' }}>
              DISCOVER VIDEOS
            </Link>
            {relatedCat && (
              <Link to={`/category/${relatedCat.slug}`} className="btn btn-ghost" style={{ borderRadius: '99px', padding: '10px 18px', fontSize: '11px' }}>
                {relatedCat.name}
              </Link>
            )}
          </div>
        </aside>
      </article>

      {otherArticles.length > 0 && (
        <section aria-label="More articles" style={{ marginTop: '48px' }}>
          <h2 className="disp-title-h2" style={{ fontSize: '22px', marginBottom: '16px' }}>
            MORE FROM THE JOURNAL
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
            {otherArticles.map((other) => (
              <Link
                key={other.slug}
                to={`/blog/${other.slug}`}
                className="satin-card"
                style={{ padding: '18px', borderRadius: '16px', textDecoration: 'none', color: 'var(--paper-soft)' }}
              >
                <div className="mono" style={{ fontSize: '11px', color: 'var(--accent-gold)', marginBottom: '6px' }}>
                  {other.category}
                </div>
                <div style={{ fontWeight: 700, fontSize: '16px' }}>{other.title}</div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
