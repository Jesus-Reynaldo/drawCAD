import type { Entity, Line2D, Circle2D, Point2D } from "../../geometry/entities";
import { DEFAULT_STYLE } from "../../geometry/entities";
import {
  subtract, normalize, add, scale, magnitude,
  lineLineIntersection, lineCircleIntersections,
} from "../../geometry/math-utils";

function nearestEndpoint(line: Line2D, p: Point2D): "start" | "end" {
  const ds = magnitude(subtract(line.start, p));
  const de = magnitude(subtract(line.end, p));
  return ds < de ? "start" : "end";
}

function extendTo(
  line: Line2D,
  endpoint: "start" | "end",
  target: Point2D,
  layerId: string
): Line2D {
  return {
    ...line,
    id: crypto.randomUUID(),
    layerId,
    style: { ...DEFAULT_STYLE },
    start: endpoint === "start" ? target : line.start,
    end: endpoint === "end" ? target : line.end,
  };
}

function findExtensionPoint(
  line: Line2D,
  endpoint: "start" | "end",
  boundary: Entity
): Point2D | null {
  const origin = endpoint === "start" ? line.start : line.end;
  const dir = endpoint === "start"
    ? normalize(subtract(line.start, line.end)) // extend away from the other end
    : normalize(subtract(line.end, line.start));
  // Ray: origin + t*dir, t > 0
  const far = add(origin, scale(dir, 1e9));

  switch (boundary.type) {
    case "LINE": {
      const pt = lineLineIntersection(origin, far, boundary.start, boundary.end);
      if (!pt) return null;
      const t = magnitude(subtract(pt, origin));
      if (t < 1e-8) return null;
      return pt;
    }
    case "CIRCLE":
    case "ARC": {
      const circ = boundary as Circle2D;
      const candidates = lineCircleIntersections(origin, far, circ.center, circ.radius);
      if (candidates.length === 0) return null;
      // Pick the nearest that is actually in the extension direction (t > 0)
      const valid = candidates.filter((p) => {
        const t = magnitude(subtract(p, origin));
        return t > 1e-8;
      });
      if (valid.length === 0) return null;
      valid.sort((a, b) => magnitude(subtract(a, origin)) - magnitude(subtract(b, origin)));
      return valid[0];
    }
    case "POLYLINE": {
      const verts = boundary.vertices;
      let best: Point2D | null = null;
      let bestDist = Infinity;
      const check = (a: Point2D, b: Point2D) => {
        const pt = lineLineIntersection(origin, far, a, b);
        if (!pt) return;
        const t = magnitude(subtract(pt, origin));
        if (t < 1e-8 || t >= bestDist) return;
        best = pt;
        bestDist = t;
      };
      for (let i = 0; i < verts.length - 1; i++) check(verts[i], verts[i + 1]);
      if (boundary.closed && verts.length > 2) check(verts[verts.length - 1], verts[0]);
      return best;
    }
    default:
      return null;
  }
}

/**
 * Extend the end of `target` nearest to `clickPoint` until it hits `boundary`.
 * Returns the extended line, or null if no intersection is found.
 */
export function buildExtend(
  target: Line2D,
  boundary: Entity,
  clickPoint: Point2D,
  layerId: string
): Line2D | null {
  const endpoint = nearestEndpoint(target, clickPoint);
  const hit = findExtensionPoint(target, endpoint, boundary);
  if (!hit) return null;
  return extendTo(target, endpoint, hit, layerId);
}
