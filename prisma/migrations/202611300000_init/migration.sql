-- CreateEnum
CREATE TYPE "Rolle" AS ENUM ('ADMINISTRATOR', 'BEARBEITER', 'ERGAENZER', 'BETRACHTER');

-- CreateEnum
CREATE TYPE "Sicherheit" AS ENUM ('BESTAETIGT', 'VERMUTUNG', 'UNGEKLAERT');

-- CreateEnum
CREATE TYPE "QuellenTyp" AS ENUM ('URKUNDE', 'KIRCHENBUCH', 'BRIEF', 'FOTO', 'MUENDLICH', 'ZEITUNGSARTIKEL', 'SONSTIGES');

-- CreateEnum
CREATE TYPE "GeschichteTyp" AS ENUM ('TEXT', 'AUDIO', 'VIDEO', 'INTERVIEW');

-- CreateEnum
CREATE TYPE "AufgabeStatus" AS ENUM ('OFFEN', 'IN_BEARBEITUNG', 'ERLEDIGT');

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FamilienBereich" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "beschreibung" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FamilienBereich_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FamilieMitglied" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "familienBereichId" TEXT NOT NULL,
    "rolle" "Rolle" NOT NULL DEFAULT 'BETRACHTER',
    "eingeladenAm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FamilieMitglied_pkey" PRIMARY KEY ("id")
);

-- CreateTable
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

-- CreateTable
CREATE TABLE "Person" (
    "id" TEXT NOT NULL,
    "familienBereichId" TEXT NOT NULL,
    "benutzerId" TEXT,
    "vorname" TEXT NOT NULL,
    "nachname" TEXT,
    "rufname" TEXT,
    "lebt" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Person_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Beziehung" (
    "id" TEXT NOT NULL,
    "elternteilId" TEXT NOT NULL,
    "kindId" TEXT NOT NULL,

    CONSTRAINT "Beziehung_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Partnerschaft" (
    "id" TEXT NOT NULL,
    "partner1Id" TEXT NOT NULL,
    "partner2Id" TEXT NOT NULL,
    "heiratsdatum" TIMESTAMP(3),
    "trennungsdatum" TIMESTAMP(3),
    "verheiratet" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Partnerschaft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Datenpunkt" (
    "id" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "ersteltVonId" TEXT NOT NULL,
    "feld" TEXT NOT NULL,
    "wert" TEXT NOT NULL,
    "sicherheit" "Sicherheit" NOT NULL DEFAULT 'BESTAETIGT',
    "notiz" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Datenpunkt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Quelle" (
    "id" TEXT NOT NULL,
    "datenpunktId" TEXT,
    "geschichteId" TEXT,
    "typ" "QuellenTyp" NOT NULL,
    "titel" TEXT NOT NULL,
    "beschreibung" TEXT,
    "dateiUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Quelle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Geschichte" (
    "id" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "titel" TEXT NOT NULL,
    "inhalt" TEXT,
    "audioUrl" TEXT,
    "videoUrl" TEXT,
    "ereignisText" TEXT,
    "datumText" TEXT,
    "transkript" TEXT,
    "typ" "GeschichteTyp" NOT NULL DEFAULT 'TEXT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Geschichte_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Foto" (
    "id" TEXT NOT NULL,
    "familienBereichId" TEXT,
    "url" TEXT NOT NULL,
    "originalUrl" TEXT,
    "aufnahmeJahr" INTEGER,
    "aufnahmeOrt" TEXT,
    "beschreibung" TEXT,
    "datumText" TEXT,
    "ereignisText" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Foto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FotoZuordnung" (
    "id" TEXT NOT NULL,
    "fotoId" TEXT NOT NULL,
    "personId" TEXT NOT NULL,

    CONSTRAINT "FotoZuordnung_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Aufgabe" (
    "id" TEXT NOT NULL,
    "familienBereichId" TEXT NOT NULL,
    "personId" TEXT,
    "titel" TEXT NOT NULL,
    "beschreibung" TEXT,
    "status" "AufgabeStatus" NOT NULL DEFAULT 'OFFEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Aufgabe_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "VerificationToken"("token");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "FamilieMitglied_userId_familienBereichId_key" ON "FamilieMitglied"("userId", "familienBereichId");

-- CreateIndex
CREATE UNIQUE INDEX "Einladung_token_key" ON "Einladung"("token");

-- CreateIndex
CREATE INDEX "Einladung_email_idx" ON "Einladung"("email");

-- CreateIndex
CREATE INDEX "Einladung_familienBereichId_laeuftAb_idx" ON "Einladung"("familienBereichId", "laeuftAb");

-- CreateIndex
CREATE UNIQUE INDEX "Person_familienBereichId_benutzerId_key" ON "Person"("familienBereichId", "benutzerId");

-- CreateIndex
CREATE UNIQUE INDEX "Beziehung_elternteilId_kindId_key" ON "Beziehung"("elternteilId", "kindId");

-- CreateIndex
CREATE INDEX "Quelle_geschichteId_idx" ON "Quelle"("geschichteId");

-- CreateIndex
CREATE UNIQUE INDEX "FotoZuordnung_fotoId_personId_key" ON "FotoZuordnung"("fotoId", "personId");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilieMitglied" ADD CONSTRAINT "FamilieMitglied_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilieMitglied" ADD CONSTRAINT "FamilieMitglied_familienBereichId_fkey" FOREIGN KEY ("familienBereichId") REFERENCES "FamilienBereich"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Einladung" ADD CONSTRAINT "Einladung_familienBereichId_fkey" FOREIGN KEY ("familienBereichId") REFERENCES "FamilienBereich"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Person" ADD CONSTRAINT "Person_familienBereichId_fkey" FOREIGN KEY ("familienBereichId") REFERENCES "FamilienBereich"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Person" ADD CONSTRAINT "Person_benutzerId_fkey" FOREIGN KEY ("benutzerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Beziehung" ADD CONSTRAINT "Beziehung_elternteilId_fkey" FOREIGN KEY ("elternteilId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Beziehung" ADD CONSTRAINT "Beziehung_kindId_fkey" FOREIGN KEY ("kindId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Partnerschaft" ADD CONSTRAINT "Partnerschaft_partner1Id_fkey" FOREIGN KEY ("partner1Id") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Partnerschaft" ADD CONSTRAINT "Partnerschaft_partner2Id_fkey" FOREIGN KEY ("partner2Id") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Datenpunkt" ADD CONSTRAINT "Datenpunkt_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Datenpunkt" ADD CONSTRAINT "Datenpunkt_ersteltVonId_fkey" FOREIGN KEY ("ersteltVonId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quelle" ADD CONSTRAINT "Quelle_datenpunktId_fkey" FOREIGN KEY ("datenpunktId") REFERENCES "Datenpunkt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quelle" ADD CONSTRAINT "Quelle_geschichteId_fkey" FOREIGN KEY ("geschichteId") REFERENCES "Geschichte"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Geschichte" ADD CONSTRAINT "Geschichte_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Geschichte" ADD CONSTRAINT "Geschichte_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FotoZuordnung" ADD CONSTRAINT "FotoZuordnung_fotoId_fkey" FOREIGN KEY ("fotoId") REFERENCES "Foto"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FotoZuordnung" ADD CONSTRAINT "FotoZuordnung_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aufgabe" ADD CONSTRAINT "Aufgabe_familienBereichId_fkey" FOREIGN KEY ("familienBereichId") REFERENCES "FamilienBereich"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aufgabe" ADD CONSTRAINT "Aufgabe_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;
