export interface TreePerson {
  id: string;
  vorname: string;
  nachname: string | null;
  lebt: boolean;
  geburtsdatum: string | null;
  sterbedatum: string | null;
  geburtsort: string | null;
  fotoUrl: string | null;
  geschichtenCount: number;
  createdAt: string;
  parentIds: string[];
  childIds: string[];
  partnerIds: string[];
}

export interface TreePosition {
  x: number;
  y: number;
  generation: number;
}

export const TREE_NODE_RADIUS = 38;
const NODE_STEP_X = 154;
const NODE_STEP_Y = 158;
const PADDING_X = 72;
const PADDING_Y = 56;

export function layoutTree(personen: TreePerson[]) {
  const byId = new Map(personen.map((person) => [person.id, person]));
  const generationCache = new Map<string, number>();

  function generationFor(id: string, path = new Set<string>()): number {
    const cached = generationCache.get(id);
    if (cached !== undefined) return cached;
    if (path.has(id)) return 0;

    const person = byId.get(id);
    if (!person) return 0;
    if (person.parentIds.length === 0) {
      generationCache.set(id, 0);
      return 0;
    }

    const nextPath = new Set(path).add(id);
    const generation = Math.max(...person.parentIds.map((parentId) => generationFor(parentId, nextPath))) + 1;
    generationCache.set(id, generation);
    return generation;
  }

  const levels = new Map<number, TreePerson[]>();
  for (const person of personen) {
    const generation = generationFor(person.id);
    const level = levels.get(generation) ?? [];
    level.push(person);
    levels.set(generation, level);
  }

  const positions = new Map<string, TreePosition>();
  let maxNodesInLevel = 0;
  for (const [generation, level] of levels) {
    level.sort((a, b) => {
      const surname = (a.nachname ?? "").localeCompare(b.nachname ?? "", "de");
      return surname || a.vorname.localeCompare(b.vorname, "de") || a.id.localeCompare(b.id);
    });
    maxNodesInLevel = Math.max(maxNodesInLevel, level.length);
    level.forEach((person, index) => {
      positions.set(person.id, {
        x: PADDING_X + index * NODE_STEP_X,
        y: PADDING_Y + generation * NODE_STEP_Y,
        generation,
      });
    });
  }

  return {
    positions,
    width: Math.max(320, PADDING_X * 2 + Math.max(0, maxNodesInLevel - 1) * NODE_STEP_X + TREE_NODE_RADIUS * 2),
    height: Math.max(220, PADDING_Y * 2 + (Math.max(-1, ...levels.keys()) + 1) * NODE_STEP_Y + TREE_NODE_RADIUS * 2),
  };
}

export function ancestorDistances(personen: TreePerson[], focusId: string) {
  const byId = new Map(personen.map((person) => [person.id, person]));
  const distances = new Map<string, number>([[focusId, 0]]);
  const queue = [focusId];

  while (queue.length > 0) {
    const id = queue.shift()!;
    const distance = distances.get(id)!;
    const person = byId.get(id);
    if (!person) continue;
    for (const parentId of person.parentIds) {
      if (distances.has(parentId)) continue;
      distances.set(parentId, distance + 1);
      queue.push(parentId);
    }
  }
  return distances;
}
