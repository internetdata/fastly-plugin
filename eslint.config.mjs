import { svc, typeChecked } from "@mslmio/eslint-config";

export default [
  { ignores: ["bin/**", "node_modules/**", "pkg/**"] },
  ...svc,
  typeChecked(import.meta.dirname),
];
