ALTER TABLE "AssessmentSection" ADD COLUMN "drawCount" INTEGER;
ALTER TABLE "AssessmentAttempt" ADD COLUMN "taskType" "EnglishTaskType", ADD COLUMN "accent" TEXT NOT NULL DEFAULT 'US', ADD COLUMN "questionIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
