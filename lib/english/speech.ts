import "server-only";
import { HEADER, RATE, wavFile } from "./wav";
import type { Word } from "./metrics";

export async function transcribe(wav: ArrayBuffer) {
  const fd = new FormData();
  fd.set("file", new Blob([wav], { type: "audio/wav" }), "answer.wav");
  fd.set("model", process.env.TRANSCRIBE_MODEL || "whisper-1");
  fd.set("language", "en");
  fd.set("response_format", "verbose_json");
  fd.set("timestamp_granularities[]", "word");
  const res = await fetch(`${process.env.TRANSCRIBE_BASE_URL || "https://api.openai.com/v1"}/audio/transcriptions`, {
    method: "POST", body: fd, headers: { Authorization: `Bearer ${process.env.TRANSCRIBE_API_KEY || process.env.OPENAI_API_KEY}` }, signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`Transcription failed: ${res.status}`);
  const data = (await res.json()) as { text: string; words?: Word[] };
  return { text: data.text, words: data.words ?? [] };
}

/** One clip of at most 30 seconds, scored against `reference`. */
export async function assessPronunciation(wav: ArrayBuffer, from: number, to: number, reference: string, language = "en-US") {
  const byte = (s: number) => HEADER + Math.floor(s * RATE) * 2;
  const clip = wavFile(new Uint8Array(wav.slice(byte(from), byte(to + 0.3))));
  const config = { ReferenceText: reference, GradingSystem: "HundredMark", Granularity: "Word", Dimension: "Comprehensive" };
  const res = await fetch(`https://${process.env.AZURE_SPEECH_REGION}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${language}&format=detailed`, {
    method: "POST", body: clip, signal: AbortSignal.timeout(60_000),
    headers: {
      "Ocp-Apim-Subscription-Key": process.env.AZURE_SPEECH_KEY ?? "",
      "Content-Type": `audio/wav; codecs=audio/pcm; samplerate=${RATE}`,
      "Pronunciation-Assessment": Buffer.from(JSON.stringify(config)).toString("base64"),
    },
  });
  if (!res.ok) throw new Error(`Pronunciation assessment failed: ${res.status}`);
  const data = (await res.json()) as { RecognitionStatus: string; NBest?: Record<string, unknown>[] };
  if (data.RecognitionStatus !== "Success" || !data.NBest?.[0]) throw new Error(`Pronunciation assessment: ${data.RecognitionStatus}`);
  return data.NBest[0];
}
