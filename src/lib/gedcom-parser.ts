export interface ParsedPerson {
  gedId: string;
  vorname: string;
  nachname?: string;
  lebt: boolean;
  datenpunkte: Array<{ feld: string; wert: string }>;
}

export interface ParsedFamilie {
  gedId: string;
  mannId?: string;
  frauId?: string;
  kinder: string[];
  heiratsdatum?: Date;
  trennungsdatum?: Date;
  verheiratet: boolean;
}

export interface ParsedGedcom {
  personen: ParsedPerson[];
  familien: ParsedFamilie[];
}

type GedLine = { level: number; xref?: string; tag: string; value: string };

function parseLine(raw: string): GedLine | null {
  const m = raw.trim().match(/^(\d+)\s+(?:(@[^@]+@)\s+)?(\w+)(?:\s+(.*))?$/);
  if (!m) return null;
  return {
    level: parseInt(m[1]),
    xref: m[2]?.replace(/@/g, "").trim(),
    tag: m[3].toUpperCase(),
    value: (m[4] ?? "").trim(),
  };
}

function parseName(raw: string): { vorname: string; nachname?: string } {
  const m = raw.match(/^(.*?)\/([^/]*)\/(.*)$/);
  if (m) {
    const before = m[1].trim();
    const inSlash = m[2].trim();
    return { vorname: before || "Unbekannt", nachname: inSlash || undefined };
  }
  return { vorname: raw.trim() || "Unbekannt" };
}

const MONTHS: Record<string, number> = {
  JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5,
  JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11,
};

function parseDate(gedDate: string): Date | undefined {
  const cleaned = gedDate.replace(/^(ABT|BEF|AFT|EST|CAL|FROM|TO|BET|AND)\s+/i, "").trim();
  const full = cleaned.match(/^(\d{1,2})\s+([A-Z]{3})\s+(\d{4})$/i);
  if (full) {
    const month = MONTHS[full[2].toUpperCase()];
    if (month !== undefined) return new Date(parseInt(full[3]), month, parseInt(full[1]));
  }
  const my = cleaned.match(/^([A-Z]{3})\s+(\d{4})$/i);
  if (my) {
    const month = MONTHS[my[1].toUpperCase()];
    if (month !== undefined) return new Date(parseInt(my[2]), month, 1);
  }
  const y = cleaned.match(/^(\d{4})$/);
  if (y) return new Date(parseInt(y[1]), 0, 1);
  return undefined;
}

function refId(value: string): string {
  return value.replace(/@/g, "").trim();
}

export function parseGedcom(content: string): ParsedGedcom {
  const lines: GedLine[] = [];
  for (const raw of content.split(/\r?\n/)) {
    const l = parseLine(raw);
    if (l) lines.push(l);
  }

  const personen: ParsedPerson[] = [];
  const familien: ParsedFamilie[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.level === 0 && line.xref && line.tag === "INDI") {
      const gedId = line.xref;
      let nameStr = "";
      let sex = "";
      let birthDate = "";
      let birthPlace = "";
      let deathDate = "";
      let deathPlace = "";
      let isDead = false;
      const extra: Array<{ feld: string; wert: string }> = [];

      i++;
      while (i < lines.length && lines[i].level > 0) {
        const s = lines[i];
        if (s.level === 1 && s.tag === "NAME") {
          if (!nameStr) nameStr = s.value; i++;
        } else if (s.level === 1 && s.tag === "SEX") {
          sex = s.value === "M" ? "männlich" : s.value === "F" ? "weiblich" : s.value; i++;
        } else if (s.level === 1 && s.tag === "BIRT") {
          i++;
          while (i < lines.length && lines[i].level > 1) {
            if (lines[i].tag === "DATE") birthDate = lines[i].value;
            if (lines[i].tag === "PLAC") birthPlace = lines[i].value;
            i++;
          }
        } else if (s.level === 1 && s.tag === "DEAT") {
          isDead = true; i++;
          while (i < lines.length && lines[i].level > 1) {
            if (lines[i].tag === "DATE") deathDate = lines[i].value;
            if (lines[i].tag === "PLAC") deathPlace = lines[i].value;
            i++;
          }
        } else if (s.level === 1 && (s.tag === "OCCU" || s.tag === "TITL")) {
          if (s.value) extra.push({ feld: "beruf", wert: s.value }); i++;
        } else if (s.level === 1 && s.tag === "NOTE") {
          if (s.value) extra.push({ feld: "notiz", wert: s.value }); i++;
        } else {
          i++;
        }
      }

      const { vorname, nachname } = parseName(nameStr);
      const datenpunkte: Array<{ feld: string; wert: string }> = [];
      if (sex) datenpunkte.push({ feld: "geschlecht", wert: sex });
      if (birthDate) datenpunkte.push({ feld: "geburtsdatum", wert: birthDate });
      if (birthPlace) datenpunkte.push({ feld: "geburtsort", wert: birthPlace });
      if (deathDate) datenpunkte.push({ feld: "sterbedatum", wert: deathDate });
      if (deathPlace) datenpunkte.push({ feld: "sterbeort", wert: deathPlace });
      datenpunkte.push(...extra);

      personen.push({ gedId, vorname, nachname, lebt: !isDead, datenpunkte });
      continue;
    }

    if (line.level === 0 && line.xref && line.tag === "FAM") {
      const gedId = line.xref;
      let mannId: string | undefined;
      let frauId: string | undefined;
      const kinder: string[] = [];
      let heiratsStr = "";
      let trennungsStr = "";
      let verheiratet = false;

      i++;
      while (i < lines.length && lines[i].level > 0) {
        const s = lines[i];
        if (s.level === 1 && s.tag === "HUSB") {
          mannId = refId(s.value); i++;
        } else if (s.level === 1 && s.tag === "WIFE") {
          frauId = refId(s.value); i++;
        } else if (s.level === 1 && s.tag === "CHIL") {
          kinder.push(refId(s.value)); i++;
        } else if (s.level === 1 && s.tag === "MARR") {
          verheiratet = true; i++;
          while (i < lines.length && lines[i].level > 1) {
            if (lines[i].tag === "DATE") heiratsStr = lines[i].value;
            i++;
          }
        } else if (s.level === 1 && s.tag === "DIV") {
          verheiratet = false; i++;
          while (i < lines.length && lines[i].level > 1) {
            if (lines[i].tag === "DATE") trennungsStr = lines[i].value;
            i++;
          }
        } else {
          i++;
        }
      }

      familien.push({
        gedId, mannId, frauId, kinder,
        heiratsdatum: heiratsStr ? parseDate(heiratsStr) : undefined,
        trennungsdatum: trennungsStr ? parseDate(trennungsStr) : undefined,
        verheiratet,
      });
      continue;
    }

    i++;
  }

  return { personen, familien };
}
