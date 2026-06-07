"use client";

import { ProjectCard } from "./ProjectCard";
import { EmptyState } from "./EmptyState";

interface Project {
  id: string;
  name: string;
  description?: string;
  updatedAt: string;
}

interface ProjectGridProps {
  projects: Project[];
  onDelete: (id: string) => void;
}

export function ProjectGrid({ projects, onDelete }: ProjectGridProps) {
  if (projects.length === 0) return <EmptyState />;

  return (
    <ul className="grid gap-3 list-none p-0 m-0" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} onDelete={() => onDelete(project.id)} />
      ))}
    </ul>
  );
}
