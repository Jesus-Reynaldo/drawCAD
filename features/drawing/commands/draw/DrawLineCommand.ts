import type { Line2D, Point2D, EntityStyle } from "../../geometry/entities";
import { DEFAULT_STYLE } from "../../geometry/entities";

/**
 * Vertical slice: Line drawing command.
 *
 * Constructs an immutable Line2D from two world-space endpoints.
 * Caller must push history before calling addEntity() on the entity store.
 *
 * Geometry: a straight segment defined by two Point2D vertices in world space.
 */
export function buildLine(
  start: Point2D,
  end: Point2D,
  layerId: string,
  style: Partial<EntityStyle> = {}
): Line2D {
  return {
    id: crypto.randomUUID(),
    type: "LINE",
    layerId,
    start,
    end,
    style: { ...DEFAULT_STYLE, ...style },
  };
}
