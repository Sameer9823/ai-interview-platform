-- Answers processed before rubric scoring existed go back into the queue.
UPDATE "AssessmentResponse" r SET "evaluatedAt" = NULL, "tries" = 0, "lockedUntil" = NULL
FROM "AssessmentAttempt" a WHERE a."id" = r."attemptId" AND a."status" = 'EVALUATING';
