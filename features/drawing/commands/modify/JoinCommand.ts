import type { Entity, Line2D, Polyline2D, Point2D } from "../../geometry/entities";
import { buildPolyline } from "../draw/DrawPolylineCommand";

const TOLERANCE = 1e-6;

function ptEq(a: Point2D, b: Point2D): boolean {
  return Math.abs(a.x - b.x) < TOLERANCE && Math.abs(a.y - b.y) < TOLERANCE;
}

/**
 * Joins selected LINE entities that share endpoints into POLYLINE entities.
 * Uses a graph traversal to find connected chains.
 * Lines that are isolated (no neighbor within tolerance) are NOT consumed.
 */
export function joinLines(
  entities: Map<string, Entity>,
  ids: Set<string>,
  layerId: string,
): { polylines: Polyline2D[]; consumedLineIds: string[] } {
  // Collect only LINE entities from the selection
  const lines: Line2D[] = [];
  for (const id of ids) {
    const e = entities.get(id);
    if (e && e.type === "LINE") lines.push(e as Line2D);
  }

  if (lines.length < 2) return { polylines: [], consumedLineIds: [] };

  // Build adjacency: for each line, which other lines connect (and in which orientation)?
  // Each directed edge: { lineIdx, reversed }
  // A line connects to another if: end→start or end→end (reversed) etc.
  type DirEdge = { idx: number; reversed: boolean };
  const adj: DirEdge[][] = lines.map(() => []);

  for (let i = 0; i < lines.length; i++) {
    for (let j = 0; j < lines.length; j++) {
      if (i === j) continue;
      const a = lines[i];
      const b = lines[j];
      // a.end connects to b.start (forward)
      if (ptEq(a.end, b.start)) adj[i].push({ idx: j, reversed: false });
      // a.end connects to b.end (b reversed)
      if (ptEq(a.end, b.end)) adj[i].push({ idx: j, reversed: true });
    }
  }

  const visited = new Set<number>();
  const polylines: Polyline2D[] = [];
  const consumedLineIds: string[] = [];

  // Find start nodes: lines that have no incoming edge at their START point
  // (i.e., lines[i].start is not connected from any other line's end)
  function isStartNode(idx: number): boolean {
    const a = lines[idx];
    for (let j = 0; j < lines.length; j++) {
      if (j === idx) continue;
      const b = lines[j];
      if (ptEq(b.end, a.start)) return false;
      if (ptEq(b.start, a.start)) return false; // b reversed ending at a.start
    }
    return true;
  }

  // DFS chain traversal from a given directed start
  function traverseChain(startIdx: number, startReversed: boolean): number[] {
    const chain: number[] = [startIdx];
    visited.add(startIdx);
    let curIdx = startIdx;
    let curReversed = startReversed;

    while (true) {
      // Current line's "exit" end:
      // If not reversed: we traversed start→end, so exit point is end
      // If reversed: we traversed end→start, so exit point is start
      const curLine = lines[curIdx];
      const exitPt = curReversed ? curLine.start : curLine.end;

      // Find a neighbor that starts from exitPt
      let found = false;
      for (const neighbor of adj[curIdx]) {
        if (visited.has(neighbor.idx)) continue;
        const nLine = lines[neighbor.idx];
        // The connection: curLine.end → neighbor start
        // adj[curIdx] already encodes this correctly for forward; but we need to verify exit
        const nEntry = neighbor.reversed ? nLine.end : nLine.start;
        if (ptEq(exitPt, nEntry)) {
          visited.add(neighbor.idx);
          chain.push(neighbor.idx);
          curIdx = neighbor.idx;
          curReversed = neighbor.reversed;
          found = true;
          break;
        }
      }
      if (!found) break;
    }
    return chain;
  }

  // Try to start chains from each unvisited line
  const startCandidates = lines
    .map((_, i) => i)
    .filter(isStartNode);

  // First, traverse from natural start nodes
  for (const si of startCandidates) {
    if (visited.has(si)) continue;
    const chain = traverseChain(si, false);
    if (chain.length >= 2) {
      // Build vertex array
      const vertices: Point2D[] = [];
      for (let k = 0; k < chain.length; k++) {
        const l = lines[chain[k]];
        // Determine if this link was reversed
        // The first one is never reversed (startReversed = false for start candidates)
        // Subsequent ones: check if start or end was the entry point
        if (k === 0) {
          vertices.push({ ...l.start });
          if (k === chain.length - 1) vertices.push({ ...l.end });
        } else {
          // Determine orientation by checking which end connects to previous vertex
          const prevExit = vertices[vertices.length - 1];
          if (ptEq(l.start, prevExit)) {
            vertices.push({ ...l.end });
          } else {
            vertices.push({ ...l.start });
          }
        }
      }
      const poly = buildPolyline(vertices, layerId, false, lines[chain[0]].style);
      if (poly) {
        polylines.push(poly);
        chain.forEach((i) => consumedLineIds.push(lines[i].id));
      }
    }
  }

  // Handle any remaining unvisited lines that form loops or were missed
  for (let i = 0; i < lines.length; i++) {
    if (visited.has(i)) continue;
    const chain = traverseChain(i, false);
    if (chain.length >= 2) {
      const vertices: Point2D[] = [];
      for (let k = 0; k < chain.length; k++) {
        const l = lines[chain[k]];
        if (k === 0) {
          vertices.push({ ...l.start });
          if (k === chain.length - 1) vertices.push({ ...l.end });
        } else {
          const prevExit = vertices[vertices.length - 1];
          if (ptEq(l.start, prevExit)) {
            vertices.push({ ...l.end });
          } else {
            vertices.push({ ...l.start });
          }
        }
      }
      const poly = buildPolyline(vertices, layerId, false, lines[chain[0]].style);
      if (poly) {
        polylines.push(poly);
        chain.forEach((i2) => consumedLineIds.push(lines[i2].id));
      }
    }
  }

  return { polylines, consumedLineIds };
}
