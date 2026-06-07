"use client";

import { useLayerStore } from "@store/drawing/useLayerStore";
import type { Layer } from "@features/drawing/geometry/entities";

let _layerCounter = 1;

const PRESET_COLORS = [
  "#60A5FA", "#34D399", "#FBBF24", "#F87171",
  "#A78BFA", "#FB923C", "#E879F9", "#2DD4BF",
];

export function LayerPanel() {
  const { layers, activeLayerId, addLayer, removeLayer, updateLayer, setActiveLayer } =
    useLayerStore();

  function handleAddLayer() {
    const id = `layer-${Date.now()}`;
    const color = PRESET_COLORS[_layerCounter % PRESET_COLORS.length];
    addLayer({ id, name: `Layer ${_layerCounter++}`, color, visible: true, locked: false });
    setActiveLayer(id);
  }

  return (
    <aside className="flex flex-col shrink-0 w-[160px] bg-(--bg-surface) border-l border-(--border-faint)">
      <div className="flex items-center justify-between shrink-0 px-[10px] py-2 border-b border-(--border-faint)">
        <span className="text-[9px] tracking-[0.10em] uppercase text-(--text-disabled)" style={{ fontFamily: "var(--font-mono)" }}>
          Layers
        </span>
        <button
          onClick={handleAddLayer}
          title="New layer"
          className="flex items-center justify-center transition-all text-(--text-muted) border border-(--border-subtle) bg-transparent hover:text-(--accent-text) hover:border-(--accent) hover:bg-(--accent-dim) cursor-pointer"
          style={{ width: 18, height: 18, borderRadius: 4, fontSize: 13, lineHeight: 1, paddingBottom: 1 }}
        >
          +
        </button>
      </div>

      <ul className="flex-1 overflow-y-auto py-1 list-none p-0 m-0">
        {layers.map((layer) => (
          <LayerRow
            key={layer.id}
            layer={layer}
            isActive={layer.id === activeLayerId}
            canRemove={layers.length > 1}
            onSelect={() => setActiveLayer(layer.id)}
            onToggleVisible={() => updateLayer(layer.id, { visible: !layer.visible })}
            onToggleLock={() => updateLayer(layer.id, { locked: !layer.locked })}
            onRemove={() => removeLayer(layer.id)}
          />
        ))}
      </ul>
    </aside>
  );
}

function LayerRow({
  layer, isActive, canRemove,
  onSelect, onToggleVisible, onToggleLock, onRemove,
}: {
  layer: Layer;
  isActive: boolean;
  canRemove: boolean;
  onSelect: () => void;
  onToggleVisible: () => void;
  onToggleLock: () => void;
  onRemove: () => void;
}) {
  return (
    <li
      onClick={onSelect}
      className={`group flex items-center cursor-pointer transition-all ${!isActive ? "hover:bg-(--bg-hover)" : ""}`}
      style={{
        padding: "5px 10px",
        gap: 7,
        position: "relative",
        background: isActive ? "var(--accent-dim)" : undefined,
        borderLeft: isActive ? "2px solid var(--accent)" : "2px solid transparent",
      }}
    >
      <span
        className="shrink-0 rounded-sm transition-all"
        style={{
          width: 8,
          height: 8,
          background: layer.visible ? layer.color : "rgba(255,255,255,0.12)",
          boxShadow: layer.visible ? `0 0 6px ${layer.color}55` : "none",
        }}
      />

      <span
        className="flex-1 truncate text-[11px]"
        style={{
          fontFamily: "var(--font-ui)",
          color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
          fontWeight: isActive ? 500 : 400,
        }}
      >
        {layer.name}
      </span>

      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <LayerBtn
          title={layer.visible ? "Hide" : "Show"}
          onClick={(e) => { e.stopPropagation(); onToggleVisible(); }}
          baseColor={layer.visible ? "var(--text-secondary)" : "var(--text-disabled)"}
          hoverColor="var(--text-secondary)"
          icon={layer.visible ? "◉" : "○"}
        />
        <LayerBtn
          title={layer.locked ? "Unlock" : "Lock"}
          onClick={(e) => { e.stopPropagation(); onToggleLock(); }}
          baseColor={layer.locked ? "var(--color-warn)" : "var(--text-disabled)"}
          hoverColor="var(--color-warn)"
          icon={layer.locked ? "■" : "□"}
        />
        {canRemove && (
          <LayerBtn
            title="Delete layer"
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            baseColor="rgba(248,113,113,0.6)"
            hoverColor="var(--color-error)"
            icon="×"
          />
        )}
      </div>
    </li>
  );
}

function LayerBtn({
  title, onClick, icon, baseColor, hoverColor,
}: {
  title: string;
  onClick: (e: React.MouseEvent) => void;
  icon: string;
  baseColor: string;
  hoverColor: string;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className="flex items-center justify-center transition-colors cursor-pointer border-none bg-transparent hover:text-(--layer-btn-hover)"
      style={{
        width: 14,
        height: 14,
        fontSize: 10,
        borderRadius: 2,
        color: baseColor,
        "--layer-btn-hover": hoverColor,
      } as React.CSSProperties}
    >
      {icon}
    </button>
  );
}
