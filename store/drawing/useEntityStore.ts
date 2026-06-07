import { create } from "zustand";
import type { Entity } from "@features/drawing/geometry/entities";

/** Immutable snapshot stored in the undo/redo stack. */
type Snapshot = Map<string, Entity>;

interface EntityState {
  entities: Map<string, Entity>;
  history: Snapshot[];
  historyIndex: number;
  selectedIds: Set<string>;

  addEntity: (entity: Entity) => void;
  updateEntity: (id: string, changes: Partial<Entity>) => void;
  removeEntity: (id: string) => void;
  setEntities: (entities: Map<string, Entity>) => void;

  selectEntity: (id: string, multi?: boolean) => void;
  clearSelection: () => void;

  undo: () => void;
  redo: () => void;

  /** Push the current state onto the undo stack (call after a command completes). */
  pushHistory: () => void;

  setSelectedIds: (ids: Set<string>) => void;
  addEntities: (entities: Entity[]) => void;
}

function cloneMap(m: Map<string, Entity>): Map<string, Entity> {
  return new Map(m);
}

export const useEntityStore = create<EntityState>((set, get) => ({
  entities: new Map(),
  history: [new Map()],
  historyIndex: 0,
  selectedIds: new Set(),

  addEntity: (entity) =>
    set((state) => {
      const next = cloneMap(state.entities);
      next.set(entity.id, entity);
      return { entities: next };
    }),

  updateEntity: (id, changes) =>
    set((state) => {
      const existing = state.entities.get(id);
      if (!existing) return state;
      const next = cloneMap(state.entities);
      next.set(id, { ...existing, ...changes } as Entity);
      return { entities: next };
    }),

  removeEntity: (id) =>
    set((state) => {
      const next = cloneMap(state.entities);
      next.delete(id);
      return { entities: next };
    }),

  setEntities: (entities) => set({ entities: cloneMap(entities) }),

  selectEntity: (id, multi = false) =>
    set((state) => {
      if (multi) {
        const next = new Set(state.selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return { selectedIds: next };
      }
      return { selectedIds: new Set([id]) };
    }),

  clearSelection: () => set({ selectedIds: new Set() }),

  pushHistory: () =>
    set((state) => {
      const snapshot = cloneMap(state.entities);
      const trimmed = state.history.slice(0, state.historyIndex + 1);
      return {
        history: [...trimmed, snapshot].slice(-50), // keep last 50 snapshots
        historyIndex: Math.min(trimmed.length, 49),
      };
    }),

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex <= 0) return;
    const newIndex = historyIndex - 1;
    set({ entities: cloneMap(history[newIndex]), historyIndex: newIndex });
  },

  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex >= history.length - 1) return;
    const newIndex = historyIndex + 1;
    set({ entities: cloneMap(history[newIndex]), historyIndex: newIndex });
  },

  setSelectedIds: (selectedIds) => set({ selectedIds }),

  addEntities: (newEntities) =>
    set((state) => {
      const next = cloneMap(state.entities);
      newEntities.forEach((e) => next.set(e.id, e));
      return { entities: next };
    }),
}));
