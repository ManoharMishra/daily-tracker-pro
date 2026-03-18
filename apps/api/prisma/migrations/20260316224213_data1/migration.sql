/*
  Warnings:

  - The values [SUBMISSION_CREATED] on the enum `NotificationType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `submissionId` on the `AiReport` table. All the data in the column will be lost.
  - You are about to drop the `ManagerReview` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Submission` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[trackerId]` on the table `AiReport` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `trackerId` to the `AiReport` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "TrackerVisibility" AS ENUM ('PRIVATE', 'MANAGER', 'CUSTOM');

-- CreateEnum
CREATE TYPE "TrackerStatus" AS ENUM ('PENDING_AI', 'PROCESSED', 'FAILED');

-- AlterEnum
BEGIN;
CREATE TYPE "NotificationType_new" AS ENUM ('TRACKER_CREATED', 'AI_ANALYSIS_COMPLETED', 'REVIEW_UPDATED');
ALTER TABLE "Notification" ALTER COLUMN "type" TYPE "NotificationType_new" USING ("type"::text::"NotificationType_new");
ALTER TYPE "NotificationType" RENAME TO "NotificationType_old";
ALTER TYPE "NotificationType_new" RENAME TO "NotificationType";
DROP TYPE "public"."NotificationType_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "AiReport" DROP CONSTRAINT "AiReport_submissionId_fkey";

-- DropForeignKey
ALTER TABLE "ManagerReview" DROP CONSTRAINT "ManagerReview_managerId_fkey";

-- DropForeignKey
ALTER TABLE "ManagerReview" DROP CONSTRAINT "ManagerReview_submissionId_fkey";

-- DropForeignKey
ALTER TABLE "Submission" DROP CONSTRAINT "Submission_userId_fkey";

-- DropIndex
DROP INDEX "AiReport_submissionId_key";

-- AlterTable
ALTER TABLE "AiReport" DROP COLUMN "submissionId",
ADD COLUMN     "trackerId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "managerId" TEXT;

-- DropTable
DROP TABLE "ManagerReview";

-- DropTable
DROP TABLE "Submission";

-- DropEnum
DROP TYPE "SubmissionStatus";

-- CreateTable
CREATE TABLE "DailyTracker" (
    "id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "visibility" "TrackerVisibility" NOT NULL DEFAULT 'MANAGER',
    "status" "TrackerStatus" NOT NULL DEFAULT 'PENDING_AI',
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyTracker_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackerComment" (
    "id" TEXT NOT NULL,
    "trackerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "comment" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrackerComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackerShare" (
    "id" TEXT NOT NULL,
    "trackerId" TEXT NOT NULL,
    "sharedWithUserId" TEXT NOT NULL,

    CONSTRAINT "TrackerShare_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackerReview" (
    "id" TEXT NOT NULL,
    "trackerId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrackerReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DailyTracker_authorId_idx" ON "DailyTracker"("authorId");

-- CreateIndex
CREATE INDEX "DailyTracker_date_idx" ON "DailyTracker"("date");

-- CreateIndex
CREATE INDEX "DailyTracker_status_idx" ON "DailyTracker"("status");

-- CreateIndex
CREATE INDEX "DailyTracker_visibility_idx" ON "DailyTracker"("visibility");

-- CreateIndex
CREATE INDEX "TrackerComment_trackerId_idx" ON "TrackerComment"("trackerId");

-- CreateIndex
CREATE INDEX "TrackerComment_userId_idx" ON "TrackerComment"("userId");

-- CreateIndex
CREATE INDEX "TrackerShare_trackerId_idx" ON "TrackerShare"("trackerId");

-- CreateIndex
CREATE INDEX "TrackerShare_sharedWithUserId_idx" ON "TrackerShare"("sharedWithUserId");

-- CreateIndex
CREATE UNIQUE INDEX "TrackerShare_trackerId_sharedWithUserId_key" ON "TrackerShare"("trackerId", "sharedWithUserId");

-- CreateIndex
CREATE INDEX "TrackerReview_trackerId_idx" ON "TrackerReview"("trackerId");

-- CreateIndex
CREATE INDEX "TrackerReview_reviewerId_idx" ON "TrackerReview"("reviewerId");

-- CreateIndex
CREATE INDEX "TrackerReview_status_idx" ON "TrackerReview"("status");

-- CreateIndex
CREATE UNIQUE INDEX "TrackerReview_trackerId_reviewerId_key" ON "TrackerReview"("trackerId", "reviewerId");

-- CreateIndex
CREATE UNIQUE INDEX "AiReport_trackerId_key" ON "AiReport"("trackerId");

-- CreateIndex
CREATE INDEX "User_managerId_idx" ON "User"("managerId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyTracker" ADD CONSTRAINT "DailyTracker_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackerComment" ADD CONSTRAINT "TrackerComment_trackerId_fkey" FOREIGN KEY ("trackerId") REFERENCES "DailyTracker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackerComment" ADD CONSTRAINT "TrackerComment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackerShare" ADD CONSTRAINT "TrackerShare_trackerId_fkey" FOREIGN KEY ("trackerId") REFERENCES "DailyTracker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackerShare" ADD CONSTRAINT "TrackerShare_sharedWithUserId_fkey" FOREIGN KEY ("sharedWithUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackerReview" ADD CONSTRAINT "TrackerReview_trackerId_fkey" FOREIGN KEY ("trackerId") REFERENCES "DailyTracker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackerReview" ADD CONSTRAINT "TrackerReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiReport" ADD CONSTRAINT "AiReport_trackerId_fkey" FOREIGN KEY ("trackerId") REFERENCES "DailyTracker"("id") ON DELETE CASCADE ON UPDATE CASCADE;
