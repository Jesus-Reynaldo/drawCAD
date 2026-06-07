import type { Circle2D, Point2D, EntityStyle } from "../../geometry/entities";
import { DEFAULT_STYLE } from "../../geometry/entities";
import { distance } from "../../geometry/math-utils";

/**
 * Vertical slice: Circle drawing command.
 *
 * Constructs a Circle2D from a center point and a rim point.
 * radius = |center − rimPoint|  (Euclidean distance)
 *
 * Caller must push history before calling addEntity().
 */
export function buildCircle(
  center: Point2D,
  rimPoint: Point2D,
  layerId: string,
  style: Partial<EntityStyle> = {}
): Circle2D {
  return {
    id: crypto.randomUUID(),
    type: "CIRCLE",
    layerId,
    center,
    radius: distance(center, rimPoint),
    style: { ...DEFAULT_STYLE, ...style },
  };
}
