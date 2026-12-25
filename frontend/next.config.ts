import type { NextConfig } from 'next';

// The browser only talks to this app; /api/* is proxied to the NestJS API so
// login cookies stay first-party (iOS Safari blocks cross-site cookies).
const apiUrl = process.env.API_URL ?? 'http://localhost:3004';

const nextConfig: NextConfig = {
  // Let phones on the same Wi-Fi use the dev server (e.g. http://192.168.x.x:3003).
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*'],
  cacheComponents: true,
  partialPrefetching: true,
  redirects: async () => [
    { source: '/', destination: '/login', permanent: false },
  ],
  rewrites: async () => [
    { source: '/api/:path*', destination: `${apiUrl}/api/:path*` },
    // Design previews of the owner app: /owner1 to 4
    { source: '/owner:n(1|2|3|4)/:path*', destination: '/designs/:n/:path*' },
  ],
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
