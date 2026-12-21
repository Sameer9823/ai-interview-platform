"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { AvatarStage } from "./avatar-stage";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, Badge, ProgressBar, Textarea } from "@/components/ui";
import { createAudioRecorder, checkAudioSupport } from "@/lib/voice/audio-session-manager";

interface VoiceInterviewRoomProps {
  sessionId: string;
  userId: string;
}

interface Session {
  id: string;
  mode: string;
  targetRole: string | null;
  difficulty: string;
  interviewStyle: string;
  feedbackMode: string;
  questionCount: number;
  durationMinutes: number;
  status: string;
  startedAt: string | null;
  expiresAt: string | null;
  voiceMode: "TEXT_ONLY" | "VOICE_ONLY" | "HYBRID";
  voiceSession?: {
    id: string;
    voiceMode: "TEXT_ONLY" | "VOICE_ONLY" | "HYBRID";
    language: string;
    voiceProvider?: string;
    voiceId?: string;
    deliveryAnalyticsEnabled: boolean;
    processingStatus: string;
  };
  questions: Question[];
  answers: Answer[];
  evaluations: Evaluation[];
  configuration: any;
}

interface Question {
  id: string;
  sequenceNumber: number;
  turnType: string;
  questionType: string;
  questionText: string;
  topicTags: string[];
  difficulty: string;
  sourceType: string;
  sourceReference: string | null;
  evaluationRubric: any;
  expectedAnswerMetadata: any;
  createdAt: string;
}

interface Answer {
  id: string;
  sessionId: string;
  questionId: string;
  answerText: string | null;
  answerCode: string | null;
  programmingLanguage: string | null;
  status: string;
  submittedAt: string;
}

interface Evaluation {
  id: string;
  questionId: string;
  answerId: string;
  overallScore: number | null;
  dimensionScores: any[];
  strengths: string[];
  improvements: string[];
  missingConcepts: string[];
  evaluationStatus: string;
  createdAt: string;
}

const difficultyLabel = (diff: string) => diff.charAt(0) + diff.slice(1).toLowerCase();

const turnLabels: Record<string, string> = {
  QUESTION: "Question",
  FOLLOW_UP: "Follow-up",
  HINT: "Hint",
  CLARIFICATION: "Clarification",
  END: "Complete",
};

