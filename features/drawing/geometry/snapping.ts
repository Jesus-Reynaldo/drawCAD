import type { Point2D, Entity, Line2D } from "./entities";
import type { Viewport } from "./transform";
import { distance, midpoint, lineLineIntersection } from "./math-utils";

export type SnapType = "ENDPOINT" | "MIDPOINT" | "CENTER" | "INTERSECTION";

export interface SnapResult {
  point: Point2D;
  type: SnapType;
  entityId: string;
}

const SNAP_PRIORITY: Record<SnapType, number> = {
  ENDPOINT: 0,
  CENTER: 1,
  MIDPOINT: 2,
  INTERSECTION: 3,
};

/**
 * Find the closest snap point to `cursorWorld` within `thresholdPx` pixels.
 *
 * Searches per-entity snap points then line–line intersections.
 * Priority: ENDPOINT > CENTER > MIDPOINT > INTERSECTION.
 * Threshold is converted from pixels to world units via viewport.scale.
 */
export function findSnapPoint(
  cursorWorld: Point2D,
  entities: Map<string, Entity>,
  viewport: Viewport,
  thresholdPx = 12
): SnapResult | null {
  const thresholdWorld = thresholdPx / viewport.scale;

  let best: SnapResult | null = null;
  let bestPriority = Infinity;
  let bestDist = Infinity;

  function check(candidate: SnapResult) {
    const d = distance(cursorWorld, candidate.point);
    if (d > thresholdWorld) return;
    const p = SNAP_PRIORITY[candidate.type];
    if (p < bestPriority || (p === bestPriority && d < bestDist)) {
      best = candidate;
      bestPriority = p;
      bestDist = d;
    }
  }

  const lineEntities: Line2D[] = [];

  for (const entity of entities.values()) {
    switch (entity.type) {
      case "LINE": {
        lineEntities.push(entity as Line2D);
        check({ point: entity.start, type: "ENDPOINT", entityId: entity.id });
        check({ point: entity.end, type: "ENDPOINT", entityId: entity.id });
        check({ point: midpoint(entity.start, entity.end), type: "MIDPOINT", entityId: entity.id });
        break;
      }
      case "CIRCLE": {
        const { center, radius, id } = entity;
        check({ point: center, type: "CENTER", entityId: id });
        check({ point: { x: center.x + radius, y: center.y }, type: "ENDPOINT", entityId: id });
        check({ point: { x: center.x - radius, y: center.y }, type: "ENDPOINT", entityId: id });
        check({ point: { x: center.x, y: center.y + radius }, type: "ENDPOINT", entityId: id });
        check({ point: { x: center.x, y: center.y - radius }, type: "ENDPOINT", entityId: id });
        break;
      }
      case "ARC": {
        const { center, radius, startAngle, endAngle, id } = entity;
        check({ point: center, type: "CENTER", entityId: id });
        check({
          point: {
            x: center.x + radius * Math.cos(startAngle),
            y: center.y + radius * Math.sin(startAngle),
          },
          type: "ENDPOINT",
          entityId: id,
        });
        check({
          point: {
            x: center.x + radius * Math.cos(endAngle),
            y: center.y + radius * Math.sin(endAngle),
          },
          type: "ENDPOINT",
          entityId: id,
        });
        break;
      }
      case "POLYLINE": {
        const { vertices, id } = entity;
        for (let i = 0; i < vertices.length; i++) {
          check({ point: vertices[i], type: "ENDPOINT", entityId: id });
          if (i + 1 < vertices.length) {
            check({ point: midpoint(vertices[i], vertices[i + 1]), type: "MIDPOINT", entityId: id });
          }
        }
        break;
      }
      case "ELLIPSE": {
        const { center, rx, ry, id } = entity;
        check({ point: center, type: "CENTER", entityId: id });
        check({ point: { x: center.x + rx, y: center.y }, type: "ENDPOINT", entityId: id });
        check({ point: { x: center.x - rx, y: center.y }, type: "ENDPOINT", entityId: id });
        check({ point: { x: center.x, y: center.y + ry }, type: "ENDPOINT", entityId: id });
        check({ point: { x: center.x, y: center.y - ry }, type: "ENDPOINT", entityId: id });
        break;
      }
    }
  }

  // Line–line intersections (checked last; lower priority than geometry snaps)
  for (let i = 0; i < lineEntities.length; i++) {
    for (let j = i + 1; j < lineEntities.length; j++) {
      const pt = lineLineIntersection(
        lineEntities[i].start,
        lineEntities[i].end,
        lineEntities[j].start,
        lineEntities[j].end
      );
      if (!pt) continue;
      check({ point: pt, type: "INTERSECTION", entityId: lineEntities[i].id });
    }
  }

  return best;
}
