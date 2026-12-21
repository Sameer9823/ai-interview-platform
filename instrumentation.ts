import { validateEnv } from "@/lib/env-validation";

export function register() {
  const result = validateEnv();
  if (!result.success) {
    throw new Error(`Invalid environment:\n${result.errors.join("\n")}`);
  }
}
