import type { Entity, Line2D, Arc2D, Circle2D, Point2D } from "../../geometry/entities";
import { DEFAULT_STYLE } from "../../geometry/entities";
import {
  subtract, add, scale, magnitude, dot,
  lineLineIntersection, lineCircleIntersections,
} from "../../geometry/math-utils";

interface LineParam {
  t: number;
  pt: Point2D;
}

/** Find all intersection parameters (t along target from start→end) with the cutting edge set. */
function intersectLineWith(target: Line2D, edge: Entity): LineParam[] {
  const d = subtract(target.end, target.start);
  const len = magnitude(d);
  if (len < 1e-10) return [];

  switch (edge.type) {
    case "LINE": {
      const pt = lineLineIntersection(target.start, target.end, edge.start, edge.end);
      if (!pt) return [];
      const t = dot(subtract(pt, target.start), d) / (len * len);
      if (t <= 1e-8 || t >= 1 - 1e-8) return [];
      // also check pt is within cutting edge segment
      const dt = dot(subtract(pt, edge.start), subtract(edge.end, edge.start));
      const edgeLen2 = dot(subtract(edge.end, edge.start), subtract(edge.end, edge.start));
      if (edgeLen2 > 0 && (dt < 0 || dt > edgeLen2)) return [];
      return [{ t, pt }];
    }
    case "CIRCLE":
    case "ARC": {
      const circ = edge as Circle2D;
      const pts = lineCircleIntersections(target.start, target.end, circ.center, circ.radius);
      return pts
        .map((pt) => {
          const t = dot(subtract(pt, target.start), d) / (len * len);
          return { t, pt };
        })
        .filter(({ t }) => t > 1e-8 && t < 1 - 1e-8);
    }
    case "POLYLINE": {
      const verts = edge.vertices;
      const result: LineParam[] = [];
      for (let i = 0; i < verts.length - 1; i++) {
        const pt = lineLineIntersection(target.start, target.end, verts[i], verts[i + 1]);
        if (!pt) continue;
        const t = dot(subtract(pt, target.start), d) / (len * len);
        if (t <= 1e-8 || t >= 1 - 1e-8) continue;
        result.push({ t, pt });
      }
      if (edge.closed && verts.length > 2) {
        const pt = lineLineIntersection(
          target.start, target.end,
          verts[verts.length - 1], verts[0]
        );
        if (pt) {
          const t = dot(subtract(pt, target.start), d) / (len * len);
          if (t > 1e-8 && t < 1 - 1e-8) result.push({ t, pt });
        }
      }
      return result;
    }
    default:
      return [];
  }
}

/**
 * Trim a Line2D by removing the segment that contains `clickPoint`.
 * Returns the remaining 0, 1, or 2 segments.
 */
export function buildTrimLine(
  target: Line2D,
  cuttingEdges: Entity[],
  clickPoint: Point2D,
  layerId: string
): Line2D[] {
  const all: LineParam[] = [];
  for (const edge of cuttingEdges) {
    if (edge.id === target.id) continue;
    all.push(...intersectLineWith(target, edge));
  }
  if (all.length === 0) return [];

  all.sort((a, b) => a.t - b.t);

  // t along target for clickPoint
  const d = subtract(target.end, target.start);
  const len = magnitude(d);
  const tClick = dot(subtract(clickPoint, target.start), d) / (len * len);

  // Find the interval containing tClick
  const ts = [0, ...all.map((p) => p.t), 1];
  const pts = [target.start, ...all.map((p) => p.pt), target.end];

  const result: Line2D[] = [];
  for (let i = 0; i < ts.length - 1; i++) {
    const tMid = (ts[i] + ts[i + 1]) / 2;
    if (Math.abs(tMid - tClick) < Math.abs((ts[i] + ts[i + 1]) / 2 - tClick) + 1e-9) {
      // This is the segment closest to click — skip it (it gets removed)
      if (tMid > tClick - 0.5 && tMid < tClick + 0.5) {
        // only skip this one segment
      }
    }
    // Include segments NOT containing clickPoint
    const segContainsClick = tClick >= ts[i] - 1e-9 && tClick <= ts[i + 1] + 1e-9;
    if (!segContainsClick) {
      result.push({
        ...target,
        id: crypto.randomUUID(),
        layerId,
        style: { ...DEFAULT_STYLE },
        start: pts[i],
        end: pts[i + 1],
      });
    }
  }
  return result;
}
