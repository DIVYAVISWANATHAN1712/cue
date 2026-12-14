export default {
  testEnvironment: "node",
  transform: {},
  testMatch: ["<rootDir>/tests/**/*.test.js"],
  setupFiles: ["<rootDir>/tests/environment.js"],
  restoreMocks: true,
  testTimeout: 20000,
  coverageProvider: "v8",
  collectCoverageFrom: ["src/**/*.js"],
  coverageReporters: ["text", "json-summary"],
};
