import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import Hero from './Hero';
import BrandTrustCloud from './BrandTrustCloud';
import SEOHead from '../seo/components/SEOHead.jsx';
import { PAGE_METADATA } from '../seo/data/pageMetadata.js';
import { buildOrganizationSchema, buildWebsiteSchema } from '../seo/schemas/index.js';

// Lazy-load below-the-fold sections to minimize initial JS parse/TBT and speed up LCP
const CreatorStories = lazy(() => import('./CreatorStories'));
const BeforeAfter = lazy(() => import('./BeforeAfter'));
const CreatorPayoutsDashboard = lazy(() => import('./CreatorPayoutsDashboard'));
const Offerings = lazy(() => import('./Offerings'));
const ContractTerms = lazy(() => import('./ContractTerms'));
const CreativeOSPreview = lazy(() => import('./CreativeOSPreview'));
const ComingSoon = lazy(() => import('./ComingSoon'));

function LazySection({ minHeight = 420, children }) {
  const containerRef = useRef(null);
  const [shouldRender, setShouldRender] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (shouldRender) return;
    const node = containerRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin: '450px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldRender]);

  return (
    <div ref={containerRef} style={shouldRender ? undefined : { minHeight }}>
      {shouldRender ? (
        <Suspense fallback={<div style={{ minHeight }} aria-hidden="true" />}>
          {children}
        </Suspense>
      ) : null}
    </div>
  );
}

/* =========================================================
 * Home — Coherent 7-Section Human-Centered Experience:
 * 1. Hero: "Your People. Your Passions. Your Pace."
 * 2. Discover Your World: Categories & Interests
 * 3. Find Your People: Genuine Creator Showcase & Feed
 * 4. Make Space for Your Creativity: Creator Studio & 9:16 Upload
 * 5. Your Own Rhythm: Planning, Publishing & Content Tools
 * 6. Grow Through Connection: Brand Collaboration & Gigs
 * 7. Final Community Call: "There's Room for Your Story Here"
 * ========================================================= */

const Home = () => {
  return (
    <main id="main-content">
      <SEOHead
        title={PAGE_METADATA.home.title}
        description={PAGE_METADATA.home.description}
        path={PAGE_METADATA.home.path}
        schema={[buildOrganizationSchema(), buildWebsiteSchema()]}
      />
      {/* Section 1: Hero (eager for instant FCP/LCP) */}
      <Hero />

      {/* Section 2: Discover Your World (eager above/near fold) */}
      <BrandTrustCloud />

      {/* Section 3: Find Your People */}
      <LazySection minHeight={620}>
        <CreatorStories />
      </LazySection>

      {/* Section 4: Make Space for Your Creativity */}
      <LazySection minHeight={720}>
        <BeforeAfter />
      </LazySection>

      {/* Section 5: Your Own Rhythm */}
      <LazySection minHeight={520}>
        <CreatorPayoutsDashboard />
      </LazySection>

      {/* Section 6: Grow Through Connection */}
      <LazySection minHeight={540}>
        <Offerings />
      </LazySection>
      <LazySection minHeight={480}>
        <ContractTerms />
      </LazySection>
      <LazySection minHeight={480}>
        <CreativeOSPreview />
      </LazySection>

      {/* Section 7: Final Community Call */}
      <LazySection minHeight={420}>
        <ComingSoon />
      </LazySection>
    </main>
  );
};

export default Home;
