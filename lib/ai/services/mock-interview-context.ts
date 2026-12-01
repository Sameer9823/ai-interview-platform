import "server-only";
import { db as prisma } from "@/lib/db/client";
import { getAiClient, generateStructured } from "../samai-service";
import { mockInterviewPlanSchema, type MockInterviewPlan } from "../schemas";
import { AiServiceError } from "@/lib/ai/errors";
import { checkUsageLimit, recordUsage } from "./usage-manager";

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

export async function generateMockInterviewPlan(input: MockInterviewContextInput): Promise<MockInterviewPlan> {
  await checkUsageLimit("mock_interview_plan");

  const context = await buildMockInterviewContext(input);

  const prompt = PLAN_GENERATION_PROMPT
    .replace("${mode}", input.mode)
    .replace("${targetRole}", context.targetRole)
    .replace("${careerLevel}", input.careerLevel || "Not specified")
    .replace("${difficulty}", input.difficulty)
    .replace("${interviewStyle}", input.interviewStyle)
    .replace("${durationMinutes}", String(input.durationMinutes))
    .replace("${questionCount}", String(input.questionCount))
    .replace("${feedbackMode}", input.feedbackMode)
    .replace("${codingLanguage}", input.codingLanguage || "Not specified")
    .replace("${userProfile}", JSON.stringify(context.userProfile, null, 2))
    .replace("${preparationGoals}", context.preparationGoals.join(", "))
    .replace("${targetRole}", context.targetRole)
    .replace("${company}", context.company ? JSON.stringify(context.company, null, 2) : "Not specified")
    .replace("${resume}", context.resume ? JSON.stringify(context.resume, null, 2) : "Not provided")
    .replace("${jobDescription}", context.jobDescription || "Not provided")
    .replace("${previousPractice.weakTopics}", context.previousPractice.weakTopics.join(", ") || "None identified")
    .replace("${previousPractice.strongTopics}", context.previousPractice.strongTopics.join(", ") || "None identified")
    .replace("${preparationPlan}", context.preparationPlan ? JSON.stringify(context.preparationPlan, null, 2) : "None")
    .replace("${assessmentHistory.averageScore}", context.assessmentHistory.averageScore.toFixed(1))
    .replace("${assessmentHistory.weakCategories}", context.assessmentHistory.weakCategories.join(", ") || "None")
    .replace("${assessmentHistory.strongCategories}", context.assessmentHistory.strongCategories.join(", ") || "None")
    .replace("${topics}", context.topics.join(", ") || "Auto-select")
    .replace("${skills}", context.skills.join(", ") || "Auto-select")
    .replace("${codingLanguage}", context.codingLanguage || "Auto-detect");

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
    throw new AiServiceError("PROVIDER_ERROR", "Failed to generate interview plan");
  }
}