import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "no-console": "error",
      "react/no-danger": "error",
      "no-restricted-globals": [
        "error",
        "localStorage",
        "sessionStorage",
        "indexedDB",
        "caches",
      ],
      // window.localStorage và globalThis.localStorage không lọt qua no-restricted-globals.
      "no-restricted-properties": [
        "error",
        ...["window", "globalThis", "self"].flatMap((object) =>
          ["localStorage", "sessionStorage", "indexedDB", "caches"].map((property) => ({ object, property })),
        ),
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Thư mục chỉ ở máy (công cụ AI, nháp), không thuộc mã nguồn.
    ".claude/**",
    ".scratch/**",
    ".impeccable/**",
    ".ai-logs/**",
  ]),
]);

export default eslintConfig;
