CREATE TYPE "Category" AS ENUM ('EXMADIT', 'AVOUE', 'ARGENT', 'CONSEIL', 'HONTE', 'BUREAU');

CREATE TABLE "Confession" (
    "id" TEXT NOT NULL,
    "text" VARCHAR(240) NOT NULL,
    "handle" VARCHAR(24),
    "category" "Category" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reposts" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "Confession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Reaction" (
    "id" TEXT NOT NULL,
    "emoji" VARCHAR(8) NOT NULL,
    "confessionId" TEXT NOT NULL,
    "fingerprint" VARCHAR(64) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Reaction_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Confession_category_createdAt_idx" ON "Confession"("category", "createdAt");
CREATE INDEX "Confession_createdAt_idx" ON "Confession"("createdAt");
CREATE INDEX "Reaction_confessionId_idx" ON "Reaction"("confessionId");
CREATE UNIQUE INDEX "Reaction_confessionId_fingerprint_emoji_key" ON "Reaction"("confessionId", "fingerprint", "emoji");
ALTER TABLE "Reaction" ADD CONSTRAINT "Reaction_confessionId_fkey" FOREIGN KEY ("confessionId") REFERENCES "Confession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
