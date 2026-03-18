-- CreateEnum
CREATE TYPE "AiQuestionType" AS ENUM ('TEXT', 'BLOCKER', 'NUMBER', 'NEXT');

-- AlterTable
ALTER TABLE "AiQuestion" ADD COLUMN     "type" "AiQuestionType" NOT NULL DEFAULT 'TEXT';

-- AlterTable
ALTER TABLE "DailyTracker" ADD COLUMN     "hasBlocker" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "productivityScore" DOUBLE PRECISION,
ADD COLUMN     "timeSpent" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "trackerId" TEXT;

-- CreateIndex
CREATE INDEX "Task_trackerId_idx" ON "Task"("trackerId");

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_trackerId_fkey" FOREIGN KEY ("trackerId") REFERENCES "DailyTracker"("id") ON DELETE SET NULL ON UPDATE CASCADE;
