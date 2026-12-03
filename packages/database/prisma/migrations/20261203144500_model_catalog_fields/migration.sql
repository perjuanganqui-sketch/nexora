-- AlterTable
ALTER TABLE "models" ADD COLUMN     "capabilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "category" TEXT;
