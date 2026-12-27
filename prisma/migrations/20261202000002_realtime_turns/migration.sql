-- CreateTable
CREATE TABLE "RealtimeTurn" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "role" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "interrupted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RealtimeTurn_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RealtimeTurn_sessionId_idx" ON "RealtimeTurn"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "RealtimeTurn_sessionId_seq_key" ON "RealtimeTurn"("sessionId", "seq");

-- AddForeignKey
ALTER TABLE "RealtimeTurn" ADD CONSTRAINT "RealtimeTurn_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "MockInterviewSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;