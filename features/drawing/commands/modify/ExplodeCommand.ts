import type { Entity, Line2D, Polyline2D } from "../../geometry/entities";
import { buildLine } from "../draw/DrawLineCommand";

/**
 * Decomposes a POLYLINE into individual LINE entities (one per segment).
 * Returns null for atomic types (LINE, CIRCLE, ARC, ELLIPSE).
 */
export function explodeEntity(entity: Entity, layerId: string): Line2D[] | null {
  if (entity.type !== "POLYLINE") return null;
  const e = entity as Polyline2D;
  if (e.vertices.length < 2) return null;

  const lines: Line2D[] = [];
  for (let i = 0; i + 1 < e.vertices.length; i++) {
    lines.push(buildLine(e.vertices[i], e.vertices[i + 1], layerId, e.style));
  }
  if (e.closed && e.vertices.length >= 3) {
    lines.push(buildLine(e.vertices[e.vertices.length - 1], e.vertices[0], layerId, e.style));
  }
  return lines;
}

/**
 * Explodes all selected entities that can be decomposed.
 * Returns the new LINE entities to add and the IDs of the source entities to remove.
 */
export function explodeSelection(
  entities: Map<string, Entity>,
  ids: Set<string>,
  layerId: string,
): { added: Entity[]; removedIds: string[] } {
  const added: Entity[] = [];
  const removedIds: string[] = [];

  for (const id of ids) {
    const e = entities.get(id);
    if (!e) continue;
    const lines = explodeEntity(e, layerId);
    if (lines && lines.length > 0) {
      added.push(...lines);
      removedIds.push(id);
    }
  }

  return { added, removedIds };
}
