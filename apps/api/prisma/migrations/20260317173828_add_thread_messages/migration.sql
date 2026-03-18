-- CreateEnum
CREATE TYPE "ThreadEntityType" AS ENUM ('TRACKER', 'TASK');

-- CreateTable
CREATE TABLE "ThreadMessage" (
    "id" TEXT NOT NULL,
    "entityType" "ThreadEntityType" NOT NULL,
    "entityId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ThreadMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ThreadMessage_entityType_entityId_createdAt_idx" ON "ThreadMessage"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "ThreadMessage_userId_createdAt_idx" ON "ThreadMessage"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "ThreadMessage" ADD CONSTRAINT "ThreadMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
