import "server-only";
import { db as prisma } from "@/lib/db/client";
import { getAiClient, generateStructured } from "../samai-service";
import { mockInterviewPlanSchema, type MockInterviewPlan } from "../schemas";

import { checkUsageLimit, recordUsage } from "./usage-manager";
import { fill } from "@/lib/ai/prompts-base";

export interface MockInterviewContextInput {
  userId: string;
  mode: string;
  targetRole?: string;
  careerLevel?: string;
  companyId?: string;
  resumeVersionId?: string;
  jobDescription?: string;
  durationMinutes: number;
  questionCount: number;
  topics: string[];
  skills: string[];
  codingLanguage?: string;
  difficulty: string;
  interviewStyle: string;
  feedbackMode: string;
}

export interface MockInterviewContext {
  userProfile: {
    careerStage?: string;
    targetRole?: string;
    experienceLevel?: string;
    currentRole?: string;
    yearsOfExperience?: number;
    skills: string[];
    skillsToImprove: string[];
    educationLevel?: string;
    degree?: string;
    graduationYear?: number;
    primaryProgrammingLanguage?: string;
  };
  preparationGoals: string[];
  targetRole: string;
  company: {
    id: string;
    name: string;
    industry: string;
    hiringInfo: string;
    roleCategories: string[];
    prepCategories: string[];
  } | null;
  resume: {
    extractedProfile: any;
    targetRole?: string;
  } | null;
  jobDescription: any | null;
  previousPractice: {
    weakTopics: string[];
    strongTopics: string[];
    recentSessions: number;
  };
  preparationPlan: {
    goal: string;
    recommendedTopics: string[];
    weakAreas: string[];
  } | null;
  assessmentHistory: {
    averageScore: number;
    weakCategories: string[];
    strongCategories: string[];
  };
  mode: string;
  targetRoleFinal: string;
  difficulty: string;
  interviewStyle: string;
  feedbackMode: string;
  questionCount: number;
  durationMinutes: number;
  topics: string[];
  skills: string[];
  codingLanguage?: string;
}

export async function buildMockInterviewContext(input: MockInterviewContextInput): Promise<MockInterviewContext> {
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    include: { profile: true },
  });

  if (!user) throw new Error("User not found");

  const userProfile = {
    careerStage: user.careerStage ?? undefined,
    targetRole: user.profile?.targetRole ?? undefined,
    experienceLevel: user.profile?.experienceLevel ?? undefined,
    currentRole: user.profile?.currentRole ?? undefined,
    yearsOfExperience: user.profile?.yearsOfExperience ?? undefined,
    skills: user.profile?.skillsToImprove ?? [],
    skillsToImprove: user.profile?.skillsToImprove ?? [],
    educationLevel: user.profile?.educationLevel ?? undefined,
    degree: user.profile?.degree ?? undefined,
    graduationYear: user.profile?.graduationYear ?? undefined,
    primaryProgrammingLanguage: user.profile?.primaryProgrammingLanguage ?? undefined,
  };

  const targetRoleFinal = input.targetRole || user.profile?.targetRole || "Software Engineer";

  return {
    userProfile,
    preparationGoals: [],
    targetRole: targetRoleFinal,
    company: null,
    resume: null,
    jobDescription: input.jobDescription ?? null,
    previousPractice: { weakTopics: [], strongTopics: [], recentSessions: 0 },
    preparationPlan: null,
    assessmentHistory: { averageScore: 0, weakCategories: [], strongCategories: [] },
    mode: input.mode,
    targetRoleFinal,
    difficulty: input.difficulty,
    interviewStyle: input.interviewStyle,
    feedbackMode: input.feedbackMode,
    questionCount: input.questionCount,
    durationMinutes: input.durationMinutes,
    topics: input.topics,
    skills: input.skills,
    codingLanguage: input.codingLanguage,
  };
}

const PLAN_GENERATION_SYSTEM = `You are an expert interview coach creating a detailed mock interview plan. Create a structured plan with topics, questions, and evaluation criteria tailored to the candidate's profile and the interview mode.`;

const PLAN_GENERATION_PROMPT = `Create a detailed mock interview plan for a \${mode} interview.

Candidate Profile:
- Target Role: \${targetRole}
- Career Level: \${careerLevel}
- Mode: \${mode}
- Difficulty: \${difficulty}
- Interview Style: \${interviewStyle}
- Duration: \${durationMinutes} minutes
- Question Count: \${questionCount}
- Feedback Mode: \${feedbackMode}
- Coding Language: \${codingLanguage || "N/A"}

Candidate Context:
- User Profile: \${JSON.stringify(userProfile, null, 2)}
- Preparation Goals: \${preparationGoals.join(", ")}
- Target Role: \${targetRole}
- Company: \${company ? JSON.stringify(company, null, 2) : "Not specified"}
- Resume: \${resume ? JSON.stringify(resume, null, 2) : "Not provided"}
- Job Description: \${jobDescription || "Not provided"}
- Previous Practice Weak Topics: \${previousPractice.weakTopics.join(", ") || "None identified"}
- Previous Practice Strong Topics: \${previousPractice.strongTopics.join(", ") || "None identified"}
- Preparation Plan: \${preparationPlan ? JSON.stringify(preparationPlan, null, 2) : "None"}
- Assessment History: Average \${assessmentHistory.averageScore.toFixed(1)}%, Weak: \${assessmentHistory.weakCategories.join(", ") || "None"}, Strong: \${assessmentHistory.strongCategories.join(", ") || "None"}
- Selected Topics: \${topics.join(", ") || "Auto-select based on role and mode"}
- Selected Skills: \${skills.join(", ") || "Auto-select based on role and mode"}
- Coding Language: \${codingLanguage || "Auto-detect"}

Requirements:
1. Create \${questionCount} primary questions distributed across \${durationMinutes} minutes
2. Include follow-up strategy with max 2 follow-ups per question
3. Define evaluation criteria per question type
4. Balance topics based on mode, role, and candidate's weak/strong areas
5. For coding questions, specify language and constraints
6. For system design, define scope and expectations
7. For behavioral, use STAR framework expectations
8. Consider company-specific questions if company provided
9. Consider resume-based questions if resume provided
10. Consider job description matching if JD provided

Return a structured plan with topics, questions, follow-up rules, and evaluation criteria.`;

