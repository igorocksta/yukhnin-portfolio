const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

const defaultBaseUrl = 'https://yukhnindesign.work';
const rawBaseUrl = process.env.SITE_URL || defaultBaseUrl;
const baseUrl = rawBaseUrl.replace(/\/+$/, '');

function loadTsModule(relPath) {
  const fullPath = path.join(__dirname, '..', relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const compiled = esbuild.transformSync(source, {
    loader: 'ts',
    format: 'cjs',
    target: 'node18'
  });
  const moduleObj = { exports: {} };
  const sandbox = {
    module: moduleObj,
    exports: moduleObj.exports,
    require,
    __filename: fullPath,
    __dirname: path.dirname(fullPath),
    console
  };
  vm.runInNewContext(compiled.code, sandbox, { filename: fullPath });
  return moduleObj.exports;
}

const dataModule = loadTsModule('src/data.ts');
const journalModule = loadTsModule('src/data/journal.ts');

const ALL_PROJECTS = dataModule.ALL_PROJECTS || [];
const TESTIMONIALS = dataModule.TESTIMONIALS || [];
const SKILLS = dataModule.SKILLS || [];
const JOURNAL_POSTS = journalModule.JOURNAL_POSTS || [];

const CASE_STUDY_PROJECTS = ALL_PROJECTS.filter((p) => ['erwin', 'tag', 'velo'].includes(p.id));

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeHtmlAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function stripHtmlTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function clampAnswerParagraph(text) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length >= 40 && clean.length <= 320) return clean;
  if (clean.length > 320) {
    const sliced = clean.slice(0, 316);
    const lastStop = Math.max(sliced.lastIndexOf('.'), sliced.lastIndexOf(' '));
    const trimmed = (lastStop > 200 ? sliced.slice(0, lastStop) : sliced).trim();
    return trimmed.endsWith('.') ? trimmed : `${trimmed}...`;
  }
  return `${clean} Built by Senior Product Designer Igor Yukhnin.`;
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
    structuredData,
    rootHtml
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

  // Replace Twitter Tags
  html = html.replace(/<meta\s+(?:name|property)=["']twitter:title["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:title" content="${safeTitle}" />`);
  html = html.replace(/<meta\s+(?:name|property)=["']twitter:description["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:description" content="${safeDesc}" />`);
  html = html.replace(/<meta\s+(?:name|property)=["']twitter:image["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:image" content="${safeImg}" />`);
  html = html.replace(/<meta\s+(?:name|property)=["']twitter:image:alt["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:image:alt" content="${safeAlt}" />`);

  // Inject route-specific JSON-LD before </head>
  if (structuredData) {
    const jsonLdScript = `\n    <script type="application/ld+json">\n${JSON.stringify(structuredData, null, 2)}\n    </script>\n  </head>`;
    html = html.replace(/<\/head>/i, jsonLdScript);
  }

  // Inject static semantic HTML inside <div id="root">...</div> (safely replaced by React createRoot on hydration)
  if (rootHtml) {
    html = html.replace(
      /<div\s+id=["']root["']\s*>\s*<\/div>/i,
      `<div id="root">${rootHtml}</div>`
    );
  }

  return html;
}

function renderShell(mainHtml) {
  return `
<div style="min-height:100vh;background:#080808;color:#f5f5f5;font-family:'Inter',system-ui,sans-serif;line-height:1.65;padding:32px 24px 64px;max-width:960px;margin:0 auto;">
  <header style="border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:20px;margin-bottom:40px;display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;align-items:center;">
    <a href="/" style="color:#ffffff;text-decoration:none;font-weight:700;letter-spacing:-0.02em;">yukhnin_design</a>
    <nav aria-label="Primary Navigation" style="display:flex;flex-wrap:wrap;gap:18px;font-size:14px;">
      <a href="/" style="color:#d4d4d4;text-decoration:none;">Home</a>
      <a href="/case-study/erwin" style="color:#d4d4d4;text-decoration:none;">Erwin Data Modeler</a>
      <a href="/case-study/tag" style="color:#d4d4d4;text-decoration:none;">TAG Radar App</a>
      <a href="/about" style="color:#d4d4d4;text-decoration:none;">About</a>
      <a href="/journal" style="color:#d4d4d4;text-decoration:none;">Journal</a>
      <a href="/book" style="color:#ff6900;text-decoration:none;">Book a Call</a>
    </nav>
  </header>
  <main>
    ${mainHtml}
  </main>
  <footer style="border-top:1px solid rgba(255,255,255,0.12);margin-top:56px;padding-top:24px;font-size:14px;color:#9f9f9f;display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;">
    <span>Igor Yukhnin — Senior Product Designer (Berlin &amp; Worldwide)</span>
    <div style="display:flex;flex-wrap:wrap;gap:16px;">
      <a href="/about" style="color:#d4d4d4;">About</a>
      <a href="/journal" style="color:#d4d4d4;">Journal</a>
      <a href="/book" style="color:#d4d4d4;">Book a Call</a>
      <a href="https://www.linkedin.com/in/igor-yukhnin/" style="color:#d4d4d4;">LinkedIn</a>
      <a href="https://app.notion.com/p/yukhnin-product-designer/Igor-Yukhnin-Portfolio-3f7058457ecc8015ad94d81518453a3f" style="color:#d4d4d4;">Notion Portfolio</a>
    </div>
  </footer>
</div>`.trim();
}

function buildHomepageContent() {
  const erwin = CASE_STUDY_PROJECTS.find((p) => p.id === 'erwin');
  const tag = CASE_STUDY_PROJECTS.find((p) => p.id === 'tag');
  const tVani = TESTIMONIALS.find((t) => t.id === '9');
  const tJosh = TESTIMONIALS.find((t) => t.id === '4');
  const tJoe = TESTIMONIALS.find((t) => t.id === '5');
  const tJen = TESTIMONIALS.find((t) => t.id === '7');

  const h1Answer = clampAnswerParagraph(
    'yukhnin_design is the portfolio of Igor Yukhnin, a Berlin-based Senior Product Designer with 12+ years in B2B SaaS, fintech, healthcare, and enterprise UX.'
  );
  const h2Specialize = clampAnswerParagraph(
    'Igor Yukhnin turns data-heavy enterprise and consumer workflows into intuitive interfaces and scalable design systems that speed up engineering delivery.'
  );
  const h2Erwin = clampAnswerParagraph(
    'For Quest Software’s 30-year-old Erwin Data Modeler, Igor led the UI redesign and unified a 220+ component design system, cutting design-to-development time by 20–30%.'
  );
  const h2Tag = clampAnswerParagraph(
    'For Ainstein’s TAG One sports radar, Igor served as sole product designer from brand identity to shipped iOS, Android, and Apple Watch apps.'
  );
  const h2Services = clampAnswerParagraph(
    'Available capabilities cover end-to-end product design, multi-platform design systems, UX architecture for data products, and interactive prototyping.'
  );
  const h2Testimonials = clampAnswerParagraph(
    'Engineering directors, founders, and UX research leads credit Igor for reducing UI debt, accelerating sprints, and clarifying complex workflows.'
  );
  const h2Next = clampAnswerParagraph(
    'Prospective teams can explore full career history on the About page, read field notes in the Journal, or book a 30-minute intro call online.'
  );

  const html = renderShell(`
    <section>
      <h1>What is yukhnin_design?</h1>
      <p>${escapeHtml(h1Answer)}</p>
      <p>Over 12 years across enterprise consulting and independent product launches, Igor has partnered with engineering and product teams across Europe and the United States—including Quest Software, Syntellis, Aktana, Sun Express, Bushnell/RCBS, and Ainstein—to modernize legacy tools and launch zero-to-one digital products.</p>
    </section>

    <section>
      <h2>What does Igor Yukhnin specialize in?</h2>
      <p>${escapeHtml(h2Specialize)}</p>
      <p>Trained originally in architecture and BIM technologies before transitioning into software, Igor approaches product design structurally: unifying design tokens, component libraries, accessibility baselines, and information hierarchy before polishing isolated screens.</p>
      <ul>
        <li><strong>Enterprise SaaS &amp; Data Platforms:</strong> Restructuring dense workflows, multi-panel workspaces, property inspectors, and complex tables without breaking expert habits.</li>
        <li><strong>Scalable Design Systems:</strong> Architecting tokenized Figma component libraries paired with layout construction kits that cut implementation bottlenecks by 30–40%.</li>
        <li><strong>Zero-to-One &amp; Connected Hardware UX:</strong> Defining brand identity, mobile interaction patterns, and Bluetooth pairing flows across iOS, Android, and Apple Watch.</li>
      </ul>
    </section>

    <section>
      <h2>What is the Erwin Data Modeler case study?</h2>
      <p>${escapeHtml(h2Erwin)}</p>
      <p>${escapeHtml(erwin.aboutParagraphs[0])} Over a 7-month engagement with Exadel and Quest Software, Igor redesigned the legacy UI, unified design tokens and 220+ reusable UI components across 6 surface types (canvases, dialogs, property panels, tables, toolbars, and admin screens), and embedded WCAG accessibility baselines into every component. <a href="/case-study/erwin">Read the Erwin Data Modeler case study</a>.</p>
    </section>

    <section>
      <h2>What is the TAG Radar Mobile App case study?</h2>
      <p>${escapeHtml(h2Tag)}</p>
      <p>${escapeHtml(tag.aboutParagraphs[0])} Starting from a brand refresh before touching UI screens, Igor streamlined onboarding from 10 screens down to 6, designed sub-3-second Bluetooth radar pairing, and structured a high-contrast outdoor dashboard readable in bright sunlight. <a href="/case-study/tag">Read the TAG Radar Mobile App case study</a>.</p>
    </section>

    <section>
      <h2>What design services are available?</h2>
      <p>${escapeHtml(h2Services)}</p>
      <ul>
        <li><strong>Design:</strong> ${escapeHtml(SKILLS[0].items.join(', '))}.</li>
        <li><strong>Tools:</strong> ${escapeHtml(SKILLS[1].items.join(', '))}.</li>
        <li><strong>Strategy:</strong> ${escapeHtml(SKILLS[2].items.join(', '))}.</li>
      </ul>
    </section>

    <section>
      <h2>What do clients say about working with Igor Yukhnin?</h2>
      <p>${escapeHtml(h2Testimonials)}</p>
      <blockquote>
        <p>${escapeHtml(tVani.content.join(' '))} — <strong>${escapeHtml(tVani.name)}</strong>, ${escapeHtml(tVani.position)}</p>
      </blockquote>
      <blockquote>
        <p>${escapeHtml(tJosh.content.join(' '))} — <strong>${escapeHtml(tJosh.name)}</strong>, ${escapeHtml(tJosh.position)}</p>
      </blockquote>
      <blockquote>
        <p>${escapeHtml(tJoe.content.join(' '))} — <strong>${escapeHtml(tJoe.name)}</strong>, ${escapeHtml(tJoe.position)}</p>
      </blockquote>
      <blockquote>
        <p>${escapeHtml(tJen.content.join(' '))} — <strong>${escapeHtml(tJen.name)}</strong>, ${escapeHtml(tJen.position)}</p>
      </blockquote>
    </section>

    <section>
      <h2>How to book an intro call or read the journal?</h2>
      <p>${escapeHtml(h2Next)}</p>
      <ul>
        <li><a href="/about">About Igor Yukhnin</a> — 12+ years of experience at Exadel, iDEUS, Ciklum, and freelance product launches.</li>
        <li><a href="/book">Book a 30-minute intro call</a> — Discuss full-time Senior Product Designer roles, design systems consulting, or product advisory.</li>
        <li><a href="/journal">Product Design Journal</a> — Articles including <a href="/journal/i-wanted-to-build-a-website-entirely-with-ai-then-i-opened-figma">building a portfolio with AI and Figma</a> and <a href="/journal/from-zero-to-hardware-sync-designing-bluetooth-experience-tag-sports">designing Bluetooth UX for TAG Sports</a>.</li>
      </ul>
    </section>
  `);

  const md = `# yukhnin_design — Senior Product Designer

> Berlin-based Senior Product Designer with 12+ years in B2B SaaS, fintech, healthcare, enterprise UX, and scalable design systems.

## What is yukhnin_design?

${h1Answer}

Over 12 years across enterprise consulting and independent product launches, Igor has partnered with engineering and product teams across Europe and the United States—including Quest Software, Syntellis, Aktana, Sun Express, Bushnell/RCBS, and Ainstein.

## What does Igor Yukhnin specialize in?

${h2Specialize}

- **Enterprise SaaS & Data Platforms**: Restructuring dense workflows, multi-panel workspaces, property inspectors, and complex tables without breaking expert habits.
- **Scalable Design Systems**: Architecting tokenized Figma component libraries and layout construction kits that cut implementation bottlenecks by 30–40%.
- **Zero-to-One & Connected Hardware UX**: Defining brand identity, mobile interaction patterns, and Bluetooth pairing flows across iOS, Android, and Apple Watch.

## Featured Case Studies

### Erwin Data Modeler (Quest Software)
${h2Erwin}
- URL: ${baseUrl}/case-study/erwin

### TAG Radar Mobile App (Ainstein)
${h2Tag}
- URL: ${baseUrl}/case-study/tag

## Client Testimonials

- **${tVani.name}** (${tVani.position}): ${tVani.content.join(' ')}
- **${tJosh.name}** (${tJosh.position}): ${tJosh.content.join(' ')}
- **${tJoe.name}** (${tJoe.position}): ${tJoe.content.join(' ')}
- **${tJen.name}** (${tJen.position}): ${tJen.content.join(' ')}

## Key Pages

- [About Igor Yukhnin](${baseUrl}/about)
- [Book an Intro Call](${baseUrl}/book)
- [Journal](${baseUrl}/journal)
- [Erwin Data Modeler Case Study](${baseUrl}/case-study/erwin)
- [TAG Radar Mobile App Case Study](${baseUrl}/case-study/tag)
`;

  return { html, md };
}

function buildCaseStudyContent(project) {
  const overview = clampAnswerParagraph(project.aboutParagraphs?.[0] || project.description);
  const challenge = clampAnswerParagraph(project.challengeText || project.description);
  const solution = clampAnswerParagraph(project.solutionText || project.designApproachText || project.description);
  const resultsSummary = clampAnswerParagraph(
    project.resultsIntro || `${project.title} delivered measurable improvements in product clarity, system consistency, and engineering velocity.`
  );

  const statsHtml = (project.stats || [])
    .map((s) => `<li><strong>${escapeHtml(s.value)}:</strong> ${escapeHtml(s.label)}</li>`)
    .join('');

  const solutionCardsHtml = (project.solutionCards || [])
    .map((c) => `<li><strong>${escapeHtml(c.title)} (${escapeHtml(c.subtitle)}):</strong> ${escapeHtml(c.text)}</li>`)
    .join('');

  const contributionHtml = (project.contributionCards || [])
    .map((c) => `<li><strong>${escapeHtml(c.title)}:</strong> ${escapeHtml(c.desc)}</li>`)
    .join('');

  const resultsHtml = (project.resultsItems || [])
    .map((r) => `<li><strong>${escapeHtml(r.badge)} (${escapeHtml(r.tag || '')}):</strong> ${escapeHtml(r.text)}</li>`)
    .join('');

  const learningsHtml = (project.learnings || [])
    .map((l) => `<li><strong>${escapeHtml(l.num)} — ${escapeHtml(l.tag)}:</strong> ${escapeHtml(l.text)}</li>`)
    .join('');

  const html = renderShell(`
    <section>
      <h1>${escapeHtml(project.title)} — Case Study</h1>
      <p>${escapeHtml(overview)}</p>
      <p><strong>Role:</strong> ${escapeHtml(project.role)} · <strong>Client:</strong> ${escapeHtml(project.client || project.company)} · <strong>Duration:</strong> ${escapeHtml(project.duration || project.year)} · <strong>Scope:</strong> ${escapeHtml(project.scope || project.tags.join(', '))}</p>
      ${statsHtml ? `<ul>${statsHtml}</ul>` : ''}
    </section>

    <section>
      <h2>What was the design challenge?</h2>
      <p>${escapeHtml(challenge)}</p>
      ${project.challengeFollowup ? `<p>${escapeHtml(project.challengeFollowup)}</p>` : ''}
    </section>

    <section>
      <h2>How was the solution structured?</h2>
      <p>${escapeHtml(solution)}</p>
      ${solutionCardsHtml ? `<ul>${solutionCardsHtml}</ul>` : ''}
    </section>

    ${contributionHtml ? `
    <section>
      <h2>What did Igor Yukhnin deliver?</h2>
      <p>${escapeHtml(clampAnswerParagraph(project.contributionIntro || overview))}</p>
      <ul>${contributionHtml}</ul>
    </section>` : ''}

    <section>
      <h2>What were the key results and learnings?</h2>
      <p>${escapeHtml(resultsSummary)}</p>
      ${resultsHtml ? `<ul>${resultsHtml}</ul>` : ''}
      ${learningsHtml ? `<ul>${learningsHtml}</ul>` : ''}
      <p><a href="/">Back to all case studies</a> · <a href="/book">Book an intro call</a></p>
    </section>
  `);

  const mdLines = [
    `# ${project.title} — Case Study`,
    '',
    `> ${project.description}`,
    '',
    `- **Role**: ${project.role}`,
    `- **Client**: ${project.client || project.company}`,
    `- **Timeline**: ${project.year}${project.duration ? ` (${project.duration})` : ''}`,
    `- **Scope**: ${project.scope || project.tags.join(', ')}`,
    project.website ? `- **Product URL**: ${project.website}` : '',
    '',
    '## Overview',
    ...(project.aboutParagraphs || [project.description]).map((p) => `\n${p}`),
    '',
    project.stats && project.stats.length ? '## Key Metrics\n' + project.stats.map((s) => `- **${s.value}**: ${s.label}`).join('\n') : '',
    '',
    '## Challenge',
    project.challengeText || project.description,
    project.challengeFollowup ? `\n${project.challengeFollowup}` : '',
    '',
    '## Solution',
    project.solutionText || project.designApproachText || project.description,
    ...(project.solutionCards || []).map((c) => `- **${c.title} (${c.subtitle})**: ${c.text}`),
    '',
    (project.contributionCards && project.contributionCards.length) ? '## Contribution\n' + (project.contributionIntro ? `${project.contributionIntro}\n\n` : '') + project.contributionCards.map((c) => `- **${c.title}**: ${c.desc}`).join('\n') : '',
    '',
    (project.resultsItems && project.resultsItems.length) ? '## Results\n' + project.resultsItems.map((r) => `- **${r.badge}** (${r.tag || 'Impact'}): ${r.text}`).join('\n') : '',
    '',
    (project.learnings && project.learnings.length) ? '## Key Learnings\n' + project.learnings.map((l) => `- **${l.tag}**: ${l.text}`).join('\n') : '',
    '',
    `Canonical URL: ${baseUrl}/case-study/${project.id}`
  ].filter((line) => line !== undefined);

  return { html, md: mdLines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n' };
}

function buildAboutContent() {
  const h1Ans = clampAnswerParagraph(
    'Igor Yukhnin is a Berlin-based Senior Product Designer with 12+ years of experience transforming complex B2B SaaS, fintech, and healthcare software into clear design systems.'
  );
  const h2Bg = clampAnswerParagraph(
    'Originally trained as an architect specializing in BIM technologies in Kharkiv, Igor transitioned to digital product design in 2013 and now leads enterprise UX initiatives.'
  );
  const h2Exp = clampAnswerParagraph(
    'From 2019 to 2026 at Exadel, Igor led design systems and UX modernization for Quest Software, Syntellis, Aktana, Sun Express, and Bushnell/RCBS.'
  );

  const html = renderShell(`
    <section>
      <h1>About Igor Yukhnin</h1>
      <p>${escapeHtml(h1Ans)}</p>
      <p>12+ years in, my focus is turning ambiguous, data-heavy problems into scalable systems that move real business metrics—conversion, adoption, retention, and engineering efficiency.</p>
    </section>

    <section>
      <h2>What is Igor Yukhnin’s background?</h2>
      <p>${escapeHtml(h2Bg)}</p>
      <p>After graduating from the Faculty of Architecture at O. M. Beketov National University of Urban Economy in Kharkiv in 2010 and working two years in BIM modeling at Ciklum (Vicosoftware), Igor spent five years at iDEUS shipping 100+ web, MedTech, fintech, and CRM interfaces before joining Exadel as a Senior Product Designer.</p>
    </section>

    <section>
      <h2>Where has Igor Yukhnin worked?</h2>
      <p>${escapeHtml(h2Exp)}</p>
      <ul>
        <li><strong>EXADEL (2019–2026) — Senior Product Designer:</strong> End-to-end UX strategy and tokenized design systems for Quest Software (Erwin Data Modeler, -20–30% dev time), Syntellis (-50% UI debt), Sun Express (booking time cut from 5.5 to 3 min), Aktana, and Bushnell/RCBS (-40% calculation time).</li>
        <li><strong>Freelance &amp; Independent Products (2019–Present):</strong> Zero-to-one product design for Ainstein (TAG Sports radar app across iOS, Android, and Apple Watch), Code IT, and Boyko Photography.</li>
        <li><strong>iDEUS (2013–2019) — UI/UX Designer:</strong> Shipped 100+ scalable interfaces across enterprise CRM, MedTech, fintech, and e-commerce.</li>
        <li><strong>CIKLUM / Vicosoftware (2010–2012) — 3D Modeler &amp; Tester:</strong> Architectural 3D virtual construction and BIM coordination.</li>
      </ul>
      <p><a href="/case-study/erwin">View Erwin Case Study</a> · <a href="/case-study/tag">View TAG Case Study</a> · <a href="/book">Book a Call</a></p>
    </section>
  `);

  const md = `# About Igor Yukhnin — Senior Product Designer

> ${h1Ans}

## Background

${h2Bg}

After graduating in Architecture in 2010 and working in BIM modeling at Ciklum, Igor moved into UI/UX design at iDEUS (2013–2019) and then Senior Product Designer roles at Exadel (2019–2026).

## Experience & Client Impact

### EXADEL (2019 — 2026) — Senior Product Designer
- **Quest Software (Erwin Data Modeler)**: Redesigned the legacy UI and unified a 220+ component design system, cutting design-to-development time by 20–30%.
- **Syntellis**: Cross-platform design system cutting front-end implementation time by 35–40% and UI design debt by ~50%.
- **Sun Express**: Flight booking redesign reducing booking time from 5.5 to 3 minutes and raising task success by ~30%.
- **Aktana**: Life sciences SaaS & B2B/B2C hospital applications, cutting task completion time by 15%.
- **Bushnell / RCBS**: Cross-platform mobile IoT & ballistic calculators, reducing calculation time by 40% and input errors by 25%.

### Freelance & Independent Projects (2019 — Present)
- **Ainstein (TAG Sports)**: Sole designer from brand to shipped iOS, Android, and Apple Watch companion apps.

### iDEUS (2013 — 2019) — UI/UX Designer
- Shipped 100+ digital solutions across enterprise CRM, MedTech, fintech, and e-commerce.

Canonical URL: ${baseUrl}/about
`;

  return { html, md };
}

function buildBookContent() {
  const h1Ans = clampAnswerParagraph(
    'Schedule a 30-minute intro call with Igor Yukhnin to discuss Senior Product Designer roles, B2B SaaS UX architecture, or scalable design systems.'
  );
  const h2Topics = clampAnswerParagraph(
    'Calls cover your product roadmap, UX complexity or design-system bottlenecks, past case studies, and immediate next steps without sales pressure.'
  );

  const html = renderShell(`
    <section>
      <h1>Book an Intro Call with Igor Yukhnin</h1>
      <p>${escapeHtml(h1Ans)}</p>
      <p>Available for full-time Senior / Lead Product Designer roles and select design systems or zero-to-one consulting engagements across Europe, the UK, and North America.</p>
    </section>

    <section>
      <h2>What can we cover on a 30-minute call?</h2>
      <p>${escapeHtml(h2Topics)}</p>
      <ul>
        <li>Product design team fit and leadership across data-heavy enterprise SaaS, fintech, or healthcare platforms.</li>
        <li>Design system architecture, token strategy, and accelerating front-end velocity by 30–40%.</li>
        <li>Zero-to-one mobile and connected hardware experiences from brand identity to launch.</li>
      </ul>
      <p>Direct email: <a href="mailto:igorocksta@gmail.com">igorocksta@gmail.com</a> · <a href="/case-study/erwin">Erwin Case Study</a> · <a href="/about">About Igor Yukhnin</a></p>
    </section>
  `);

  const md = `# Book an Intro Call — Igor Yukhnin

> ${h1Ans}

## What we can cover

${h2Topics}

- Full-time Senior / Lead Product Designer opportunities (Berlin / remote across Europe & US)
- Design system architecture and engineering handoff optimization
- Complex B2B SaaS, fintech, healthcare, and mobile hardware companion UX

## Direct Contact

- Email: igorocksta@gmail.com
- LinkedIn: https://www.linkedin.com/in/igor-yukhnin/
- Online Booking Page: ${baseUrl}/book
`;

  return { html, md };
}

function buildJournalIndexContent() {
  const h1Ans = clampAnswerParagraph(
    'Essays and field notes by Igor Yukhnin covering practical product design, AI-assisted workflows, Figma craft, and connected hardware UX.'
  );

  const articlesListHtml = JOURNAL_POSTS.map((post) => `
    <article>
      <h2>${escapeHtml(post.title)}</h2>
      <p>${escapeHtml(clampAnswerParagraph(post.excerpt))}</p>
      <p>${escapeHtml(post.date)} · ${escapeHtml(post.readingTime)} · <a href="/journal/${escapeHtmlAttr(post.slug)}">Read full article</a></p>
    </article>
  `).join('');

  const html = renderShell(`
    <section>
      <h1>Journal — Product Design, AI &amp; Systems</h1>
      <p>${escapeHtml(h1Ans)}</p>
    </section>
    ${articlesListHtml}
  `);

  const md = `# Journal — Product Design, AI & Systems

> ${h1Ans}

## Articles

${JOURNAL_POSTS.map((post) => `### [${post.title}](${baseUrl}/journal/${post.slug})\n- **Published**: ${post.date} (${post.readingTime})\n- **Category**: ${post.category}\n- **Summary**: ${post.excerpt}\n`).join('\n')}
Canonical URL: ${baseUrl}/journal
`;

  return { html, md };
}

function buildJournalArticleContent(post) {
  const leadParagraphs = Array.isArray(post.content?.lead)
    ? post.content.lead
    : (post.content?.lead ? [post.content.lead] : [post.excerpt]);

  const h1Ans = clampAnswerParagraph(post.subtitle || post.excerpt || leadParagraphs[0]);

  const sectionsHtml = (post.content?.sections || []).map((sec) => {
    const firstPara = sec.paragraphs?.[0] ? clampAnswerParagraph(sec.paragraphs[0]) : '';
    const remainingParas = (sec.paragraphs || []).slice(sec.heading ? 1 : 0).map((p) => `<p>${escapeHtml(p)}</p>`).join('');
    const bulletsHtml = (sec.bulletPoints && sec.bulletPoints.length)
      ? `<ul>${sec.bulletPoints.map((b) => typeof b === 'string'
        ? `<li>${escapeHtml(b)}</li>`
        : `<li><strong>${escapeHtml(b.title || '')}:</strong> ${escapeHtml(b.text)}</li>`).join('')}</ul>`
      : '';
    const quoteHtml = sec.quote ? `<blockquote><p>${escapeHtml(sec.quote)}</p></blockquote>` : '';

    return `
      <section>
        ${sec.heading ? `<h2>${escapeHtml(sec.heading)}</h2>` : ''}
        ${sec.heading && firstPara ? `<p>${escapeHtml(firstPara)}</p>` : ''}
        ${remainingParas}
        ${bulletsHtml}
        ${quoteHtml}
      </section>
    `;
  }).join('');

  const takeawaysHtml = (post.content?.takeaways && post.content.takeaways.length)
    ? `<section>
        <h2>Key Takeaways</h2>
        <p>${escapeHtml(clampAnswerParagraph(`Summary takeaways from "${post.title}" by Senior Product Designer Igor Yukhnin.`))}</p>
        <ul>${post.content.takeaways.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
      </section>`
    : '';

  const html = renderShell(`
    <article>
      <h1>${escapeHtml(post.title)}</h1>
      <p>${escapeHtml(h1Ans)}</p>
      <p>By Igor Yukhnin · ${escapeHtml(post.date)} · ${escapeHtml(post.readingTime)} · ${escapeHtml(post.category)}</p>
      ${leadParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
      ${sectionsHtml}
      ${takeawaysHtml}
      <p><a href="/journal">Back to Journal</a> · <a href="/">Portfolio Home</a></p>
    </article>
  `);

  const mdSections = (post.content?.sections || []).map((sec) => {
    const lines = [];
    if (sec.heading) lines.push(`## ${sec.heading}\n`);
    (sec.paragraphs || []).forEach((p) => lines.push(`${p}\n`));
    if (sec.bulletPoints) {
      sec.bulletPoints.forEach((b) => {
        lines.push(typeof b === 'string' ? `- ${b}` : `- **${b.title}**: ${b.text}`);
      });
      lines.push('');
    }
    if (sec.quote) lines.push(`> ${sec.quote}\n`);
    return lines.join('\n');
  }).join('\n');

  const mdTakeaways = (post.content?.takeaways && post.content.takeaways.length)
    ? `## Key Takeaways\n\n${post.content.takeaways.map((t) => `- ${t}`).join('\n')}\n`
    : '';

  const md = `# ${post.title}

> ${post.subtitle || post.excerpt}

- **Author**: Igor Yukhnin
- **Date**: ${post.date} (${post.readingTime})
- **Category**: ${post.category}
- **Canonical URL**: ${baseUrl}/journal/${post.slug}

${leadParagraphs.join('\n\n')}

${mdSections}
${mdTakeaways}`.replace(/\n{3,}/g, '\n\n').trim() + '\n';

  return { html, md };
}

function generateProjectHtml(baseHtml, project) {
  const canonicalUrl = `${baseUrl}/case-study/${project.id}`;
  const pageTitle = `${project.title} — Case Study | Igor Yukhnin`;
  const metaDescription = `Case Study: ${project.description}`;
  const dedicatedOgPath = `/og-case-study-${project.id}.png`;
  const ogSourcePath = fs.existsSync(path.join(__dirname, '../public', dedicatedOgPath.replace(/^\//, '')))
    ? dedicatedOgPath
    : (project.bannerImage || project.image);
  const imageUrl = `${baseUrl}${encodeURI(ogSourcePath)}`;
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

  const { html: rootHtml, md } = buildCaseStudyContent(project);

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

  const html = applySeoTags(baseHtml, {
    canonicalUrl,
    pageTitle,
    metaDescription,
    imageUrl,
    imageAlt: `${project.title} — UX/UI Case Study Preview`,
    ogType: 'article',
    keywords,
    structuredData,
    rootHtml
  });

  return { html, md };
}

function writeStaticRoute(targetDir, relRoute, html) {
  const cleanRel = relRoute.replace(/^\/+/, '');
  const dir = path.join(targetDir, cleanRel);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
}

function writeMarkdownFile(targetDir, relPath, markdown) {
  const fullPath = path.join(targetDir, 'md', relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, markdown, 'utf8');
}

function verifyHomepageHtml(html) {
  const descMatch = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i);
  const desc = descMatch ? descMatch[1] : '';
  if (desc.length < 50 || desc.length > 160) {
    throw new Error(`[seo-gen] Homepage meta description length ${desc.length} is outside 50-160 chars.`);
  }

  const mainMatch = html.match(/<main>([\s\S]*?)<\/main>/i);
  if (!mainMatch) {
    throw new Error('[seo-gen] Homepage HTML is missing <main> content inside #root.');
  }

  const mainText = stripHtmlTags(mainMatch[1]);
  const words = mainText.split(/\s+/).filter(Boolean);
  if (words.length < 350) {
    throw new Error(`[seo-gen] Homepage <main> has only ${words.length} words (expected >= 350).`);
  }

  // Verify every <h1> and <h2> is immediately followed by a <p> of 40-320 chars
  const headingRegex = /<(h[12])[^>]*>([\s\S]*?)<\/\1>\s*<p[^>]*>([\s\S]*?)<\/p>/gi;
  const allHeadings = (mainMatch[1].match(/<(h[12])[^>]*>[\s\S]*?<\/\1>/gi) || []).length;
  let matchedHeadings = 0;
  let match;
  while ((match = headingRegex.exec(mainMatch[1])) !== null) {
    matchedHeadings++;
    const pText = stripHtmlTags(match[3]);
    if (pText.length < 40 || pText.length > 320) {
      throw new Error(`[seo-gen] Answer <p> after <${match[1]}> is ${pText.length} chars (must be 40-320): "${pText}"`);
    }
  }
  if (matchedHeadings !== allHeadings) {
    throw new Error(`[seo-gen] Found ${allHeadings} headings (h1/h2) in <main>, but only ${matchedHeadings} had an immediate <p> answer.`);
  }

  const links = html.match(/<a\s+[^>]*href=["']\/[^"']*["']/gi) || [];
  if (links.length < 4) {
    throw new Error(`[seo-gen] Expected >= 4 crawlable internal <a href> links, found ${links.length}.`);
  }

  console.log(`[seo-gen] Verified homepage HTML: ${words.length} words in <main>, ${matchedHeadings}/${allHeadings} headings have 40-320 char answer <p>, meta description ${desc.length} chars, ${links.length} internal links.`);
}

function processDirectory(targetDir) {
  const indexPath = path.join(targetDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    console.warn(`[seo-gen] No index.html found at ${indexPath}`);
    return;
  }

  // Read pristine Vite-built index.html BEFORE injecting homepage #root HTML
  const baseHtml = fs.readFileSync(indexPath, 'utf8');
  const defaultOgImage = `${baseUrl}/og-image-hero.png?v=21`;

  // 0. Homepage (/ -> dist/index.html + dist/md/index.md)
  const homeContent = buildHomepageContent();
  const homeHtml = baseHtml.replace(
    /<div\s+id=["']root["']\s*>\s*<\/div>/i,
    `<div id="root">${homeContent.html}</div>`
  );
  verifyHomepageHtml(homeHtml);
  fs.writeFileSync(indexPath, homeHtml, 'utf8');
  writeMarkdownFile(targetDir, 'index.md', homeContent.md);
  console.log('[seo-gen] Updated root index.html with SSR semantic text & generated md/index.md');

  // 1. Case Study pages (/case-study/:id and /work/:id)
  CASE_STUDY_PROJECTS.forEach((project) => {
    const { html, md } = generateProjectHtml(baseHtml, project);
    writeStaticRoute(targetDir, `case-study/${project.id}`, html);
    writeStaticRoute(targetDir, `work/${project.id}`, html);
    writeMarkdownFile(targetDir, `case-study/${project.id}.md`, md);
    writeMarkdownFile(targetDir, `work/${project.id}.md`, md);
    console.log(`[seo-gen] Generated static SEO HTML & Markdown for ${project.id}`);
  });

  // 2. About page (/about)
  const aboutContent = buildAboutContent();
  const aboutHtml = applySeoTags(baseHtml, {
    canonicalUrl: `${baseUrl}/about`,
    pageTitle: 'About Igor Yukhnin — Senior Product Designer',
    metaDescription: 'Berlin-based Senior Product Designer with 12+ years in B2B SaaS, fintech, healthcare & enterprise UX. Exadel, Quest Software, Syntellis, and independent products.',
    imageUrl: defaultOgImage,
    imageAlt: 'About Igor Yukhnin — Senior Product Designer',
    ogType: 'profile',
    rootHtml: aboutContent.html
  });
  writeStaticRoute(targetDir, 'about', aboutHtml);
  writeMarkdownFile(targetDir, 'about.md', aboutContent.md);

  // 3. Book a Call page (/book)
  const bookContent = buildBookContent();
  const bookHtml = applySeoTags(baseHtml, {
    canonicalUrl: `${baseUrl}/book`,
    pageTitle: 'Book an Intro Call — Igor Yukhnin | Senior Product Designer',
    metaDescription: 'Schedule a 30-minute intro call with Igor Yukhnin to discuss product design, B2B SaaS workflows, design systems, or advisory.',
    imageUrl: defaultOgImage,
    imageAlt: 'Book an Intro Call — Igor Yukhnin',
    ogType: 'website',
    rootHtml: bookContent.html
  });
  writeStaticRoute(targetDir, 'book', bookHtml);
  writeMarkdownFile(targetDir, 'book.md', bookContent.md);

  // 4. Journal index (/journal)
  const journalContent = buildJournalIndexContent();
  const journalHtml = applySeoTags(baseHtml, {
    canonicalUrl: `${baseUrl}/journal`,
    pageTitle: 'Journal — Product Design, AI & Systems | Igor Yukhnin',
    metaDescription: 'Essays and field notes by Igor Yukhnin on product design, AI-assisted workflows, Figma systems, and designing connected hardware experiences.',
    imageUrl: defaultOgImage,
    imageAlt: 'Igor Yukhnin Journal',
    ogType: 'website',
    rootHtml: journalContent.html
  });
  writeStaticRoute(targetDir, 'journal', journalHtml);
  writeMarkdownFile(targetDir, 'journal.md', journalContent.md);

  // 5. Journal article pages (/journal/:slug)
  JOURNAL_POSTS.forEach((article) => {
    const canonicalUrl = `${baseUrl}/journal/${article.slug}`;
    const dedicatedJournalOg = `/og-journal-${article.id}.png`;
    const journalOgPath = fs.existsSync(path.join(__dirname, '../public', dedicatedJournalOg.replace(/^\//, '')))
      ? dedicatedJournalOg
      : article.image;
    const articleImageUrl = `${baseUrl}${encodeURI(journalOgPath)}`;
    const articleContent = buildJournalArticleContent(article);
    const articleHtml = applySeoTags(baseHtml, {
      canonicalUrl,
      pageTitle: `${article.title} — Igor Yukhnin Journal`,
      metaDescription: article.excerpt,
      imageUrl: articleImageUrl,
      imageAlt: article.title,
      ogType: 'article',
      structuredData: {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": article.title,
        "description": article.excerpt,
        "image": articleImageUrl,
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
      },
      rootHtml: articleContent.html
    });
    writeStaticRoute(targetDir, `journal/${article.slug}`, articleHtml);
    writeMarkdownFile(targetDir, `journal/${article.slug}.md`, articleContent.md);
    console.log(`[seo-gen] Generated static SEO HTML & Markdown for journal/${article.slug}`);
  });
}

['dist', 'build'].forEach((dir) => {
  const targetDir = path.join(__dirname, '..', dir);
  if (fs.existsSync(targetDir)) {
    processDirectory(targetDir);
  }
});
