import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Pastikan @libsql/client tidak di-bundle paksa pada server components Vercel
  serverExternalPackages: ['@libsql/client'],
};

export default nextConfig;
