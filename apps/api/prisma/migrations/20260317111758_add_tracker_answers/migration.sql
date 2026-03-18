-- CreateTable
CREATE TABLE "TrackerAnswer" (
    "id" TEXT NOT NULL,
    "trackerId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "answer" TEXT NOT NULL,

    CONSTRAINT "TrackerAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TrackerAnswer_trackerId_idx" ON "TrackerAnswer"("trackerId");

-- CreateIndex
CREATE INDEX "TrackerAnswer_questionId_idx" ON "TrackerAnswer"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "TrackerAnswer_trackerId_questionId_key" ON "TrackerAnswer"("trackerId", "questionId");

-- AddForeignKey
ALTER TABLE "TrackerAnswer" ADD CONSTRAINT "TrackerAnswer_trackerId_fkey" FOREIGN KEY ("trackerId") REFERENCES "DailyTracker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackerAnswer" ADD CONSTRAINT "TrackerAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "AiQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
