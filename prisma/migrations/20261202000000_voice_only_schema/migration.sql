-- Voice-only schema reset. The old database has unrelated tables and columns.
DROP SCHEMA "public" CASCADE;
CREATE SCHEMA "public";

-- CreateEnum
CREATE TYPE "CareerStage" AS ENUM ('STUDENT', 'FRESHER', 'PROFESSIONAL');

-- CreateEnum
CREATE TYPE "PlatformRole" AS ENUM ('NONE', 'ADMIN');

-- CreateEnum
CREATE TYPE "ExperienceLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "EducationLevel" AS ENUM ('HIGH_SCHOOL', 'DIPLOMA', 'BACHELORS', 'MASTERS', 'DOCTORATE', 'OTHER');

-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('MULTIPLE_CHOICE', 'SINGLE_ANSWER', 'SHORT_ANSWER', 'LONG_ANSWER', 'CODING', 'SQL', 'SCENARIO', 'BEHAVIORAL', 'SYSTEM_DESIGN', 'COMMUNICATION');

-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "ContentOrigin" AS ENUM ('OFFICIAL', 'CANDIDATE_REPORTED', 'COMMUNITY_REPORTED', 'ADMIN_CURATED', 'PLATFORM_ORIGINAL', 'AI_GENERATED');

-- CreateEnum
CREATE TYPE "MockInterviewMode" AS ENUM ('HR_BEHAVIORAL', 'TECHNICAL', 'CODING', 'SYSTEM_DESIGN', 'JOB_DESCRIPTION_BASED', 'MIXED', 'CUSTOM');

