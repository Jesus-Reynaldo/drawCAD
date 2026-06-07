"use client";

import { useState } from "react";
import type { Entity } from "@features/drawing/geometry/entities";
import type { RectArrayParams, PolarArrayParams } from "@features/drawing/commands/transform/ArrayCommand";

type ArrayType = "RECT" | "POLAR";

interface RectState {
  rows: number;
  cols: number;
  rowSpacing: number;
  colSpacing: number;
}

interface PolarState {
  count: number;
  totalAngle: number;
  rotateItems: boolean;
}

export interface ArrayDialogProps {
  sourceEntityCount: number;
  onConfirm: (entities: Entity[]) => void;
  onCancel: () => void;
  onParamsChange: (type: ArrayType, params: RectArrayParams | PolarArrayParams) => void;
}

export function ArrayDialog({ sourceEntityCount, onConfirm, onCancel, onParamsChange }: ArrayDialogProps) {
  const [type, setType] = useState<ArrayType>("RECT");
  const [rect, setRect] = useState<RectState>({ rows: 3, cols: 4, rowSpacing: 2, colSpacing: 2 });
  const [polar, setPolar] = useState<PolarState>({ count: 6, totalAngle: 360, rotateItems: true });

  function handleTypeChange(t: ArrayType) {
    setType(t);
    emitParams(t, rect, polar);
  }

  function emitParams(t: ArrayType, r: RectState, p: PolarState) {
    if (t === "RECT") {
      onParamsChange("RECT", {
        rows: r.rows,
        cols: r.cols,
        rowSpacing: r.rowSpacing,
        colSpacing: r.colSpacing,
      });
    } else {
      onParamsChange("POLAR", {
        count: p.count,
        center: { x: 0, y: 0 }, // CADEngine will inject from selection centroid
        totalAngle: p.totalAngle,
        rotateItems: p.rotateItems,
      });
    }
  }

  function updateRect(patch: Partial<RectState>) {
    const next = { ...rect, ...patch };
    setRect(next);
    emitParams(type, next, polar);
  }

  function updatePolar(patch: Partial<PolarState>) {
    const next = { ...polar, ...patch };
    setPolar(next);
    emitParams(type, rect, next);
  }

  const totalCopies = type === "RECT"
    ? rect.rows * rect.cols - 1
    : polar.count - 1;

  return (
    <div
      style={{
        position: "absolute",
        top: 60,
        right: 16,
        zIndex: 100,
        width: 240,
        background: "var(--bg-raised)",
        border: "1px solid var(--border-subtle)",
        borderRadius: 8,
        boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
        fontFamily: "var(--font-ui)",
        fontSize: 12,
        color: "var(--text-primary)",
        userSelect: "none",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "10px 14px 8px",
          borderBottom: "1px solid var(--border-faint)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "0.06em", color: "var(--text-secondary)" }}>
          ARRAY
        </span>
        <span style={{ color: "var(--text-disabled)", fontSize: 10 }}>
          {sourceEntityCount} selected
        </span>
      </div>

      <div style={{ padding: "10px 14px" }}>
        {/* Type chips */}
        <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
          {(["RECT", "POLAR"] as ArrayType[]).map((t) => (
            <button
              key={t}
              onClick={() => handleTypeChange(t)}
              style={{
                flex: 1,
                height: 26,
                borderRadius: 5,
                border: "1px solid",
                cursor: "pointer",
                fontSize: 10,
                fontFamily: "var(--font-mono)",
                letterSpacing: "0.06em",
                background: type === t ? "var(--accent-dim)" : "transparent",
                color: type === t ? "var(--accent-text)" : "var(--text-muted)",
                borderColor: type === t ? "var(--accent)" : "var(--border-faint)",
                transition: "all 0.1s",
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {type === "RECT" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              <NumInput label="Rows" value={rect.rows} min={1} max={100} onChange={(v) => updateRect({ rows: v })} />
              <NumInput label="Cols" value={rect.cols} min={1} max={100} onChange={(v) => updateRect({ cols: v })} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              <NumInput label="Row Δ" value={rect.rowSpacing} step={0.1} onChange={(v) => updateRect({ rowSpacing: v })} />
              <NumInput label="Col Δ" value={rect.colSpacing} step={0.1} onChange={(v) => updateRect({ colSpacing: v })} />
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <NumInput label="Count" value={polar.count} min={2} max={360} onChange={(v) => updatePolar({ count: v })} />
            <NumInput label="Angle (°)" value={polar.totalAngle} min={1} max={360} step={1} onChange={(v) => updatePolar({ totalAngle: v })} />
            <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", color: "var(--text-secondary)" }}>
              <input
                type="checkbox"
                checked={polar.rotateItems}
                onChange={(e) => updatePolar({ rotateItems: e.target.checked })}
                style={{ accentColor: "var(--accent)" }}
              />
              <span style={{ fontSize: 11 }}>Rotate items</span>
            </label>
          </div>
        )}

        {/* Info */}
        <div
          style={{
            marginTop: 10,
            padding: "5px 8px",
            borderRadius: 4,
            background: "var(--bg-surface)",
            color: "var(--text-disabled)",
            fontSize: 10,
            fontFamily: "var(--font-mono)",
          }}
        >
          +{totalCopies} copies
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
          <button
            onClick={onCancel}
            style={{
              flex: 1,
              height: 28,
              borderRadius: 5,
              border: "1px solid var(--border-subtle)",
              background: "transparent",
              color: "var(--text-muted)",
              cursor: "pointer",
              fontSize: 11,
            }}
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm([])}
            disabled={totalCopies === 0}
            style={{
              flex: 2,
              height: 28,
              borderRadius: 5,
              border: "none",
              background: "var(--accent)",
              color: "#fff",
              cursor: totalCopies === 0 ? "not-allowed" : "pointer",
              fontSize: 11,
              fontWeight: 600,
              opacity: totalCopies === 0 ? 0.5 : 1,
            }}
          >
            Create Array
          </button>
        </div>
      </div>
    </div>
  );
}

function NumInput({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div style={{ fontSize: 9, color: "var(--text-disabled)", fontFamily: "var(--font-mono)", marginBottom: 3, letterSpacing: "0.06em" }}>
        {label}
      </div>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (!isNaN(v)) onChange(v);
        }}
        style={{
          width: "100%",
          height: 26,
          background: "var(--bg-surface)",
          border: "1px solid var(--border-faint)",
          borderRadius: 4,
          color: "var(--text-primary)",
          fontSize: 12,
          fontFamily: "var(--font-mono)",
          padding: "0 6px",
          outline: "none",
          boxSizing: "border-box",
        }}
      />
    </div>
  );
}
