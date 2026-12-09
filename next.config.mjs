/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Dua dokumen @ 5 MB + data form. Default Server Actions hanya 1 MB.
    serverActions: { bodySizeLimit: "12mb" },
  },
};

export default nextConfig;
