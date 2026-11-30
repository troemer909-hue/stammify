import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

interface Result { id: string; label: string; detail?: string; href: string }
interface Group { category: string; results: Result[] }

export async function GET(request: Request, { params }: { params: Promise<{ familienBereichId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Bitte melde dich an." }, { status: 401 });
  const { familienBereichId } = await params;
  const membership = await db.familieMitglied.findFirst({ where: { userId: session.user.id, familienBereichId }, select: { id: true } });
  if (!membership) return NextResponse.json({ error: "Familienbereich nicht gefunden." }, { status: 404 });
  const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  if (query.length < 2) return NextResponse.json({ groups: [] as Group[] });

  const [people, stories, dataPoints, sources] = await Promise.all([
    db.person.findMany({
      where: { familienBereichId, OR: [{ vorname: { contains: query, mode: "insensitive" } }, { nachname: { contains: query, mode: "insensitive" } }, { rufname: { contains: query, mode: "insensitive" } }] },
      select: { id: true, vorname: true, nachname: true, rufname: true }, take: 6, orderBy: [{ nachname: "asc" }, { vorname: "asc" }],
    }),
    db.geschichte.findMany({
      where: { person: { familienBereichId }, OR: [{ titel: { contains: query, mode: "insensitive" } }, { inhalt: { contains: query, mode: "insensitive" } }, { ereignisText: { contains: query, mode: "insensitive" } }] },
      select: { id: true, titel: true, person: { select: { id: true, vorname: true, nachname: true } } }, take: 6, orderBy: { updatedAt: "desc" },
    }),
    db.datenpunkt.findMany({
      where: { person: { familienBereichId }, feld: { in: ["geburtsort", "wohnort", "sterbeort"] }, wert: { contains: query, mode: "insensitive" } },
      select: { feld: true, wert: true, person: { select: { id: true, vorname: true, nachname: true } } }, take: 30, orderBy: { wert: "asc" },
    }),
    db.quelle.findMany({
      where: { OR: [
        { titel: { contains: query, mode: "insensitive" }, datenpunkt: { person: { familienBereichId } } },
        { beschreibung: { contains: query, mode: "insensitive" }, datenpunkt: { person: { familienBereichId } } },
        { titel: { contains: query, mode: "insensitive" }, geschichte: { person: { familienBereichId } } },
        { beschreibung: { contains: query, mode: "insensitive" }, geschichte: { person: { familienBereichId } } },
      ] },
      select: { id: true, titel: true, typ: true, datenpunkt: { select: { person: { select: { id: true, vorname: true, nachname: true } } } }, geschichte: { select: { id: true, titel: true } } },
      take: 6, orderBy: { createdAt: "desc" },
    }),
  ]);

  const locations = new Map<string, Result>();
  for (const point of dataPoints) {
    if (!locations.has(point.wert.toLocaleLowerCase("de-DE"))) locations.set(point.wert.toLocaleLowerCase("de-DE"), {
      id: point.wert.toLocaleLowerCase("de-DE"), label: point.wert,
      detail: `${[point.person.vorname, point.person.nachname].filter(Boolean).join(" ")} · ${point.feld === "geburtsort" ? "Geburtsort" : point.feld === "sterbeort" ? "Sterbeort" : "Wohnort"}`,
      href: `/${familienBereichId}/personen/${point.person.id}`,
    });
    if (locations.size >= 6) break;
  }

  const groups: Group[] = [
    { category: "Personen", results: people.map((person) => ({ id: person.id, label: [person.vorname, person.nachname].filter(Boolean).join(" "), detail: person.rufname ? `Rufname: ${person.rufname}` : undefined, href: `/${familienBereichId}/personen/${person.id}` })) },
    { category: "Orte", results: [...locations.values()] },
    { category: "Geschichten", results: stories.map((story) => ({ id: story.id, label: story.titel, detail: [story.person.vorname, story.person.nachname].filter(Boolean).join(" "), href: `/${familienBereichId}/geschichten/${story.id}` })) },
    { category: "Quellen", results: sources.map((source) => {
      const person = source.datenpunkt?.person;
      const href = source.geschichte ? `/${familienBereichId}/geschichten/${source.geschichte.id}` : person ? `/${familienBereichId}/personen/${person.id}` : `/${familienBereichId}/archiv`;
      return { id: source.id, label: source.titel, detail: `${source.typ.replaceAll("_", " ")} · ${source.geschichte?.titel ?? (person ? [person.vorname, person.nachname].filter(Boolean).join(" ") : "")}`, href };
    }) },
  ].filter((group) => group.results.length > 0);

  return NextResponse.json({ groups });
}
