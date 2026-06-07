import { create } from "zustand";
import type { Entity, Point2D } from "@features/drawing/geometry/entities";
import type { SnapResult } from "@features/drawing/geometry/snapping";

export type ToolMode =
  | "SELECT" | "LINE" | "CIRCLE" | "POLYLINE" | "ARC" | "ERASE"
  | "RECTANGLE" | "ELLIPSE"
  | "MOVE" | "COPY" | "ROTATE" | "SCALE" | "MIRROR"
  | "OFFSET" | "FILLET" | "TRIM" | "EXTEND"
  | "ARRAY" | "ALIGN";

interface ToolState {
  activeTool: ToolMode;
  pendingPoints: Point2D[];
  snapResult: SnapResult | null;
  orthoMode: boolean;
  snapGridMode: boolean;
  gridSize: number;
  /** Entity IDs collected during multi-click tools (FILLET, TRIM, OFFSET). */
  operandIds: string[];
  filletRadius: number;
  /** Ghost entities shown during ARRAY preview in the canvas. */
  arrayGhostEntities: Entity[];

  setActiveTool: (tool: ToolMode) => void;
  pushPendingPoint: (point: Point2D) => void;
  clearPendingPoints: () => void;
  setSnapResult: (snap: SnapResult | null) => void;
  toggleOrtho: () => void;
  toggleSnapGrid: () => void;
  pushOperandId: (id: string) => void;
  clearOperandIds: () => void;
  setArrayGhostEntities: (entities: Entity[]) => void;
}

export const useToolStore = create<ToolState>((set) => ({
  activeTool: "SELECT",
  pendingPoints: [],
  snapResult: null,
  orthoMode: false,
  snapGridMode: false,
  gridSize: 0.5,
  operandIds: [],
  filletRadius: 0.5,
  arrayGhostEntities: [],

  setActiveTool: (activeTool) => set({ activeTool, pendingPoints: [], operandIds: [] }),

  pushPendingPoint: (point) =>
    set((s) => ({ pendingPoints: [...s.pendingPoints, point] })),

  clearPendingPoints: () => set({ pendingPoints: [] }),

  setSnapResult: (snapResult) => set({ snapResult }),

  toggleOrtho: () => set((s) => ({ orthoMode: !s.orthoMode })),

  toggleSnapGrid: () => set((s) => ({ snapGridMode: !s.snapGridMode })),

  pushOperandId: (id) => set((s) => ({ operandIds: [...s.operandIds, id] })),

  clearOperandIds: () => set({ operandIds: [] }),

  setArrayGhostEntities: (arrayGhostEntities) => set({ arrayGhostEntities }),
}));
