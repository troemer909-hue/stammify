CREATE TABLE "Einladung" (
    "id" TEXT NOT NULL,
    "familienBereichId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "rolle" "Rolle" NOT NULL DEFAULT 'BETRACHTER',
    "erstelltAm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "laeuftAb" TIMESTAMP(3) NOT NULL,
    "angenommenAm" TIMESTAMP(3),
    CONSTRAINT "Einladung_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Einladung_token_key" ON "Einladung"("token");
CREATE INDEX "Einladung_email_idx" ON "Einladung"("email");
CREATE INDEX "Einladung_familienBereichId_laeuftAb_idx" ON "Einladung"("familienBereichId", "laeuftAb");
ALTER TABLE "Einladung" ADD CONSTRAINT "Einladung_familienBereichId_fkey" FOREIGN KEY ("familienBereichId") REFERENCES "FamilienBereich"("id") ON DELETE CASCADE ON UPDATE CASCADE;