-- CreateEnum
CREATE TYPE "MockInterviewStatus" AS ENUM ('DRAFT', 'READY', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "MockInterviewDifficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD', 'ADAPTIVE');

-- CreateEnum
CREATE TYPE "MockInterviewFeedbackMode" AS ENUM ('AFTER_EACH', 'AT_END');

-- CreateEnum
CREATE TYPE "MockInterviewStyle" AS ENUM ('SUPPORTIVE', 'STANDARD', 'CHALLENGING');

-- CreateEnum
CREATE TYPE "MockInterviewTurnType" AS ENUM ('QUESTION', 'FOLLOW_UP', 'HINT', 'CLARIFICATION', 'END');

-- CreateEnum
CREATE TYPE "VoiceProvider" AS ENUM ('OPENAI', 'ELEVENLABS', 'DEEPGRAM', 'ASSEMBLYAI', 'BROWSER_NATIVE', 'AZURE', 'GOOGLE_CLOUD');

-- CreateEnum
CREATE TYPE "TranscriptionProvider" AS ENUM ('OPENAI_WHISPER', 'DEEPGRAM', 'ASSEMBLYAI', 'BROWSER_NATIVE', 'GOOGLE_CLOUD', 'AZURE');

-- CreateEnum
CREATE TYPE "VoiceMode" AS ENUM ('TEXT_ONLY', 'VOICE_ONLY', 'HYBRID');

-- CreateEnum
CREATE TYPE "VoiceSessionStatus" AS ENUM ('IDLE', 'PERMISSION_PENDING', 'READY', 'LISTENING', 'TRANSCRIBING', 'REVIEWING', 'SUBMITTING', 'WAITING_FOR_INTERVIEWER', 'PLAYING_INTERVIEWER_AUDIO', 'PAUSED', 'ERROR', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "VoiceCaptureStatus" AS ENUM ('PENDING', 'RECORDING', 'UPLOADING', 'PROCESSING', 'TRANSCRIBING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" TIMESTAMP(3),
    "passwordHash" TEXT,
    "name" TEXT NOT NULL,
    "careerStage" "CareerStage",
    "platformRole" "PlatformRole" NOT NULL DEFAULT 'NONE',
    "onboardingCompletedAt" TIMESTAMP(3),
    "tokenVersion" INTEGER NOT NULL DEFAULT 0,
    "deletionRequestedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "careerDomain" TEXT,
    "targetRole" TEXT,
    "preferredLanguage" TEXT NOT NULL DEFAULT 'en',
    "experienceLevel" "ExperienceLevel",
    "educationLevel" "EducationLevel",
    "degree" TEXT,
    "graduationYear" INTEGER,
    "primaryProgrammingLanguage" TEXT,
    "currentRole" TEXT,
    "yearsOfExperience" INTEGER,
    "skillsToImprove" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIUsageRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "model" TEXT NOT NULL DEFAULT '',
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "totalTokens" INTEGER NOT NULL DEFAULT 0,
    "estimatedCostUsd" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIUsageRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MockInterviewSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "mode" "MockInterviewMode" NOT NULL,
    "targetRole" TEXT,
    "careerLevel" "ExperienceLevel",
    "jobDescriptionSnapshot" JSONB,
    "contextSnapshot" JSONB,
    "configuration" JSONB NOT NULL,
    "interviewPlan" JSONB,
    "status" "MockInterviewStatus" NOT NULL DEFAULT 'DRAFT',
    "difficulty" "MockInterviewDifficulty" NOT NULL DEFAULT 'MEDIUM',
    "questionCount" INTEGER NOT NULL DEFAULT 10,
    "durationMinutes" INTEGER NOT NULL DEFAULT 30,
    "topics" TEXT[],
    "skills" TEXT[],
    "codingLanguage" TEXT,
    "feedbackMode" "MockInterviewFeedbackMode" NOT NULL DEFAULT 'AT_END',
    "interviewStyle" "MockInterviewStyle" NOT NULL DEFAULT 'STANDARD',
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MockInterviewSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MockInterviewQuestion" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "sequenceNumber" INTEGER NOT NULL,
    "turnType" "MockInterviewTurnType" NOT NULL DEFAULT 'QUESTION',
    "questionType" "QuestionType" NOT NULL,
    "questionText" TEXT NOT NULL,
    "topicTags" TEXT[],
    "difficulty" "Difficulty" NOT NULL,
    "sourceType" "ContentOrigin" NOT NULL,
    "sourceReference" TEXT,
    "evaluationRubric" JSONB NOT NULL,
    "expectedAnswerMetadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MockInterviewQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MockInterviewAnswer" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "answerText" TEXT,
    "answerCode" TEXT,
    "programmingLanguage" TEXT,
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "idempotencyKey" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MockInterviewAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MockInterviewEvaluation" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "answerId" TEXT NOT NULL,
    "rubricVersion" TEXT NOT NULL,
    "dimensionScores" JSONB NOT NULL,
    "overallScore" INTEGER,
    "strengths" TEXT[],
    "improvements" TEXT[],
    "missingConcepts" TEXT[],
    "evidence" JSONB NOT NULL,
    "confidenceStatus" TEXT,
    "evaluationStatus" TEXT NOT NULL DEFAULT 'COMPLETED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MockInterviewEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MockInterviewReport" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reportVersion" INTEGER NOT NULL DEFAULT 1,
    "overallScore" INTEGER,
    "skillBreakdown" JSONB NOT NULL,
    "summary" TEXT NOT NULL,
    "recommendations" JSONB NOT NULL,
    "evaluationCoverage" JSONB NOT NULL,
    "limitations" TEXT,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MockInterviewReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MockInterviewGenerationJob" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "inputJson" JSONB,
    "outputJson" JSONB,
    "errorMessage" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxRetries" INTEGER NOT NULL DEFAULT 3,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MockInterviewGenerationJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceSession" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "voiceMode" "VoiceMode" NOT NULL DEFAULT 'TEXT_ONLY',
    "voiceProvider" "VoiceProvider" DEFAULT 'BROWSER_NATIVE',
    "transcriptionProvider" "TranscriptionProvider" DEFAULT 'BROWSER_NATIVE',
    "language" TEXT NOT NULL DEFAULT 'en-US',
    "voiceId" TEXT,
    "consentVersion" TEXT,
    "consentAt" TIMESTAMP(3),
    "deliveryAnalyticsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "processingStatus" TEXT NOT NULL DEFAULT 'IDLE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VoiceSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceCapture" (
    "id" TEXT NOT NULL,
    "voiceSessionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "attemptId" TEXT,
    "captureStatus" "VoiceCaptureStatus" NOT NULL DEFAULT 'PENDING',
    "audioDuration" INTEGER,
    "mimeType" TEXT,
    "storageKey" TEXT,
    "deletionAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VoiceCapture_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceTranscript" (
    "id" TEXT NOT NULL,
    "captureId" TEXT NOT NULL,
    "fullText" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en-US',
    "confidence" DOUBLE PRECISION,
    "isFinal" BOOLEAN NOT NULL DEFAULT false,
    "provider" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VoiceTranscript_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TranscriptSegment" (
    "id" TEXT NOT NULL,
    "transcriptId" TEXT NOT NULL,
    "index" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "startMs" INTEGER,
    "endMs" INTEGER,
    "confidence" DOUBLE PRECISION,
    "isFinal" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TranscriptSegment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceAnalysis" (
    "id" TEXT NOT NULL,
    "captureId" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT '1.0',
    "speakingDurationMs" INTEGER,
    "wordsPerMinute" DOUBLE PRECISION,
    "pauseCount" INTEGER,
    "avgPauseDurationMs" DOUBLE PRECISION,
    "fillerWordCount" INTEGER,
    "fillerWords" JSONB,
    "transcriptClarityScore" DOUBLE PRECISION,
    "metricsJson" JSONB,
    "reliability" TEXT NOT NULL DEFAULT 'MEDIUM',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VoiceAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceProcessingJob" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "captureId" TEXT,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "provider" TEXT,
    "inputJson" JSONB,
    "outputJson" JSONB,
    "errorMessage" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxRetries" INTEGER NOT NULL DEFAULT 3,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VoiceProcessingJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceConsentLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionId" TEXT,
    "version" TEXT NOT NULL,
    "accepted" BOOLEAN NOT NULL,
    "ipHash" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceConsentLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceUsageRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionId" TEXT,
    "operation" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT,
    "audioDurationMs" INTEGER,
    "characters" INTEGER,
    "estimatedCostUsd" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceUsageRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_careerStage_idx" ON "User"("careerStage");

-- CreateIndex
CREATE INDEX "User_deletionRequestedAt_idx" ON "User"("deletionRequestedAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_userId_key" ON "UserProfile"("userId");

-- CreateIndex
CREATE INDEX "AIUsageRecord_userId_createdAt_idx" ON "AIUsageRecord"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "MockInterviewSession_userId_status_idx" ON "MockInterviewSession"("userId", "status");

-- CreateIndex
CREATE INDEX "MockInterviewSession_userId_createdAt_idx" ON "MockInterviewSession"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "MockInterviewQuestion_sessionId_idx" ON "MockInterviewQuestion"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "MockInterviewQuestion_sessionId_sequenceNumber_key" ON "MockInterviewQuestion"("sessionId", "sequenceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "MockInterviewAnswer_idempotencyKey_key" ON "MockInterviewAnswer"("idempotencyKey");

-- CreateIndex
CREATE INDEX "MockInterviewAnswer_sessionId_questionId_idx" ON "MockInterviewAnswer"("sessionId", "questionId");

-- CreateIndex
CREATE INDEX "MockInterviewAnswer_userId_idx" ON "MockInterviewAnswer"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "MockInterviewAnswer_sessionId_questionId_key" ON "MockInterviewAnswer"("sessionId", "questionId");

-- CreateIndex
CREATE INDEX "MockInterviewEvaluation_sessionId_idx" ON "MockInterviewEvaluation"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "MockInterviewEvaluation_answerId_key" ON "MockInterviewEvaluation"("answerId");

-- CreateIndex
CREATE UNIQUE INDEX "MockInterviewReport_sessionId_key" ON "MockInterviewReport"("sessionId");

-- CreateIndex
CREATE INDEX "MockInterviewReport_userId_idx" ON "MockInterviewReport"("userId");

-- CreateIndex
CREATE INDEX "MockInterviewGenerationJob_sessionId_type_idx" ON "MockInterviewGenerationJob"("sessionId", "type");

-- CreateIndex
CREATE INDEX "MockInterviewGenerationJob_status_createdAt_idx" ON "MockInterviewGenerationJob"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "VoiceSession_sessionId_key" ON "VoiceSession"("sessionId");

-- CreateIndex
CREATE INDEX "VoiceSession_sessionId_idx" ON "VoiceSession"("sessionId");

-- CreateIndex
CREATE INDEX "VoiceCapture_voiceSessionId_questionId_idx" ON "VoiceCapture"("voiceSessionId", "questionId");

-- CreateIndex
CREATE INDEX "VoiceCapture_voiceSessionId_createdAt_idx" ON "VoiceCapture"("voiceSessionId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "VoiceTranscript_captureId_key" ON "VoiceTranscript"("captureId");

-- CreateIndex
CREATE INDEX "TranscriptSegment_transcriptId_idx" ON "TranscriptSegment"("transcriptId");

-- CreateIndex
CREATE UNIQUE INDEX "TranscriptSegment_transcriptId_index_key" ON "TranscriptSegment"("transcriptId", "index");

-- CreateIndex
CREATE UNIQUE INDEX "VoiceAnalysis_captureId_key" ON "VoiceAnalysis"("captureId");

-- CreateIndex
CREATE INDEX "VoiceAnalysis_captureId_idx" ON "VoiceAnalysis"("captureId");

-- CreateIndex
CREATE INDEX "VoiceProcessingJob_sessionId_type_idx" ON "VoiceProcessingJob"("sessionId", "type");

-- CreateIndex
CREATE INDEX "VoiceProcessingJob_status_createdAt_idx" ON "VoiceProcessingJob"("status", "createdAt");

-- CreateIndex
CREATE INDEX "VoiceProcessingJob_captureId_idx" ON "VoiceProcessingJob"("captureId");

-- CreateIndex
CREATE INDEX "VoiceConsentLog_userId_createdAt_idx" ON "VoiceConsentLog"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "VoiceUsageRecord_userId_createdAt_idx" ON "VoiceUsageRecord"("userId", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIUsageRecord" ADD CONSTRAINT "AIUsageRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockInterviewSession" ADD CONSTRAINT "MockInterviewSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockInterviewQuestion" ADD CONSTRAINT "MockInterviewQuestion_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "MockInterviewSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockInterviewAnswer" ADD CONSTRAINT "MockInterviewAnswer_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "MockInterviewSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockInterviewAnswer" ADD CONSTRAINT "MockInterviewAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "MockInterviewQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockInterviewAnswer" ADD CONSTRAINT "MockInterviewAnswer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockInterviewEvaluation" ADD CONSTRAINT "MockInterviewEvaluation_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "MockInterviewSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockInterviewEvaluation" ADD CONSTRAINT "MockInterviewEvaluation_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "MockInterviewQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockInterviewEvaluation" ADD CONSTRAINT "MockInterviewEvaluation_answerId_fkey" FOREIGN KEY ("answerId") REFERENCES "MockInterviewAnswer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockInterviewReport" ADD CONSTRAINT "MockInterviewReport_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "MockInterviewSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockInterviewReport" ADD CONSTRAINT "MockInterviewReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockInterviewGenerationJob" ADD CONSTRAINT "MockInterviewGenerationJob_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "MockInterviewSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceSession" ADD CONSTRAINT "VoiceSession_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "MockInterviewSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceCapture" ADD CONSTRAINT "VoiceCapture_voiceSessionId_fkey" FOREIGN KEY ("voiceSessionId") REFERENCES "VoiceSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceTranscript" ADD CONSTRAINT "VoiceTranscript_captureId_fkey" FOREIGN KEY ("captureId") REFERENCES "VoiceCapture"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranscriptSegment" ADD CONSTRAINT "TranscriptSegment_transcriptId_fkey" FOREIGN KEY ("transcriptId") REFERENCES "VoiceTranscript"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceAnalysis" ADD CONSTRAINT "VoiceAnalysis_captureId_fkey" FOREIGN KEY ("captureId") REFERENCES "VoiceCapture"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceProcessingJob" ADD CONSTRAINT "VoiceProcessingJob_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "VoiceSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceProcessingJob" ADD CONSTRAINT "VoiceProcessingJob_captureId_fkey" FOREIGN KEY ("captureId") REFERENCES "VoiceCapture"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceConsentLog" ADD CONSTRAINT "VoiceConsentLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceUsageRecord" ADD CONSTRAINT "VoiceUsageRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

