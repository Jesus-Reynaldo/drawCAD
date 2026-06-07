/** Every drawing entity has a unique ID, a layer, and a visual style. */
export interface EntityBase {
  readonly id: string;
  readonly layerId: string;
  style: EntityStyle;
}

export interface EntityStyle {
  color: string;
  lineWidth: number;
  lineDash?: number[];
  opacity?: number;
}

/** Immutable 2D point in world-space (engineering units, e.g. metres). */
export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export interface Line2D extends EntityBase {
  readonly type: "LINE";
  readonly start: Point2D;
  readonly end: Point2D;
}

export interface Polyline2D extends EntityBase {
  readonly type: "POLYLINE";
  readonly vertices: readonly Point2D[];
  readonly closed: boolean;
}

export interface Circle2D extends EntityBase {
  readonly type: "CIRCLE";
  readonly center: Point2D;
  readonly radius: number;
}

export interface Arc2D extends EntityBase {
  readonly type: "ARC";
  readonly center: Point2D;
  readonly radius: number;
  /** Start angle in radians (measured counter-clockwise from +X axis). */
  readonly startAngle: number;
  /** End angle in radians. */
  readonly endAngle: number;
}

export interface Ellipse2D extends EntityBase {
  readonly type: "ELLIPSE";
  readonly center: Point2D;
  readonly rx: number;
  readonly ry: number;
}

export type Entity = Line2D | Polyline2D | Circle2D | Arc2D | Ellipse2D;

export interface Layer {
  readonly id: string;
  name: string;
  color: string;
  visible: boolean;
  locked: boolean;
}

export const DEFAULT_STYLE: EntityStyle = {
  color: "#ffffff",
  lineWidth: 1,
};

export const DEFAULT_LAYER: Layer = {
  id: "0",
  name: "0",
  color: "#ffffff",
  visible: true,
  locked: false,
};
