-- CreateEnum
CREATE TYPE "board_role" AS ENUM ('owner', 'editor', 'viewer');

-- CreateTable
CREATE TABLE "board_members" (
    "board_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role" "board_role" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "board_members_pkey" PRIMARY KEY ("board_id","user_id")
);

-- CreateIndex
CREATE INDEX "board_members_user_id_idx" ON "board_members"("user_id");

-- AddForeignKey
ALTER TABLE "board_members" ADD CONSTRAINT "board_members_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board_members" ADD CONSTRAINT "board_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: every existing board owner becomes an "owner" member
INSERT INTO "board_members" ("board_id", "user_id", "role", "created_at")
SELECT "id", "owner_id", 'owner', "created_at" FROM "boards";

-- DropForeignKey
ALTER TABLE "boards" DROP CONSTRAINT "boards_owner_id_fkey";

-- DropIndex
DROP INDEX "boards_owner_id_idx";

-- AlterTable
ALTER TABLE "boards" DROP COLUMN "owner_id";
