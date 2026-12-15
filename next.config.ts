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
        source: '/app',
        destination: '/',
        permanent: false,
      },
      {
        source: '/dashboard',
        destination: '/',
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/', destination: '/app/index.html' },
        { source: '/map', destination: '/app/index.html' },
        { source: '/detections', destination: '/app/index.html' },
        { source: '/live', destination: '/app/index.html' },
        { source: '/analytics', destination: '/app/index.html' },
        { source: '/reports', destination: '/app/index.html' },
        { source: '/admin', destination: '/app/index.html' },
        { source: '/settings', destination: '/app/index.html' },
        { source: '/access', destination: '/app/index.html' },
        { source: '/road_monitor.html', destination: '/app/road_monitor.html' },
        { source: '/sw.js', destination: '/app/sw.js' },
      ],
    };
  },
};

export default nextConfig;
