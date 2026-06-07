import type { Entity, Line2D, Circle2D, Polyline2D, Point2D } from "../../geometry/entities";
import { DEFAULT_STYLE } from "../../geometry/entities";
import {
  subtract, normalize, dot, magnitude, add, scale,
} from "../../geometry/math-utils";

function perp(v: Point2D): Point2D {
  return { x: -v.y, y: v.x };
}

function offsetLine(
  e: Line2D,
  dist: number,
  sidePoint: Point2D,
  layerId: string
): Line2D {
  const dir = normalize(subtract(e.end, e.start));
  const n = perp(dir); // left-normal
  const mid = { x: (e.start.x + e.end.x) / 2, y: (e.start.y + e.end.y) / 2 };
  const side = dot(subtract(sidePoint, mid), n) >= 0 ? 1 : -1;
  const offset = scale(n, dist * side);
  return {
    ...e,
    id: crypto.randomUUID(),
    layerId,
    style: { ...DEFAULT_STYLE },
    start: add(e.start, offset),
    end: add(e.end, offset),
  };
}

function offsetCircle(
  e: Circle2D,
  dist: number,
  sidePoint: Point2D,
  layerId: string
): Circle2D | null {
  const inside = magnitude(subtract(sidePoint, e.center)) < e.radius;
  const newRadius = inside ? e.radius - dist : e.radius + dist;
  if (newRadius <= 0) return null;
  return { ...e, id: crypto.randomUUID(), layerId, style: { ...DEFAULT_STYLE }, radius: newRadius };
}

function offsetPolyline(
  e: Polyline2D,
  dist: number,
  sidePoint: Point2D,
  layerId: string
): Polyline2D | null {
  const verts = e.vertices;
  if (verts.length < 2) return null;

  // Determine side using first segment
  const dir0 = normalize(subtract(verts[1], verts[0]));
  const n0 = perp(dir0);
  const mid0 = { x: (verts[0].x + verts[1].x) / 2, y: (verts[0].y + verts[1].y) / 2 };
  const side = dot(subtract(sidePoint, mid0), n0) >= 0 ? 1 : -1;

  // Offset each segment and collect their endpoints
  const newVerts: Point2D[] = [];
  for (let i = 0; i < verts.length - 1; i++) {
    const dir = normalize(subtract(verts[i + 1], verts[i]));
    const n = perp(dir);
    const offset = scale(n, dist * side);
    newVerts.push(add(verts[i], offset));
    if (i === verts.length - 2) newVerts.push(add(verts[i + 1], offset));
  }

  return {
    ...e,
    id: crypto.randomUUID(),
    layerId,
    style: { ...DEFAULT_STYLE },
    vertices: newVerts,
  };
}

/**
 * Offset an entity by `distance` toward the side indicated by `sidePoint`.
 * Returns null if the offset is geometrically invalid (e.g. circle collapses).
 */
export function buildOffset(
  entity: Entity,
  distance: number,
  sidePoint: Point2D,
  layerId: string
): Entity | null {
  if (distance <= 0) return null;
  switch (entity.type) {
    case "LINE":
      return offsetLine(entity as Line2D, distance, sidePoint, layerId);
    case "CIRCLE":
      return offsetCircle(entity as Circle2D, distance, sidePoint, layerId);
    case "POLYLINE":
      return offsetPolyline(entity as Polyline2D, distance, sidePoint, layerId);
    default:
      return null;
  }
}
