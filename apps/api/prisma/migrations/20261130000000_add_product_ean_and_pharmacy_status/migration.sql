-- CreateEnum
CREATE TYPE "PharmacyStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "pharmacies" ADD COLUMN "status" "PharmacyStatus" NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "products" ADD COLUMN "ean" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "products_ean_key" ON "products"("ean");
CREATE INDEX "pharmacies_status_idx" ON "pharmacies"("status");
