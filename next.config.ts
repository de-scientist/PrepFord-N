// SkewLine\castoline\next.config.ts

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    // Explicitly approved browser-safe values only.
    SKEW_LINE_APP_VERSION: process.env.SKEW_LINE_APP_VERSION,
    SKEW_LINE_APP_DOMAIN: process.env.SKEW_LINE_APP_DOMAIN,
    SKEW_LINE_APP_CANONICALLINK: process.env.SKEW_LINE_APP_CANONICALLINK,
    SKEW_LINE_SUPPORT_EMAIL: process.env.SKEW_LINE_SUPPORT_EMAIL,
    SKEW_LINE_DEVELOPER_NAME: process.env.SKEW_LINE_DEVELOPER_NAME,
    SKEW_LINE_ACTIVE_BACKEND: process.env.SKEW_LINE_ACTIVE_BACKEND,
    SKEW_LINE_GOOGLE_CLIENT_ID: process.env.SKEW_LINE_GOOGLE_CLIENT_ID,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  async redirects() {
    return [
      { source: "/pages/study-guide", destination: "/study-guide", permanent: true },
      { source: "/pages/study-guide/:path*", destination: "/study-guide/:path*", permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: "/subscriptions", destination: "/pages/subscriptions" },
      { source: "/testimonials", destination: "/pages/reviews" },
      { source: "/faq", destination: "/pages/faqs" },
      { source: "/about", destination: "/pages/about-us" },
      { source: "/contact", destination: "/pages/contact-us" },
      { source: "/sign-in", destination: "/auth/login" },
      { source: "/sign-up", destination: "/auth/register" },
      { source: "/courses", destination: "/pages/entrance" },
      { source: "/cart", destination: "/pages/subscriptions" },
      { source: "/blog", destination: "/pages/blogs" },
      { source: "/blog/:path*", destination: "/pages/blogs" },
      { source: "/privacy-policy", destination: "/pages/privacy-policy" },
      { source: "/terms-and-conditions", destination: "/pages/terms-of-service" },
    ];
  },
  async headers() {
    const securityHeaders = [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;