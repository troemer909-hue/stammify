import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const demoUser = await db.user.upsert({
    where: { email: "demo@stammify.local" },
    update: { name: "Alex Beispiel" },
    create: { id: "demo-user", name: "Alex Beispiel", email: "demo@stammify.local", emailVerified: new Date("2020-01-01T00:00:00.000Z") },
  });
  const family = await db.familienBereich.upsert({
    where: { id: "demo-family" },
    update: { name: "Familie Beispiel", beschreibung: "Eine kleine Beispielchronik zum Entdecken." },
    create: { id: "demo-family", name: "Familie Beispiel", beschreibung: "Eine kleine Beispielchronik zum Entdecken." },
  });
  await db.familieMitglied.upsert({
    where: { userId_familienBereichId: { userId: demoUser.id, familienBereichId: family.id } },
    update: { rolle: "ADMINISTRATOR" },
    create: { userId: demoUser.id, familienBereichId: family.id, rolle: "ADMINISTRATOR" },
  });
  const person = await db.person.upsert({
    where: { id: "demo-person" },
    update: { familienBereichId: family.id, benutzerId: demoUser.id, vorname: "Alex", nachname: "Beispiel" },
    create: { id: "demo-person", familienBereichId: family.id, benutzerId: demoUser.id, vorname: "Alex", nachname: "Beispiel" },
  });
  const dataPoint = await db.datenpunkt.upsert({
    where: { id: "demo-birth-year" },
    update: { personId: person.id, ersteltVonId: demoUser.id, feld: "geburtsjahr", wert: "1988", sicherheit: "BESTAETIGT" },
    create: { id: "demo-birth-year", personId: person.id, ersteltVonId: demoUser.id, feld: "geburtsjahr", wert: "1988", sicherheit: "BESTAETIGT" },
  });
  await db.quelle.upsert({
    where: { id: "demo-source" },
    update: { datenpunktId: dataPoint.id, typ: "URKUNDE", titel: "Geburtsurkunde", beschreibung: "Beispielquelle für belegte Angaben." },
    create: { id: "demo-source", datenpunktId: dataPoint.id, typ: "URKUNDE", titel: "Geburtsurkunde", beschreibung: "Beispielquelle für belegte Angaben." },
  });
  const story = await db.geschichte.upsert({
    where: { id: "demo-story" },
    update: { personId: person.id, autorId: demoUser.id, titel: "Ein Nachmittag im Garten", inhalt: "An warmen Sommertagen wurde der Garten zum Treffpunkt für die ganze Familie.", ereignisText: "Sommer", datumText: "um 1995" },
    create: { id: "demo-story", personId: person.id, autorId: demoUser.id, titel: "Ein Nachmittag im Garten", inhalt: "An warmen Sommertagen wurde der Garten zum Treffpunkt für die ganze Familie.", ereignisText: "Sommer", datumText: "um 1995" },
  });
  await db.quelle.upsert({
    where: { id: "demo-story-source" },
    update: { geschichteId: story.id, typ: "MUENDLICH", titel: "Erzählung von Alex", beschreibung: "Mündliche Erinnerung aus der Familie." },
    create: { id: "demo-story-source", geschichteId: story.id, typ: "MUENDLICH", titel: "Erzählung von Alex", beschreibung: "Mündliche Erinnerung aus der Familie." },
  });
  await db.foto.upsert({
    where: { id: "demo-photo" },
    update: { familienBereichId: family.id, url: "/demo-familienfoto.svg", aufnahmeJahr: 1995, datumText: "Sommer 1995", beschreibung: "Ein Sommertag im Garten" },
    create: { id: "demo-photo", familienBereichId: family.id, url: "/demo-familienfoto.svg", aufnahmeJahr: 1995, datumText: "Sommer 1995", beschreibung: "Ein Sommertag im Garten" },
  });
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exitCode = 1;
}).finally(async () => db.$disconnect());
