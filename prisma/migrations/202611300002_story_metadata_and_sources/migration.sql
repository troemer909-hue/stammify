ALTER TABLE "Geschichte" ADD COLUMN "datumText" TEXT;
ALTER TABLE "Quelle" ALTER COLUMN "datenpunktId" DROP NOT NULL;
ALTER TABLE "Quelle" ADD COLUMN "geschichteId" TEXT;
ALTER TABLE "Quelle" ADD CONSTRAINT "Quelle_geschichteId_fkey" FOREIGN KEY ("geschichteId") REFERENCES "Geschichte"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "Quelle_geschichteId_idx" ON "Quelle"("geschichteId");
ALTER TABLE "Quelle" ADD CONSTRAINT "Quelle_exactly_one_parent_check" CHECK (("datenpunktId" IS NOT NULL) <> ("geschichteId" IS NOT NULL));
