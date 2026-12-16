export const loadAbout = () => import('../pages/About');
export const loadJournal = () => import('../pages/Journal');
export const loadJournalArticle = () => import('../pages/JournalArticle');
export const loadCaseStudy = () => import('../pages/CaseStudy');
export const loadUIKit = () => import('../pages/UIKit');
export const loadTypography = () => import('../pages/Typography');
export const loadSplashPreview = () => import('../pages/SplashPreview');
export const loadInteractive3D = () => import('../pages/Interactive3D');

const EAGER_ROUTES = new Set(['', '/', '/book', '/schedule', '/call', '/book-call', '/intro-call']);

export function getRouteLoaderForPath(pathname: string): (() => Promise<unknown>) | null {
  const path = pathname.toLowerCase();
  if (EAGER_ROUTES.has(path)) return null;
  if (path === '/about') return loadAbout;
  if (path === '/journal') return loadJournal;
  if (path.startsWith('/journal/')) return loadJournalArticle;
  if (path.startsWith('/case-study/') || path.startsWith('/work/')) return loadCaseStudy;
  if (path === '/ui-kit') return loadUIKit;
  if (path === '/typography' || path === '/design-system/typography') return loadTypography;
  if (path === '/splash' || path === '/animation' || path === '/blueprint') return loadSplashPreview;
  return loadInteractive3D;
}

let initialRoutePromise: Promise<unknown> | null = null;

export function preloadInitialRoute(pathname: string): Promise<unknown> | null {
  if (initialRoutePromise) return initialRoutePromise;
  const loader = getRouteLoaderForPath(pathname);
  if (!loader) return null;
  initialRoutePromise = loader().catch(() => null);
  return initialRoutePromise;
}
