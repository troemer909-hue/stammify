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
  Rolle,
  Sicherheit,
  QuellenTyp,
  GeschichteTyp,
  AufgabeStatus,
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
  Rolle,
  Sicherheit,
  QuellenTyp,
  GeschichteTyp,
  AufgabeStatus,
};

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
