import "server-only";

export const OPENAI_API_KEY = process.env.OPENAI_API_KEY || undefined;
export const OPENAI_REALTIME_MODEL = process.env.OPENAI_REALTIME_MODEL || undefined;
export const OPENAI_REALTIME_VOICE = process.env.OPENAI_REALTIME_VOICE || undefined;
export const OPENAI_REALTIME_TRANSCRIBE_MODEL = process.env.OPENAI_REALTIME_TRANSCRIBE_MODEL || undefined;
export const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";