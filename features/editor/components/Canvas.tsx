"use client";

import { useEffect, useRef, useCallback } from "react";
import { useViewportStore } from "@store/drawing/useViewportStore";
import { useEntityStore } from "@store/drawing/useEntityStore";
import { useLayerStore } from "@store/drawing/useLayerStore";
import { useToolStore, type ToolMode } from "@store/drawing/useToolStore";
import { screenToWorld, worldToScreen } from "@features/drawing/geometry/transform";
import { findSnapPoint, type SnapResult } from "@features/drawing/geometry/snapping";
import { hitTestAll, hitTestBox, type SelectionBox } from "@features/drawing/geometry/hit-test";
import { buildLine } from "@features/drawing/commands/draw/DrawLineCommand";
import { buildCircle } from "@features/drawing/commands/draw/DrawCircleCommand";
import { buildPolyline } from "@features/drawing/commands/draw/DrawPolylineCommand";
import { buildArcFrom3Points } from "@features/drawing/commands/draw/DrawArcCommand";
import { buildRectangle } from "@features/drawing/commands/draw/DrawRectangleCommand";
import { buildEllipse } from "@features/drawing/commands/draw/DrawEllipseCommand";
import {
  applyMove, applyCopy, applyRotate, applyScale, applyMirror,
  translateEntity, rotateEntity, scaleEntity, mirrorEntity,
} from "@features/drawing/commands/transform/TransformCommands";
import { applyAlign } from "@features/drawing/commands/transform/AlignCommand";
import { buildOffset } from "@features/drawing/commands/modify/OffsetCommand";
import { buildFillet } from "@features/drawing/commands/modify/FilletCommand";
import { buildTrimLine } from "@features/drawing/commands/modify/TrimCommand";
import { buildExtend } from "@features/drawing/commands/modify/ExtendCommand";
import {
  distance, circumscribedCircle, pointToLineDistance,
} from "@features/drawing/geometry/math-utils";
import type {
  Entity, Line2D, Circle2D, Polyline2D, Arc2D, Ellipse2D, Point2D,
} from "@features/drawing/geometry/entities";
import type { Viewport } from "@features/drawing/geometry/transform";

const ZOOM_FACTOR = 1.15;
const GRID_MIN_SPACING_PX = 20;

const SNAP_COLOR: Record<string, string> = {
  ENDPOINT:     "#00ff88",
  MIDPOINT:     "#ffcc00",
  CENTER:       "#ff9900",
  INTERSECTION: "#ff44ff",
};

// ---------------------------------------------------------------------------
// Ortho / grid-snap helpers
// ---------------------------------------------------------------------------

function applyOrtho(base: Point2D, raw: Point2D): Point2D {
  const dx = Math.abs(raw.x - base.x);
  const dy = Math.abs(raw.y - base.y);
  return dx >= dy ? { x: raw.x, y: base.y } : { x: base.x, y: raw.y };
}

function applyGridSnap(pt: Point2D, size: number): Point2D {
  return {
    x: Math.round(pt.x / size) * size,
    y: Math.round(pt.y / size) * size,
  };
}

// ---------------------------------------------------------------------------
// Pure canvas draw helpers
// ---------------------------------------------------------------------------

function drawGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  vp: Viewport
) {
  let spacing = 1;
  while (worldToScreen({ x: spacing, y: 0 }, vp).x - vp.offsetX < GRID_MIN_SPACING_PX) spacing *= 10;
  while (worldToScreen({ x: spacing / 10, y: 0 }, vp).x - vp.offsetX > GRID_MIN_SPACING_PX * 10) spacing /= 10;

  const sw = screenToWorld({ x: 0, y: 0 }, vp);
  const ew = screenToWorld({ x: width, y: height }, vp);
  const sx = Math.floor(sw.x / spacing) * spacing;
  const sy = Math.floor(sw.y / spacing) * spacing;

  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.04)";
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let wx = sx; wx <= ew.x; wx += spacing) {
    const px = worldToScreen({ x: wx, y: 0 }, vp).x;
    ctx.moveTo(px, 0);
    ctx.lineTo(px, height);
  }
  for (let wy = sy; wy <= ew.y; wy += spacing) {
    const py = worldToScreen({ x: 0, y: wy }, vp).y;
    ctx.moveTo(0, py);
    ctx.lineTo(width, py);
  }
  ctx.stroke();

  const origin = worldToScreen({ x: 0, y: 0 }, vp);
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(origin.x, 0); ctx.lineTo(origin.x, height);
  ctx.moveTo(0, origin.y); ctx.lineTo(width, origin.y);
  ctx.stroke();
  ctx.restore();
}

