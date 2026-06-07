import { create } from "zustand";
import type { Layer } from "@features/drawing/geometry/entities";
import { DEFAULT_LAYER } from "@features/drawing/geometry/entities";

interface LayerState {
  layers: Layer[];
  activeLayerId: string;
  addLayer: (layer: Layer) => void;
  removeLayer: (id: string) => void;
  updateLayer: (id: string, changes: Partial<Omit<Layer, "id">>) => void;
  setActiveLayer: (id: string) => void;
}

export const useLayerStore = create<LayerState>((set) => ({
  layers: [{ ...DEFAULT_LAYER }],
  activeLayerId: "0",

  addLayer: (layer) =>
    set((state) => ({ layers: [...state.layers, layer] })),

  removeLayer: (id) =>
    set((state) => ({
      layers: state.layers.filter((l) => l.id !== id),
      activeLayerId: state.activeLayerId === id ? "0" : state.activeLayerId,
    })),

  updateLayer: (id, changes) =>
    set((state) => ({
      layers: state.layers.map((l) => (l.id === id ? { ...l, ...changes } : l)),
    })),

  setActiveLayer: (id) => set({ activeLayerId: id }),
}));
