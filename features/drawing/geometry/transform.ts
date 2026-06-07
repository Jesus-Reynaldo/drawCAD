import type { Point2D } from "./entities";

/**
 * Describes the current viewport: how world-space maps to screen-space.
 *
 * Screen = World * scale + offset
 *   screenX = worldX * scale + offsetX
 *   screenY = worldY * scale + offsetY   (Y grows downward in screen-space)
 */
export interface Viewport {
  offsetX: number;
  offsetY: number;
  scale: number;
}

/**
 * Convert a world-space point (engineering units) to a screen-space point (pixels).
 *
 * Formula:
 *   screenX = worldX * scale + offsetX
 *   screenY = worldY * scale + offsetY
 */
export function worldToScreen(point: Point2D, viewport: Viewport): Point2D {
  return {
    x: point.x * viewport.scale + viewport.offsetX,
    y: point.y * viewport.scale + viewport.offsetY,
  };
}

/**
 * Convert a screen-space point (pixels) to a world-space point (engineering units).
 *
 * Inverse of worldToScreen:
 *   worldX = (screenX - offsetX) / scale
 *   worldY = (screenY - offsetY) / scale
 */
export function screenToWorld(point: Point2D, viewport: Viewport): Point2D {
  return {
    x: (point.x - viewport.offsetX) / viewport.scale,
    y: (point.y - viewport.offsetY) / viewport.scale,
  };
}

/**
 * Compute the new viewport after zooming by `factor` centered on `cursorScreen`.
 *
 * To keep the world point under the cursor fixed:
 *   worldCursor = (cursorScreen - offset) / scale          [before zoom]
 *   newOffset   = cursorScreen - worldCursor * newScale     [after zoom]
 */
export function zoomAtPoint(
  viewport: Viewport,
  cursorScreen: Point2D,
  factor: number,
  minScale = 0.001,
  maxScale = 1000
): Viewport {
  const newScale = Math.min(maxScale, Math.max(minScale, viewport.scale * factor));
  const worldCursorX = (cursorScreen.x - viewport.offsetX) / viewport.scale;
  const worldCursorY = (cursorScreen.y - viewport.offsetY) / viewport.scale;
  return {
    scale: newScale,
    offsetX: cursorScreen.x - worldCursorX * newScale,
    offsetY: cursorScreen.y - worldCursorY * newScale,
  };
}

/**
 * Compute the new viewport after panning by a screen-space delta.
 *
 * Pan adds the pixel delta directly to the offset:
 *   newOffset = offset + delta
 */
export function panViewport(viewport: Viewport, deltaScreen: Point2D): Viewport {
  return {
    ...viewport,
    offsetX: viewport.offsetX + deltaScreen.x,
    offsetY: viewport.offsetY + deltaScreen.y,
  };
}

/** Convert a world-space length (e.g. 1 metre) to pixels. */
export function worldLengthToScreen(length: number, viewport: Viewport): number {
  return length * viewport.scale;
}
