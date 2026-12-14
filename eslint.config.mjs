import coreWebVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  {
    ignores: ["node_modules/**", ".next/**", "coverage/**"],
  },
  ...coreWebVitals,
];

export default eslintConfig;
