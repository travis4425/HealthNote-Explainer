import type { Item } from "@/lib/types";

// Ngưỡng tin cậy thấp: chọn lại sau khi đọc thử 10 phiếu thật.
export const LOW_CONFIDENCE = 0.8;

export type EditableField = "name" | "value" | "unit" | "refRange" | "flag";

export type Session = { items: Item[]; confirmed: boolean };

export type SessionAction =
  | { type: "editField"; id: string; field: EditableField; value: string }
  | { type: "addItem" }
  | { type: "removeItem"; id: string }
  | { type: "confirm" };

export function isLowConfidence(item: Item): boolean {
  return item.confidence < LOW_CONFIDENCE;
}

export function initSession(items: Item[]): Session {
  return { items, confirmed: false };
}

function newId(items: Item[]): string {
  const ids = new Set(items.map((i) => i.id));
  let n = items.length + 1;
  while (ids.has(`added-${n}`)) n++;
  return `added-${n}`;
}

export function sessionReducer(state: Session, action: SessionAction): Session {
  switch (action.type) {
    case "editField": {
      if (!state.items.some((i) => i.id === action.id)) return state;
      // Ô tùy chọn để trống nghĩa là không có giá trị.
      const v = action.field === "name" || action.field === "value" ? action.value : action.value === "" ? null : action.value;
      return {
        items: state.items.map((i) => (i.id === action.id ? { ...i, [action.field]: v, edited: true } : i)),
        confirmed: false,
      };
    }
    case "addItem":
      return {
        items: [
          ...state.items,
          {
            id: newId(state.items),
            pageId: state.items[0]?.pageId ?? "page-1",
            name: "",
            value: "",
            unit: null,
            refRange: null,
            flag: null,
            criticalRange: null,
            specimen: "unknown",
            confidence: 1,
            edited: true,
          },
        ],
        confirmed: false,
      };
    case "removeItem":
      if (!state.items.some((i) => i.id === action.id)) return state;
      return { items: state.items.filter((i) => i.id !== action.id), confirmed: false };
    case "confirm":
      return state.items.length === 0 || state.confirmed ? state : { ...state, confirmed: true };
  }
}
