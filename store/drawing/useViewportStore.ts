import { create } from "zustand";
import type { Point2D } from "@features/drawing/geometry/entities";
import type { Viewport } from "@features/drawing/geometry/transform";
import { zoomAtPoint, panViewport } from "@features/drawing/geometry/transform";

interface ViewportState {
  viewport: Viewport;
  cursorWorld: Point2D;
  cursorScreen: Point2D;
  isDirty: boolean;
  showGrid: boolean;
  setViewport: (viewport: Viewport) => void;
  setCursor: (world: Point2D, screen: Point2D) => void;
  zoom: (factor: number, cursorScreen: Point2D) => void;
  pan: (deltaScreen: Point2D) => void;
  markClean: () => void;
  toggleGrid: () => void;
}

export const useViewportStore = create<ViewportState>((set) => ({
  viewport: { offsetX: 0, offsetY: 0, scale: 1 },
  cursorWorld: { x: 0, y: 0 },
  cursorScreen: { x: 0, y: 0 },
  isDirty: true,
  showGrid: true,

  setViewport: (viewport) => set({ viewport, isDirty: true }),

  setCursor: (world, screen) =>
    set({ cursorWorld: world, cursorScreen: screen }),

  zoom: (factor, cursorScreen) =>
    set((state) => ({
      viewport: zoomAtPoint(state.viewport, cursorScreen, factor),
      isDirty: true,
    })),

  pan: (deltaScreen) =>
    set((state) => ({
      viewport: panViewport(state.viewport, deltaScreen),
      isDirty: true,
    })),

  markClean: () => set({ isDirty: false }),

  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid, isDirty: true })),
}));
