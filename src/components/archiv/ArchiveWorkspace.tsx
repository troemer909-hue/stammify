"use client";

import { useState } from "react";
import type { ArchiveItem, ArchivePerson } from "./types";
import { ArchiveGrid } from "./ArchiveGrid";
import { ErinnerungVerknuepfenPanel } from "./ErinnerungVerknuepfenPanel";

export function ArchiveWorkspace({ items, personen, familienBereichId }: { items: ArchiveItem[]; personen: ArchivePerson[]; familienBereichId: string }) {
  const [selected, setSelected] = useState<ArchiveItem | null>(null);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      <ArchiveGrid items={items} onSelect={setSelected} />
      <ErinnerungVerknuepfenPanel familienBereichId={familienBereichId} personen={personen} item={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
