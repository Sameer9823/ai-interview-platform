import "server-only";
import { db } from "@/lib/db/client";

/** An unset rate gives a null cost, which the admin page shows as not priced. */
export const price = (amount: number, rate: string | undefined) => (rate ? amount * Number(rate) : null);

export async function logUsage(userId: string, operation: "transcribe" | "pronunciation" | "rating" | "tts", estimatedCostUsd: number | null, inputTokens = 0, outputTokens = 0) {
  await db.aIUsageRecord.create({
    data: { userId, operation: `english:${operation}`, estimatedCostUsd, inputTokens, outputTokens, totalTokens: inputTokens + outputTokens },
  });
}
