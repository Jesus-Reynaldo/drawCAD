"use client";

import dynamic from "next/dynamic";

// ssr:false must live in a Client Component (Next.js 16 restriction).
const CADEngine = dynamic(
  () => import("@features/editor/components/CADEngine").then((m) => m.CADEngine),
  { ssr: false, loading: () => <div className="w-full h-full bg-[#1a1a2e]" /> }
);

export interface ProjectProps {
  projectId: string | null;
  projectName: string | null;
}

export function EditorClientWrapper(props: ProjectProps) {
  return (
    <main className="w-screen h-screen overflow-hidden">
      <CADEngine {...props} />
    </main>
  );
}
