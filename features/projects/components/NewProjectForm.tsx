"use client";

import { useState } from "react";

interface NewProjectFormProps {
  onCreate: (name: string) => void;
}

export function NewProjectForm({ onCreate }: NewProjectFormProps) {
  const [name, setName] = useState("");
  const [focused, setFocused] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed);
    setName("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex gap-2 mb-10 rounded-[10px] px-4 py-[14px] transition-colors"
      style={{
        background: "var(--bg-surface)",
        border: `1px solid ${focused ? "var(--accent)" : "var(--border-faint)"}`,
      }}
    >
      <input
        name="name"
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name your new project…"
        required
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="flex-1 bg-transparent border-none outline-none text-[13px] text-(--text-primary) placeholder:text-(--text-disabled)"
        style={{ fontFamily: "var(--font-ui)" }}
      />
      <button
        type="submit"
        className="flex items-center gap-1 h-[30px] px-[14px] rounded-[6px] border border-(--accent-glow) bg-(--accent-dim) text-(--accent-text) text-[12px] font-semibold cursor-pointer whitespace-nowrap hover:bg-(--accent) hover:text-white transition-all"
      >
        + New Project
      </button>
    </form>
  );
}
