export interface InterviewFrage {
  id: string;
  kategorie: "Kindheit" | "Familie" | "Beruf & Schule" | "Besondere Momente";
  text: string;
}

export const fragen = [
  { id: "kindheit-zuhause", kategorie: "Kindheit", text: "Wie war dein Zuhause als Kind?" },
  { id: "kindheit-spielen", kategorie: "Kindheit", text: "Was hast du am liebsten gespielt?" },
  { id: "kindheit-geruch", kategorie: "Kindheit", text: "An welchen Geruch aus deiner Kindheit erinnerst du dich sofort?" },
  { id: "kindheit-essen", kategorie: "Kindheit", text: "Was gab es bei euch oft zu essen?" },
  { id: "kindheit-freunde", kategorie: "Kindheit", text: "Wer waren deine besten Freunde, und was habt ihr zusammen erlebt?" },
  { id: "kindheit-feiertag", kategorie: "Kindheit", text: "Wie habt ihr in deiner Familie Feiertage gefeiert?" },
  { id: "familie-bezugsperson", kategorie: "Familie", text: "Wer war deine wichtigste Bezugsperson?" },
  { id: "familie-grosseltern", kategorie: "Familie", text: "Was hast du von deinen Großeltern gelernt?" },
  { id: "familie-geschwister", kategorie: "Familie", text: "Welche Erinnerung mit deinen Geschwistern ist dir besonders lieb?" },
  { id: "familie-tradition", kategorie: "Familie", text: "Welche Familientradition möchtest du weitergeben?" },
  { id: "familie-rat", kategorie: "Familie", text: "Welchen Rat hast du von einem Familienmitglied nie vergessen?" },
  { id: "familie-geschichte", kategorie: "Familie", text: "Welche Geschichte wurde bei euch immer wieder erzählt?" },
  { id: "schule-lehrerin", kategorie: "Beruf & Schule", text: "An welche Lehrerin oder welchen Lehrer erinnerst du dich am meisten?" },
  { id: "schule-lieblingsfach", kategorie: "Beruf & Schule", text: "Was war dein Lieblingsfach und warum?" },
  { id: "schule-erster-job", kategorie: "Beruf & Schule", text: "Was war dein erster Beruf oder Nebenjob?" },
  { id: "schule-entscheidung", kategorie: "Beruf & Schule", text: "Welche berufliche Entscheidung hat deinen Weg geprägt?" },
  { id: "schule-kollegen", kategorie: "Beruf & Schule", text: "Mit welcher Kollegin oder welchem Kollegen hast du gern zusammengearbeitet?" },
  { id: "moment-gluecklich", kategorie: "Besondere Momente", text: "Was war einer der glücklichsten Tage deines Lebens?" },
  { id: "moment-mut", kategorie: "Besondere Momente", text: "Wann warst du besonders mutig?" },
  { id: "moment-reise", kategorie: "Besondere Momente", text: "Welche Reise ist dir bis heute in Erinnerung geblieben?" },
  { id: "moment-stolz", kategorie: "Besondere Momente", text: "Auf welche eigene Leistung bist du besonders stolz?" },
  { id: "moment-veraenderung", kategorie: "Besondere Momente", text: "Welcher Wendepunkt hat dein Leben verändert?" },
  { id: "moment-freude", kategorie: "Besondere Momente", text: "Was bringt dich zuverlässig zum Lachen?" },
  { id: "moment-weitergeben", kategorie: "Besondere Momente", text: "Welche Erinnerung möchtest du für die nächste Generation bewahren?" },
] as const satisfies readonly InterviewFrage[];

export function frageDesTages(date = new Date()) {
  const dayStart = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayNumber = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - dayStart) / 86_400_000);
  return fragen[dayNumber % fragen.length];
}

export function findeFrage(id: string) {
  return fragen.find((frage) => frage.id === id) ?? null;
}
