import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Dummy env so config.ts validation passes. Real secrets are never
    // needed for tests: firebase.ts is mocked and Firestore uses the emulator.
    env: {
      NODE_ENV: "test",
      PORT: "0",
      CLIENT_ORIGIN: "http://localhost:5173",
      FIREBASE_PROJECT_ID: "demo-annashare",
      FIREBASE_CLIENT_EMAIL: "test@example.com",
      FIREBASE_PRIVATE_KEY: "test",
      CLOUDINARY_CLOUD_NAME: "test",
      CLOUDINARY_API_KEY: "test",
      CLOUDINARY_API_SECRET: "test",
      // Set by `firebase emulators:exec`; harmless when absent (unit tests).
      FIRESTORE_EMULATOR_HOST: process.env.FIRESTORE_EMULATOR_HOST ?? "",
    },
    testTimeout: 30_000,
    hookTimeout: 60_000,
    // Emulator-backed tests share one Firestore — run files serially.
    fileParallelism: false,
  },
});
