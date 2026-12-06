import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import BackToTopButton from './components/BackToTopButton';
import ScrollToTop from './components/ScrollToTop';
import ErrorBoundary from './components/ErrorBoundary';
import CoreAppShell from './components/layout/Shell';
import { initializeViewportDiagnostics } from './utils/viewportMonitor';
import { initializeAnalytics, trackPageView } from './utils/analytics.js';
import SEOHead from './seo/components/SEOHead.jsx';
import { PAGE_METADATA } from './seo/data/pageMetadata.js';

// Direct load for Home to ensure instant rendering
import Home from './components/Home';

// Lazy load public SEO & Discovery pages
const DiscoverPage = lazy(() => import('./components/public/DiscoverPage'));
const WatchPage = lazy(() => import('./components/public/WatchPage'));
const CategoryPage = lazy(() => import('./components/public/CategoryPage'));
const CreatorsDirectoryPage = lazy(() => import('./components/public/CreatorsDirectoryPage'));
const CreatorProfilePage = lazy(() => import('./components/public/CreatorProfilePage'));
const BrandsPage = lazy(() => import('./components/public/BrandsPage'));
const ForCreatorsPage = lazy(() => import('./components/public/ForCreatorsPage'));
const ContentManagementPage = lazy(() => import('./components/public/ContentManagementPage'));
const BlogIndexPage = lazy(() => import('./components/public/BlogIndexPage'));
const BlogArticlePage = lazy(() => import('./components/public/BlogArticlePage'));
const AboutPage = lazy(() => import('./components/public/AboutPage'));
const PressPage = lazy(() => import('./components/public/PressPage'));
const ContactPage = lazy(() => import('./components/public/ContactPage'));
const MySpace = lazy(() => import('./components/viewer/MySpace'));
const OnboardingModal = lazy(() => import('./components/onboarding/OnboardingModal'));
import PostSignupOnboardingModal from './components/onboarding/PostSignupOnboardingModal';
import PwaInstallBanner from './components/pwa/PwaInstallBanner';
import Onevoo3DLoader from './components/Onevoo3DLoader';
import { SpeedInsights } from '@vercel/speed-insights/react';

// Lazy load auxiliary pages & Enterprise Studio Modules
const CreativeOSStudio = lazy(() => import('./components/Studio/CreativeOSStudio'));
const TermsPage = lazy(() => import('./components/TermsPage'));
const BookingPage = lazy(() => import('./components/BookingPage'));
const BookingConfirmation = lazy(() => import('./components/BookingConfirmation'));
const PrivacyPolicyPage = lazy(() => import('./components/PrivacyPolicyPage'));
const OpportunitiesPage = lazy(() => import('./components/OpportunitiesPage'));
const NotFoundPage = lazy(() => import('./components/NotFoundPage'));
const AuthPage = lazy(() => import('./components/AuthPage'));
const VerifiedRoute = lazy(() => import('./components/VerifiedRoute'));
const EnterpriseConsole = lazy(() => import('./components/EnterpriseConsole'));
const AdminReelModeration = lazy(() => import('./components/AdminReelModeration'));
const DashboardShell = lazy(() => import('./components/layout/DashboardShell'));

import { ThemeProvider } from './context/ThemeContext';
import { ComingSoonProvider } from './context/ComingSoonContext';
import { AuthProvider } from './context/AuthContext';
import ClerkProviderWrapper from './context/ClerkProviderWrapper';
import { NotificationProvider } from './context/NotificationContext';

function RouteAnalyticsTracker() {
  const location = useLocation();
  useEffect(() => {
    trackPageView(location.pathname, document.title);
  }, [location.pathname]);
  return null;
}

function NoIndexWrapper({ meta, children }) {
  return (
    <>
      <SEOHead
        title={meta.title}
        description={meta.description}
        path={meta.path}
        noIndex={true}
      />
      {children}
    </>
  );
}

