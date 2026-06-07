import type { Polyline2D, Point2D } from "../../geometry/entities";
import { buildPolyline } from "./DrawPolylineCommand";

/**
 * Build a closed rectangular Polyline2D from two opposite corners.
 * Corner order: c1 → (c2.x, c1.y) → c2 → (c1.x, c2.y) → close
 */
export function buildRectangle(
  c1: Point2D,
  c2: Point2D,
  layerId: string
): Polyline2D | null {
  return buildPolyline(
    [
      c1,
      { x: c2.x, y: c1.y },
      c2,
      { x: c1.x, y: c2.y },
    ],
    layerId,
    true
  );
}
