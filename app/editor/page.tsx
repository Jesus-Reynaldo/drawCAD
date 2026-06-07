import { EditorClientWrapper } from "./EditorClientWrapper";

interface Props {
  searchParams: Promise<{ project?: string; name?: string }>;
}

export default async function EditorPage({ searchParams }: Props) {
  const { project: projectId, name: projectName } = await searchParams;

  return (
    <EditorClientWrapper
      projectId={projectId ?? null}
      projectName={projectName ? decodeURIComponent(projectName) : null}
    />
  );
}
