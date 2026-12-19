import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: [
    '**.run.app',
    '**.usercontent.goog',
    '**.googleusercontent.com',
    '**.google.com',
    '**.web.app',
    '**.firebaseapp.com',
    '127.0.0.1',
    'localhost',
  ],
};

export default nextConfig;
