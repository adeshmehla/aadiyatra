/**
 * Build-time SEO & SSR Prerender Post-Processor for Rawaana (https://rawaana.in)
 * 1. Builds src/entry-server.tsx cleanly via Vite SSR bundler into dist-ssr/
 * 2. Renders real HTML (h1, headings, packages, internal links, FAQs) into static HTML files in dist/
 * 3. Writes per-route <title>, <meta name="description">, <link rel="canonical">, OG/Twitter tags, and JSON-LD
 * 4. Emits dist/sitemap.xml, dist/robots.txt, dist/llms.txt, and dist/.well-known/security.txt
 * 5. Cleans up temporary dist-ssr/
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build as viteBuild } from 'vite';

const ROOT_DIR = path.resolve(process.cwd());
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const SSR_DIR = path.join(ROOT_DIR, 'dist-ssr');
const TODAY = new Date().toISOString().split('T')[0];

function escapeAttr(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectPageIntoTemplate(templateHtml, { urlPath, title, description, canonicalUrl, ogImage, appHtml, headExtra }) {
  let html = templateHtml;
  const safeTitle = escapeAttr(title);
  const safeDesc = escapeAttr(description);
  const safeUrl = escapeAttr(canonicalUrl);
  const safeImg = escapeAttr(ogImage);

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/?>/,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/?>/,
    `<link rel="canonical" href="${safeUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/?>/,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/?>/,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/?>/,
    `<meta property="og:url" content="${safeUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"[\s\S]*?\/?>/,
    `<meta property="og:image" content="${safeImg}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/?>/,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/?>/,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"[\s\S]*?\/?>/,
    `<meta name="twitter:image" content="${safeImg}" />`
  );

  html = html.replace('<!--SSR_HEAD_EXTRA-->', headExtra || '');
  html = html.replace('<!--SSR_OUTLET-->', appHtml || '');

  const outRel = urlPath === '/' ? 'index.html' : `${urlPath.replace(/^\/+|\/+$/g, '')}/index.html`;
  const outPath = path.join(DIST_DIR, outRel);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf8');
}

function buildFaqSchema(items) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(item => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  });
}

async function main() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error('dist/index.html missing. Run vite build before postbuild-seo.');
  }

  const templateHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');

  // Compile SSR bundle cleanly
  await viteBuild({
    build: {
      ssr: 'src/entry-server.tsx',
      outDir: 'dist-ssr',
      emptyOutDir: true,
    },
    logLevel: 'silent',
  });

  const ssrEntryUrl = pathToFileURL(path.join(SSR_DIR, 'entry-server.js')).href;
  const { renderRouteHtml, PACKAGES, FAQ_ITEMS, CAB_FAQS, SITE_CONFIG } = await import(ssrEntryUrl);

  const BASE = SITE_CONFIG.siteUrl;
  const DEFAULT_IMG = `${BASE}/images/hero-image.jpg`;

  const routeConfigs = [
    {
      path: '/',
      priority: '1.0',
      changefreq: 'weekly',
      title: 'Rawaana New Delhi | Himachal & Uttarakhand Tours & Cabs',
      description:
        'Plan private cab holidays and curated hotel stays across Himachal Pradesh and Uttarakhand from New Delhi, Chandigarh, and Haridwar with transparent fares.',
      ogImage: DEFAULT_IMG,
      headExtra: `<script type="application/ld+json">${buildFaqSchema(FAQ_ITEMS)}</script>`,
    },
    {
      path: '/packages',
      priority: '0.9',
      changefreq: 'weekly',
      title: 'Himachal & Uttarakhand Tour Packages | Rawaana New Delhi',
      description:
        'Browse private cab and hotel packages for Shimla, Manali, Kasol, Dharamshala, Spiti Valley, Rishikesh, Mussoorie, and Kedarnath-Badrinath.',
      ogImage: `${BASE}/images/manalitown.jpg`,
    },
    {
      path: '/cabs',
      priority: '0.9',
      changefreq: 'weekly',
      title: 'Private Outstation Cab Booking | Rawaana New Delhi',
      description:
        'Book private Sedan, SUV, Innova Crysta, or Tempo Traveller cabs for Shimla, Manali, Spiti, Mussoorie & Rishikesh from New Delhi and Chandigarh.',
      ogImage: `${BASE}/images/shimla-image.jpg`,
      headExtra: `<script type="application/ld+json">${buildFaqSchema(CAB_FAQS)}</script>`,
    },
    {
      path: '/partners',
      priority: '0.7',
      changefreq: 'monthly',
      title: 'List Your Hotel With Rawaana | Partner Onboarding',
      description:
        'Apply to list your Himachal Pradesh or Uttarakhand hotel, homestay, or resort inside Rawaana private holiday packages.',
      ogImage: DEFAULT_IMG,
    },
    {
      path: '/about',
      priority: '0.6',
      changefreq: 'monthly',
      title: 'About Rawaana | Private Himachal & Uttarakhand Travel',
      description:
        'Learn how Rawaana coordinates private outstation cabs and curated stays across Himachal Pradesh and Uttarakhand from New Delhi.',
      ogImage: DEFAULT_IMG,
    },
    {
      path: '/contact',
      priority: '0.7',
      changefreq: 'monthly',
      title: 'Contact Rawaana New Delhi | Phone, WhatsApp & Support',
      description:
        'Reach Rawaana Travel support in New Delhi (+91 8929960060 / contact@rawaana.in) for tour quotes, custom pickups, and booking help.',
      ogImage: DEFAULT_IMG,
    },
    {
      path: '/privacy',
      priority: '0.4',
      changefreq: 'yearly',
      title: 'Privacy Policy | Rawaana Travel',
      description:
        'How Rawaana collects, uses, and protects your enquiry and cab booking information, and what we never request online.',
      ogImage: DEFAULT_IMG,
    },
    {
      path: '/terms',
      priority: '0.4',
      changefreq: 'yearly',
      title: 'Terms & Conditions | Rawaana Travel',
      description:
        'Booking terms, private vehicle policy, package inclusions/exclusions, and mountain weather notes for Rawaana trips.',
      ogImage: DEFAULT_IMG,
    },
  ];

  // Add all 8 public package detail pages
  for (const pkg of PACKAGES) {
    const pkgPath = `/package/${pkg.slug}`;
    const startPrice = pkg.priceTable?.chandigarh?.comfort || pkg.priceTable?.delhi?.comfort || 10000;
    const tripSchema = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'TouristTrip',
      name: pkg.name,
      description: `${pkg.duration} private cab and hotel tour (${pkg.route}).`,
      url: `${BASE}${pkgPath}`,
      provider: {
        '@type': 'TravelAgency',
        name: SITE_CONFIG.brandName,
        url: BASE,
        telephone: SITE_CONFIG.displayPhone,
      },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: startPrice,
        availability: 'https://schema.org/InStock',
        url: `${BASE}${pkgPath}`,
      },
    });
    routeConfigs.push({
      path: pkgPath,
      priority: '0.8',
      changefreq: 'weekly',
      title: `${pkg.name} | Rawaana New Delhi`,
      description: `${pkg.duration} private cab & stay tour covering ${pkg.route}. Starting from ₹${Number(startPrice).toLocaleString('en-IN')}/person from Chandigarh/Delhi.`,
      ogImage: `${BASE}/images/${pkg.slug.includes('spiti') ? 'spiti-valley.jpg' : pkg.slug.includes('shimla') ? 'shimla-image.jpg' : 'manalitown.jpg'}`,
      headExtra: `<script type="application/ld+json">${tripSchema}</script>`,
    });
  }

  for (const route of routeConfigs) {
    const appHtml = renderRouteHtml(route.path);
    injectPageIntoTemplate(templateHtml, {
      urlPath: route.path,
      title: route.title,
      description: route.description,
      canonicalUrl: `${BASE}${route.path === '/' ? '/' : route.path}`,
      ogImage: route.ogImage,
      appHtml,
      headExtra: route.headExtra,
    });
  }

  // Emit dist/sitemap.xml
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routeConfigs
  .map(
    r => `  <url>
    <loc>${BASE}${r.path === '/' ? '/' : r.path}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  // Emit dist/robots.txt
  const robotsTxt = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /partner
Disallow: /owner
Disallow: /api/
Disallow: /login
Disallow: /my-bookings
Disallow: /cabs/review

Sitemap: ${BASE}/sitemap.xml
`;
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8');

  // Emit dist/llms.txt (consistent facts with live site)
  const llmsPackages = PACKAGES.map(p => {
    const chd = p.priceTable?.chandigarh?.comfort || p.priceTable?.haridwar?.comfort || 0;
    const del = p.priceTable?.delhi?.comfort || 0;
    return `- [${p.name}](${BASE}/package/${p.slug}): ${p.duration}, ${p.route} — Comfort starting ₹${chd.toLocaleString('en-IN')} / ₹${del.toLocaleString('en-IN')} per person.`;
  }).join('\n');

  const llmsTxt = `# Rawaana

> Private cab tours and curated hotel stay packages across Himachal Pradesh and Uttarakhand departing from New Delhi, Chandigarh, and Haridwar.

## Brand & Contact
- Website: ${BASE}
- Base City: New Delhi, India
- Phone & WhatsApp: ${SITE_CONFIG.displayPhone}
- Email: ${SITE_CONFIG.supportEmail}
- Support Hours: ${SITE_CONFIG.operatingHours}

## Core Rules & Transparency
- Every cab and package vehicle is 100% private for the customer's group (zero shared-seat taxis).
- Published package starting fares apply to pickup & drop from Delhi or Chandigarh (and Haridwar where noted). Custom pickup cities reflect adjusted route tariffs.
- Package inclusions: accommodation, daily breakfast and dinner (lunch excluded), private cab, tolls, state entry taxes, sightseeing parking, and 1 packaged water bottle per guest per day.

## Key Pages
- [All Tour Packages](${BASE}/packages)
- [Private Outstation Cab Booking](${BASE}/cabs)
- [Hotel Partner Onboarding](${BASE}/partners)
- [About Rawaana](${BASE}/about)
- [Contact & Traveller Support](${BASE}/contact)
- [Privacy Policy](${BASE}/privacy)
- [Terms & Conditions](${BASE}/terms)

## Packages Overview
${llmsPackages}
`;
  fs.writeFileSync(path.join(DIST_DIR, 'llms.txt'), llmsTxt, 'utf8');

  // Emit dist/.well-known/security.txt
  const wellKnownDir = path.join(DIST_DIR, '.well-known');
  fs.mkdirSync(wellKnownDir, { recursive: true });
  fs.writeFileSync(
    path.join(wellKnownDir, 'security.txt'),
    `Contact: mailto:${SITE_CONFIG.supportEmail}
Preferred-Languages: en, hi
Canonical: ${BASE}/.well-known/security.txt
Expires: 2027-12-31T23:59:59.000Z
`,
    'utf8'
  );

  // Clean up dist-ssr/
  fs.rmSync(SSR_DIR, { recursive: true, force: true });
  console.log(`[postbuild-seo] Prerendered ${routeConfigs.length} routes + sitemap.xml, robots.txt, llms.txt, security.txt.`);
}

main().catch(err => {
  console.error('[postbuild-seo] Failed:', err);
  process.exit(1);
});
