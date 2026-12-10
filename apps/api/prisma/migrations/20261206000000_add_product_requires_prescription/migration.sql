-- AlterTable: medicamentos sujetos a prescripción médica (no reservables)
ALTER TABLE "products" ADD COLUMN "requires_prescription" BOOLEAN NOT NULL DEFAULT false;
