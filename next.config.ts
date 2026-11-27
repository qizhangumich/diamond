import type { NextConfig } from 'next'

// GitHub Pages project site → https://qizhangumich.github.io/diamond/
// Set NEXT_PUBLIC_BASE_PATH="" when moving to a custom domain.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '/diamond'

const nextConfig: NextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  poweredByHeader: false,
}

export default nextConfig
