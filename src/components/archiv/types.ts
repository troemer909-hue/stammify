export interface ArchivePerson {
  id: string;
  name: string;
}

interface ArchiveBase {
  id: string;
  title: string;
  createdAt: string;
  person: ArchivePerson | null;
  eventText?: string | null;
}

export interface ArchivePhoto extends ArchiveBase {
  kind: "foto";
  url: string;
  description: string | null;
  location: string | null;
  year: number | null;
}

export interface ArchiveStory extends ArchiveBase {
  kind: "audio" | "geschichte";
  content: string | null;
  audioUrl: string | null;
}

export interface ArchiveDocument extends ArchiveBase {
  kind: "dokument";
  description: string | null;
  url: string | null;
  documentType: string;
  factLabel: string;
  factValue: string;
}

export type ArchiveItem = ArchivePhoto | ArchiveStory | ArchiveDocument;

export interface ArchiveCursor {
  createdAt: string;
  id: string;
}
