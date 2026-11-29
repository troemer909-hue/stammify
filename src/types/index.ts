import type {
  User,
  Person,
  Datenpunkt,
  Quelle,
  Geschichte,
  Foto,
  Aufgabe,
  FamilienBereich,
  FamilieMitglied,
  Beziehung,
  Partnerschaft,
} from "@prisma/client";

export type {
  User,
  Person,
  Datenpunkt,
  Quelle,
  Geschichte,
  Foto,
  Aufgabe,
  FamilienBereich,
  FamilieMitglied,
  Beziehung,
  Partnerschaft,
};

// Werte für String-Felder (SQLite unterstützt keine nativen Enums)
export type Rolle = "ADMINISTRATOR" | "BEARBEITER" | "ERGAENZER" | "BETRACHTER";
export type Sicherheit = "BESTAETIGT" | "VERMUTUNG" | "UNGEKLAERT";
export type QuellenTyp = "URKUNDE" | "KIRCHENBUCH" | "BRIEF" | "FOTO" | "MUENDLICH" | "ZEITUNGSARTIKEL" | "SONSTIGES";
export type GeschichteTyp = "TEXT" | "AUDIO" | "VIDEO" | "INTERVIEW";
export type AufgabeStatus = "OFFEN" | "IN_BEARBEITUNG" | "ERLEDIGT";

export type PersonMitDetails = Person & {
  datenpunkte: (Datenpunkt & { quellen: Quelle[] })[];
  geschichten: Geschichte[];
  elternteilVon: (Beziehung & { kind: Person })[];
  kindVon: (Beziehung & { elternteil: Person })[];
  partnerIn: (Partnerschaft & { partner2: Person })[];
  partnerMit: (Partnerschaft & { partner1: Person })[];
};

export type FamilienBereichMitMitgliedern = FamilienBereich & {
  mitglieder: (FamilieMitglied & { user: User })[];
};
