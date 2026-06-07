import type { Entity, Point2D } from "../../geometry/entities";
import { applyCopy, rotateEntity, translateEntity } from "./TransformCommands";

function computeEntityArrayCentroid(list: Entity[]): Point2D {
  let sx = 0, sy = 0, count = 0;
  for (const e of list) {
    if (e.type === "LINE") { sx += (e.start.x + e.end.x) / 2; sy += (e.start.y + e.end.y) / 2; count++; }
    else if (e.type === "CIRCLE" || e.type === "ARC" || e.type === "ELLIPSE") { sx += e.center.x; sy += e.center.y; count++; }
    else if (e.type === "POLYLINE" && e.vertices.length > 0) {
      e.vertices.forEach((v) => { sx += v.x; sy += v.y; count++; });
    }
  }
  return count > 0 ? { x: sx / count, y: sy / count } : { x: 0, y: 0 };
}

export interface RectArrayParams {
  rows: number;
  cols: number;
  rowSpacing: number;
  colSpacing: number;
}

export interface PolarArrayParams {
  count: number;
  center: Point2D;
  totalAngle: number; // degrees
  rotateItems: boolean;
}

/**
 * Returns (rows*cols - 1) new Entity copies arranged in a rectangular grid.
 * The source entities remain unchanged; this returns only the additional copies.
 */
export function buildRectangularArray(
  entities: Map<string, Entity>,
  ids: Set<string>,
  params: RectArrayParams,
): Entity[] {
  const { rows, cols, rowSpacing, colSpacing } = params;
  const result: Entity[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === 0 && c === 0) continue;
      const delta: Point2D = { x: c * colSpacing, y: r * rowSpacing };
      result.push(...applyCopy(entities, ids, delta));
    }
  }

  return result;
}

/**
 * Returns (count - 1) new Entity copies rotated around center.
 * rotateItems=true: entities rotate with their position (standard AutoCAD polar array)
 * rotateItems=false: entities keep original orientation, only position moves
 */
export function buildPolarArray(
  entities: Map<string, Entity>,
  ids: Set<string>,
  params: PolarArrayParams,
): Entity[] {
  const { count, center, totalAngle, rotateItems } = params;
  if (count < 2) return [];

  const selectedEntities: Entity[] = [];
  for (const id of ids) {
    const e = entities.get(id);
    if (e) selectedEntities.push(e);
  }
  if (selectedEntities.length === 0) return [];

  // Centroid of the selection (used for translate-only mode)
  const selCentroid: Point2D = computeEntityArrayCentroid(selectedEntities);

  const result: Entity[] = [];
  const totalRad = (totalAngle * Math.PI) / 180;
  const stepAngle = count > 1 ? totalRad / (count - 1) : 0;

  for (let i = 1; i < count; i++) {
    const angle = i * stepAngle;

    for (const e of selectedEntities) {
      let copy: Entity;
      if (rotateItems) {
        // Full rotation around the array center
        copy = { ...rotateEntity(e, center, angle), id: crypto.randomUUID() } as Entity;
      } else {
        // Rotate only the centroid of the selection; translate each entity by that delta
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const dx = center.x + cos * (selCentroid.x - center.x) - sin * (selCentroid.y - center.y) - selCentroid.x;
        const dy = center.y + sin * (selCentroid.x - center.x) + cos * (selCentroid.y - center.y) - selCentroid.y;
        copy = { ...translateEntity(e, { x: dx, y: dy }), id: crypto.randomUUID() } as Entity;
      }
      result.push(copy);
    }
  }

  return result;
}
