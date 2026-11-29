import React from 'react';
import Hero from './Hero';
import BrandTrustCloud from './BrandTrustCloud';
import CreatorStories from './CreatorStories';
import BeforeAfter from './BeforeAfter';
import CreatorPayoutsDashboard from './CreatorPayoutsDashboard';
import Offerings from './Offerings';
import ContractTerms from './ContractTerms';
import CreativeOSPreview from './CreativeOSPreview';
import ComingSoon from './ComingSoon';
import SEOHead from '../seo/components/SEOHead.jsx';
import { PAGE_METADATA } from '../seo/data/pageMetadata.js';
import { buildOrganizationSchema, buildWebsiteSchema } from '../seo/schemas/index.js';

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
            {/* Section 1: Hero */}
            <Hero />

            {/* Section 2: Discover Your World */}
            <BrandTrustCloud />

            {/* Section 3: Find Your People */}
            <CreatorStories />

            {/* Section 4: Make Space for Your Creativity */}
            <BeforeAfter />

            {/* Section 5: Your Own Rhythm */}
            <CreatorPayoutsDashboard />

            {/* Section 6: Grow Through Connection */}
            <Offerings />
            <ContractTerms />
            <CreativeOSPreview />

            {/* Section 7: Final Community Call */}
            <ComingSoon />
        </main>
    );
};

export default Home;
