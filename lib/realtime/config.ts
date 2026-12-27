export const REALTIME_MODELS = ["gpt-realtime-2.1-mini", "gpt-realtime-2.1"] as const;
export type RealtimeModel = (typeof REALTIME_MODELS)[number];

export const DEFAULT_REALTIME_MODEL: RealtimeModel = "gpt-realtime-2.1-mini";
export const DEFAULT_REALTIME_VOICE = "marin";
export const DEFAULT_TRANSCRIBE_MODEL = "gpt-4o-transcribe";
export const CLIENT_SECRET_TTL_SECONDS = 600;

export const REALTIME_SESSION_CONFIG = {
  output_modalities: ["audio"],
  audio: {
    input: {
      format: { type: "audio/pcm", rate: 24000 },
      transcription: { model: DEFAULT_TRANSCRIBE_MODEL },
      turn_detection: {
        type: "semantic_vad",
        eagerness: "low",
        create_response: true,
        interrupt_response: true,
      },
    },
    output: { format: { type: "audio/pcm", rate: 24000 } },
  },
} as const;

export const isRealtimeModel = (value: string): value is RealtimeModel =>
  (REALTIME_MODELS as readonly string[]).includes(value);