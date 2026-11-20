/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Uploads are served only through the authenticated /api/files route, never
  // as a public static directory.
  experimental: { serverActions: { bodySizeLimit: '25mb' } },
};
export default nextConfig;
