/**
 * Automated Sitemap XML Generator
 * 
 * Crawls the application's internal route structure (src/App.tsx), dynamic
 * project data (src/data.ts), and journal articles (src/data/journal.ts)
 * to produce a valid, schema-compliant sitemap.xml in public/ (and mirrors to dist/build).
 *
 * Conforms to sitemaps.org protocol schema 0.9.
 */

const fs = require('fs');
const path = require('path');

// 1. Resolve Canonical Base URL
const defaultBaseUrl = 'https://yukhnindesign.work';
const rawBaseUrl = process.env.SITE_URL || defaultBaseUrl;
const baseUrl = rawBaseUrl.replace(/\/+$/, '');

const today = new Date().toISOString().split('T')[0];

// Excluded routes (internal harnesses, disallows, duplicate aliases, wildcards, error pages)
const EXCLUDED_ROUTES = new Set([
  '*',
  '/404',
  '/splash',
  '/animation',
  '/blueprint',
  '/ui-kit', // Disallowed in robots.txt for search crawlers
  '/schedule',
  '/call',
  '/book-call',
  '/intro-call',
  '/design-system/typography'
]);

// Route configuration overrides (priority & changefreq by path pattern)
function getRouteMetadata(routePath, title) {
  if (routePath === '/' || routePath === '') {
    return { priority: '1.0', changefreq: 'weekly', title: 'Home — Senior Product Designer Portfolio' };
  }
  if (routePath.startsWith('/case-study/')) {
    return { priority: '0.9', changefreq: 'monthly', title: title || `Case Study: ${routePath.replace('/case-study/', '')}` };
  }
  if (routePath.startsWith('/work/')) {
    return { priority: '0.8', changefreq: 'monthly', title: title || `Work: ${routePath.replace('/work/', '')}` };
  }
  if (routePath === '/about') {
    return { priority: '0.85', changefreq: 'monthly', title: 'About Igor Yukhnin' };
  }
  if (routePath === '/book') {
    return { priority: '0.8', changefreq: 'monthly', title: 'Book an Intro Call' };
  }
  if (routePath === '/journal') {
    return { priority: '0.75', changefreq: 'weekly', title: 'Journal — Product Design & AI' };
  }
  if (routePath.startsWith('/journal/')) {
    return { priority: '0.7', changefreq: 'monthly', title: title || `Journal: ${routePath.replace('/journal/', '')}` };
  }
  if (routePath.includes('typography')) {
    return { priority: '0.6', changefreq: 'monthly', title: 'Design System Typography' };
  }
  if (routePath === '/privacy' || routePath === '/terms') {
    return { priority: '0.3', changefreq: 'yearly', title: 'Legal & Privacy' };
  }
  return { priority: '0.6', changefreq: 'monthly', title: title || routePath };
}

// 2. Discover Dynamic Projects from src/data.ts (respecting hidden: true)
function discoverProjects() {
  const projects = [];
  try {
    const dataPath = path.join(__dirname, '../src/data.ts');
    if (fs.existsSync(dataPath)) {
      const dataContent = fs.readFileSync(dataPath, 'utf8');
      const projectsBlock = (dataContent.split('export const ALL_PROJECTS')[1] || '').split('export const PROJECTS')[0] || '';
      const blocks = projectsBlock.split(/\n\s*\{\s*\n\s*id:/).slice(1);
      const seen = new Set();

      for (const block of blocks) {
        const idMatch = block.match(/^\s*['"]([^'"]+)['"]/);
        const titleMatch = block.match(/title:\s*['"]([^'"]+)['"]/);
        const hiddenMatch = block.match(/^\s*hidden:\s*(true|false)/m);

        const id = idMatch && idMatch[1];
        const title = titleMatch && titleMatch[1];
        const isHidden = hiddenMatch && hiddenMatch[1] === 'true';

        if (id && title && !isHidden && !seen.has(id)) {
          seen.add(id);
          projects.push({ id, title });
        }
      }
    }
  } catch (err) {
    console.warn('[sitemap] Notice: could not dynamically parse src/data.ts, using known defaults.', err.message);
  }

  if (projects.length === 0) {
    projects.push(
      { id: 'erwin', title: 'Erwin Data Modeler' },
      { id: 'nexus', title: 'TAG Radar Mobile App' }
    );
  }

  return projects;
}

// 3. Discover Journal Articles from src/data/journal.ts
function discoverJournalPosts() {
  const posts = [];
  try {
    const journalPath = path.join(__dirname, '../src/data/journal.ts');
    if (fs.existsSync(journalPath)) {
      const journalContent = fs.readFileSync(journalPath, 'utf8');
      const enSection = journalContent.split('export const UKRAINIAN_POST_TRANSLATIONS')[0] || journalContent;
      const postRegex = /id:\s*['"][^'"]+['"][\s\S]*?slug:\s*['"]([^'"]+)['"][\s\S]*?title:\s*'([^']+)'/g;
      const seen = new Set();
      let match;
      while ((match = postRegex.exec(enSection)) !== null) {
        const slug = match[1];
        const title = match[2];
        if (!seen.has(slug)) {
          seen.add(slug);
          posts.push({ slug, title });
        }
      }
    }
  } catch (err) {
    console.warn('[sitemap] Notice: could not dynamically parse src/data/journal.ts.', err.message);
  }
  return posts;
}

