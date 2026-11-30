/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone', // required for Docker multi-stage Dockerfile
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost', port: '5000', pathname: '/uploads/**' },
      // Production S3 bucket
      { protocol: 'https', hostname: '*.s3.amazonaws.com', pathname: '/**' },
    ],
  },
  async rewrites() {
    // Only in local dev — in production the frontend calls the backend URL directly
    return process.env.NODE_ENV === 'development'
      ? []
      : [];
  },
};

module.exports = nextConfig;
