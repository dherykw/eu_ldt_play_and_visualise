/** @type {import('ts-jest').JestConfigWithTsJest} **/
export default {
  preset: "ts-jest",
  testEnvironment: "node",
  testMatch: ["**/tests/**/?(*.)+(test).[tj]s?(x)"],
  rootDir: ".",
  transform: {
    "^.+\.tsx?$": ["ts-jest", { tsconfig: "tsconfig.json" }],
  },
};