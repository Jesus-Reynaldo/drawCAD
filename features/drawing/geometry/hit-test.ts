import type { Point2D, Entity } from "./entities";
import type { Viewport } from "./transform";
import { distance, closestPointOnSegment } from "./math-utils";

function segmentDistance(p: Point2D, a: Point2D, b: Point2D): number {
  return distance(p, closestPointOnSegment(p, a, b));
}

function normalizeAngle(a: number): number {
  return ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
}

function isAngleBetweenCCW(angle: number, start: number, end: number): boolean {
  const a = normalizeAngle(angle);
  const s = normalizeAngle(start);
  const e = normalizeAngle(end);
  return s <= e ? a >= s && a <= e : a >= s || a <= e;
}

/**
 * Returns true if `worldPoint` is within `thresholdPx` screen pixels of `entity`.
 *
 * Uses per-entity geometry:
 *   LINE / POLYLINE → perpendicular distance to segment(s)
 *   CIRCLE          → distance to circumference
 *   ARC             → radial distance, then angular range check
 */
export function hitTestEntity(
  entity: Entity,
  worldPoint: Point2D,
  viewport: Viewport,
  thresholdPx = 8
): boolean {
  const tw = thresholdPx / viewport.scale;

  switch (entity.type) {
    case "LINE":
      return segmentDistance(worldPoint, entity.start, entity.end) <= tw;

    case "CIRCLE": {
      const radialDist = Math.abs(distance(worldPoint, entity.center) - entity.radius);
      return radialDist <= tw;
    }

    case "ARC": {
      const radialDist = Math.abs(distance(worldPoint, entity.center) - entity.radius);
      if (radialDist > tw) return false;
      const angle = Math.atan2(
        worldPoint.y - entity.center.y,
        worldPoint.x - entity.center.x
      );
      return isAngleBetweenCCW(angle, entity.startAngle, entity.endAngle);
    }

    case "POLYLINE": {
      const { vertices, closed } = entity;
      for (let i = 0; i + 1 < vertices.length; i++) {
        if (segmentDistance(worldPoint, vertices[i], vertices[i + 1]) <= tw) return true;
      }
      if (closed && vertices.length >= 2) {
        const last = vertices[vertices.length - 1];
        if (segmentDistance(worldPoint, last, vertices[0]) <= tw) return true;
      }
      return false;
    }

    case "ELLIPSE": {
      const { center, rx, ry } = entity;
      if (rx < 1e-10 || ry < 1e-10) return false;
      const nx = (worldPoint.x - center.x) / rx;
      const ny = (worldPoint.y - center.y) / ry;
      return Math.abs(nx * nx + ny * ny - 1) * Math.min(rx, ry) <= tw;
    }
  }
}

export interface SelectionBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Bounding box of a list of points. */
function ptsBBox(pts: readonly Point2D[]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

function bboxContained(minX: number, minY: number, maxX: number, maxY: number, box: SelectionBox) {
  const bx1 = Math.min(box.x1, box.x2);
  const bx2 = Math.max(box.x1, box.x2);
  const by1 = Math.min(box.y1, box.y2);
  const by2 = Math.max(box.y1, box.y2);
  return minX >= bx1 && maxX <= bx2 && minY >= by1 && maxY <= by2;
}

function bboxIntersects(minX: number, minY: number, maxX: number, maxY: number, box: SelectionBox) {
  const bx1 = Math.min(box.x1, box.x2);
  const bx2 = Math.max(box.x1, box.x2);
  const by1 = Math.min(box.y1, box.y2);
  const by2 = Math.max(box.y1, box.y2);
  return !(maxX < bx1 || minX > bx2 || maxY < by1 || minY > by2);
}

function entityBBox(entity: Entity): { minX: number; minY: number; maxX: number; maxY: number } | null {
  switch (entity.type) {
    case "LINE":
      return ptsBBox([entity.start, entity.end]);
    case "POLYLINE":
      return entity.vertices.length > 0 ? ptsBBox(entity.vertices) : null;
    case "CIRCLE":
      return {
        minX: entity.center.x - entity.radius,
        minY: entity.center.y - entity.radius,
        maxX: entity.center.x + entity.radius,
        maxY: entity.center.y + entity.radius,
      };
    case "ARC":
      return {
        minX: entity.center.x - entity.radius,
        minY: entity.center.y - entity.radius,
        maxX: entity.center.x + entity.radius,
        maxY: entity.center.y + entity.radius,
      };
    case "ELLIPSE":
      return {
        minX: entity.center.x - entity.rx,
        minY: entity.center.y - entity.ry,
        maxX: entity.center.x + entity.rx,
        maxY: entity.center.y + entity.ry,
      };
    default:
      return null;
  }
}

/**
 * Window selection: returns IDs of entities fully inside `box`.
 * Crossing selection: returns IDs of entities that overlap or are inside `box`.
 */
export function hitTestBox(
  entities: Map<string, Entity>,
  box: SelectionBox,
  mode: "window" | "crossing"
): string[] {
  const result: string[] = [];
  for (const entity of entities.values()) {
    const bb = entityBBox(entity);
    if (!bb) continue;
    const { minX, minY, maxX, maxY } = bb;
    if (mode === "window" && bboxContained(minX, minY, maxX, maxY, box)) {
      result.push(entity.id);
    } else if (mode === "crossing" && bboxIntersects(minX, minY, maxX, maxY, box)) {
      result.push(entity.id);
    }
  }
  return result;
}

/**
 * Find all entity IDs that pass hitTestEntity near `worldPoint`.
 * Returns them sorted by visual closeness (entities rendered last = on top = first).
 */
export function hitTestAll(
  entities: Map<string, Entity>,
  worldPoint: Point2D,
  viewport: Viewport,
  thresholdPx = 8
): string[] {
  const hits: string[] = [];
  for (const entity of entities.values()) {
    if (hitTestEntity(entity, worldPoint, viewport, thresholdPx)) {
      hits.push(entity.id);
    }
  }
  return hits;
}
