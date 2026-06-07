import { create } from "zustand";
import type { Entity } from "@features/drawing/geometry/entities";

interface ClipboardState {
  entities: Entity[];
  copy: (entities: Entity[]) => void;
  clear: () => void;
}

export const useClipboardStore = create<ClipboardState>((set) => ({
  entities: [],
  copy: (entities) => set({ entities: entities.map((e) => ({ ...e })) }),
  clear: () => set({ entities: [] }),
}));
