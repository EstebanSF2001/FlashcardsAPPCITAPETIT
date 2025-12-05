export type StudyModeId =
  | "written"
  | "cloze"
  | "initials"
  | "mental"
  | "reorder"
  | "choice"
  | "random"
  | "list-written"
  | "list-slots"
  | "list-mixed"
  | "challenge";

export const STUDY_MODES: { id: StudyModeId; label: string }[] = [
  { id: "written", label: "Respuesta escrita" },
  { id: "cloze", label: "Cloze (rellenar huecos)" },
  { id: "initials", label: "Iniciales + longitud" },
  { id: "mental", label: "Mental + autoevaluación rápida" },
  { id: "reorder", label: "Reordenamiento (Ordering)" },
  { id: "choice", label: "Selección múltiple (3 opciones)" },
  { id: "random", label: "Aleatorio" },
  { id: "challenge", label: "Reto" },
];

const LIST_MODE_LABELS: Record<
  "list-written" | "list-slots" | "list-mixed",
  string
> = {
  "list-written": "Listado escrito",
  "list-slots": "Listado casillas",
  "list-mixed": "Listado mezclado",
};

export function getModeLabel(id: StudyModeId): string {
  const found = STUDY_MODES.find((mode) => mode.id === id);
  if (found) {
    return found.label;
  }
  if (id in LIST_MODE_LABELS) {
    return LIST_MODE_LABELS[id as keyof typeof LIST_MODE_LABELS];
  }
  return id;
}