function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0
    ? `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
    : `${m}:${s.toString().padStart(2, "0")}`;
}

export function VoiceInterviewRoomClient({ sessionId }: VoiceInterviewRoomProps) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerText, setAnswerText] = useState("");
  const [answerCode, setAnswerCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const [recording, setRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [showTranscriptEditor, setShowTranscriptEditor] = useState(false);
  const [editedTranscript, setEditedTranscript] = useState("");
  const [synthesizing, setSynthesizing] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [consentLoading, setConsentLoading] = useState(false);
  const [deadline, setDeadline] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [dictating, setDictating] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recorderRef = useRef<any>(null);
  const playerRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordingRef = useRef(false);
  const pendingSaveRef = useRef<Promise<void> | null>(null);

  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch(`/api/mock-interviews/${sessionId}`);
      if (!res.ok) throw new Error("Failed to load session");
      const data = await res.json();
      setSession(data.mockInterview);
      if (data.mockInterview.expiresAt) {
        setDeadline(new Date(data.mockInterview.expiresAt).getTime());
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load session");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    fetchSession();
    const support = checkAudioSupport();
    setVoiceSupported(support.recording && support.playback);
  }, [fetchSession]);

  useEffect(() => {
    fetch(`/api/mock-interviews/voice/consent?sessionId=${sessionId}`)
      .then((r) => r.json())
      .then((d) => setConsentGiven(!!d.hasConsent))
      .catch(() => setConsentGiven(false));
  }, [sessionId]);

  const giveConsent = async () => {
    setConsentLoading(true);
    try {
      const res = await fetch("/api/mock-interviews/voice/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, version: "1.0", accepted: true }),
      });
      if (!res.ok) throw new Error("Failed to record consent");
      setConsentGiven(true);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to record consent");
    } finally {
      setConsentLoading(false);
    }
  };

  const completeSession = useCallback(
    async (force = false) => {
      if (!force && !window.confirm("Submit this interview? You cannot change answers after submitting.")) return;
      setSubmitting(true);
      try {
        // Finish any in-flight autosave before submitting so no edit is lost.
        if (pendingSaveRef.current) await pendingSaveRef.current;
        const res = await fetch("/api/mock-interviews/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        if (!res.ok) throw new Error("Failed to complete");
        router.push(`/mock-interviews/${sessionId}/results`);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to complete");
        setSubmitting(false);
      }
    },
    [sessionId, router],
  );

  const handleTimeUp = useCallback(async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    await completeSession(true);
  }, [completeSession]);

  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) handleTimeUp();
    };
    tick();
    timerRef.current = setInterval(tick, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [deadline, handleTimeUp]);

  const startAudioLevelMonitoring = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (!analyserRef.current) {
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
    }
  };

  const updateAudioLevel = () => {
    if (analyserRef.current) {
      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
      analyserRef.current.getByteFrequencyData(dataArray);
      const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
      setAudioLevel(Math.min(100, avg * 2));
    }
    if (recordingRef.current) {
      animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
    }
  };

  const uploadAudio = async (captureId: string, blob: Blob) => {
    try {
      const formData = new FormData();
      formData.append("audio", blob, `capture-${Date.now()}.webm`);
      formData.append("captureId", captureId);

      const res = await fetch("/api/mock-interviews/voice/transcribe", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Transcription failed");
      }

      const { transcript } = await res.json();
      setTranscript(transcript.text);
      setEditedTranscript(transcript.text);
      setShowTranscriptEditor(true);
    } catch (e) {
      console.error("Transcription failed:", e);
      alert("Transcription failed. You can type your answer instead.");
    }
  };

  const startRecording = async () => {
    if (!session) return;
    if (!consentGiven) {
      alert("Please give voice consent before recording.");
      return;
    }
    const currentQuestion = session.questions[currentIndex];
    if (!currentQuestion) return;

    try {
      const support = checkAudioSupport();
      if (!support.recording) {
        alert("Voice recording not supported in this browser");
        return;
      }

      const res = await fetch("/api/mock-interviews/voice/captures", {
        method: "POST",
        body: (() => {
          const fd = new FormData();
          fd.append("sessionId", sessionId);
          fd.append("questionId", currentQuestion.id);
          return fd;
        })(),
      });

      if (!res.ok) throw new Error("Failed to create capture record");
      const { capture } = await res.json();

      const recorder = createAudioRecorder({ mimeType: "audio/webm;codecs=opus" });
      recorderRef.current = recorder;

      await recorder.start({
        onStart: () => {
          recordingRef.current = true;
          setRecording(true);
          setAudioLevel(0);
          startAudioLevelMonitoring();
          animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
        },
        onDataAvailable: () => {},
        onStop: async (blob) => {
          recordingRef.current = false;
          setRecording(false);
          if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
          await uploadAudio(capture.id, blob);
        },
        onError: (e) => {
          console.error("Recording error:", e);
          recordingRef.current = false;
          setRecording(false);
        },
        onTimeUpdate: () => {},
      });
    } catch (e) {
      console.error("Failed to start recording:", e);
      alert("Failed to start recording");
    }
  };

  const stopRecording = async () => {
    if (recorderRef.current) {
      await recorderRef.current.stop();
      recorderRef.current = null;
    }
  };

  const cancelRecording = () => {
    if (recorderRef.current) {
      recorderRef.current.cancel();
      recorderRef.current = null;
    }
    recordingRef.current = false;
    setRecording(false);
  };

  const playInterviewerAudio = async (text: string) => {
    if (!session?.voiceSession) return;

    if (session.voiceSession.voiceProvider === "BROWSER_NATIVE") {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = session.voiceSession.language || "en-US";
      utterance.rate = 1;
      setPlayingAudio(true);
      utterance.onend = () => setPlayingAudio(false);
      utterance.onerror = () => setPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
      return;
    }

    setSynthesizing(true);
    try {
      const res = await fetch("/api/mock-interviews/voice/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          text,
          voiceId: session.voiceSession.voiceId,
        }),
      });

      if (!res.ok) throw new Error("Synthesis failed");
      const { audioData, format } = await res.json();

      const audio = new Audio(`data:audio/${format};base64,${audioData}`);
      playerRef.current = audio;
      setPlayingAudio(true);
      audio.onended = () => setPlayingAudio(false);
      audio.onerror = () => setPlayingAudio(false);
      await audio.play();
    } catch (e) {
      console.error("Synthesis failed:", e);
    } finally {
      setSynthesizing(false);
    }
  };

  useEffect(() => {
    if (session?.questions[currentIndex]) {
      const question = session.questions[currentIndex];
      const timer = setTimeout(() => playInterviewerAudio(question.questionText), 500);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, session]);

  useEffect(() => {
    return () => {
      if (recorderRef.current) recorderRef.current.cancel();
      if (playerRef.current) playerRef.current.pause();
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
    };
  }, []);

  const isQuestionAnswered = (qId: string) =>
    !!session?.answers.find((a) => a.questionId === qId && a.status === "SUBMITTED");

  const navigateTo = (index: number) => {
    if (!session) return;
    if (index < 0 || index >= session.questions.length) return;
    if (!session.configuration?.allowBackNavigation && index < currentIndex) return;
    setCurrentIndex(index);
    setAnswerText("");
    setAnswerCode("");
    setHint(null);
    setShowHint(false);
    setShowTranscriptEditor(false);
  };

  const saveAnswer = (text: string, code?: string) => {
    const currentQuestion = session?.questions[currentIndex];
    if (!currentQuestion) return;

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      let savePromise: Promise<void> | null = null;
      try {
        savePromise = fetch("/api/mock-interviews/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            questionId: currentQuestion.id,
            answerText: text,
            answerCode: code,
            programmingLanguage: currentQuestion.questionType === "CODING" ? "javascript" : undefined,
          }),
        }).then(() => {});
        pendingSaveRef.current = savePromise;
        await savePromise;
      } catch (e) {
        console.error("Failed to save answer:", e);
      } finally {
        if (pendingSaveRef.current === savePromise) pendingSaveRef.current = null;
      }
    }, 500);
  };

  const handleTextChange = (text: string) => {
    setAnswerText(text);
    saveAnswer(text);
  };

  const startDictation = useCallback(() => {
    if (!session?.questions[currentIndex]) return;
    if (typeof window === "undefined" || (!("SpeechRecognition" in window) && !("webkitSpeechRecognition" in window))) {
      setError("Speech recognition is not supported in this browser. Type your answer instead.");
      return;
    }
    const SpeechRecognitionCtor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = session.voiceSession?.language || "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    setDictating(true);
    recognition.onresult = (event: any) => {
      let text = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) text += event.results[i][0].transcript;
      }
      if (text.trim()) {
        setAnswerText(text.trim());
        saveAnswer(text.trim());
      }
      setDictating(false);
    };
    recognition.onerror = () => {
      setDictating(false);
      setError("Speech recognition failed. Type your answer instead.");
    };
    recognition.onend = () => setDictating(false);
    recognition.start();
  }, [session, currentIndex, saveAnswer]);

  const handleCodeChange = (code: string) => {
    setAnswerCode(code);
    saveAnswer(answerText, code);
  };

  const handleHint = async () => {
    const currentQuestion = session?.questions[currentIndex];
    if (!currentQuestion) return;
    try {
      const res = await fetch("/api/mock-interviews/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, questionId: currentQuestion.id, action: "hint" }),
      });
      if (!res.ok) throw new Error("Failed to get hint");
      const data = await res.json();
      setHint(data.hint);
      setShowHint(true);
    } catch (e) {
      console.error("Failed to get hint:", e);
    }
  };

  const handleSkip = async () => {
    const currentQuestion = session?.questions[currentIndex];
    if (!currentQuestion) return;
    try {
      const res = await fetch("/api/mock-interviews/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, questionId: currentQuestion.id, action: "skip" }),
      });
      if (!res.ok) throw new Error("Failed to skip");
      navigateTo(currentIndex + 1);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to skip");
    }
  };

  const handleConfirmTranscript = async () => {
    const currentQuestion = session?.questions[currentIndex];
    if (!currentQuestion || !editedTranscript.trim()) return;
    try {
      await fetch("/api/mock-interviews/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, questionId: currentQuestion.id, answerText: editedTranscript }),
      });
      setShowTranscriptEditor(false);
      setAnswerText(editedTranscript);
      setTranscript(editedTranscript);
    } catch {
      alert("Failed to save transcript");
    }
  };

  if (loading) {
    return (
      <div className="vr-loading">
        <ProgressBar percent={50} />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="vr-error">
        <h2>Error loading interview</h2>
        <p className="err">{error}</p>
        <Link href="/mock-interviews" className="btn o" style={{ marginTop: 16 }}>
          Back to dashboard
        </Link>
      </Card>
    );
  }

  if (!session) return null;

  const currentQuestion = session.questions[currentIndex];
  const evaluation = session.evaluations.find((e) => e.questionId === currentQuestion?.id);
  const answeredCount = session.answers.filter((a) => a.status === "SUBMITTED").length;
  const isLast = currentIndex === session.questions.length - 1;

  return (
    <div className="vr-shell">
      {process.env.NEXT_PUBLIC_AVATAR_MODE === "livekit" ? <AvatarStage sessionId={sessionId} /> : null}
      <header className="vr-header">
        <div className="vr-header-inner">
          <div className="vr-header-left">
            <Link href="/mock-interviews" className="vr-back">
              ← Mock interviews
            </Link>
            <div className="vr-count">
              <span className="mut">Question</span>
              <strong>
                {currentIndex + 1} / {session.questions.length}
              </strong>
            </div>
          </div>
          <div className="vr-stats">
            <div className="vr-stat">
              <span className="mut">Answered</span>
              <strong>{answeredCount}</strong>
              <span className="mut">/ {session.questions.length}</span>
            </div>
            <div className="vr-stat">
              <span className="mut">Mode</span>
              <Badge className="vr-live">Voice</Badge>
            </div>
            <div className="vr-progress">
              <ProgressBar percent={(answeredCount / session.questions.length) * 100} />
            </div>
            <div className={`vr-time${secondsLeft <= 300 ? " is-warning" : ""}`}>
              {formatTime(secondsLeft)}
            </div>
          </div>
        </div>
      </header>

      <main className="vr-main">
        {currentQuestion && (
          <Card className="vr-card">
            <div className="vr-card-head">
              <div className="vr-badges">
                <Badge className="vr-turn">{turnLabels[currentQuestion.turnType] || currentQuestion.turnType}</Badge>
                <Badge className="vr-difficulty">{difficultyLabel(currentQuestion.difficulty)}</Badge>
                <span className="mut">
                  Q{currentQuestion.sequenceNumber} of {session.questions.length}
                </span>
              </div>
              {!voiceSupported && <span className="vr-warning">Voice unavailable in this browser</span>}
            </div>

            <h3 className="vr-question">{currentQuestion.questionText}</h3>

            {!consentGiven && (
              <div className="vr-consent">
                <strong>Voice consent required</strong>
                <p className="mut">
                  This interview records your voice and transcribes your answers so the AI can evaluate them. You can type
                  your answers instead if you prefer not to record.
                </p>
                <Button variant="solid" onClick={giveConsent} disabled={consentLoading}>
                  {consentLoading ? "Recording consent…" : "I agree to record my voice"}
                </Button>
              </div>
            )}

            {session.voiceSession && (
              <div className="vr-console">
                <div className="vr-mic-row">
                  <div className="vr-mic-label">
                    <span>Microphone</span>
                    {recording ? (
                      <Badge className="vr-recording">Recording</Badge>
                    ) : (
                      <Badge className="vr-idle">Idle</Badge>
                    )}
                  </div>
                  <div className="vr-meter" aria-hidden="true">
                    <div className="vr-meter-fill" style={{ width: `${audioLevel}%` }} />
                  </div>
                  {recording ? (
                    <Button variant="danger" onClick={stopRecording}>
                      Stop recording
                    </Button>
                  ) : (
                    <Button variant="solid" onClick={startRecording}>
                      Start recording
                    </Button>
                  )}
                </div>
                <div className="vr-actions">
                  {recording && (
                    <Button variant="outline" small onClick={cancelRecording}>
                      Cancel
                    </Button>
                  )}
                  {!recording && transcript && (
                    <Button variant="outline" small onClick={() => setShowTranscriptEditor(true)}>
                      Edit transcript
                    </Button>
                  )}
                  {!recording && transcript && (
                    <Button
                      variant="outline"
                      small
                      onClick={() => playInterviewerAudio(currentQuestion.questionText)}
                      disabled={synthesizing || playingAudio}
                    >
                      {synthesizing ? "Generating…" : playingAudio ? "Playing…" : "Play question"}
                    </Button>
                  )}
                  <Button variant="outline" small onClick={handleHint}>
                    Hint
                  </Button>
                  {!voiceSupported && (
                    <Button variant="outline" small onClick={startDictation} disabled={dictating}>
                      {dictating ? "Listening…" : "Speak instead"}
                    </Button>
                  )}
                  <Button variant="outline" small onClick={handleSkip}>
                    Skip
                  </Button>
                </div>
              </div>
            )}

            {currentQuestion.questionType === "CODING" ? (
              <Textarea
                className="vr-answer vr-code"
                value={answerCode}
                onChange={(e) => handleCodeChange(e.target.value)}
                placeholder="Write your solution here…"
              />
            ) : currentQuestion.questionType === "SQL" ? (
              <Textarea
                className="vr-answer vr-code"
                value={answerCode || answerText}
                onChange={(e) => handleCodeChange(e.target.value)}
                placeholder="Write your SQL query here…"
              />
            ) : (
              <Textarea
                className="vr-answer"
                value={answerText}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="Type your answer here…"
                style={{ minHeight: currentQuestion.questionType === "LONG_ANSWER" ? 200 : 120 }}
              />
            )}

            {showHint && hint && (
              <div className="vr-hint">
                <strong>Hint:</strong> {hint}
              </div>
            )}

            {showTranscriptEditor && transcript && (
              <div className="vr-transcript">
                <div className="vr-transcript-head">
                  <strong>Transcript</strong>
                  <div className="vr-actions">
                    <Button
                      variant="outline"
                      small
                      onClick={() => {
                        setEditedTranscript(transcript);
                        setShowTranscriptEditor(false);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button variant="solid" small onClick={handleConfirmTranscript} disabled={!editedTranscript.trim()}>
                      Save
                    </Button>
                  </div>
                </div>
                <Textarea
                  className="vr-answer"
                  value={editedTranscript}
                  onChange={(e) => setEditedTranscript(e.target.value)}
                  placeholder="Edit transcript…"
                  style={{ minHeight: 120 }}
                />
              </div>
            )}

            <div className="vr-nav">
              <div className="vr-actions">
                {currentIndex > 0 && (
                  <Button variant="outline" onClick={() => navigateTo(currentIndex - 1)}>
                    Previous
                  </Button>
                )}
                {!isLast && (
                  <Button variant="outline" onClick={() => navigateTo(currentIndex + 1)}>
                    Next
                  </Button>
                )}
              </div>
              {isLast && (
                <Button variant="solid" onClick={() => completeSession(true)} disabled={submitting}>
                  {submitting ? "Submitting…" : "Complete interview"}
                </Button>
              )}
            </div>

            {evaluation && (
              <div className="vr-feedback">
                <h4>Feedback</h4>
                <div className="vr-feedback-grid">
                  <div>
                    <strong>Score:</strong> {evaluation.overallScore !== null ? `${evaluation.overallScore}/100` : "N/A"}
                  </div>
                  <div>
                    <strong>Status:</strong> {evaluation.evaluationStatus}
                  </div>
                </div>
                {evaluation.strengths.length > 0 && (
                  <div>
                    <strong>Strengths:</strong>
                    <ul className="vr-list">
                      {evaluation.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {evaluation.improvements.length > 0 && (
                  <div>
                    <strong>Improvements:</strong>
                    <ul className="vr-list">
                      {evaluation.improvements.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {evaluation.missingConcepts.length > 0 && (
                  <div>
                    <strong>Missing concepts:</strong>
                    <ul className="vr-list">
                      {evaluation.missingConcepts.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}

        <div className="vr-rail" aria-label="Question navigation">
          {session.questions.map((q, i) => (
            <Button
              key={q.id}
              variant={i === currentIndex ? "solid" : "outline"}
              small
              onClick={() => navigateTo(i)}
              className={isQuestionAnswered(q.id) ? "is-answered" : ""}
            >
              {i + 1}
            </Button>
          ))}
        </div>
      </main>
    </div>
  );
}
