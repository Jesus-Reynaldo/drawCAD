"use client";

import { useState, useCallback } from "react";
import { Canvas } from "./Canvas";
import { StatusBar } from "./StatusBar";
import { Toolbar } from "./Toolbar";
import { LayerPanel } from "./LayerPanel";
import { TopBar } from "./TopBar";
import { ContextMenu, type ContextMenuEntry } from "./ContextMenu";
import { ArrayDialog } from "./ArrayDialog";
import { PrintDialog } from "./PrintDialog";
import { useEditorSave } from "@features/editor/hooks/useEditorSave";
import { useEditorClipboard } from "@features/editor/hooks/useEditorClipboard";
import { useEditorIO } from "@features/editor/hooks/useEditorIO";
import { useEntityStore } from "@store/drawing/useEntityStore";
import { useToolStore } from "@store/drawing/useToolStore";
import { useViewportStore } from "@store/drawing/useViewportStore";
import type { ProjectProps } from "@/app/editor/EditorClientWrapper";
import type { RectArrayParams, PolarArrayParams } from "@features/drawing/commands/transform/ArrayCommand";
import type { Entity } from "@features/drawing/geometry/entities";

type Props = Partial<ProjectProps>;

export function CADEngine({ projectId = null, projectName = null }: Props) {
  const { saveStatus, handleSave } = useEditorSave({ projectId, projectName });
  const { handleCopy, handleCut, handlePaste, hasClipboard } = useEditorClipboard();
  const { handleImportFile, handleExportDXF, handleArrayParamsChange, handleArrayConfirm, cancelArray, handleExplode, handleJoin } = useEditorIO(projectName);

  const { undo, redo } = useEntityStore();
  const { activeTool, setActiveTool, clearPendingPoints, clearOperandIds } = useToolStore();
  const { selectedIds } = useEntityStore();
  const [printOpen,   setPrintOpen]   = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  const closeContextMenu = () => setContextMenu(null);

  const handleCanvasContextMenu = useCallback((e: React.MouseEvent) => {
    const { activeTool: tool, pendingPoints } = useToolStore.getState();
    if (tool !== "SELECT" || pendingPoints.length > 0) return;
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  }, []);

  function activateTool(tool: Parameters<typeof setActiveTool>[0]) {
    clearPendingPoints();
    clearOperandIds();
    setActiveTool(tool);
    closeContextMenu();
  }

  function handleDeleteSelected() {
    const { selectedIds: sel, removeEntity, pushHistory } = useEntityStore.getState();
    if (sel.size === 0) return;
    pushHistory();
    sel.forEach((id) => removeEntity(id));
    closeContextMenu();
  }

  function buildContextMenuItems(): ContextMenuEntry[] {
    const { selectedIds: sel } = useEntityStore.getState();
    const hasSelection = sel.size > 0;
    return [
      { label: "Cut",            shortcut: "Ctrl+X", icon: "✂", disabled: !hasSelection,  onClick: () => { handleCut();   closeContextMenu(); } },
      { label: "Copy",           shortcut: "Ctrl+C", icon: "⧉", disabled: !hasSelection,  onClick: () => { handleCopy();  closeContextMenu(); } },
      { label: "Paste",          shortcut: "Ctrl+V", icon: "⎘", disabled: !hasClipboard,  onClick: () => { handlePaste(); closeContextMenu(); } },
      "separator",
      { label: "Move",   shortcut: "M", icon: "✥", disabled: !hasSelection, onClick: () => activateTool("MOVE")   },
      { label: "Scale",  shortcut: "K", icon: "⤡", disabled: !hasSelection, onClick: () => activateTool("SCALE")  },
      { label: "Mirror", shortcut: "N", icon: "⇔", disabled: !hasSelection, onClick: () => activateTool("MIRROR") },
      { label: "Array",  shortcut: "Q", icon: "⊞", disabled: !hasSelection, onClick: () => activateTool("ARRAY")  },
      { label: "Align",  shortcut: "I", icon: "⇌", disabled: !hasSelection, onClick: () => activateTool("ALIGN")  },
      "separator",
      { label: "Explode",    shortcut: "\\", icon: "✦", disabled: !hasSelection, onClick: () => { handleExplode(); closeContextMenu(); } },
      { label: "Join Lines", shortcut: "J",  icon: "⊕", disabled: !hasSelection, onClick: () => { handleJoin();   closeContextMenu(); } },
      "separator",
      { label: "Select All",     shortcut: "Ctrl+A", onClick: () => { useEntityStore.getState().setSelectedIds(new Set(useEntityStore.getState().entities.keys())); useViewportStore.setState({ isDirty: true }); closeContextMenu(); } },
      { label: "Delete Selected", shortcut: "Del", disabled: !hasSelection, danger: true, onClick: handleDeleteSelected },
    ];
  }

  return (
    <div className="flex flex-col w-full h-full overflow-hidden bg-(--bg-base)">
      <TopBar
        projectId={projectId}
        projectName={projectName}
        saveStatus={saveStatus}
        onSave={handleSave}
        onUndo={() => { undo(); useViewportStore.setState({ isDirty: true }); }}
        onRedo={() => { redo(); useViewportStore.setState({ isDirty: true }); }}
        onImportFile={handleImportFile}
        onExportDXF={handleExportDXF}
        onExportPDF={() => setPrintOpen(true)}
      />

      <div className="flex flex-1 overflow-hidden min-h-0">
        <Toolbar />
        <div className="flex-1 relative overflow-hidden" onContextMenu={handleCanvasContextMenu}>
          <Canvas />
          {activeTool === "ARRAY" && (
            <ArrayDialog
              sourceEntityCount={selectedIds.size}
              onConfirm={(_entities: Entity[]) => handleArrayConfirm()}
              onCancel={cancelArray}
              onParamsChange={(type: "RECT" | "POLAR", params: RectArrayParams | PolarArrayParams) => handleArrayParamsChange(type, params)}
            />
          )}
        </div>
        <LayerPanel />
      </div>

      <StatusBar />

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={buildContextMenuItems()}
          onClose={closeContextMenu}
        />
      )}

      {printOpen && (
        <PrintDialog
          projectName={projectName ?? "Drawing"}
          onClose={() => setPrintOpen(false)}
        />
      )}
    </div>
  );
}
