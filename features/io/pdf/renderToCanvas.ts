/**
 * Renders CAD entities onto any CanvasRenderingContext2D.
 * Used by both the live editor and the PDF/print export.
 */
import type { Entity, Line2D, Polyline2D, Circle2D, Arc2D, Ellipse2D, Layer } from "@features/drawing/geometry/entities";

export interface RenderViewport {
  offsetX: number;
  offsetY: number;
  scale: number;
}

function worldToCanvas(
  wx: number, wy: number,
  vp: RenderViewport,
): [number, number] {
  return [wx * vp.scale + vp.offsetX, -wy * vp.scale + vp.offsetY];
}

export interface RenderOptions {
  /** If true, all entities render in black regardless of layer color. */
  monochrome?: boolean;
  /** Layer map used to look up visibility and color. */
  layers?: Map<string, Layer>;
  /** Background color. Defaults to transparent (no fill). */
  background?: string;
  /** Default line width in canvas pixels. */
  defaultLineWidth?: number;
}

export function renderEntities(
  ctx: CanvasRenderingContext2D,
  entities: Map<string, Entity>,
  vp: RenderViewport,
  opts: RenderOptions = {},
): void {
  const { monochrome = false, layers, background, defaultLineWidth = 1 } = opts;

  // Background fill
  if (background) {
    ctx.save();
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }

  for (const entity of entities.values()) {
    // Layer visibility
    const layer = layers?.get(entity.layerId);
    if (layer && !layer.visible) continue;

    // Resolve color
    const rawColor = layer?.color ?? entity.style.color ?? "#000000";
    const color = monochrome ? "#000000" : rawColor;
    const lineWidth = (entity.style.lineWidth ?? defaultLineWidth) * (vp.scale / 40);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(0.5, lineWidth);
    ctx.globalAlpha = entity.style.opacity ?? 1;
    if (entity.style.lineDash) ctx.setLineDash(entity.style.lineDash);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();

    switch (entity.type) {
      case "LINE": {
        const e = entity as Line2D;
        const [sx, sy] = worldToCanvas(e.start.x, e.start.y, vp);
        const [ex, ey] = worldToCanvas(e.end.x, e.end.y, vp);
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        break;
      }
      case "POLYLINE": {
        const e = entity as Polyline2D;
        if (e.vertices.length < 2) { ctx.restore(); continue; }
        const [fx, fy] = worldToCanvas(e.vertices[0].x, e.vertices[0].y, vp);
        ctx.moveTo(fx, fy);
        for (let i = 1; i < e.vertices.length; i++) {
          const [vx, vy] = worldToCanvas(e.vertices[i].x, e.vertices[i].y, vp);
          ctx.lineTo(vx, vy);
        }
        if (e.closed) ctx.closePath();
        break;
      }
      case "CIRCLE": {
        const e = entity as Circle2D;
        const [cx, cy] = worldToCanvas(e.center.x, e.center.y, vp);
        ctx.arc(cx, cy, e.radius * vp.scale, 0, Math.PI * 2);
        break;
      }
      case "ARC": {
        const e = entity as Arc2D;
        const [cx, cy] = worldToCanvas(e.center.x, e.center.y, vp);
        // Canvas Y is flipped: CCW in world = CW in canvas
        ctx.arc(cx, cy, e.radius * vp.scale, -e.endAngle, -e.startAngle, false);
        break;
      }
      case "ELLIPSE": {
        const e = entity as Ellipse2D;
        const [cx, cy] = worldToCanvas(e.center.x, e.center.y, vp);
        ctx.ellipse(cx, cy, e.rx * vp.scale, e.ry * vp.scale, 0, 0, Math.PI * 2);
        break;
      }
    }

    ctx.stroke();
    ctx.restore();
  }
}

/** Compute axis-aligned bounding box of all entities in world space. */
export function computeBBox(entities: Map<string, Entity>): {
  minX: number; minY: number; maxX: number; maxY: number;
} | null {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let found = false;

  function expand(x: number, y: number) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    found = true;
  }

  for (const e of entities.values()) {
    switch (e.type) {
      case "LINE":
        expand(e.start.x, e.start.y);
        expand(e.end.x, e.end.y);
        break;
      case "POLYLINE":
        e.vertices.forEach((v) => expand(v.x, v.y));
        break;
      case "CIRCLE":
        expand(e.center.x - e.radius, e.center.y - e.radius);
        expand(e.center.x + e.radius, e.center.y + e.radius);
        break;
      case "ARC": {
        // Conservative: use full circle bounds
        expand(e.center.x - e.radius, e.center.y - e.radius);
        expand(e.center.x + e.radius, e.center.y + e.radius);
        break;
      }
      case "ELLIPSE":
        expand(e.center.x - e.rx, e.center.y - e.ry);
        expand(e.center.x + e.rx, e.center.y + e.ry);
        break;
    }
  }

  return found ? { minX, minY, maxX, maxY } : null;
}
