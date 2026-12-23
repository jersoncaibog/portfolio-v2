import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ATLAS's voice: the package loads its own WebAssembly, and the route reads these files by path.
  serverExternalPackages: ["phonon-tts"],
  outputFileTracingIncludes: {
    "/api/voice": ["./voice/**/*", "./node_modules/phonon-tts/wasm/*.wasm"],
  },
};

export default nextConfig;
