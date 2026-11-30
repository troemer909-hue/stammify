ALTER TABLE "Person" ADD COLUMN "benutzerId" TEXT;
CREATE INDEX "Person_benutzerId_idx" ON "Person"("benutzerId");
CREATE UNIQUE INDEX "Person_familienBereichId_benutzerId_key" ON "Person"("familienBereichId", "benutzerId");
ALTER TABLE "Person" ADD CONSTRAINT "Person_benutzerId_fkey" FOREIGN KEY ("benutzerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
