import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface LocalProject {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

interface ProjectListState {
  projects: LocalProject[];
  createProject: (name: string, description?: string) => LocalProject;
  deleteProject: (id: string) => void;
  updateProjectMeta: (
    id: string,
    changes: Partial<Pick<LocalProject, "name" | "description">>
  ) => void;
  touchProject: (id: string) => void;
}

export const useProjectListStore = create<ProjectListState>()(
  persist(
    (set) => ({
      projects: [],

      createProject: (name, description = "") => {
        const p: LocalProject = {
          id: crypto.randomUUID(),
          name,
          description,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((s) => ({ projects: [p, ...s.projects] }));
        return p;
      },

      deleteProject: (id) =>
        set((s) => ({ projects: s.projects.filter((p) => p.id !== id) })),

      updateProjectMeta: (id, changes) =>
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === id
              ? { ...p, ...changes, updatedAt: new Date().toISOString() }
              : p
          ),
        })),

      touchProject: (id) =>
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === id ? { ...p, updatedAt: new Date().toISOString() } : p
          ),
        })),
    }),
    { name: "drawcad:projects" }
  )
);