function drawEntity(
  ctx: CanvasRenderingContext2D,
  entity: Entity,
  vp: Viewport,
  isSelected: boolean,
  alpha = 1
) {
  ctx.save();
  ctx.strokeStyle = isSelected ? "#00d4ff" : entity.style.color;
  ctx.lineWidth   = entity.style.lineWidth;
  if (entity.style.lineDash) ctx.setLineDash(entity.style.lineDash);
  ctx.globalAlpha = (entity.style.opacity ?? 1) * alpha;

  switch (entity.type) {
    case "LINE": {
      const { start, end } = entity as Line2D;
      const s = worldToScreen(start, vp);
      const e = worldToScreen(end, vp);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
      break;
    }
    case "CIRCLE": {
      const { center, radius } = entity as Circle2D;
      const c = worldToScreen(center, vp);
      ctx.beginPath();
      ctx.arc(c.x, c.y, radius * vp.scale, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case "POLYLINE": {
      const { vertices, closed } = entity as Polyline2D;
      if (vertices.length < 2) break;
      ctx.beginPath();
      const first = worldToScreen(vertices[0], vp);
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < vertices.length; i++) {
        const p = worldToScreen(vertices[i], vp);
        ctx.lineTo(p.x, p.y);
      }
      if (closed) ctx.closePath();
      ctx.stroke();
      break;
    }
    case "ARC": {
      const { center, radius, startAngle, endAngle } = entity as Arc2D;
      const c = worldToScreen(center, vp);
      ctx.beginPath();
      ctx.arc(c.x, c.y, radius * vp.scale, -endAngle, -startAngle, false);
      ctx.stroke();
      break;
    }
    case "ELLIPSE": {
      const { center, rx, ry } = entity as Ellipse2D;
      const c = worldToScreen(center, vp);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, rx * vp.scale, ry * vp.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function drawGhostStyle(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = "rgba(0,212,255,0.55)";
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 4]);
}

function drawSnapIndicator(
  ctx: CanvasRenderingContext2D,
  snap: SnapResult,
  vp: Viewport
) {
  const s = worldToScreen(snap.point, vp);
  const color = SNAP_COLOR[snap.type] ?? "#ffffff";
  const sz = 6;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.shadowColor = color;
  ctx.shadowBlur = 4;

  switch (snap.type) {
    case "ENDPOINT":
      ctx.strokeRect(s.x - sz, s.y - sz, sz * 2, sz * 2);
      break;
    case "MIDPOINT":
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - sz);
      ctx.lineTo(s.x + sz, s.y + sz);
      ctx.lineTo(s.x - sz, s.y + sz);
      ctx.closePath();
      ctx.stroke();
      break;
    case "CENTER":
      ctx.beginPath();
      ctx.arc(s.x, s.y, sz, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s.x - sz * 1.6, s.y); ctx.lineTo(s.x + sz * 1.6, s.y);
      ctx.moveTo(s.x, s.y - sz * 1.6); ctx.lineTo(s.x, s.y + sz * 1.6);
      ctx.stroke();
      break;
    case "INTERSECTION":
      ctx.beginPath();
      ctx.moveTo(s.x - sz, s.y - sz); ctx.lineTo(s.x + sz, s.y + sz);
      ctx.moveTo(s.x + sz, s.y - sz); ctx.lineTo(s.x - sz, s.y + sz);
      ctx.stroke();
      break;
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = "9px monospace";
  ctx.fillText(snap.type, s.x + 10, s.y - 4);
  ctx.restore();
}

function drawGhostSegment(
  ctx: CanvasRenderingContext2D,
  from: Point2D,
  to: Point2D,
  vp: Viewport
) {
  const s = worldToScreen(from, vp);
  const e = worldToScreen(to, vp);
  ctx.save();
  drawGhostStyle(ctx);
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.lineTo(e.x, e.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#00d4ff";
  ctx.beginPath();
  ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGhostArc(
  ctx: CanvasRenderingContext2D,
  p1: Point2D,
  pMid: Point2D,
  cursor: Point2D,
  vp: Viewport
) {
  const circle = circumscribedCircle(p1, pMid, cursor);
  if (!circle) {
    drawGhostSegment(ctx, p1, pMid, vp);
    drawGhostSegment(ctx, pMid, cursor, vp);
    return;
  }
  const { center, radius } = circle;
  const c = worldToScreen(center, vp);
  const r = radius * vp.scale;
  const TWO_PI = 2 * Math.PI;
  const norm = (a: number) => ((a % TWO_PI) + TWO_PI) % TWO_PI;
  const startA = norm(Math.atan2(p1.y - center.y, p1.x - center.x));
  const endA   = norm(Math.atan2(cursor.y - center.y, cursor.x - center.x));
  const midA   = norm(Math.atan2(pMid.y - center.y, pMid.x - center.x));
  const onCCW = startA <= endA
    ? midA >= startA && midA <= endA
    : midA >= startA || midA <= endA;
  const [cStart, cEnd] = onCCW ? [-endA, -startA] : [-startA, -endA];
  ctx.save();
  drawGhostStyle(ctx);
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, cStart, cEnd, false);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#00d4ff";
  const s = worldToScreen(p1, vp);
  const m = worldToScreen(pMid, vp);
  ctx.beginPath(); ctx.arc(s.x, s.y, 3, 0, TWO_PI); ctx.fill();
  ctx.beginPath(); ctx.arc(m.x, m.y, 3, 0, TWO_PI); ctx.fill();
  ctx.restore();
}

function drawGhostCircle(
  ctx: CanvasRenderingContext2D,
  center: Point2D,
  rimPoint: Point2D,
  vp: Viewport
) {
  const c = worldToScreen(center, vp);
  const r = distance(center, rimPoint) * vp.scale;
  ctx.save();
  drawGhostStyle(ctx);
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#00d4ff";
  ctx.beginPath();
  ctx.arc(c.x, c.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGhostRect(
  ctx: CanvasRenderingContext2D,
  c1: Point2D,
  c2: Point2D,
  vp: Viewport
) {
  const a = worldToScreen(c1, vp);
  const b = worldToScreen(c2, vp);
  ctx.save();
  drawGhostStyle(ctx);
  ctx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  ctx.setLineDash([]);
  ctx.fillStyle = "#00d4ff";
  ctx.beginPath();
  ctx.arc(a.x, a.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGhostEllipse(
  ctx: CanvasRenderingContext2D,
  center: Point2D,
  rx: number,
  ry: number,
  vp: Viewport
) {
  const c = worldToScreen(center, vp);
  ctx.save();
  drawGhostStyle(ctx);
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, Math.max(rx * vp.scale, 1), Math.max(ry * vp.scale, 1), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#00d4ff";
  ctx.beginPath();
  ctx.arc(c.x, c.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSelectionBox(
  ctx: CanvasRenderingContext2D,
  a: { x: number; y: number },
  b: { x: number; y: number },
  mode: "window" | "crossing"
) {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  const w = Math.abs(b.x - a.x);
  const h = Math.abs(b.y - a.y);
  ctx.save();
  if (mode === "window") {
    ctx.fillStyle = "rgba(0, 120, 255, 0.08)";
    ctx.strokeStyle = "rgba(0, 120, 255, 0.8)";
    ctx.setLineDash([]);
  } else {
    ctx.fillStyle = "rgba(0, 200, 80, 0.08)";
    ctx.strokeStyle = "rgba(0, 200, 80, 0.8)";
    ctx.setLineDash([4, 3]);
  }
  ctx.lineWidth = 1;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  ctx.setLineDash([]);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function Canvas() {
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const rafRef     = useRef<number>(0);
  const isPanning  = useRef(false);
  const lastPanPos = useRef<Point2D>({ x: 0, y: 0 });
  const shiftHeld  = useRef(false);

  // Drag-select state
  const leftDownScreen = useRef<{ x: number; y: number } | null>(null);
  const leftDownWorld  = useRef<Point2D | null>(null);
  const didDragSelect  = useRef(false);
  const dragCurScreen  = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const { setCursor, zoom, pan, markClean } = useViewportStore();
  const {
    entities, selectedIds,
    addEntity, addEntities, setEntities, removeEntity,
    pushHistory, clearSelection, selectEntity, setSelectedIds,
  } = useEntityStore();
  const { layers } = useLayerStore();
  const {
    activeTool, pendingPoints, snapResult, operandIds, filletRadius,
    setActiveTool, pushPendingPoint, clearPendingPoints, setSnapResult,
    orthoMode, snapGridMode, gridSize,
    toggleOrtho, toggleSnapGrid, pushOperandId, clearOperandIds,
  } = useToolStore();

  // ---------------------------------------------------------------------------
  // Effective cursor with ORTHO + SNAP-GRID applied
  // ---------------------------------------------------------------------------

  function effectivePt(raw: Point2D, pts: Point2D[]): Point2D {
    let p = raw;
    const shouldOrtho = shiftHeld.current ? !orthoMode : orthoMode;
    if (shouldOrtho && pts.length > 0) {
      p = applyOrtho(pts[pts.length - 1], p);
    }
    if (snapGridMode) {
      p = applyGridSnap(p, gridSize);
    }
    return p;
  }

  // ---------------------------------------------------------------------------
  // Render loop
  // ---------------------------------------------------------------------------

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#0C0C12";
    ctx.fillRect(0, 0, width, height);

    const vpState = useViewportStore.getState();
    const vp = vpState.viewport;

    if (vpState.showGrid) drawGrid(ctx, width, height, vp);

    const { layers: lrs } = useLayerStore.getState();
    const hiddenIds = new Set(lrs.filter((l) => !l.visible).map((l) => l.id));
    const { entities: ents, selectedIds: sel } = useEntityStore.getState();

    ents.forEach((entity) => {
      if (hiddenIds.has(entity.layerId)) return;
      drawEntity(ctx, entity, vp, sel.has(entity.id));
    });

    const {
      activeTool: tool,
      pendingPoints: pts,
      snapResult: snap,
      orthoMode: ortho,
      snapGridMode: snapGrid,
      gridSize: gSize,
      operandIds: opIds,
      filletRadius: fRadius,
    } = useToolStore.getState();
    const { cursorWorld } = useViewportStore.getState();

    // Apply ortho/snap to cursor for ghost previews
    let rawCursor = snap?.point ?? cursorWorld;
    const shouldOrthoRender = shiftHeld.current ? !ortho : ortho;
    if (shouldOrthoRender && pts.length > 0) rawCursor = applyOrtho(pts[pts.length - 1], rawCursor);
    if (snapGrid && !snap) rawCursor = applyGridSnap(rawCursor, gSize);
    const targetPt = rawCursor;

    // Ghost previews
    if (pts.length > 0) {
      switch (tool) {
        case "LINE":
          drawGhostSegment(ctx, pts[0], targetPt, vp);
          break;

        case "CIRCLE":
          drawGhostCircle(ctx, pts[0], targetPt, vp);
          break;

        case "POLYLINE":
          for (let i = 0; i + 1 < pts.length; i++) {
            const s = worldToScreen(pts[i], vp);
            const e = worldToScreen(pts[i + 1], vp);
            ctx.save();
            ctx.strokeStyle = "rgba(0,212,255,0.8)";
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(e.x, e.y);
            ctx.stroke();
            ctx.restore();
          }
          drawGhostSegment(ctx, pts[pts.length - 1], targetPt, vp);
          break;

        case "ARC":
          if (pts.length === 1) drawGhostSegment(ctx, pts[0], targetPt, vp);
          else if (pts.length === 2) drawGhostArc(ctx, pts[0], pts[1], targetPt, vp);
          break;

        case "RECTANGLE":
          drawGhostRect(ctx, pts[0], targetPt, vp);
          break;

        case "ELLIPSE":
          if (pts.length === 1) {
            drawGhostSegment(ctx, pts[0], targetPt, vp);
          } else if (pts.length === 2) {
            const rx = Math.abs(pts[1].x - pts[0].x) || Math.abs(pts[1].y - pts[0].y);
            const ry = Math.abs(targetPt.y - pts[0].y) || Math.abs(targetPt.x - pts[0].x);
            drawGhostEllipse(ctx, pts[0], rx, ry, vp);
          }
          break;

        case "MOVE":
        case "COPY": {
          const delta = { x: targetPt.x - pts[0].x, y: targetPt.y - pts[0].y };
          sel.forEach((id) => {
            const e = ents.get(id);
            if (!e) return;
            const ghost = { ...e };
            const translated = { ...translateEntity(ghost as Entity, delta), id: ghost.id };
            drawEntity(ctx, translated as Entity, vp, false, 0.45);
          });
          // Base point marker
          const bp = worldToScreen(pts[0], vp);
          ctx.save();
          ctx.strokeStyle = "rgba(0,212,255,0.6)";
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(bp.x, worldToScreen(targetPt, vp).y);
          ctx.lineTo(worldToScreen(targetPt, vp).x, worldToScreen(targetPt, vp).y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
          break;
        }

        case "ROTATE": {
          const center = pts[0];
          const angle = Math.atan2(targetPt.y - center.y, targetPt.x - center.x);
          sel.forEach((id) => {
            const e = ents.get(id);
            if (!e) return;
            drawEntity(ctx, rotateEntity(e as Entity, center, angle) as Entity, vp, false, 0.45);
          });
          // Show angle arm
          const cs = worldToScreen(center, vp);
          const ts = worldToScreen(targetPt, vp);
          ctx.save();
          ctx.strokeStyle = "rgba(0,212,255,0.4)";
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.moveTo(cs.x, cs.y); ctx.lineTo(ts.x, ts.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
          break;
        }

        case "SCALE": {
          if (pts.length === 2) {
            const refDist = distance(pts[1], pts[0]);
            const curDist = distance(targetPt, pts[0]);
            const factor = refDist > 1e-6 ? curDist / refDist : 1;
            sel.forEach((id) => {
              const e = ents.get(id);
              if (!e) return;
              drawEntity(ctx, scaleEntity(e as Entity, pts[0], factor) as Entity, vp, false, 0.45);
            });
          } else if (pts.length === 1) {
            drawGhostSegment(ctx, pts[0], targetPt, vp);
          }
          break;
        }

        case "MIRROR":
          if (pts.length === 1) {
            // Axis preview
            const axisA = pts[0];
            const axisB = targetPt;
            drawGhostSegment(ctx, axisA, axisB, vp);
            sel.forEach((id) => {
              const e = ents.get(id);
              if (!e) return;
              drawEntity(ctx, mirrorEntity(e as Entity, axisA, axisB) as Entity, vp, false, 0.35);
            });
          }
          break;

        case "ALIGN":
          // pts[0]=s1, pts[1]=t1, pts[2]=s2 → preview with cursor as t2
          if (pts.length === 3) {
            const aligned = applyAlign(ents, sel, pts[0], pts[2], pts[1], targetPt, shiftHeld.current);
            aligned.forEach((e) => drawEntity(ctx, e as Entity, vp, false, 0.45));
            // draw vectors
            const s = worldToScreen(pts[1], vp);
            const t = worldToScreen(targetPt, vp);
            ctx.save();
            ctx.strokeStyle = "rgba(0,212,255,0.4)";
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(t.x, t.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          } else if (pts.length === 1 || pts.length === 2) {
            // Draw a reference line showing first picked point
            drawGhostSegment(ctx, pts[pts.length - 1], targetPt, vp);
          }
          break;

        case "ARRAY": {
          // Ghost entities are rendered from store (updated by CADEngine)
          const { arrayGhostEntities } = useToolStore.getState();
          arrayGhostEntities.forEach((e) => drawEntity(ctx, e as Entity, vp, false, 0.35));
          break;
        }
      }
    }

    // Highlight operand entities (for FILLET/OFFSET multi-click)
    if (opIds.length > 0 && (tool === "FILLET" || tool === "OFFSET" || tool === "TRIM" || tool === "EXTEND")) {
      opIds.forEach((id) => {
        const e = ents.get(id);
        if (e) {
          ctx.save();
          ctx.strokeStyle = "rgba(255, 200, 0, 0.9)";
          ctx.lineWidth = 2;
          ctx.setLineDash([]);
          drawEntity(ctx, e, vp, false, 1);
          ctx.restore();
        }
      });
    }

    // Drag-selection box overlay
    if (leftDownScreen.current && didDragSelect.current) {
      const a = leftDownScreen.current;
      const b = dragCurScreen.current;
      const dx = b.x - a.x;
      const mode: "window" | "crossing" = dx >= 0 ? "window" : "crossing";
      drawSelectionBox(ctx, a, b, mode);
    }

    if (snap) drawSnapIndicator(ctx, snap, vp);

    markClean();
  }, [markClean]);

  // Resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      useViewportStore.setState({ isDirty: true });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  // RAF loop
  useEffect(() => {
    let running = true;
    function loop() {
      if (!running) return;
      if (useViewportStore.getState().isDirty) render();
      rafRef.current = requestAnimationFrame(loop);
    }
    rafRef.current = requestAnimationFrame(loop);
    return () => { running = false; cancelAnimationFrame(rafRef.current); };
  }, [render]);

  // Mark dirty when stores change
  useEffect(() => {
    useViewportStore.setState({ isDirty: true });
  }, [entities, selectedIds, layers, activeTool, pendingPoints, snapResult, operandIds]);

  // ---------------------------------------------------------------------------
  // Mouse handlers
  // ---------------------------------------------------------------------------

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const rect = canvasRef.current!.getBoundingClientRect();
      const factor = e.deltaY < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR;
      zoom(factor, { x: e.clientX - rect.left, y: e.clientY - rect.top });
    },
    [zoom]
  );

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 1) {
      e.preventDefault();
      isPanning.current = true;
      lastPanPos.current = { x: e.clientX, y: e.clientY };
    }
    if (e.button === 0) {
      const { activeTool: tool } = useToolStore.getState();
      if (tool === "SELECT") {
        const rect = canvasRef.current!.getBoundingClientRect();
        const screen = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        leftDownScreen.current = screen;
        dragCurScreen.current = screen;
        const vp = useViewportStore.getState().viewport;
        leftDownWorld.current = screenToWorld(screen, vp);
        didDragSelect.current = false;
      }
    }
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      const screen = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      const vp = useViewportStore.getState().viewport;
      const world = screenToWorld(screen, vp);
      setCursor(world, screen);

      if (isPanning.current) {
        pan({ x: e.clientX - lastPanPos.current.x, y: e.clientY - lastPanPos.current.y });
        lastPanPos.current = { x: e.clientX, y: e.clientY };
      }

      // Update drag selection
      if (leftDownScreen.current) {
        const dx = screen.x - leftDownScreen.current.x;
        const dy = screen.y - leftDownScreen.current.y;
        if (Math.sqrt(dx * dx + dy * dy) > 4) {
          didDragSelect.current = true;
          dragCurScreen.current = screen;
        }
      }

      const { activeTool: tool, pendingPoints: pts } = useToolStore.getState();
      if (tool !== "SELECT") {
        const snap = findSnapPoint(world, useEntityStore.getState().entities, vp);
        setSnapResult(snap);
      } else {
        setSnapResult(null);
      }

      if (
        useToolStore.getState().pendingPoints.length > 0 ||
        useToolStore.getState().snapResult !== null ||
        didDragSelect.current
      ) {
        useViewportStore.setState({ isDirty: true });
      }
    },
    [setCursor, pan, setSnapResult]
  );

  const handleMouseUp = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 1) isPanning.current = false;

    if (e.button === 0 && leftDownScreen.current && didDragSelect.current) {
      const vp = useViewportStore.getState().viewport;
      const rect = canvasRef.current!.getBoundingClientRect();
      const curScreen = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      const curWorld = screenToWorld(curScreen, vp);
      const startWorld = leftDownWorld.current!;
      const dx = curWorld.x - startWorld.x;
      const mode: "window" | "crossing" = dx >= 0 ? "window" : "crossing";
      const box: SelectionBox = {
        x1: startWorld.x, y1: startWorld.y,
        x2: curWorld.x,   y2: curWorld.y,
      };
      const ids = hitTestBox(useEntityStore.getState().entities, box, mode);
      setSelectedIds(new Set(ids));
      useViewportStore.setState({ isDirty: true });
    }

    if (e.button === 0) {
      leftDownScreen.current = null;
      leftDownWorld.current = null;
    }
  }, [setSelectedIds]);

  const handleMouseLeave = useCallback(() => {
    isPanning.current = false;
    leftDownScreen.current = null;
    leftDownWorld.current = null;
    didDragSelect.current = false;
    setSnapResult(null);
    useViewportStore.setState({ isDirty: true });
  }, [setSnapResult]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (e.button !== 0) return;

      // Skip click if it was a drag selection
      if (didDragSelect.current) {
        didDragSelect.current = false;
        return;
      }

      const { activeTool: tool, pendingPoints: pts, snapResult: snap, operandIds: opIds, filletRadius: fRadius } = useToolStore.getState();
      const { cursorWorld } = useViewportStore.getState();
      const vp = useViewportStore.getState().viewport;
      const layerId = useLayerStore.getState().activeLayerId;
      const { entities: ents, selectedIds: sel } = useEntityStore.getState();

      // Compute effective point with ortho/snap
      const rawPt = snap?.point ?? cursorWorld;
      const { orthoMode: ort, snapGridMode: sgm, gridSize: gs } = useToolStore.getState();
      let pt = rawPt;
      const shouldOrthoClick = shiftHeld.current ? !ort : ort;
      if (shouldOrthoClick && pts.length > 0) pt = applyOrtho(pts[pts.length - 1], pt);
      if (sgm && !snap) pt = applyGridSnap(pt, gs);

      switch (tool) {
        // --- Selection ---
        case "SELECT": {
          const hits = hitTestAll(ents, cursorWorld, vp);
          if (hits.length > 0) {
            selectEntity(hits[hits.length - 1], e.shiftKey);
          } else {
            clearSelection();
          }
          break;
        }

        // --- Drawing tools ---
        case "LINE": {
          if (pts.length === 0) {
            pushPendingPoint(pt);
          } else {
            pushHistory();
            addEntity(buildLine(pts[0], pt, layerId));
            clearPendingPoints();
          }
          break;
        }

        case "CIRCLE": {
          if (pts.length === 0) {
            pushPendingPoint(pt);
          } else {
            pushHistory();
            addEntity(buildCircle(pts[0], pt, layerId));
            clearPendingPoints();
          }
          break;
        }

        case "POLYLINE":
          pushPendingPoint(pt);
          break;

        case "ARC": {
          if (pts.length < 2) {
            pushPendingPoint(pt);
          } else {
            const arc = buildArcFrom3Points(pts[0], pts[1], pt, layerId);
            if (arc) { pushHistory(); addEntity(arc); }
            clearPendingPoints();
          }
          break;
        }

        case "RECTANGLE": {
          if (pts.length === 0) {
            pushPendingPoint(pt);
          } else {
            const rect = buildRectangle(pts[0], pt, layerId);
            if (rect) { pushHistory(); addEntity(rect); }
            clearPendingPoints();
          }
          break;
        }

        case "ELLIPSE": {
          if (pts.length === 0) {
            pushPendingPoint(pt);
          } else if (pts.length === 1) {
            pushPendingPoint(pt);
          } else {
            const el = buildEllipse(pts[0], pts[1], pt, layerId);
            pushHistory();
            addEntity(el);
            clearPendingPoints();
          }
          break;
        }

        case "ERASE": {
          const hits = hitTestAll(ents, cursorWorld, vp);
          if (hits.length > 0) { pushHistory(); removeEntity(hits[hits.length - 1]); }
          break;
        }

        // --- Modify tools (operate on selectedIds) ---
        case "MOVE": {
          if (pts.length === 0) {
            if (sel.size === 0) break;
            pushPendingPoint(pt);
          } else {
            const delta = { x: pt.x - pts[0].x, y: pt.y - pts[0].y };
            pushHistory();
            setEntities(applyMove(ents, sel, delta));
            clearPendingPoints();
            setActiveTool("SELECT");
          }
          break;
        }

        case "COPY": {
          if (pts.length === 0) {
            if (sel.size === 0) break;
            pushPendingPoint(pt);
          } else {
            const delta = { x: pt.x - pts[0].x, y: pt.y - pts[0].y };
            pushHistory();
            addEntities(applyCopy(ents, sel, delta));
            clearPendingPoints();
            setActiveTool("SELECT");
          }
          break;
        }

        case "ROTATE": {
          if (pts.length === 0) {
            if (sel.size === 0) break;
            pushPendingPoint(pt);
          } else {
            const center = pts[0];
            const angle = Math.atan2(pt.y - center.y, pt.x - center.x);
            pushHistory();
            setEntities(applyRotate(ents, sel, center, angle));
            clearPendingPoints();
            setActiveTool("SELECT");
          }
          break;
        }

        case "SCALE": {
          if (pts.length === 0) {
            if (sel.size === 0) break;
            pushPendingPoint(pt);
          } else if (pts.length === 1) {
            pushPendingPoint(pt); // reference point
          } else {
            const refDist = distance(pts[1], pts[0]);
            const curDist = distance(pt, pts[0]);
            const factor = refDist > 1e-6 ? curDist / refDist : 1;
            if (factor > 1e-6) {
              pushHistory();
              setEntities(applyScale(ents, sel, pts[0], factor));
            }
            clearPendingPoints();
            setActiveTool("SELECT");
          }
          break;
        }

        case "MIRROR": {
          if (pts.length === 0) {
            if (sel.size === 0) break;
            pushPendingPoint(pt);
          } else {
            pushHistory();
            setEntities(applyMirror(ents, sel, pts[0], pt));
            clearPendingPoints();
            setActiveTool("SELECT");
          }
          break;
        }

        // --- Edit tools ---
        case "OFFSET": {
          if (opIds.length === 0) {
            const hits = hitTestAll(ents, cursorWorld, vp);
            if (hits.length > 0) pushOperandId(hits[hits.length - 1]);
          } else {
            const target = ents.get(opIds[0]);
            if (target) {
              let dist = 1;
              if (target.type === "LINE") {
                dist = pointToLineDistance(pt, (target as Line2D).start, (target as Line2D).end);
              } else if (target.type === "CIRCLE") {
                dist = Math.abs(distance(pt, (target as Circle2D).center) - (target as Circle2D).radius);
              }
              if (dist > 1e-6) {
                const offsetted = buildOffset(target, dist, pt, layerId);
                if (offsetted) { pushHistory(); addEntity(offsetted); }
              }
            }
            clearOperandIds();
          }
          break;
        }

        case "FILLET": {
          const hits = hitTestAll(ents, cursorWorld, vp);
          if (hits.length === 0) break;
          const hitId = hits[hits.length - 1];
          const hitEnt = ents.get(hitId);
          if (!hitEnt || hitEnt.type !== "LINE") break;

          if (opIds.length === 0) {
            pushOperandId(hitId);
            pushPendingPoint(pt);
          } else if (opIds.length === 1 && hitId !== opIds[0]) {
            const line1 = ents.get(opIds[0]) as Line2D;
            const line2 = hitEnt as Line2D;
            const result = buildFillet(line1, line2, fRadius, pts[0], pt, layerId);
            if (result) {
              pushHistory();
              const next = new Map(ents);
              next.delete(line1.id);
              next.delete(line2.id);
              next.set(result.trimmedLine1.id, result.trimmedLine1);
              next.set(result.trimmedLine2.id, result.trimmedLine2);
              next.set(result.arc.id, result.arc);
              setEntities(next);
            }
            clearOperandIds();
            clearPendingPoints();
          }
          break;
        }

        case "TRIM": {
          const hits = hitTestAll(ents, cursorWorld, vp);
          if (hits.length === 0) break;
          const hitId = hits[hits.length - 1];
          const target = ents.get(hitId);
          if (!target || target.type !== "LINE") break;

          const cuttingEdges = [...ents.values()].filter((e) => e.id !== hitId);
          const result = buildTrimLine(target as Line2D, cuttingEdges, pt, layerId);
          if (result.length > 0 || cuttingEdges.some(() => true)) {
            pushHistory();
            const next = new Map(ents);
            next.delete(hitId);
            result.forEach((seg) => next.set(seg.id, seg));
            setEntities(next);
          }
          break;
        }

        case "EXTEND": {
          const hits = hitTestAll(ents, cursorWorld, vp);
          if (hits.length === 0) break;
          const hitId = hits[hits.length - 1];
          const target = ents.get(hitId);
          if (!target || target.type !== "LINE") break;

          // Try to extend to the nearest other entity
          const otherEnts = [...ents.values()].filter((e) => e.id !== hitId);
          let extended: Line2D | null = null;
          for (const boundary of otherEnts) {
            extended = buildExtend(target as Line2D, boundary, pt, layerId);
            if (extended) break;
          }
          if (extended) {
            pushHistory();
            const next = new Map(ents);
            next.delete(hitId);
            next.set(extended.id, extended);
            setEntities(next);
          }
          break;
        }

        case "ALIGN": {
          if (sel.size === 0) break;
          // 4-click workflow: s1, t1, s2, t2
          if (pts.length < 3) {
            pushPendingPoint(pt);
          } else {
            // 4th click — confirm alignment. shiftHeld at click time controls withScale
            pushHistory();
            const aligned = applyAlign(ents, sel, pts[0], pts[2], pts[1], pt, shiftHeld.current);
            setEntities(aligned);
            clearPendingPoints();
            setActiveTool("SELECT");
          }
          break;
        }

        case "ARRAY":
          // ARRAY doesn't respond to canvas clicks — panel controls it
          break;
      }

      useViewportStore.setState({ isDirty: true });
    },
    [
      pushPendingPoint, clearPendingPoints,
      addEntity, addEntities, removeEntity, pushHistory,
      selectEntity, clearSelection, setSelectedIds,
      setEntities, setActiveTool,
      pushOperandId, clearOperandIds,
    ]
  );

  const handleContextMenu = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const { activeTool: tool, pendingPoints: pts } = useToolStore.getState();
      const layerId = useLayerStore.getState().activeLayerId;

      if ((tool === "POLYLINE") && pts.length >= 2) {
        pushHistory();
        const poly = buildPolyline(pts, layerId);
        if (poly) addEntity(poly);
      }

      // For TRIM/EXTEND: Enter/RClick finishes phase 1 (cutting edge selection)
      // Already handled by simple "click to trim" approach — no action needed

      clearPendingPoints();
      clearOperandIds();
      useViewportStore.setState({ isDirty: true });
    },
    [addEntity, clearPendingPoints, clearOperandIds, pushHistory]
  );

  // ---------------------------------------------------------------------------
  // Keyboard shortcuts
  // ---------------------------------------------------------------------------

  useEffect(() => {
    function onKeyUp(e: KeyboardEvent) {
      if (e.key === "Shift") {
        shiftHeld.current = false;
        useViewportStore.setState({ isDirty: true });
      }
    }

    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "Shift") {
        shiftHeld.current = true;
        useViewportStore.setState({ isDirty: true });
        return;
      }

      // F-keys
      if (e.key === "F7") { useViewportStore.getState().toggleGrid(); useViewportStore.setState({ isDirty: true }); return; }
      if (e.key === "F8") { useToolStore.getState().toggleOrtho(); return; }
      if (e.key === "F9") { useToolStore.getState().toggleSnapGrid(); return; }

      if (e.key === "Escape") {
        clearPendingPoints();
        clearOperandIds();
        setSnapResult(null);
        setActiveTool("SELECT");
        useViewportStore.setState({ isDirty: true });
        return;
      }

      if (e.key === "Enter") {
        const { activeTool: tool, pendingPoints: pts } = useToolStore.getState();
        const layerId = useLayerStore.getState().activeLayerId;
        if (tool === "POLYLINE" && pts.length >= 2) {
          pushHistory();
          const poly = buildPolyline(pts, layerId);
          if (poly) addEntity(poly);
          clearPendingPoints();
          useViewportStore.setState({ isDirty: true });
        }
        return;
      }

      if (e.ctrlKey) {
        if (e.key === "z" || e.key === "Z") {
          useEntityStore.getState().undo();
          useViewportStore.setState({ isDirty: true });
        }
        if (e.key === "y" || e.key === "Y") {
          useEntityStore.getState().redo();
          useViewportStore.setState({ isDirty: true });
        }
        if (e.key === "a" || e.key === "A") {
          const ids = new Set(useEntityStore.getState().entities.keys());
          setSelectedIds(ids);
          useViewportStore.setState({ isDirty: true });
        }
        if (e.key === "s" || e.key === "S") {
          window.dispatchEvent(new CustomEvent("cad:save"));
        }
        if (e.key === "c" || e.key === "C") {
          window.dispatchEvent(new CustomEvent("cad:copy"));
        }
        if (e.key === "x" || e.key === "X") {
          window.dispatchEvent(new CustomEvent("cad:cut"));
        }
        if (e.key === "v" || e.key === "V") {
          window.dispatchEvent(new CustomEvent("cad:paste"));
        }
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        const { selectedIds: sel, removeEntity: rm, pushHistory: ph } = useEntityStore.getState();
        if (sel.size > 0) {
          ph();
          sel.forEach((id) => rm(id));
          useViewportStore.setState({ isDirty: true });
        }
        return;
      }

      const tool = (key: ToolMode) => () => { clearPendingPoints(); clearOperandIds(); setActiveTool(key); };
      const keyMap: Record<string, () => void> = {
        v: tool("SELECT"), V: tool("SELECT"),
        l: tool("LINE"),     L: tool("LINE"),
        c: tool("CIRCLE"),   C: tool("CIRCLE"),
        p: tool("POLYLINE"), P: tool("POLYLINE"),
        a: tool("ARC"),      A: tool("ARC"),
        e: tool("ERASE"),    E: tool("ERASE"),
        r: tool("RECTANGLE"),R: tool("RECTANGLE"),
        y: tool("ELLIPSE"),  Y: tool("ELLIPSE"),
        m: tool("MOVE"),     M: tool("MOVE"),
        d: tool("COPY"),     D: tool("COPY"),
        g: tool("ROTATE"),   G: tool("ROTATE"),
        k: tool("SCALE"),    K: tool("SCALE"),
        n: tool("MIRROR"),   N: tool("MIRROR"),
        o: tool("OFFSET"),   O: tool("OFFSET"),
        f: tool("FILLET"),   F: tool("FILLET"),
        t: tool("TRIM"),     T: tool("TRIM"),
        x: tool("EXTEND"),   X: tool("EXTEND"),
        q: tool("ARRAY"),    Q: tool("ARRAY"),
        i: tool("ALIGN"),    I: tool("ALIGN"),
        j: () => window.dispatchEvent(new CustomEvent("cad:join")),
        J: () => window.dispatchEvent(new CustomEvent("cad:join")),
        "\\": () => window.dispatchEvent(new CustomEvent("cad:explode")),
      };
      keyMap[e.key]?.();
    }

    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [clearPendingPoints, clearOperandIds, setActiveTool, setSnapResult, setSelectedIds, addEntity, pushHistory]);

  const cursorClass =
    activeTool === "SELECT" || activeTool === "ERASE" ? "cursor-default" : "cursor-crosshair";

  return (
    <canvas
      ref={canvasRef}
      className={`w-full h-full block ${cursorClass}`}
      style={{ touchAction: "none" }}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
    />
  );
}
