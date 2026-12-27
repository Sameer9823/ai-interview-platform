"use client";
import { defineVoiceAgent, type VoiceAgentConfig } from "samai-sdk/voice";
import { REALTIME_SESSION_CONFIG } from "@/lib/realtime/config";

export function createVoiceAgent(model: string, voice: string, instructions: string): VoiceAgentConfig {
  return defineVoiceAgent({
    name: "Interviewer",
    model,
    instructions,
    voice: {
      voiceId: voice,
      interruption: "always-allow",
      maxSilenceMs: 700,
      backchannel: false,
    },
    tools: [],
  });
}