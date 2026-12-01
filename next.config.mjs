/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: ["tesseract.js", "@tesseract.js-data/eng", "sharp"],
    outputFileTracingIncludes: {
      "/api/ocr-marks": [
        "./node_modules/@tesseract.js-data/eng/**/*",
        "./node_modules/tesseract.js/**/*",
        "./node_modules/tesseract.js-core/**/*",
      ],
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
  async rewrites() {
    return [
      { source: "/resume", destination: "/legacy/resume.html" },
    ];
  },
  async redirects() {
    return [
      { source: "/tools.html", destination: "/tools", permanent: true },
      { source: "/owner.html", destination: "/owner", permanent: true },
      { source: "/share.html", destination: "/share", permanent: true },
      { source: "/resume.html", destination: "/resume", permanent: true },
    ];
  },
};

export default nextConfig;
