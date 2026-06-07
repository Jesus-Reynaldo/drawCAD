"use client";

import { useEffect, useCallback } from "react";
import { useEntityStore } from "@store/drawing/useEntityStore";
import { useLayerStore } from "@store/drawing/useLayerStore";
import { useToolStore } from "@store/drawing/useToolStore";
import { useViewportStore } from "@store/drawing/useViewportStore";
import { generateDXF, downloadDXF } from "@features/io/dxf/exportDXF";
import { parseDXF } from "@features/io/dxf/parseDXF";
import { explodeSelection } from "@features/drawing/commands/modify/ExplodeCommand";
import { joinLines } from "@features/drawing/commands/modify/JoinCommand";
import {
  buildRectangularArray,
  buildPolarArray,
  type RectArrayParams,
  type PolarArrayParams,
} from "@features/drawing/commands/transform/ArrayCommand";
import type { Entity } from "@features/drawing/geometry/entities";

export function useEditorIO(projectName: string | null) {
  const { addEntities, removeEntity, pushHistory } = useEntityStore();
  const { setActiveTool, clearPendingPoints, clearOperandIds, setArrayGhostEntities } = useToolStore();

  const handleImportFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      if (!text) return;
      try {
        const result = parseDXF(text);
        if (result.entities.length === 0) return;

        const { layers: existingLayers, addLayer } = useLayerStore.getState();
        const existingNames = new Set(existingLayers.map((l) => l.name));
        for (const layer of result.layers) {
          if (!existingNames.has(layer.name)) {
            addLayer(layer);
            existingNames.add(layer.name);
          }
        }

        const { layers: allLayers } = useLayerStore.getState();
        const nameToId = new Map(allLayers.map((l) => [l.name, l.id]));
        const parsedIdToName = new Map(result.layers.map((l) => [l.id, l.name]));

        const remapped: Entity[] = result.entities.map((e) => {
          const layerName = parsedIdToName.get(e.layerId) ?? "0";
          const actualId = nameToId.get(layerName) ?? "0";
          return { ...e, id: crypto.randomUUID(), layerId: actualId } as Entity;
        });

        pushHistory();
        addEntities(remapped);
        useViewportStore.setState({ isDirty: true });
      } catch {
        // silently ignore malformed DXF files
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }, [addEntities, pushHistory]);

  const handleExportDXF = useCallback(() => {
    const { entities } = useEntityStore.getState();
    const { layers } = useLayerStore.getState();
    const layerNames: Record<string, string> = {};
    layers.forEach((l) => { layerNames[l.id] = l.name; });
    downloadDXF(generateDXF(entities, layerNames, layers), `${projectName ?? "drawing"}.dxf`);
  }, [projectName]);

  const handleExplode = useCallback(() => {
    const { entities, selectedIds } = useEntityStore.getState();
    const { activeLayerId } = useLayerStore.getState();
    if (selectedIds.size === 0) return;
    const result = explodeSelection(entities, selectedIds, activeLayerId);
    if (result.removedIds.length === 0) return;
    pushHistory();
    result.removedIds.forEach((id) => removeEntity(id));
    addEntities(result.added);
    useViewportStore.setState({ isDirty: true });
  }, [addEntities, removeEntity, pushHistory]);

  const handleJoin = useCallback(() => {
    const { entities, selectedIds } = useEntityStore.getState();
    const { activeLayerId } = useLayerStore.getState();
    if (selectedIds.size === 0) return;
    const result = joinLines(entities, selectedIds, activeLayerId);
    if (result.consumedLineIds.length === 0) return;
    pushHistory();
    result.consumedLineIds.forEach((id) => removeEntity(id));
    addEntities(result.polylines);
    useViewportStore.setState({ isDirty: true });
  }, [addEntities, removeEntity, pushHistory]);

  const handleArrayParamsChange = useCallback((
    type: "RECT" | "POLAR",
    params: RectArrayParams | PolarArrayParams,
  ) => {
    const { entities, selectedIds } = useEntityStore.getState();
    if (selectedIds.size === 0) { setArrayGhostEntities([]); return; }

    let ghosts: Entity[] = [];
    if (type === "RECT") {
      ghosts = buildRectangularArray(entities, selectedIds, params as RectArrayParams);
    } else {
      const selectedList = [...selectedIds].map((id) => entities.get(id)!).filter(Boolean);
      let sx = 0, sy = 0, count = 0;
      for (const e of selectedList) {
        if (e.type === "LINE") { sx += (e.start.x + e.end.x) / 2; sy += (e.start.y + e.end.y) / 2; count++; }
        else if (e.type === "CIRCLE" || e.type === "ARC" || e.type === "ELLIPSE") { sx += e.center.x; sy += e.center.y; count++; }
        else if (e.type === "POLYLINE" && e.vertices.length > 0) {
          e.vertices.forEach((v) => { sx += v.x; sy += v.y; count++; });
        }
      }
      const center = count > 0 ? { x: sx / count, y: sy / count } : { x: 0, y: 0 };
      ghosts = buildPolarArray(entities, selectedIds, { ...(params as PolarArrayParams), center });
    }
    setArrayGhostEntities(ghosts);
    useViewportStore.setState({ isDirty: true });
  }, [setArrayGhostEntities]);

  const handleArrayConfirm = useCallback(() => {
    const { selectedIds } = useEntityStore.getState();
    const ghosts = useToolStore.getState().arrayGhostEntities;
    if (ghosts.length === 0 || selectedIds.size === 0) {
      cancelArray();
      return;
    }
    pushHistory();
    addEntities(ghosts);
    setArrayGhostEntities([]);
    clearPendingPoints();
    clearOperandIds();
    setActiveTool("SELECT");
    useViewportStore.setState({ isDirty: true });
  }, [addEntities, pushHistory, setArrayGhostEntities, clearPendingPoints, clearOperandIds, setActiveTool]);

  const cancelArray = useCallback(() => {
    setArrayGhostEntities([]);
    clearPendingPoints();
    clearOperandIds();
    setActiveTool("SELECT");
    useViewportStore.setState({ isDirty: true });
  }, [setArrayGhostEntities, clearPendingPoints, clearOperandIds, setActiveTool]);

  useEffect(() => {
    const onExplode = () => handleExplode();
    const onJoin    = () => handleJoin();
    window.addEventListener("cad:explode", onExplode);
    window.addEventListener("cad:join",    onJoin);
    return () => {
      window.removeEventListener("cad:explode", onExplode);
      window.removeEventListener("cad:join",    onJoin);
    };
  }, [handleExplode, handleJoin]);

  return {
    handleImportFile,
    handleExportDXF,
    handleExplode,
    handleJoin,
    handleArrayParamsChange,
    handleArrayConfirm,
    cancelArray,
  };
}
