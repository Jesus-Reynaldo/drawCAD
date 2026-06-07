import type { Point2D } from "./entities";

/** Euclidean distance between two points: d = sqrt((x2-x1)^2 + (y2-y1)^2) */
export function distance(a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Midpoint of a segment: M = (A + B) / 2 */
export function midpoint(a: Point2D, b: Point2D): Point2D {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/**
 * Dot product of two 2D vectors: A · B = ax*bx + ay*by
 */
export function dot(a: Point2D, b: Point2D): number {
  return a.x * b.x + a.y * b.y;
}

/**
 * 2D cross product (scalar z-component): A × B = ax*by - ay*bx
 * Positive → B is counter-clockwise from A.
 */
export function cross(a: Point2D, b: Point2D): number {
  return a.x * b.y - a.y * b.x;
}

/** Subtract two points as vectors: A - B */
export function subtract(a: Point2D, b: Point2D): Point2D {
  return { x: a.x - b.x, y: a.y - b.y };
}

/** Add two points/vectors: A + B */
export function add(a: Point2D, b: Point2D): Point2D {
  return { x: a.x + b.x, y: a.y + b.y };
}

/** Scale a vector by a scalar: v * s */
export function scale(v: Point2D, s: number): Point2D {
  return { x: v.x * s, y: v.y * s };
}

/** Magnitude (length) of a vector: |v| = sqrt(vx^2 + vy^2) */
export function magnitude(v: Point2D): number {
  return Math.sqrt(v.x * v.x + v.y * v.y);
}

/** Normalize a vector to unit length: v / |v| */
export function normalize(v: Point2D): Point2D {
  const mag = magnitude(v);
  if (mag === 0) return { x: 0, y: 0 };
  return { x: v.x / mag, y: v.y / mag };
}

/**
 * Perpendicular (orthogonal) distance from point P to the infinite line through A→B.
 *
 * d = |cross(B-A, A-P)| / |B-A|
 */
export function pointToLineDistance(p: Point2D, lineA: Point2D, lineB: Point2D): number {
  const ab = subtract(lineB, lineA);
  const ap = subtract(p, lineA);
  return Math.abs(cross(ab, ap)) / magnitude(ab);
}

/**
 * Closest point on segment A→B to point P.
 *
 * Uses parameter t = dot(AP, AB) / |AB|^2, clamped to [0, 1].
 * closest = A + t * (B - A)
 */
export function closestPointOnSegment(p: Point2D, segA: Point2D, segB: Point2D): Point2D {
  const ab = subtract(segB, segA);
  const ap = subtract(p, segA);
  const lengthSq = dot(ab, ab);
  if (lengthSq === 0) return segA;
  const t = Math.max(0, Math.min(1, dot(ap, ab) / lengthSq));
  return add(segA, scale(ab, t));
}

/**
 * Intersection point of two infinite lines (A→B) and (C→D).
 *
 * Uses parametric form:
 *   P = A + t*(B-A), Q = C + s*(D-C)
 *   t = cross(C-A, D-C) / cross(B-A, D-C)
 *
 * Returns null if lines are parallel (cross product ≈ 0).
 */
export function lineLineIntersection(
  a: Point2D,
  b: Point2D,
  c: Point2D,
  d: Point2D
): Point2D | null {
  const ab = subtract(b, a);
  const cd = subtract(d, c);
  const denom = cross(ab, cd);
  if (Math.abs(denom) < 1e-10) return null;
  const t = cross(subtract(c, a), cd) / denom;
  return add(a, scale(ab, t));
}

/**
 * Intersection points of an infinite line (through A→B) with a circle (center, radius).
 *
 * Substitutes the parametric line P = A + t*(B-A) into the circle equation:
 *   |P - center|^2 = radius^2
 * Expands to quadratic in t: at^2 + bt + c = 0
 *
 * Returns 0, 1, or 2 intersection points.
 */
export function lineCircleIntersections(
  lineA: Point2D,
  lineB: Point2D,
  center: Point2D,
  radius: number
): Point2D[] {
  const d = subtract(lineB, lineA);
  const f = subtract(lineA, center);
  const a = dot(d, d);
  const b = 2 * dot(f, d);
  const c = dot(f, f) - radius * radius;
  let discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return [];
  discriminant = Math.sqrt(discriminant);
  const t1 = (-b - discriminant) / (2 * a);
  const t2 = (-b + discriminant) / (2 * a);
  const points: Point2D[] = [];
  points.push(add(lineA, scale(d, t1)));
  if (Math.abs(t2 - t1) > 1e-10) points.push(add(lineA, scale(d, t2)));
  return points;
}

/**
 * Bounding box of a set of points.
 * Returns { min, max } in world coordinates.
 */
export function boundingBox(points: readonly Point2D[]): {
  min: Point2D;
  max: Point2D;
} | null {
  if (points.length === 0) return null;
  let minX = points[0].x;
  let minY = points[0].y;
  let maxX = points[0].x;
  let maxY = points[0].y;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { min: { x: minX, y: minY }, max: { x: maxX, y: maxY } };
}

/** Convert degrees to radians. */
export function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Convert radians to degrees. */
export function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/**
 * Circumscribed circle of three non-collinear points.
 *
 * Finds center as the intersection of the perpendicular bisectors of p1→p2 and p2→p3:
 *   mid₁ = (p1+p2)/2,  dir₁ = (-dy₁₂, dx₁₂)   (perpendicular to segment)
 *   mid₂ = (p2+p3)/2,  dir₂ = (-dy₂₃, dx₂₃)
 *   center = lineLineIntersection(mid₁, mid₁+dir₁, mid₂, mid₂+dir₂)
 *
 * Returns null for collinear points (degenerate arc).
 */
export function circumscribedCircle(
  p1: Point2D,
  p2: Point2D,
  p3: Point2D
): { center: Point2D; radius: number } | null {
  const mid1: Point2D = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
  const mid2: Point2D = { x: (p2.x + p3.x) / 2, y: (p2.y + p3.y) / 2 };

  // Perpendicular direction to each segment
  const perp1: Point2D = { x: -(p2.y - p1.y), y: p2.x - p1.x };
  const perp2: Point2D = { x: -(p3.y - p2.y), y: p3.x - p2.x };

  const center = lineLineIntersection(
    mid1,
    { x: mid1.x + perp1.x, y: mid1.y + perp1.y },
    mid2,
    { x: mid2.x + perp2.x, y: mid2.y + perp2.y }
  );
  if (!center) return null;

  return { center, radius: distance(center, p1) };
}
