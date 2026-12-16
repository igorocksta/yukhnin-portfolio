const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const SOCIAL_COVERS = [
  { outName: 'og-case-study-erwin.png', srcRel: '../public/Erwin/Pics/laptop static.webp' },
  { outName: 'og-case-study-tag.png', srcRel: '../public/TAG splash1.webp' },
  { outName: 'og-case-study-velo.png', srcRel: '../public/Cat 1.png' },
  { outName: 'og-journal-post-1.png', srcRel: '../public/article_o.webp' },
  { outName: 'og-journal-post-3.png', srcRel: '../public/TAG splash1-card.webp' },
];

async function generateSocialCovers(targets) {
  for (const cover of SOCIAL_COVERS) {
    const srcPath = path.join(__dirname, cover.srcRel);
    if (!fs.existsSync(srcPath)) {
      console.warn(`[thumbnail-gen] Skipping missing cover source: ${srcPath}`);
      continue;
    }

    const buffer = await sharp(srcPath)
      .resize(1200, 630, { fit: 'cover', position: 'centre' })
      .png({ compressionLevel: 9, palette: true })
      .toBuffer();

    const publicOut = path.join(__dirname, '../public', cover.outName);
    fs.writeFileSync(publicOut, buffer);

    for (const relDir of targets) {
      const dir = path.join(__dirname, relDir);
      if (fs.existsSync(dir)) {
        fs.writeFileSync(path.join(dir, cover.outName), buffer);
      }
    }

    console.log(`[thumbnail-gen] Generated 1200x630 Open Graph cover ${cover.outName} (${Math.round(buffer.length / 1024)} KB)`);
  }
}

async function generateHeroThumbnail() {
  console.log('[thumbnail-gen] Processing authentic social thumbnail from thumbnail.png...');

  // Look for thumbnail.png in public directory or project root
  let sourcePath = path.join(__dirname, '../public/thumbnail.png');
  if (!fs.existsSync(sourcePath)) {
    sourcePath = path.join(__dirname, '../thumbnail.png');
  }

  if (!fs.existsSync(sourcePath)) {
    throw new Error(`[thumbnail-gen] Source thumbnail file not found at ${sourcePath}`);
  }

  const sourceBuffer = fs.readFileSync(sourcePath);
  console.log(`[thumbnail-gen] Found source thumbnail from ${path.basename(sourcePath)} (${sourceBuffer.length} bytes)`);

  // Ensure public/thumbnail.png and root thumbnail.png have the exact source file
  fs.writeFileSync(path.join(__dirname, '../public/thumbnail.png'), sourceBuffer);
  fs.writeFileSync(path.join(__dirname, '../thumbnail.png'), sourceBuffer);

  // Target paths in public - save pristine exact sourceBuffer
  const publicOg = path.join(__dirname, '../public/og-image.png');
  const publicHeroOg = path.join(__dirname, '../public/og-image-hero.png');
  const publicOg2x = path.join(__dirname, '../public/og-image-2x.png');

  fs.writeFileSync(publicOg, sourceBuffer);
  fs.writeFileSync(publicHeroOg, sourceBuffer);
  fs.writeFileSync(publicOg2x, sourceBuffer);
  console.log(`[thumbnail-gen] Saved authentic source to public/og-image.png & public/og-image-hero.png (${sourceBuffer.length} bytes)`);

  // Mirror to dist and build folders if they exist
  const targets = ['../dist', '../build'];
  for (const relDir of targets) {
    const dir = path.join(__dirname, relDir);
    if (fs.existsSync(dir)) {
      fs.writeFileSync(path.join(dir, 'thumbnail.png'), sourceBuffer);
      fs.writeFileSync(path.join(dir, 'og-image.png'), sourceBuffer);
      fs.writeFileSync(path.join(dir, 'og-image-hero.png'), sourceBuffer);
      fs.writeFileSync(path.join(dir, 'og-image-2x.png'), sourceBuffer);
      console.log(`[thumbnail-gen] Mirrored thumbnails to ${relDir}/`);
    }
  }

  await generateSocialCovers(targets);

  console.log('[thumbnail-gen] Complete! Authentic social share thumbnails generated successfully.');
}

generateHeroThumbnail().catch(err => {
  console.error('[thumbnail-gen] Error generating hero thumbnail:', err);
  process.exit(1);
});
