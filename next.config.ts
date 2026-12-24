import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ATLAS's voice: Kokoro loads ONNX via native bindings, and the route reads model files by path.
  serverExternalPackages: ["kokoro-js", "onnxruntime-node", "@huggingface/transformers"],
  outputFileTracingIncludes: {
    "/api/voice": [
      "./voice/kokoro/**/*",
      "./node_modules/kokoro-js/voices/**/*",
      // The engine loads this library itself, so the build doesn't see that it is needed on Vercel.
      "./node_modules/onnxruntime-node/bin/napi-v3/linux/x64/*",
    ],
  },
};

export default nextConfig;
