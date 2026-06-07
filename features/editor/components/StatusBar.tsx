"use client";

import { useViewportStore } from "@store/drawing/useViewportStore";
import { useToolStore } from "@store/drawing/useToolStore";
import { useEntityStore } from "@store/drawing/useEntityStore";
import { useSettingsStore } from "@store/project/useSettingsStore";

const HINTS: Record<string, (pts: number) => string> = {
  SELECT:    () => "Click to select  ·  L→R window  ·  R→L crossing  ·  Ctrl+A all",
  LINE:      (n) => n === 0 ? "Pick start point" : "Pick end point  ·  Esc cancel",
  CIRCLE:    (n) => n === 0 ? "Pick center" : "Pick radius  ·  Esc cancel",
  POLYLINE:  (n) => n === 0 ? "Pick start" : `${n} pts  ·  Enter / Right-click to close  ·  Esc cancel`,
  ARC:       (n) => n === 0 ? "Pick start" : n === 1 ? "Pick point on arc" : "Pick end  ·  Esc cancel",
  ERASE:     () => "Click entity to erase  ·  Esc exit",
  RECTANGLE: (n) => n === 0 ? "Pick first corner" : "Pick opposite corner  ·  Esc cancel",
  ELLIPSE:   (n) => n === 0 ? "Pick center" : n === 1 ? "Pick X-axis radius" : "Pick Y-axis radius  ·  Esc cancel",
  MOVE:      (n) => n === 0 ? "Pick base point" : "Pick destination  ·  Esc cancel",
  COPY:      (n) => n === 0 ? "Pick base point" : "Pick destination  ·  Esc cancel",
  ROTATE:    (n) => n === 0 ? "Pick rotation center" : "Pick angle point  ·  Esc cancel",
  SCALE:     (n) => n === 0 ? "Pick base point" : n === 1 ? "Pick reference length" : "Pick scale factor  ·  Esc cancel",
  MIRROR:    (n) => n === 0 ? "Pick axis start" : "Pick axis end  ·  Esc cancel",
  OFFSET:    (n) => n === 0 ? "Pick entity to offset" : "Pick side  ·  Esc cancel",
  FILLET:    (n) => n === 0 ? "Pick first line" : "Pick second line  ·  Esc cancel",
  TRIM:      () => "Click segment to remove  ·  Esc exit",
  EXTEND:    () => "Click line end to extend  ·  Esc exit",
  ARRAY:     () => "Configure rows/cols in panel  ·  Create Array or Esc",
  ALIGN:     (n) => n === 0 ? "Pick source point 1" : n === 1 ? "Pick target point 1" : n === 2 ? "Pick source point 2" : "Pick target point 2  ·  Shift = with scale",
};

const SNAP_COLORS: Record<string, string> = {
  ENDPOINT:     "#34D399",
  MIDPOINT:     "#FBBF24",
  CENTER:       "#F97316",
  INTERSECTION: "#E879F9",
};

const TOOL_COLORS: Record<string, string> = {
  SELECT: "#7AA5FF",
  LINE: "#34D399", POLYLINE: "#34D399", CIRCLE: "#34D399",
  ARC: "#34D399", RECTANGLE: "#34D399", ELLIPSE: "#34D399",
  MOVE: "#FBBF24", COPY: "#FBBF24", ROTATE: "#FBBF24", SCALE: "#FBBF24", MIRROR: "#FBBF24",
  ARRAY: "#FBBF24", ALIGN: "#FBBF24",
  ERASE: "#F87171", OFFSET: "#F87171", FILLET: "#F87171", TRIM: "#F87171", EXTEND: "#F87171",
};

