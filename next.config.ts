import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    '@tailwindcss/postcss',
    '@tailwindcss/oxide',
    'lightningcss',
    'tailwindcss'
  ],
  async redirects() {
    return [
      {
        source: '/dashboard',
        destination: '/app',
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/app',
          destination: '/app/index.html',
        },
        {
          source: '/app/',
          destination: '/app/index.html',
        },
      ],
      afterFiles: [
        {
          source: '/app/:path((?!assets/|road_monitor\\.html|favicon\\.svg|icons\\.svg|sw\\.js).*)',
          destination: '/app/index.html',
        },
      ],
    };
  },
};

export default nextConfig;
