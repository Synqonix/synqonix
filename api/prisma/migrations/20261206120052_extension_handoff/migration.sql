-- CreateTable
CREATE TABLE "ExtensionHandoff" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "challenge" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExtensionHandoff_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ExtensionHandoff_codeHash_key" ON "ExtensionHandoff"("codeHash");

-- CreateIndex
CREATE INDEX "ExtensionHandoff_expiresAt_idx" ON "ExtensionHandoff"("expiresAt");

-- AddForeignKey
ALTER TABLE "ExtensionHandoff" ADD CONSTRAINT "ExtensionHandoff_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