export function StatusBar() {
  const { cursorWorld, viewport, showGrid, toggleGrid } = useViewportStore();
  const { activeTool, pendingPoints, snapResult, orthoMode, snapGridMode, toggleOrtho, toggleSnapGrid } = useToolStore();
  const { entities, selectedIds } = useEntityStore();
  const { scale } = useSettingsStore();

  const x    = cursorWorld.x.toFixed(3);
  const y    = cursorWorld.y.toFixed(3);
  const zoom = (viewport.scale * 100).toFixed(0);
  const hint = HINTS[activeTool]?.(pendingPoints.length) ?? "";
  const toolColor = TOOL_COLORS[activeTool] ?? "var(--accent-text)";

  return (
    <div
      className="flex items-center shrink-0 select-none overflow-hidden"
      style={{
        height: 26,
        background: "var(--bg-surface)",
        borderTop: "1px solid var(--border-faint)",
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        paddingLeft: 10,
        paddingRight: 10,
        gap: 0,
      }}
    >
      {/* Active tool chip */}
      <div
        className="flex items-center gap-1.5 shrink-0"
        style={{ marginRight: 10 }}
      >
        <span
          className="rounded"
          style={{
            width: 5,
            height: 5,
            background: toolColor,
            display: "inline-block",
            boxShadow: `0 0 6px ${toolColor}`,
            flexShrink: 0,
          }}
        />
        <span style={{ color: toolColor, letterSpacing: "0.06em", fontSize: 10 }}>
          {activeTool}
        </span>
      </div>

      {/* Separator */}
      <Sep />

      {/* Mode toggles */}
      <div className="flex items-center gap-0.5" style={{ marginLeft: 6, marginRight: 6 }}>
        <ModeChip label="F7" name="GRID"  active={showGrid}     onClick={toggleGrid}     />
        <ModeChip label="F8" name="ORTHO" active={orthoMode}    onClick={toggleOrtho}    />
        <ModeChip label="F9" name="SNAP"  active={snapGridMode} onClick={toggleSnapGrid} />
      </div>

      <Sep />

      {/* Snap indicator */}
      <div style={{ width: 80, marginLeft: 6, marginRight: 6 }}>
        {snapResult ? (
          <span style={{ color: SNAP_COLORS[snapResult.type] ?? "var(--color-snap)", fontSize: 10 }}>
            ⌖ {snapResult.type}
          </span>
        ) : null}
      </div>

      {/* Contextual hint */}
      <span
        className="flex-1 truncate"
        style={{ color: "var(--text-disabled)", fontSize: 10 }}
      >
        {hint}
      </span>

      {/* Entity count */}
      <div className="flex items-center gap-1 shrink-0" style={{ marginRight: 10 }}>
        <span style={{ color: "var(--text-muted)" }}>
          {entities.size}
          <span style={{ color: "var(--text-disabled)" }}> obj</span>
        </span>
        {selectedIds.size > 0 && (
          <span style={{ color: "var(--accent-text)" }}>
            · {selectedIds.size} sel
          </span>
        )}
      </div>

      <Sep />

      {/* Scale */}
      <span style={{ color: "var(--text-muted)", marginLeft: 8, marginRight: 8, letterSpacing: "0.04em" }}>
        {scale.label}
      </span>

      <Sep />

      {/* Coordinates */}
      <div className="flex items-center" style={{ gap: 10, marginLeft: 8 }}>
        <CoordPair label="X" value={x} />
        <CoordPair label="Y" value={y} />
        <CoordPair label="Z" value={`${zoom}%`} />
      </div>
    </div>
  );
}

function Sep() {
  return (
    <span
      style={{
        display: "inline-block",
        width: 1,
        height: 12,
        background: "var(--border-subtle)",
        flexShrink: 0,
      }}
    />
  );
}

function CoordPair({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex items-baseline gap-0.5">
      <span style={{ color: "var(--text-disabled)", fontSize: 9, letterSpacing: "0.06em" }}>{label}</span>
      <span style={{ color: "var(--text-secondary)" }}>{value}</span>
    </span>
  );
}

function ModeChip({
  label, name, active, onClick,
}: {
  label: string; name: string; active: boolean; onClick: () => void;
}) {
  return (
    <button
      title={`${label} — toggle ${name}`}
      onClick={onClick}
      className="transition-all"
      style={{
        height: 15,
        padding: "0 5px",
        borderRadius: 3,
        fontSize: 9,
        letterSpacing: "0.07em",
        fontFamily: "var(--font-mono)",
        border: "1px solid",
        cursor: "pointer",
        color:       active ? "var(--accent-text)"  : "var(--text-disabled)",
        borderColor: active ? "var(--accent)"        : "var(--border-faint)",
        background:  active ? "var(--accent-dim)"    : "transparent",
        transition:  "all 0.1s",
      }}
    >
      {name}
    </button>
  );
}
