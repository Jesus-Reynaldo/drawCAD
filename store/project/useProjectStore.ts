import { create } from "zustand";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

interface ProjectState {
  projectId: string | null;
  projectName: string | null;
  saveStatus: SaveStatus;
  lastSavedAt: Date | null;

  setProject: (id: string | null, name: string | null) => void;
  setSaveStatus: (status: SaveStatus) => void;
  setSavedNow: () => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  projectId: null,
  projectName: null,
  saveStatus: "idle",
  lastSavedAt: null,

  setProject: (projectId, projectName) => set({ projectId, projectName }),
  setSaveStatus: (saveStatus) => set({ saveStatus }),
  setSavedNow: () => set({ saveStatus: "saved", lastSavedAt: new Date() }),
}));
