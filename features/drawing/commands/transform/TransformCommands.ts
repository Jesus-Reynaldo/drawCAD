import type { Entity, Point2D } from "../../geometry/entities";

// ---------------------------------------------------------------------------
// Low-level point transforms (exported for preview use in Canvas)
// ---------------------------------------------------------------------------

export function translatePoint(p: Point2D, delta: Point2D): Point2D {
  return { x: p.x + delta.x, y: p.y + delta.y };
}

export function rotatePoint(p: Point2D, center: Point2D, angle: number): Point2D {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  return {
    x: center.x + cos * dx - sin * dy,
    y: center.y + sin * dx + cos * dy,
  };
}

export function scalePoint(p: Point2D, center: Point2D, factor: number): Point2D {
  return {
    x: center.x + (p.x - center.x) * factor,
    y: center.y + (p.y - center.y) * factor,
  };
}

export function mirrorPoint(p: Point2D, axisA: Point2D, axisB: Point2D): Point2D {
  const dx = axisB.x - axisA.x;
  const dy = axisB.y - axisA.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return p;
  const t = ((p.x - axisA.x) * dx + (p.y - axisA.y) * dy) / len2;
  const footX = axisA.x + t * dx;
  const footY = axisA.y + t * dy;
  return { x: 2 * footX - p.x, y: 2 * footY - p.y };
}

// ---------------------------------------------------------------------------
// Per-entity transforms (exported for preview use in Canvas)
// ---------------------------------------------------------------------------

export function translateEntity(e: Entity, delta: Point2D): Entity {
  switch (e.type) {
    case "LINE":
      return { ...e, start: translatePoint(e.start, delta), end: translatePoint(e.end, delta) };
    case "CIRCLE":
      return { ...e, center: translatePoint(e.center, delta) };
    case "ARC":
      return { ...e, center: translatePoint(e.center, delta) };
    case "POLYLINE":
      return { ...e, vertices: e.vertices.map((v) => translatePoint(v, delta)) };
    case "ELLIPSE":
      return { ...e, center: translatePoint(e.center, delta) };
  }
}

export function rotateEntity(e: Entity, center: Point2D, angle: number): Entity {
  const rp = (p: Point2D) => rotatePoint(p, center, angle);
  switch (e.type) {
    case "LINE":
      return { ...e, start: rp(e.start), end: rp(e.end) };
    case "CIRCLE":
      return { ...e, center: rp(e.center) };
    case "ARC":
      return {
        ...e,
        center: rp(e.center),
        startAngle: e.startAngle + angle,
        endAngle: e.endAngle + angle,
      };
    case "POLYLINE":
      return { ...e, vertices: e.vertices.map(rp) };
    case "ELLIPSE":
      return { ...e, center: rp(e.center) };
  }
}

export function scaleEntity(e: Entity, center: Point2D, factor: number): Entity {
  const sp = (p: Point2D) => scalePoint(p, center, factor);
  switch (e.type) {
    case "LINE":
      return { ...e, start: sp(e.start), end: sp(e.end) };
    case "CIRCLE":
      return { ...e, center: sp(e.center), radius: e.radius * Math.abs(factor) };
    case "ARC":
      return { ...e, center: sp(e.center), radius: e.radius * Math.abs(factor) };
    case "POLYLINE":
      return { ...e, vertices: e.vertices.map(sp) };
    case "ELLIPSE":
      return {
        ...e,
        center: sp(e.center),
        rx: e.rx * Math.abs(factor),
        ry: e.ry * Math.abs(factor),
      };
  }
}

export function mirrorEntity(e: Entity, axisA: Point2D, axisB: Point2D): Entity {
  const mp = (p: Point2D) => mirrorPoint(p, axisA, axisB);
  const axisAngle = Math.atan2(axisB.y - axisA.y, axisB.x - axisA.x);
  switch (e.type) {
    case "LINE":
      return { ...e, start: mp(e.start), end: mp(e.end) };
    case "CIRCLE":
      return { ...e, center: mp(e.center) };
    case "ARC": {
      const newCenter = mp(e.center);
      // Mirror flips arc orientation: reflect both angles about the axis angle
      const newStart = 2 * axisAngle - e.endAngle;
      const newEnd = 2 * axisAngle - e.startAngle;
      return { ...e, center: newCenter, startAngle: newStart, endAngle: newEnd };
    }
    case "POLYLINE":
      return { ...e, vertices: e.vertices.map(mp) };
    case "ELLIPSE":
      return { ...e, center: mp(e.center) };
  }
}

// ---------------------------------------------------------------------------
// High-level map operations
// ---------------------------------------------------------------------------

export function applyMove(
  entities: Map<string, Entity>,
  ids: Set<string>,
  delta: Point2D
): Map<string, Entity> {
  const result = new Map(entities);
  for (const id of ids) {
    const e = entities.get(id);
    if (e) result.set(id, translateEntity(e, delta));
  }
  return result;
}

export function applyCopy(
  entities: Map<string, Entity>,
  ids: Set<string>,
  delta: Point2D
): Entity[] {
  const out: Entity[] = [];
  for (const id of ids) {
    const e = entities.get(id);
    if (e) out.push({ ...translateEntity(e, delta), id: crypto.randomUUID() } as Entity);
  }
  return out;
}

export function applyRotate(
  entities: Map<string, Entity>,
  ids: Set<string>,
  center: Point2D,
  angle: number
): Map<string, Entity> {
  const result = new Map(entities);
  for (const id of ids) {
    const e = entities.get(id);
    if (e) result.set(id, rotateEntity(e, center, angle));
  }
  return result;
}

export function applyScale(
  entities: Map<string, Entity>,
  ids: Set<string>,
  center: Point2D,
  factor: number
): Map<string, Entity> {
  const result = new Map(entities);
  for (const id of ids) {
    const e = entities.get(id);
    if (e) result.set(id, scaleEntity(e, center, factor));
  }
  return result;
}

export function applyMirror(
  entities: Map<string, Entity>,
  ids: Set<string>,
  axisA: Point2D,
  axisB: Point2D
): Map<string, Entity> {
  const result = new Map(entities);
  for (const id of ids) {
    const e = entities.get(id);
    if (e) result.set(id, mirrorEntity(e, axisA, axisB));
  }
  return result;
}