function buildFallbackPlan(input: MockInterviewContextInput): MockInterviewPlan {
  const topics = input.topics.length > 0 ? input.topics : [input.targetRole || "Software Engineering"];
  const questionTypes = input.mode === "CODING"
    ? ["CODING", "TECHNICAL"]
    : input.mode === "SYSTEM_DESIGN"
      ? ["SYSTEM_DESIGN", "TECHNICAL"]
      : input.mode === "HR_BEHAVIORAL"
        ? ["BEHAVIORAL", "COMMUNICATION"]
        : ["TECHNICAL", "BEHAVIORAL"];
  const perTopic = Math.max(1, Math.ceil(input.questionCount / topics.length));

  return {
    mode: input.mode,
    targetRole: input.targetRole,
    difficulty: input.difficulty,
    questionCount: input.questionCount,
    estimatedDurationMinutes: input.durationMinutes,
    topics: topics.map((topic, i) => ({
      topic,
      sequence: i + 1,
      estimatedMinutes: Math.max(1, Math.round(input.durationMinutes / topics.length)),
      questionTypes,
      skills: input.skills,
      initialQuestions: Array.from({ length: perTopic }, (_, j) => ({
        questionText: `${questionTypes[j % questionTypes.length] || "TECHNICAL"} question about ${topic}`,
        type: questionTypes[j % questionTypes.length] || "TECHNICAL",
        difficulty: input.difficulty,
        topicTags: [topic],
        expectedFocus: `Assess ${topic.toLowerCase()} at ${input.difficulty.toLowerCase()} level`,
      })),
      followUpStrategy: "Ask for a concrete example or trade-off when the answer is vague.",
    })),
    followUpRules: {
      maxFollowUpsPerQuestion: 2,
      triggerConditions: ["vague", "incomplete", "incorrect", "needs_clarification"],
      maxTotalFollowUps: 5,
    },
    evaluationCriteria: questionTypes.map((questionType) => ({
      questionType,
      criteria: [
        { name: "Correctness", description: "Technical accuracy", weight: 0.5 },
        { name: "Depth", description: "Depth of explanation", weight: 0.3 },
        { name: "Clarity", description: "Clear communication", weight: 0.2 },
      ],
    })),
  };
}

export async function generateMockInterviewPlan(input: MockInterviewContextInput): Promise<MockInterviewPlan> {
  await checkUsageLimit("mock_interview_plan");

  const context = await buildMockInterviewContext(input);

  const prompt = fill(PLAN_GENERATION_PROMPT, {
    "${mode}": input.mode,
    "${targetRole}": context.targetRole,
    "${careerLevel}": input.careerLevel || "Not specified",
    "${difficulty}": input.difficulty,
    "${interviewStyle}": input.interviewStyle,
    "${durationMinutes}": String(input.durationMinutes),
    "${questionCount}": String(input.questionCount),
    "${feedbackMode}": input.feedbackMode,
    "${codingLanguage}": input.codingLanguage || "Not specified",
    "${userProfile}": JSON.stringify(context.userProfile, null, 2),
    "${preparationGoals}": context.preparationGoals.join(", "),
    "${company}": context.company ? JSON.stringify(context.company, null, 2) : "Not specified",
    "${resume}": context.resume ? JSON.stringify(context.resume, null, 2) : "Not provided",
    "${jobDescription}": context.jobDescription || "Not provided",
    "${previousPractice.weakTopics}": context.previousPractice.weakTopics.join(", ") || "None identified",
    "${previousPractice.strongTopics}": context.previousPractice.strongTopics.join(", ") || "None identified",
    "${preparationPlan}": context.preparationPlan ? JSON.stringify(context.preparationPlan, null, 2) : "None",
    "${assessmentHistory.averageScore}": context.assessmentHistory.averageScore.toFixed(1),
    "${assessmentHistory.weakCategories}": context.assessmentHistory.weakCategories.join(", ") || "None",
    "${assessmentHistory.strongCategories}": context.assessmentHistory.strongCategories.join(", ") || "None",
    "${topics}": context.topics.join(", ") || "Auto-select",
    "${skills}": context.skills.join(", ") || "Auto-select",
  });

  try {
    const result = await generateStructured(mockInterviewPlanSchema, {
      system: PLAN_GENERATION_SYSTEM,
      prompt,
      temperature: 0.3,
      maxTokens: 6000,
    });

    await recordUsage({
      operation: "mock_interview_plan",
      model: "unknown",
      inputTokens: result.usage?.inputTokens ?? 0,
      outputTokens: result.usage?.outputTokens ?? 0,
    });

    return result.object as MockInterviewPlan;
  } catch (e) {
    console.error("Mock interview plan generation failed; using local plan:", e);
    return buildFallbackPlan(input);
  }
}