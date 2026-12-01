import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // The relight step and the share images read these from disk at runtime.
  outputFileTracingIncludes: {
    "/api/paint": ["./public/archive/**"],
    "/opengraph-image*": ["./assets/fonts/**", "./public/archive/**"],
    "/p/*/opengraph-image*": ["./assets/fonts/**"],
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ]
  },
}

export default nextConfig
