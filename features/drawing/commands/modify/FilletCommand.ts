import type { Line2D, Arc2D, Point2D } from "../../geometry/entities";
import { DEFAULT_STYLE } from "../../geometry/entities";
import {
  subtract, normalize, dot, magnitude, add, scale,
  lineLineIntersection,
} from "../../geometry/math-utils";

function normalizeAngle(a: number): number {
  while (a < 0) a += 2 * Math.PI;
  while (a >= 2 * Math.PI) a -= 2 * Math.PI;
  return a;
}

function isOnCCWArc(mid: number, start: number, end: number): boolean {
  mid = normalizeAngle(mid);
  start = normalizeAngle(start);
  end = normalizeAngle(end);
  if (start <= end) return mid >= start && mid <= end;
  return mid >= start || mid <= end;
}

export interface FilletResult {
  arc: Arc2D;
  trimmedLine1: Line2D;
  trimmedLine2: Line2D;
}

/**
 * Compute a fillet arc between two lines.
 * p1Click / p2Click indicate which side of each line to keep.
 */
export function buildFillet(
  line1: Line2D,
  line2: Line2D,
  radius: number,
  p1Click: Point2D,
  p2Click: Point2D,
  layerId: string
): FilletResult | null {
  if (radius <= 0) return null;

  const I = lineLineIntersection(line1.start, line1.end, line2.start, line2.end);
  if (!I) return null; // parallel lines

  // Unit vectors from I toward the clicked side of each line
  const toward = (seg: Line2D, click: Point2D): Point2D => {
    const va = subtract(seg.start, I);
    const vb = subtract(seg.end, I);
    const ref = subtract(click, I);
    const da = dot(va, ref);
    const db = dot(vb, ref);
    return normalize(da >= db ? va : vb);
  };

  const u1 = toward(line1, p1Click);
  const u2 = toward(line2, p2Click);

  const cosHalf = dot(u1, u2);
  // sin(θ/2) where θ is the angle between u1 and u2
  const sinHalf = Math.sqrt(Math.max(0, (1 - cosHalf) / 2));
  if (sinHalf < 1e-8) return null; // coincident directions

  const dt = radius / Math.tan(Math.asin(sinHalf)); // distance from I to tangent point

  // Tangent points on each line
  const T1 = add(I, scale(u1, dt));
  const T2 = add(I, scale(u2, dt));

  // Arc center: along bisector (normalize(u1+u2)) at distance r/sinHalf
  const bisector = normalize(add(u1, u2));
  const arcCenterDist = radius / sinHalf;
  const arcCenter = add(I, scale(bisector, arcCenterDist));

  // Compute arc angles
  const a1 = Math.atan2(T1.y - arcCenter.y, T1.x - arcCenter.x);
  const a2 = Math.atan2(T2.y - arcCenter.y, T2.x - arcCenter.x);
  const midAngle = Math.atan2(I.y - arcCenter.y, I.x - arcCenter.x);

  const [startAngle, endAngle] = isOnCCWArc(midAngle, a1, a2)
    ? [a1, a2]
    : [a2, a1];

  const arc: Arc2D = {
    id: crypto.randomUUID(),
    type: "ARC",
    layerId,
    style: { ...DEFAULT_STYLE },
    center: arcCenter,
    radius,
    startAngle,
    endAngle,
  };

  // Trim each line to its tangent point
  const trimLine = (seg: Line2D, T: Point2D, click: Point2D): Line2D => {
    // Keep the endpoint closer to click
    const distStart = magnitude(subtract(seg.start, click));
    const distEnd = magnitude(subtract(seg.end, click));
    const keepStart = distStart < distEnd;
    return {
      ...seg,
      id: crypto.randomUUID(),
      layerId,
      style: { ...DEFAULT_STYLE },
      start: keepStart ? seg.start : T,
      end: keepStart ? T : seg.end,
    };
  };

  return {
    arc,
    trimmedLine1: trimLine(line1, T1, p1Click),
    trimmedLine2: trimLine(line2, T2, p2Click),
  };
}
