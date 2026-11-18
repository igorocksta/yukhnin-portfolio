import { useEffect } from 'react';

interface PageSEOProps {
  title: string;
  description: string;
  canonicalPath: string;
  ogType?: 'website' | 'article' | 'profile';
  image?: string;
  keywords?: string;
  jsonLdId?: string;
  jsonLd?: Record<string, unknown>;
}

const SITE_ORIGIN = 'https://yukhnindesign.work';
const DEFAULT_TITLE = 'yukhnin_design | Senior Product Designer';
const DEFAULT_DESCRIPTION =
  'Senior Product Designer with 12+ years of experience across B2B SaaS, B2C, fintech, and enterprise. Specializing in complex workflows, data-heavy products, and design systems.';
const DEFAULT_IMAGE = '/og-image-hero.png?v=21';

export default function PageSEO({
  title,
  description,
  canonicalPath,
  ogType = 'website',
  image = DEFAULT_IMAGE,
  keywords,
  jsonLdId = 'page-jsonld',
  jsonLd,
}: PageSEOProps) {
  useEffect(() => {
    const origin =
      typeof window !== 'undefined' && window.location.origin.startsWith('http')
        ? SITE_ORIGIN
        : SITE_ORIGIN;
    const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
    const canonicalUrl = `${origin}${normalizedPath === '/' ? '/' : normalizedPath}`;
    const resolvedImage = image.startsWith('http') ? image : `${origin}${encodeURI(image)}`;

    const setMetaTag = (attribute: 'name' | 'property', key: string, content: string) => {
      let element = document.querySelector(`meta[${attribute}="${key}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    const getMetaContent = (attribute: 'name' | 'property', key: string) => {
      const element = document.querySelector(`meta[${attribute}="${key}"]`);
      return element ? element.getAttribute('content') : null;
    };

    const originalTitle = document.title;
    const originalMetaTitle = getMetaContent('name', 'title');
    const originalDesc = getMetaContent('name', 'description');
    const originalKeywords = getMetaContent('name', 'keywords');
    const originalOgType = getMetaContent('property', 'og:type');
    const originalOgUrl = getMetaContent('property', 'og:url');
    const originalOgTitle = getMetaContent('property', 'og:title');
    const originalOgDesc = getMetaContent('property', 'og:description');
    const originalOgImage = getMetaContent('property', 'og:image');
    const originalTwTitle = getMetaContent('name', 'twitter:title');
    const originalTwDesc = getMetaContent('name', 'twitter:description');
    const originalTwImage = getMetaContent('name', 'twitter:image');

    document.title = title;
    setMetaTag('name', 'title', title);
    setMetaTag('name', 'description', description);
    if (keywords) {
      setMetaTag('name', 'keywords', keywords);
    }

    setMetaTag('property', 'og:type', ogType);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:image', resolvedImage);

    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', resolvedImage);

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    const originalCanonicalHref = canonicalLink ? canonicalLink.getAttribute('href') : null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    if (jsonLd) {
      let scriptTag = document.getElementById(jsonLdId) as HTMLScriptElement | null;
      if (!scriptTag) {
        scriptTag = document.createElement('script');
        scriptTag.id = jsonLdId;
        scriptTag.type = 'application/ld+json';
        document.head.appendChild(scriptTag);
      }
      scriptTag.textContent = JSON.stringify(jsonLd, null, 2);
    }

    return () => {
      document.title = originalTitle || DEFAULT_TITLE;
      if (originalMetaTitle) setMetaTag('name', 'title', originalMetaTitle);
      setMetaTag('name', 'description', originalDesc || DEFAULT_DESCRIPTION);
      if (originalKeywords) setMetaTag('name', 'keywords', originalKeywords);
      if (originalOgType) setMetaTag('property', 'og:type', originalOgType);
      if (originalOgUrl) setMetaTag('property', 'og:url', originalOgUrl);
      if (originalOgTitle) setMetaTag('property', 'og:title', originalOgTitle);
      if (originalOgDesc) setMetaTag('property', 'og:description', originalOgDesc);
      if (originalOgImage) setMetaTag('property', 'og:image', originalOgImage);
      if (originalTwTitle) setMetaTag('name', 'twitter:title', originalTwTitle);
      if (originalTwDesc) setMetaTag('name', 'twitter:description', originalTwDesc);
      if (originalTwImage) setMetaTag('name', 'twitter:image', originalTwImage);

      if (canonicalLink) {
        if (originalCanonicalHref) {
          canonicalLink.setAttribute('href', originalCanonicalHref);
        } else {
          canonicalLink.remove();
        }
      }

      if (jsonLd) {
        const existingScript = document.getElementById(jsonLdId);
        if (existingScript) {
          existingScript.remove();
        }
      }
    };
  }, [title, description, canonicalPath, ogType, image, keywords, jsonLdId, jsonLd]);

  return null;
}
