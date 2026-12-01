const dotenv = require("dotenv");
dotenv.config({ path: ".env.development", quiet: true });

const nextJest = require("next/jest");

const createJestConfig = nextJest({ dir: "." });

module.exports = createJestConfig({
  moduleDirectories: ["node_modules", "<rootDir>"],
  testEnvironment: "node",
  testTimeout: 60000,
});
