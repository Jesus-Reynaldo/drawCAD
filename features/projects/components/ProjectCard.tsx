"use client";

import { useState } from "react";
import Link from "next/link";

interface Project {
  id: string;
  name: string;
  description?: string;
  updatedAt: string;
}

interface ProjectCardProps {
  project: Project;
  onDelete: () => void;
}

export function ProjectCard({ project, onDelete }: ProjectCardProps) {
  const [hovered, setHovered] = useState(false);

  const dateStr = new Date(project.updatedAt).toLocaleDateString("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <li
      className="flex flex-col overflow-hidden rounded-[10px] border transition-all relative cursor-default"
      style={{
        background: hovered ? "var(--bg-raised)" : "var(--bg-surface)",
        borderColor: hovered ? "var(--border-subtle)" : "var(--border-faint)",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Accent bar */}
      <div
        className="h-0.5 transition-all duration-200"
        style={{
          background: hovered
            ? "linear-gradient(90deg, var(--accent), var(--accent-text))"
            : "transparent",
        }}
      />

      <div className="flex flex-col gap-2.5 p-[14px_16px_12px] flex-1">
        {/* Title + delete */}
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-(--text-primary) truncate flex-1 tracking-[-0.01em]">
            {project.name}
          </h2>
          <button
            onClick={(e) => { e.preventDefault(); onDelete(); }}
            title="Delete project"
            className={`flex items-center justify-center w-5 h-5 rounded border-none bg-transparent text-(--text-disabled) cursor-pointer text-[14px] transition-all hover:text-(--color-error) hover:bg-[rgba(248,113,113,0.08)] shrink-0 ${hovered ? "opacity-100" : "opacity-0"}`}
          >
            ×
          </button>
        </div>

        {project.description && (
          <p className="text-[11px] text-(--text-muted) truncate">{project.description}</p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between mt-auto">
          <span className="text-[10px] text-(--text-disabled)" style={{ fontFamily: "var(--font-mono)" }}>
            {dateStr}
          </span>
          <Link
            href={`/editor?project=${project.id}&name=${encodeURIComponent(project.name)}`}
            className="text-[11px] font-semibold no-underline flex items-center gap-[3px] transition-colors"
            style={{ color: hovered ? "var(--accent-text)" : "var(--text-muted)" }}
          >
            Open →
          </Link>
        </div>
      </div>
    </li>
  );
}
