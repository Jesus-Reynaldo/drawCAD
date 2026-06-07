"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@shared/components/Logo";
import { ProjectGrid } from "@features/projects/components/ProjectGrid";
import { NewProjectForm } from "@features/projects/components/NewProjectForm";
import { useProjectListStore } from "@store/project/useProjectListStore";
import { deleteProjectData } from "@features/projects/storage/projectStorage";

export default function DashboardPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { projects, createProject, deleteProject } = useProjectListStore();
  const router = useRouter();

  function handleCreate(name: string) {
    const p = createProject(name);
    router.push(`/editor?project=${p.id}&name=${encodeURIComponent(p.name)}`);
  }

  function handleDelete(id: string) {
    deleteProject(id);
    deleteProjectData(id);
  }

  if (!mounted) {
    return <div className="min-h-screen bg-(--bg-base)" />;
  }

  return (
    <div className="min-h-screen bg-(--bg-base) text-(--text-primary)" style={{ fontFamily: "var(--font-ui)" }}>

      <header className="h-14 px-8 flex items-center justify-between bg-(--bg-surface) border-b border-(--border-faint) sticky top-0 z-10">
        <Logo href="/" size="md" />
        <Link
          href="/editor"
          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[7px] border border-(--border-subtle) bg-(--bg-raised) text-(--text-secondary) text-[12px] font-medium no-underline transition-all hover:border-(--accent) hover:text-(--accent-text) hover:bg-(--accent-dim)"
        >
          Open Editor
        </Link>
      </header>

      <main className="max-w-[900px] mx-auto px-8 py-12">
        <div className="mb-8">
          <h1 className="text-[22px] font-semibold text-(--text-primary) m-0 tracking-[-0.02em]">Projects</h1>
          <p className="text-[12px] text-(--text-muted) mt-1.5 mb-0" style={{ fontFamily: "var(--font-ui)" }}>
            {projects.length === 0
              ? "Create your first drawing project below."
              : `${projects.length} project${projects.length !== 1 ? "s" : ""} saved locally.`}
          </p>
        </div>

        <NewProjectForm onCreate={handleCreate} />
        <ProjectGrid projects={projects} onDelete={handleDelete} />
      </main>
    </div>
  );
}
