import "server-only";

export function validateEnv(): { success: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!process.env.DATABASE_URL) errors.push("DATABASE_URL is required");
  if (!process.env.AUTH_SECRET) errors.push("AUTH_SECRET is required");
  return { success: errors.length === 0, errors };
}