function App() {
  const [showOnboarding, setShowOnboarding] = React.useState(false);

  useEffect(() => {
    initializeAnalytics();
    const cleanup = initializeViewportDiagnostics((alert) => {
      if (alert.status === 'CRITICAL_ASPECT') {
        console.warn('[Onevoo Viewport Diagnostic]', alert.message, alert.payload);
      }
    });

    try {
      if (!localStorage.getItem('onevoo_onboarded')) {
        const timer = setTimeout(() => setShowOnboarding(true), 1500);
        return () => {
          clearTimeout(timer);
          cleanup();
        };
      }
    } catch {
      // ignore
    }

    return cleanup;
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <ClerkProviderWrapper>
            <NotificationProvider>
              <ComingSoonProvider>
                <Router>
                <a href="#main-content" className="skip-to-main">Skip to main content</a>
                <ScrollToTop />
                <RouteAnalyticsTracker />
                {showOnboarding && (
                  <Suspense fallback={null}>
                    <OnboardingModal isOpen={showOnboarding} onClose={() => setShowOnboarding(false)} />
                  </Suspense>
                )}
                <CoreAppShell>
                  <Navbar />
                  <div className="wv-root" style={{ flex: 1 }}>
                    <Suspense fallback={<Onevoo3DLoader label="Loading Onevoo Creative OS..." />}>
                      <Routes>
                        {/* Public Indexable Routes */}
                        <Route path="/" element={<Home />} />
                        <Route path="/discover" element={<DiscoverPage />} />
                        <Route path="/watch/:slug" element={<WatchPage />} />
                        <Route path="/category/:slug" element={<CategoryPage />} />
                        <Route path="/creators" element={<CreatorsDirectoryPage />} />
                        <Route path="/creators/:handle" element={<CreatorProfilePage />} />
                        <Route path="/@:handle" element={<CreatorProfilePage />} />
                        <Route path="/brands" element={<BrandsPage />} />
                        <Route path="/for-creators" element={<ForCreatorsPage />} />
                        <Route path="/content-management" element={<ContentManagementPage />} />
                        <Route path="/blog" element={<BlogIndexPage />} />
                        <Route path="/blog/:slug" element={<BlogArticlePage />} />
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="/press" element={<PressPage />} />
                        <Route path="/contact" element={<ContactPage />} />
                        <Route path="/terms" element={<TermsPage />} />
                        <Route path="/book-demo" element={<BookingPage />} />
                        <Route path="/privacy" element={<PrivacyPolicyPage />} />

                        {/* Private / App / Non-Indexable Routes */}
                        <Route path="/dashboard" element={<NoIndexWrapper meta={PAGE_METADATA.dashboard}><DashboardShell /></NoIndexWrapper>} />
                        <Route path="/dashboard/creator" element={<NoIndexWrapper meta={PAGE_METADATA.dashboard}><DashboardShell initialRole="CREATOR" /></NoIndexWrapper>} />
                        <Route path="/dashboard/brand" element={<NoIndexWrapper meta={PAGE_METADATA.dashboard}><DashboardShell initialRole="BRAND" /></NoIndexWrapper>} />
                        <Route path="/dashboard/manager" element={<NoIndexWrapper meta={PAGE_METADATA.dashboard}><DashboardShell initialRole="MANAGER" /></NoIndexWrapper>} />
                        <Route path="/dashboard/vendor" element={<NoIndexWrapper meta={PAGE_METADATA.dashboard}><DashboardShell initialRole="VENDOR" /></NoIndexWrapper>} />
                        <Route path="/dashboard/admin" element={<NoIndexWrapper meta={PAGE_METADATA.dashboard}><VerifiedRoute allowedRoles={["ADMIN"]}><DashboardShell initialRole="ADMIN" /></VerifiedRoute></NoIndexWrapper>} />
                        <Route path="/studio" element={<NoIndexWrapper meta={PAGE_METADATA.studio}><CreativeOSStudio /></NoIndexWrapper>} />
                        <Route path="/enterprise-hub" element={<NoIndexWrapper meta={PAGE_METADATA.enterpriseHub}><EnterpriseConsole /></NoIndexWrapper>} />
                        <Route path="/admin/reels" element={
                          <NoIndexWrapper meta={PAGE_METADATA.admin}>
                            <VerifiedRoute allowedRoles={["ADMIN"]}>
                              <div className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px' }}>
                                <AdminReelModeration />
                              </div>
                            </VerifiedRoute>
                          </NoIndexWrapper>
                        } />
                        <Route path="/my-space" element={<NoIndexWrapper meta={{ title: "My Space — Onevoo", description: "Saved videos and personal preferences.", path: "/my-space" }}><MySpace /></NoIndexWrapper>} />
                        <Route path="/booking-confirmation" element={<NoIndexWrapper meta={PAGE_METADATA.bookingConfirmation}><BookingConfirmation /></NoIndexWrapper>} />
                        <Route path="/opportunities" element={<NoIndexWrapper meta={PAGE_METADATA.opportunities}><VerifiedRoute><OpportunitiesPage /></VerifiedRoute></NoIndexWrapper>} />
                        <Route path="/auth" element={<NoIndexWrapper meta={PAGE_METADATA.auth}><AuthPage /></NoIndexWrapper>} />
                        <Route path="*" element={<NotFoundPage />} />
                      </Routes>
                    </Suspense>
                  </div>
                  <Footer />
                  <BackToTopButton />
                  <PostSignupOnboardingModal />
                  <PwaInstallBanner />
                  <SpeedInsights />
                </CoreAppShell>
              </Router>
            </ComingSoonProvider>
          </NotificationProvider>
        </ClerkProviderWrapper>
      </AuthProvider>
    </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
