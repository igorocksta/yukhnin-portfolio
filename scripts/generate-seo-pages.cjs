const fs = require('fs');
const path = require('path');

const defaultBaseUrl = 'https://yukhnindesign.work';
const rawBaseUrl = process.env.SITE_URL || defaultBaseUrl;
const baseUrl = rawBaseUrl.replace(/\/+$/, '');

const projects = [
  {
    id: 'erwin',
    title: 'Erwin Data Modeler',
    role: 'Lead Product Designer',
    client: 'Quest Software',
    year: '2025-2026',
    description: 'Modernized a 30-year-old enterprise platform with a 220+ component design system, cutting design-to-development time by 30–40%.',
    image: '/Erwin/Pics/laptop static.png',
    tags: ['Enterprise SaaS', 'Data Management', 'Design Systems']
  },
  {
    id: 'nexus',
    title: 'TAG Radar Mobile App',
    role: 'Senior UX Designer',
    client: 'Ainstein',
    year: '2024-2025',
    description: 'Sole product designer, from brand identity to final UI — shipped across iOS, Android and Apple Watch.',
    image: '/TAG splash1.png',
    tags: ['B2C Mobile', 'iOS', 'Android', 'Bluetooth Technology', 'Sports App']
  },
  {
    id: 'velo',
    title: 'Velo Sustainable Luxury',
    role: 'Design Lead',
    client: 'Velo Luxury',
    year: '2023',
    description: 'Creating an editorial design system and e-commerce experience highlighting supply-chain transparency and fair trade.',
    image: '/Cat 1.png',
    tags: ['E-commerce', 'Brand Identity', 'Design Systems']
  }
];

function escapeHtmlAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function applySeoTags(baseHtml, options) {
  const {
    canonicalUrl,
    pageTitle,
    metaDescription,
    imageUrl,
    imageAlt,
    ogType = 'website',
    keywords,
    structuredData
  } = options;

  const safeTitle = escapeHtmlAttr(pageTitle);
  const safeDesc = escapeHtmlAttr(metaDescription);
  const safeUrl = escapeHtmlAttr(canonicalUrl);
  const safeImg = escapeHtmlAttr(imageUrl);
  const safeAlt = escapeHtmlAttr(imageAlt || pageTitle);

  let html = baseHtml;

  // Replace Title & Canonical cleanly (no duplicate tags)
  html = html.replace(/<title>.*?<\/title>/is, `<title>${safeTitle}</title>`);
  html = html.replace(/<link\s+rel=["']canonical["']\s+href=["'].*?["']\s*\/?>/i, `<link rel="canonical" href="${safeUrl}" />`);

  // Replace Primary Meta Tags
  html = html.replace(/<meta\s+name=["']title["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="title" content="${safeTitle}" />`);
  html = html.replace(/<meta\s+name=["']description["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="description" content="${safeDesc}" />`);
  if (keywords) {
    html = html.replace(/<meta\s+name=["']keywords["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="keywords" content="${escapeHtmlAttr(keywords)}" />`);
  }

  // Replace Open Graph Tags in place
  html = html.replace(/<meta\s+property=["']og:type["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:type" content="${ogType}" />`);
  html = html.replace(/<meta\s+property=["']og:url["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:url" content="${safeUrl}" />`);
  html = html.replace(/<meta\s+property=["']og:title["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:title" content="${safeTitle}" />`);
  html = html.replace(/<meta\s+property=["']og:description["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:description" content="${safeDesc}" />`);
  html = html.replace(/<meta\s+property=["']og:image["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:image" content="${safeImg}" />`);
  html = html.replace(/<meta\s+property=["']og:image:secure_url["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:image:secure_url" content="${safeImg}" />`);
  html = html.replace(/<meta\s+property=["']og:image:alt["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:image:alt" content="${safeAlt}" />`);

  // Replace Twitter Tags (supports name= or property=)
  html = html.replace(/<meta\s+(?:name|property)=["']twitter:title["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:title" content="${safeTitle}" />`);
  html = html.replace(/<meta\s+(?:name|property)=["']twitter:description["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:description" content="${safeDesc}" />`);
  html = html.replace(/<meta\s+(?:name|property)=["']twitter:image["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:image" content="${safeImg}" />`);
  html = html.replace(/<meta\s+(?:name|property)=["']twitter:image:alt["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:image:alt" content="${safeAlt}" />`);

  // Inject route-specific JSON-LD before </head>
  if (structuredData) {
    const jsonLdScript = `\n    <script type="application/ld+json">\n${JSON.stringify(structuredData, null, 2)}\n    </script>\n  </head>`;
    html = html.replace(/<\/head>/i, jsonLdScript);
  }

  return html;
}

function generateProjectHtml(baseHtml, project) {
  const canonicalUrl = `${baseUrl}/case-study/${project.id}`;
  const pageTitle = `${project.title} — Case Study | Igor Yukhnin`;
  const metaDescription = `Case Study: ${project.description}`;
  const imageUrl = `${baseUrl}${encodeURI(project.image)}`;
  const keywords = [
    project.title,
    ...project.tags,
    project.role,
    project.client,
    'Product Design',
    'UX Case Study',
    'UI Design',
    'Design System',
    'Igor Yukhnin'
  ].join(', ');

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${canonicalUrl}#article`,
        "isPartOf": {
          "@type": "WebPage",
          "@id": canonicalUrl
        },
        "headline": pageTitle,
        "alternativeHeadline": `${project.role} · ${project.title}`,
        "description": project.description,
        "image": imageUrl,
        "inLanguage": "en",
        "mainEntityOfPage": canonicalUrl,
        "author": {
          "@type": "Person",
          "name": "Igor Yukhnin",
          "jobTitle": "Senior Product Designer",
          "url": `${baseUrl}/`
        },
        "publisher": {
          "@type": "Person",
          "name": "Igor Yukhnin",
          "url": `${baseUrl}/`
        },
        "datePublished": project.year ? `${project.year.split('-')[0]}-01-01` : "2024-01-01",
        "dateModified": "2026-10-12",
        "keywords": keywords,
        "articleSection": project.tags[0] || "Product Design",
        "about": project.tags.map((tag) => ({
          "@type": "Thing",
          "name": tag
        }))
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": `${baseUrl}/`
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Selected Work",
            "item": `${baseUrl}/#work`
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": project.title,
            "item": canonicalUrl
          }
        ]
      }
    ]
  };

  return applySeoTags(baseHtml, {
    canonicalUrl,
    pageTitle,
    metaDescription,
    imageUrl,
    imageAlt: `${project.title} — UX/UI Case Study Preview`,
    ogType: 'article',
    keywords,
    structuredData
  });
}

function discoverJournalArticles() {
  const articles = [];
  try {
    const journalPath = path.join(__dirname, '../src/data/journal.ts');
    if (fs.existsSync(journalPath)) {
      const content = fs.readFileSync(journalPath, 'utf8');
      const enSection = content.split('export const UKRAINIAN_POST_TRANSLATIONS')[0] || content;
      const entryRegex = /id:\s*['"]([^'"]+)['"][\s\S]*?slug:\s*['"]([^'"]+)['"][\s\S]*?title:\s*'([^']+)'[\s\S]*?excerpt:\s*'([^']+)'[\s\S]*?image:\s*'([^']+)'/g;
      let match;
      while ((match = entryRegex.exec(enSection)) !== null) {
        articles.push({
          id: match[1],
          slug: match[2],
          title: match[3],
          excerpt: match[4],
          image: match[5]
        });
      }
    }
  } catch (err) {
    console.warn('[seo-gen] Could not parse src/data/journal.ts:', err.message);
  }
  return articles;
}

function writeStaticRoute(targetDir, relRoute, html) {
  const cleanRel = relRoute.replace(/^\/+/, '');
  const dir = path.join(targetDir, cleanRel);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
}

function processDirectory(targetDir) {
  const indexPath = path.join(targetDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    console.warn(`[seo-gen] No index.html found at ${indexPath}`);
    return;
  }

  const baseHtml = fs.readFileSync(indexPath, 'utf8');
  const defaultOgImage = `${baseUrl}/og-image-hero.png?v=21`;

  // 1. Case Study pages (/case-study/:id and /work/:id)
  projects.forEach((project) => {
    const projectHtml = generateProjectHtml(baseHtml, project);
    writeStaticRoute(targetDir, `case-study/${project.id}`, projectHtml);
    writeStaticRoute(targetDir, `work/${project.id}`, projectHtml);
    console.log(`[seo-gen] Generated static SEO HTML for ${project.id}`);
  });

  // 2. About page (/about)
  const aboutHtml = applySeoTags(baseHtml, {
    canonicalUrl: `${baseUrl}/about`,
    pageTitle: 'About Igor Yukhnin — Senior Product Designer',
    metaDescription: 'Berlin-based Senior Product Designer with 12+ years of experience across B2B SaaS, fintech, healthcare, and enterprise software. Exadel, Quest Software, Syntellis, and independent products.',
    imageUrl: defaultOgImage,
    imageAlt: 'About Igor Yukhnin — Senior Product Designer',
    ogType: 'profile'
  });
  writeStaticRoute(targetDir, 'about', aboutHtml);

  // 3. Book a Call page (/book)
  const bookHtml = applySeoTags(baseHtml, {
    canonicalUrl: `${baseUrl}/book`,
    pageTitle: 'Book an Intro Call — Igor Yukhnin | Senior Product Designer',
    metaDescription: 'Schedule a 30-minute intro call with Igor Yukhnin to discuss product design, B2B SaaS workflows, design systems, or advisory.',
    imageUrl: defaultOgImage,
    imageAlt: 'Book an Intro Call — Igor Yukhnin',
    ogType: 'website'
  });
  writeStaticRoute(targetDir, 'book', bookHtml);

  // 4. Journal index (/journal)
  const journalHtml = applySeoTags(baseHtml, {
    canonicalUrl: `${baseUrl}/journal`,
    pageTitle: 'Journal — Product Design, AI & Systems | Igor Yukhnin',
    metaDescription: 'Essays and field notes by Igor Yukhnin on product design, AI-assisted workflows, Figma systems, and designing connected hardware experiences.',
    imageUrl: defaultOgImage,
    imageAlt: 'Igor Yukhnin Journal',
    ogType: 'website'
  });
  writeStaticRoute(targetDir, 'journal', journalHtml);

  // 5. Journal article pages (/journal/:slug)
  const articles = discoverJournalArticles();
  articles.forEach((article) => {
    const canonicalUrl = `${baseUrl}/journal/${article.slug}`;
    const articleHtml = applySeoTags(baseHtml, {
      canonicalUrl,
      pageTitle: `${article.title} — Igor Yukhnin Journal`,
      metaDescription: article.excerpt,
      imageUrl: `${baseUrl}${encodeURI(article.image)}`,
      imageAlt: article.title,
      ogType: 'article',
      structuredData: {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": article.title,
        "description": article.excerpt,
        "image": `${baseUrl}${encodeURI(article.image)}`,
        "mainEntityOfPage": canonicalUrl,
        "author": {
          "@type": "Person",
          "name": "Igor Yukhnin",
          "url": `${baseUrl}/`
        },
        "publisher": {
          "@type": "Person",
          "name": "Igor Yukhnin",
          "url": `${baseUrl}/`
        }
      }
    });
    writeStaticRoute(targetDir, `journal/${article.slug}`, articleHtml);
    console.log(`[seo-gen] Generated static SEO HTML for journal/${article.slug}`);
  });
}

['dist', 'build'].forEach((dir) => {
  const targetDir = path.join(__dirname, '..', dir);
  if (fs.existsSync(targetDir)) {
    processDirectory(targetDir);
  }
});
