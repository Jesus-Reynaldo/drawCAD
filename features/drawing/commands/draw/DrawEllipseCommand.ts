import type { Ellipse2D, Point2D, EntityStyle } from "../../geometry/entities";
import { DEFAULT_STYLE } from "../../geometry/entities";

/**
 * Build an Ellipse2D from center, a point on the X-axis (defines rx),
 * and a point on the Y-axis (defines ry).
 */
export function buildEllipse(
  center: Point2D,
  pX: Point2D,
  pY: Point2D,
  layerId: string,
  style: Partial<EntityStyle> = {}
): Ellipse2D {
  return {
    id: crypto.randomUUID(),
    type: "ELLIPSE",
    layerId,
    center,
    rx: Math.abs(pX.x - center.x) || Math.abs(pX.y - center.y),
    ry: Math.abs(pY.y - center.y) || Math.abs(pY.x - center.x),
    style: { ...DEFAULT_STYLE, ...style },
  };
}
