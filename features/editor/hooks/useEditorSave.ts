"use client";

import { useEffect } from "react";
import { useEntityStore } from "@store/drawing/useEntityStore";
import { useLayerStore } from "@store/drawing/useLayerStore";
import { useProjectStore } from "@store/project/useProjectStore";
import { useProjectListStore } from "@store/project/useProjectListStore";
import { loadProjectData, saveProjectData } from "@features/projects/storage/projectStorage";

interface Options {
  projectId: string | null;
  projectName: string | null;
}

export function useEditorSave({ projectId, projectName }: Options) {
  const { setEntities, pushHistory } = useEntityStore();
  const { setProject, saveStatus, setSaveStatus, setSavedNow } = useProjectStore();

  useEffect(() => {
    setProject(projectId, projectName);
    if (!projectId) return;
    const data = loadProjectData(projectId);
    if (data) {
      setEntities(data.entities);
      if (data.layers.length > 0) useLayerStore.setState({ layers: data.layers });
    } else {
      setEntities(new Map());
    }
    pushHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  function handleSave() {
    const id = useProjectStore.getState().projectId;
    if (!id) return;
    const { entities } = useEntityStore.getState();
    const { layers } = useLayerStore.getState();
    setSaveStatus("saving");
    try {
      saveProjectData(id, entities, layers);
      useProjectListStore.getState().touchProject(id);
      setSavedNow();
      setTimeout(() => setSaveStatus("idle"), 2500);
    } catch {
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
    }
  }

  return { saveStatus, handleSave };
}
