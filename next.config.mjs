/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
},
  allowedDevOrigins: ["192.168.1.1", "192.168.1.8"],
};

export default nextConfig;