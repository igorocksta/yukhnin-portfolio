/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */


import React, { Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Footer from './components/Footer';
import CustomCursor from './components/CustomCursor';
import ScrollPersistence from './components/ScrollPersistence';
import RouteErrorBoundary from './components/RouteErrorBoundary';
import { CvModalProvider, useCvModal } from './context/CvModalContext';
import { ScheduleModalProvider, useScheduleModal } from './context/ScheduleModalContext';
import { PageTransitionProvider } from './context/PageTransitionContext';
import { PrivacyModalProvider, usePrivacyModal } from './context/PrivacyModalContext';
import { SplashProvider } from './context/SplashContext';
import { JournalLanguageProvider } from './context/JournalLanguageContext';
import CookieBanner from './components/CookieBanner';
import SplashScreen from './components/SplashScreen';
import PerformanceMonitoring from './components/PerformanceMonitoring';
import { lazyWithRetry } from './utils/lazyWithRetry';
import {
  loadAbout,
  loadJournal,
  loadJournalArticle,
  loadCaseStudy,
  loadUIKit,
  loadTypography,
  loadSplashPreview,
  loadInteractive3D,
  preloadInitialRoute,
} from './utils/routeLoaders';
import { useSplash } from './context/SplashContext';

// Lazy-load secondary routes and on-demand modals to minimize initial JS bundle size
const About = lazyWithRetry(loadAbout);
const Journal = lazyWithRetry(loadJournal);
const JournalArticle = lazyWithRetry(loadJournalArticle);
const CaseStudy = lazyWithRetry(loadCaseStudy);
const UIKit = lazyWithRetry(loadUIKit);
const Typography = lazyWithRetry(loadTypography);
const SplashPreview = lazyWithRetry(loadSplashPreview);
const Interactive3D = lazyWithRetry(loadInteractive3D);
const CvPasswordModal = lazyWithRetry(() => import('./components/CvPasswordModal'));
const ScheduleModal = lazyWithRetry(() => import('./components/ScheduleModal'));
const PrivacyModal = lazyWithRetry(() => import('./components/PrivacyModal'));

function RouteReadySignal({
  onCommit,
  children,
}: {
  onCommit: () => void;
  children: React.ReactNode;
}) {
  useLayoutEffect(() => {
    onCommit();
  }, [onCommit]);
  return <>{children}</>;
}

function AppContent() {
  const location = useLocation();
  const isSplashPage = location.pathname === '/splash' || location.pathname === '/animation' || location.pathname === '/blueprint';
  const { isSplashActive } = useSplash();
  const { isCvModalOpen } = useCvModal();
  const { isScheduleModalOpen } = useScheduleModal();
  const { isPrivacyOpen } = usePrivacyModal();

  const [isInitialRouteCommitted, setIsInitialRouteCommitted] = useState(
    () => !preloadInitialRoute(typeof window !== 'undefined' ? window.location.pathname : '/')
  );

  const handleRouteCommit = React.useCallback(() => {
    setIsInitialRouteCommitted(true);
  }, []);

  // Reveal app immediately if splash overlay covers the screen or once fonts + initial lazy route commit (preventing FOUT and blank frames)
  useLayoutEffect(() => {
    const win = window as Window & { __appMounted?: boolean };
    win.__appMounted = true;

    const reveal = () => {
      document.documentElement.classList.remove('js-loading');
    };

    if (isSplashActive) {
      reveal();
      return;
    }

    const fontsAlreadyLoaded = typeof document.fonts !== 'undefined' && document.fonts.status === 'loaded';

    if (isInitialRouteCommitted && fontsAlreadyLoaded) {
      reveal();
      return;
    }

    let cancelled = false;
    const withTimeout = (promise: Promise<unknown>, ms: number) =>
      Promise.race([promise.catch(() => null), new Promise((resolve) => setTimeout(resolve, ms))]);

    const fontsWait =
      typeof document.fonts !== 'undefined' && !fontsAlreadyLoaded
        ? withTimeout(document.fonts.ready, 250)
        : Promise.resolve();

    // If the lazy route hasn't committed yet, wait for it (or reveal after 700ms safety cap)
    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled) reveal();
    }, 700);

    if (isInitialRouteCommitted) {
      fontsWait.then(() => {
        if (!cancelled) {
          window.clearTimeout(fallbackTimer);
          reveal();
        }
      });
    }

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
    };
  }, [isSplashActive, isInitialRouteCommitted]);

  // Latch modal mounts on first open so modal bundles stay unloaded until needed, while preserving exit animations
  const [hasLoadedCvModal, setHasLoadedCvModal] = useState(isCvModalOpen);
  const [hasLoadedScheduleModal, setHasLoadedScheduleModal] = useState(isScheduleModalOpen);
  const [hasLoadedPrivacyModal, setHasLoadedPrivacyModal] = useState(isPrivacyOpen);

  useEffect(() => {
    if (isCvModalOpen && !hasLoadedCvModal) setHasLoadedCvModal(true);
  }, [isCvModalOpen, hasLoadedCvModal]);

  useEffect(() => {
    if (isScheduleModalOpen && !hasLoadedScheduleModal) setHasLoadedScheduleModal(true);
  }, [isScheduleModalOpen, hasLoadedScheduleModal]);

  useEffect(() => {
    if (isPrivacyOpen && !hasLoadedPrivacyModal) setHasLoadedPrivacyModal(true);
  }, [isPrivacyOpen, hasLoadedPrivacyModal]);

  return (
    <>
      {!isSplashPage && <SplashScreen />}
      <ScrollPersistence />
      <CustomCursor />
      <div className="min-h-screen bg-[#080808] overflow-x-hidden relative">
        {/* Blueprint Grid Background */}
        {!isSplashPage && (
          <div 
            className="fixed inset-0 z-0 pointer-events-none opacity-[0.14]" 
            style={{ 
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='124' height='124' viewBox='0 0 124 124' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M62 59v6M59 62h6' stroke='%23ffffff' stroke-width='1' fill='none'/%3E%3C/svg%3E")`,
              backgroundSize: '124px 124px'
            }} 
          />
        )}
        
        <div className="relative z-10">
          {!isSplashPage && <Navbar />}
          <main>
            <RouteErrorBoundary resetKey={location.pathname}>
              <Suspense fallback={<div className="min-h-screen bg-[#080808]" />}>
                <RouteReadySignal onCommit={handleRouteCommit}>
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/book" element={<Home />} />
                    <Route path="/schedule" element={<Home />} />
                    <Route path="/call" element={<Home />} />
                    <Route path="/book-call" element={<Home />} />
                    <Route path="/intro-call" element={<Home />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/journal" element={<Journal />} />
                    <Route path="/journal/:slug" element={<JournalArticle />} />
                    <Route path="/case-study/:id" element={<CaseStudy />} />
                    <Route path="/work/:id" element={<CaseStudy />} />
                    <Route path="/ui-kit" element={<UIKit />} />
                    <Route path="/typography" element={<Typography />} />
                    <Route path="/design-system/typography" element={<Typography />} />
                    <Route path="/splash" element={<SplashPreview />} />
                    <Route path="/animation" element={<SplashPreview />} />
                    <Route path="/blueprint" element={<SplashPreview />} />
                    <Route path="/404" element={<Interactive3D />} />
                    <Route path="*" element={<Interactive3D />} />
                  </Routes>
                </RouteReadySignal>
              </Suspense>
            </RouteErrorBoundary>
          </main>
          {!isSplashPage && <Footer />}
        </div>

        {/* On-demand Modals */}
        <Suspense fallback={null}>
          {hasLoadedCvModal && <CvPasswordModal />}
          {hasLoadedScheduleModal && <ScheduleModal />}
          {hasLoadedPrivacyModal && <PrivacyModal />}
        </Suspense>
        
        {/* Cookie Consent Banner */}
        <CookieBanner />

        {/* Real-world Performance & Web Analytics Monitoring */}
        <PerformanceMonitoring />
      </div>
    </>
  );
}

export default function App() {
  return (
    <Router useTransitions={false}>
      <PageTransitionProvider>
        <SplashProvider>
          <CvModalProvider>
            <ScheduleModalProvider>
              <PrivacyModalProvider>
                <JournalLanguageProvider>
                  <AppContent />
                </JournalLanguageProvider>
              </PrivacyModalProvider>
            </ScheduleModalProvider>
          </CvModalProvider>
        </SplashProvider>
      </PageTransitionProvider>
    </Router>
  );
}

