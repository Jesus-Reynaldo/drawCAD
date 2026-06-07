import type { Entity, Point2D } from "../../geometry/entities";

/**
 * Applies the alignment transform that maps the source vector (s1→s2)
 * onto the target vector (t1→t2), then updates all selected entities.
 *
 * Steps applied to each point:
 *   1. Translate so s1 is at origin
 *   2. Rotate by (angle_t - angle_s)
 *   3. If withScale: scale by |t1-t2| / |s1-s2|
 *   4. Translate to t1
 */
export function applyAlign(
  entities: Map<string, Entity>,
  ids: Set<string>,
  s1: Point2D,
  s2: Point2D,
  t1: Point2D,
  t2: Point2D,
  withScale: boolean,
): Map<string, Entity> {
  const angleS = Math.atan2(s2.y - s1.y, s2.x - s1.x);
  const angleT = Math.atan2(t2.y - t1.y, t2.x - t1.x);
  const rotation = angleT - angleS;

  const distS = Math.hypot(s2.x - s1.x, s2.y - s1.y);
  const distT = Math.hypot(t2.x - t1.x, t2.y - t1.y);
  const scaleFactor = withScale && distS > 1e-9 ? distT / distS : 1;

  function transformPt(p: Point2D): Point2D {
    // 1. Bring s1 to origin
    let q: Point2D = { x: p.x - s1.x, y: p.y - s1.y };
    // 2. Rotate
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    q = { x: cos * q.x - sin * q.y, y: sin * q.x + cos * q.y };
    // 3. Scale
    if (withScale) q = { x: q.x * scaleFactor, y: q.y * scaleFactor };
    // 4. Translate to t1
    return { x: q.x + t1.x, y: q.y + t1.y };
  }

  function transformEntity(e: Entity): Entity {
    switch (e.type) {
      case "LINE":
        return { ...e, start: transformPt(e.start), end: transformPt(e.end) };
      case "CIRCLE":
        return {
          ...e,
          center: transformPt(e.center),
          radius: withScale ? e.radius * scaleFactor : e.radius,
        };
      case "ARC":
        return {
          ...e,
          center: transformPt(e.center),
          radius: withScale ? e.radius * scaleFactor : e.radius,
          startAngle: e.startAngle + rotation,
          endAngle: e.endAngle + rotation,
        };
      case "POLYLINE":
        return { ...e, vertices: e.vertices.map(transformPt) };
      case "ELLIPSE":
        return {
          ...e,
          center: transformPt(e.center),
          rx: withScale ? e.rx * scaleFactor : e.rx,
          ry: withScale ? e.ry * scaleFactor : e.ry,
        };
    }
  }

  const next = new Map(entities);
  for (const id of ids) {
    const e = next.get(id);
    if (e) next.set(id, transformEntity(e));
  }
  return next;
}
