import type { Arc2D, Point2D, EntityStyle } from "../../geometry/entities";
import { DEFAULT_STYLE } from "../../geometry/entities";
import { circumscribedCircle } from "../../geometry/math-utils";

const TWO_PI = 2 * Math.PI;

function normalizeAngle(a: number): number {
  return ((a % TWO_PI) + TWO_PI) % TWO_PI;
}

/**
 * Returns true if `angle` lies on the CCW arc from `start` to `end`.
 * All angles must already be normalized to [0, 2π].
 */
function isOnCCWArc(angle: number, start: number, end: number): boolean {
  if (start <= end) return angle >= start && angle <= end;
  return angle >= start || angle <= end; // wraps around 0
}

/**
 * Vertical slice: 3-point arc drawing command.
 *
 * Algorithm:
 *   1. Compute circumscribed circle through p1, pMid, p2.
 *   2. startAngle = atan2(p1 − center), endAngle = atan2(p2 − center)
 *   3. If pMid is NOT on the CCW arc from start→end, swap so it is.
 *      (The complementary arc is represented as CCW from end→start.)
 *
 * Returns null when the three points are collinear (no unique circle).
 * Caller must call entityStore.pushHistory() before addEntity().
 */
export function buildArcFrom3Points(
  p1: Point2D,
  pMid: Point2D,
  p2: Point2D,
  layerId: string,
  style: Partial<EntityStyle> = {}
): Arc2D | null {
  const circle = circumscribedCircle(p1, pMid, p2);
  if (!circle) return null;

  const { center, radius } = circle;

  const startAngle = normalizeAngle(Math.atan2(p1.y - center.y, p1.x - center.x));
  const endAngle   = normalizeAngle(Math.atan2(p2.y - center.y, p2.x - center.x));
  const midAngle   = normalizeAngle(Math.atan2(pMid.y - center.y, pMid.x - center.x));

  // Choose the arc direction that contains pMid
  const onCCW = isOnCCWArc(midAngle, startAngle, endAngle);

  return {
    id: crypto.randomUUID(),
    type: "ARC",
    layerId,
    center,
    radius,
    startAngle: onCCW ? startAngle : endAngle,
    endAngle:   onCCW ? endAngle   : startAngle,
    style: { ...DEFAULT_STYLE, ...style },
  };
}
