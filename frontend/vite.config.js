import { fileURLToPath } from 'node:url';
import process from 'node:process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const resolveFromRoot = (filePath) => fileURLToPath(new URL(filePath, import.meta.url));

const getAppTarget = (mode, env) => {
  const target = env.VITE_APP_TARGET || (mode === 'admin' ? 'admin' : 'storefront');
  return target === 'admin' ? 'admin' : 'storefront';
};

const bundledDevFallbackUrl = ['http:/', '/local', 'host'].join('');

const defaultStorefrontOrigin = 'https://shop.abdullahsdairyfarm.com';

const storefrontRoutes = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/shop', changefreq: 'daily', priority: '0.9' },
  { path: '/contact', changefreq: 'monthly', priority: '0.7' },
  { path: '/help', changefreq: 'monthly', priority: '0.6' },
  { path: '/cookies', changefreq: 'yearly', priority: '0.3' },
];

const privateRobotsPaths = [
  '/admin',
  '/admin/',
  '/admin/*',
  '/login',
  '/signup',
  '/forgot-password',
  '/verify-otp',
  '/reset-password',
  '/change-password',
  '/favorites',
  '/checkout',
  '/orders/',
  '/profile',
  '/shop/cart',
  '/support/help',
  '/ur/login',
  '/ur/signup',
  '/ur/forgot-password',
  '/ur/verify-otp',
  '/ur/reset-password',
  '/ur/change-password',
  '/ur/favorites',
  '/ur/checkout',
  '/ur/orders/',
  '/ur/profile',
  '/ur/shop/cart',
  '/ur/support/help',
];

const normalizeOrigin = (origin) => (origin || defaultStorefrontOrigin).trim().replace(/\/+$/, '');

const createSitemap = (origin) => {
  const lastmod = '2026-06-21';
  const urls = storefrontRoutes
    .flatMap(({ path, changefreq, priority }) => {
      const englishPath = path === '/' ? '/' : path;
      const urduPath = path === '/' ? '/ur' : `/ur${path}`;
      const alternates = `    <xhtml:link rel="alternate" hreflang="en" href="${origin}${englishPath}" />
    <xhtml:link rel="alternate" hreflang="ur" href="${origin}${urduPath}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}${englishPath}" />`;

      return [englishPath, urduPath].map((localizedPath) => `  <url>
    <loc>${origin}${localizedPath}</loc>
${alternates}
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`);
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
};

const createStorefrontRobots = (origin) => `User-agent: *
Allow: /

${privateRobotsPaths.map((path) => `Disallow: ${path}`).join('\n')}

Sitemap: ${origin}/sitemap.xml
`;

const adminRobots = `User-agent: *
Disallow: /
`;

const emitSeoFiles = ({ isAdmin, outDir, siteOrigin }) => ({
  name: 'emit-seo-files',
  closeBundle() {
    const outputDir = resolveFromRoot(`./${outDir}`);
    mkdirSync(outputDir, { recursive: true });

    if (isAdmin) {
      writeFileSync(join(outputDir, 'robots.txt'), adminRobots);
      rmSync(join(outputDir, 'sitemap.xml'), { force: true });
      return;
    }

    writeFileSync(join(outputDir, 'sitemap.xml'), createSitemap(siteOrigin));
    writeFileSync(join(outputDir, 'robots.txt'), createStorefrontRobots(siteOrigin));
  },
});

const stripBundledDevFallbacks = () => ({
  name: 'strip-bundled-dev-fallbacks',
  renderChunk(code) {
    const nextCode = code.replaceAll(bundledDevFallbackUrl, 'https://example.invalid');
    return nextCode === code ? null : { code: nextCode, map: null };
  },
});

const injectTargetSpecificPreloads = (isAdmin) => ({
  name: 'inject-target-specific-preloads',
  transformIndexHtml(html) {
    return html.replace(
      '<!-- storefront-image-preload -->',
      isAdmin
        ? ''
        : '<link rel="preload" as="image" href="/assets/farm1-optimized.jpg" fetchpriority="high" />'
    );
  },
});

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const appTarget = getAppTarget(mode, env);
  const isAdmin = appTarget === 'admin';
  const apiProxyTarget = env.VITE_API_PROXY_TARGET?.trim() || (command === 'serve' ? 'http://localhost:5000' : '');
  const siteOrigin = normalizeOrigin(env.VITE_SITE_URL || env.VITE_STOREFRONT_URL);

  return {
    plugins: [
      react(),
      tailwindcss(),
      injectTargetSpecificPreloads(isAdmin),
      stripBundledDevFallbacks(),
      emitSeoFiles({ isAdmin, outDir: isAdmin ? 'dist-admin' : 'dist-storefront', siteOrigin }),
    ],
    define: {
      'import.meta.env.VITE_APP_TARGET': JSON.stringify(appTarget),
    },
    resolve: {
      alias: {
        '@app/bootstrap': resolveFromRoot(
          isAdmin
            ? './src/apps/admin/bootstrap.jsx'
            : './src/apps/storefront/bootstrap.jsx'
        ),
      },
    },
    build: {
      outDir: isAdmin ? 'dist-admin' : 'dist-storefront',
      emptyOutDir: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;

            if (id.includes('react-dom') || id.includes('scheduler') || /node_modules[\\/]react[\\/]/.test(id)) {
              return 'vendor-react';
            }

            if (id.includes('react-router-dom') || id.includes('@remix-run')) {
              return 'vendor-router';
            }

            if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) {
              return 'vendor-motion';
            }

            if (id.includes('react-toastify')) {
              return 'vendor-toast';
            }

            if (id.includes('axios')) {
              return 'vendor-api';
            }

            return undefined;
          },
        },
      },
    },
    server: {
      port: isAdmin ? 5174 : 5173,
      proxy: apiProxyTarget
        ? {
            '/api': {
              target: apiProxyTarget,
              changeOrigin: true,
            },
          }
        : undefined,
    },
    preview: {
      port: isAdmin ? 4174 : 4173,
    },
  };
});
