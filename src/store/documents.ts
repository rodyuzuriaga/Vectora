import { DIAGRAM_TEMPLATES } from "../engine/templates";

export interface DiagramDocument {
  id: string;
  name: string;
  code: string;
  updatedAt: number;
}

const STORAGE_KEY = "vectora.documents.v1";

export function loadInitialDocuments(): DiagramDocument[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DiagramDocument[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to default seed documents
  }

  const now = Date.now();
  return [
    {
      id: "doc-sequence",
      name: "auth-flow.mmd",
      code: DIAGRAM_TEMPLATES[0].code,
      updatedAt: now,
    },
    {
      id: "doc-class",
      name: "order-domain.mmd",
      code: DIAGRAM_TEMPLATES[1].code,
      updatedAt: now - 1000,
    },
  ];
}

export function saveDocuments(docs: DiagramDocument[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
  } catch {
    // Ignore storage quota issues
  }
}

export function createDocument(name: string, code: string): DiagramDocument {
  return {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    code,
    updatedAt: Date.now(),
  };
}
