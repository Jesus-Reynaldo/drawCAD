import type { Polyline2D, Point2D, EntityStyle } from "../../geometry/entities";
import { DEFAULT_STYLE } from "../../geometry/entities";

/**
 * Vertical slice: Polyline drawing command.
 *
 * Constructs a Polyline2D from an ordered array of world-space vertices.
 * Requires at least 2 distinct vertices; returns null otherwise.
 *
 * Caller must push history before calling addEntity().
 */
export function buildPolyline(
  vertices: Point2D[],
  layerId: string,
  closed = false,
  style: Partial<EntityStyle> = {}
): Polyline2D | null {
  if (vertices.length < 2) return null;
  return {
    id: crypto.randomUUID(),
    type: "POLYLINE",
    layerId,
    vertices,
    closed,
    style: { ...DEFAULT_STYLE, ...style },
  };
}
