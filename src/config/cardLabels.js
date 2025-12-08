const assetBase =
  (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL) || "/";

export const CARD_LABELS = [
  {
    id: "definition",
    label: "Definiciones",
    icon: `${assetBase}Etiquetas/defini.png`,
  },
  {
    id: "case",
    label: "Casos",
    icon: `${assetBase}Etiquetas/caso.png`,
  },
  {
    id: "article",
    label: "Artículos",
    icon: `${assetBase}Etiquetas/art.png`,
  },
  {
    id: "classification",
    label: "Clasificación",
    icon: `${assetBase}Etiquetas/clasificación.png`,
  },
  {
    id: "paradigm",
    label: "Paradigma",
    icon: `${assetBase}Etiquetas/Paradigma.png`,
  },
];

export function getLabelConfig(labelType) {
  return CARD_LABELS.find((entry) => entry.id === labelType) || null;
}