// 4. Crawl Route Structure from src/App.tsx
function crawlRoutes(projects, journalPosts) {
  const routes = [];
  const crawledPaths = new Set();

  try {
    const appPath = path.join(__dirname, '../src/App.tsx');
    if (fs.existsSync(appPath)) {
      const appContent = fs.readFileSync(appPath, 'utf8');
      const routeRegex = /<Route\s+[^>]*path=["']([^"']+)["']/g;
      let match;

      while ((match = routeRegex.exec(appContent)) !== null) {
        const rawPath = match[1];

        if (EXCLUDED_ROUTES.has(rawPath)) {
          continue;
        }

        if (rawPath.includes(':id')) {
          projects.forEach((proj) => {
            const resolvedPath = rawPath.replace(':id', proj.id);
            if (!crawledPaths.has(resolvedPath)) {
              crawledPaths.add(resolvedPath);
              const meta = getRouteMetadata(resolvedPath, `Case Study: ${proj.title}`);
              routes.push({
                path: resolvedPath,
                ...meta
              });
            }
          });
        } else if (rawPath.includes(':slug')) {
          journalPosts.forEach((post) => {
            const resolvedPath = rawPath.replace(':slug', post.slug);
            if (!crawledPaths.has(resolvedPath)) {
              crawledPaths.add(resolvedPath);
              const meta = getRouteMetadata(resolvedPath, `Journal: ${post.title}`);
              routes.push({
                path: resolvedPath,
                ...meta
              });
            }
          });
        } else {
          const normalizedPath = rawPath === '/' ? '' : rawPath;
          if (!crawledPaths.has(normalizedPath)) {
            crawledPaths.add(normalizedPath);
            const meta = getRouteMetadata(normalizedPath);
            routes.push({
              path: normalizedPath,
              ...meta
            });
          }
        }
      }
    }
  } catch (err) {
    console.warn('[sitemap] Notice: could not crawl App.tsx, using default route list.', err.message);
  }

  if (routes.length === 0) {
    routes.push(
      { path: '', ...getRouteMetadata('') },
      { path: '/about', ...getRouteMetadata('/about') },
      { path: '/book', ...getRouteMetadata('/book') },
      { path: '/journal', ...getRouteMetadata('/journal') },
      ...journalPosts.map((p) => ({
        path: `/journal/${p.slug}`,
        ...getRouteMetadata(`/journal/${p.slug}`, `Journal: ${p.title}`)
      })),
      ...projects.map((p) => ({
        path: `/case-study/${p.id}`,
        ...getRouteMetadata(`/case-study/${p.id}`, `Case Study: ${p.title}`)
      }))
    );
  }

  if (!routes.some((r) => r.path === '' || r.path === '/')) {
    routes.unshift({ path: '', ...getRouteMetadata('') });
  }

  return routes;
}

// 5. Generate Schema.org Compliant XML
function buildSitemapXml(routes) {
  const xmlItems = routes
    .map((r) => {
      const fullUrl = `${baseUrl}${r.path.startsWith('/') ? r.path : (r.path ? `/${r.path}` : '')}`;
      return `  <!-- ${r.title || r.path} -->
  <url>
    <loc>${fullUrl}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${xmlItems}
</urlset>
`;
}

// 6. Execution Pipeline
function main() {
  console.log('[sitemap] Crawling internal route structure...');
  const projects = discoverProjects();
  console.log(`[sitemap] Discovered ${projects.length} active project(s): ${projects.map((p) => p.id).join(', ')}`);

  const journalPosts = discoverJournalPosts();
  console.log(`[sitemap] Discovered ${journalPosts.length} journal article(s): ${journalPosts.map((p) => p.slug).join(', ')}`);

  const routes = crawlRoutes(projects, journalPosts);
  console.log(`[sitemap] Crawled ${routes.length} discoverable route(s) for sitemap generation.`);

  const sitemapXml = buildSitemapXml(routes);

  const publicDir = path.join(__dirname, '../public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  const publicSitemapPath = path.join(publicDir, 'sitemap.xml');
  fs.writeFileSync(publicSitemapPath, sitemapXml, 'utf8');
  console.log(`[sitemap] Successfully wrote standard XML sitemap to ${publicSitemapPath}`);

  ['dist', 'build'].forEach((dir) => {
    const targetDir = path.join(__dirname, '..', dir);
    if (fs.existsSync(targetDir)) {
      const targetPath = path.join(targetDir, 'sitemap.xml');
      fs.writeFileSync(targetPath, sitemapXml, 'utf8');
      console.log(`[sitemap] Mirrored sitemap to ${targetPath}`);
    }
  });

  const robotsPath = path.join(publicDir, 'robots.txt');
  if (fs.existsSync(robotsPath)) {
    let robotsContent = fs.readFileSync(robotsPath, 'utf8');
    const sitemapDirective = `Sitemap: ${baseUrl}/sitemap.xml`;
    const sitemapRegex = /^Sitemap:.*$/m;

    if (sitemapRegex.test(robotsContent)) {
      robotsContent = robotsContent.replace(sitemapRegex, sitemapDirective);
    } else {
      robotsContent = robotsContent.trim() + `\n\n# Sitemap Location\n${sitemapDirective}\n`;
    }
    fs.writeFileSync(robotsPath, robotsContent, 'utf8');
    console.log(`[robots] Synced robots.txt with ${sitemapDirective}`);

    ['dist', 'build'].forEach((dir) => {
      const targetDir = path.join(__dirname, '..', dir);
      if (fs.existsSync(targetDir)) {
        fs.writeFileSync(path.join(targetDir, 'robots.txt'), robotsContent, 'utf8');
      }
    });
  }
}

main();
