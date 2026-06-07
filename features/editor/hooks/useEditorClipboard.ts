"use client";

import { useEffect, useCallback } from "react";
import { useEntityStore } from "@store/drawing/useEntityStore";
import { useLayerStore } from "@store/drawing/useLayerStore";
import { useClipboardStore } from "@store/drawing/useClipboardStore";
import { useViewportStore } from "@store/drawing/useViewportStore";
import type { Entity } from "@features/drawing/geometry/entities";

export function useEditorClipboard() {
  const clipboard = useClipboardStore();

  const handleCopy = useCallback(() => {
    const { entities, selectedIds } = useEntityStore.getState();
    const copied = [...selectedIds].map((id) => entities.get(id)!).filter(Boolean);
    if (copied.length > 0) clipboard.copy(copied);
  }, [clipboard]);

  const handleCut = useCallback(() => {
    const { entities, selectedIds, removeEntity, pushHistory } = useEntityStore.getState();
    const copied = [...selectedIds].map((id) => entities.get(id)!).filter(Boolean);
    if (copied.length === 0) return;
    clipboard.copy(copied);
    pushHistory();
    selectedIds.forEach((id) => removeEntity(id));
  }, [clipboard]);

  const handlePaste = useCallback(() => {
    const { addEntities, pushHistory } = useEntityStore.getState();
    const { cursorWorld } = useViewportStore.getState();
    const ents = clipboard.entities;
    if (ents.length === 0) return;

    let cx = 0, cy = 0, count = 0;
    for (const e of ents) {
      if (e.type === "LINE") { cx += e.start.x; cy += e.start.y; count++; }
      else if (e.type === "CIRCLE" || e.type === "ARC" || e.type === "ELLIPSE") {
        cx += e.center.x; cy += e.center.y; count++;
      }
    }
    const ox = count > 0 ? cursorWorld.x - cx / count : 5;
    const oy = count > 0 ? cursorWorld.y - cy / count : 5;
    const layerId = useLayerStore.getState().activeLayerId;

    const pasted = ents.map((e) => {
      const ne = { ...e, id: crypto.randomUUID(), layerId };
      if (ne.type === "LINE") return { ...ne, start: { x: ne.start.x + ox, y: ne.start.y + oy }, end: { x: ne.end.x + ox, y: ne.end.y + oy } };
      if (ne.type === "CIRCLE" || ne.type === "ARC" || ne.type === "ELLIPSE") return { ...ne, center: { x: ne.center.x + ox, y: ne.center.y + oy } };
      if (ne.type === "POLYLINE") return { ...ne, vertices: ne.vertices.map((v) => ({ x: v.x + ox, y: v.y + oy })) };
      return ne;
    });

    pushHistory();
    addEntities(pasted as Parameters<typeof addEntities>[0]);
    useViewportStore.setState({ isDirty: true });
  }, [clipboard]);

  useEffect(() => {
    const onCopy  = () => handleCopy();
    const onCut   = () => handleCut();
    const onPaste = () => handlePaste();
    window.addEventListener("cad:copy",  onCopy);
    window.addEventListener("cad:cut",   onCut);
    window.addEventListener("cad:paste", onPaste);
    return () => {
      window.removeEventListener("cad:copy",  onCopy);
      window.removeEventListener("cad:cut",   onCut);
      window.removeEventListener("cad:paste", onPaste);
    };
  }, [handleCopy, handleCut, handlePaste]);

  const hasClipboard = clipboard.entities.length > 0;

  return { handleCopy, handleCut, handlePaste, hasClipboard };
}
