import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
export default defineConfig([
  ...next,
  globalIgnores([
    "public/**",
    "docs/reference/**",
    ".next/**",
    "playwright-report/**",
    "platform-test-report/**",
    "test-results/**",
  ]),
]);
