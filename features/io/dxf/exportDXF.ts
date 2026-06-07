import type { Entity, Layer, Line2D, Circle2D, Arc2D, Polyline2D, Ellipse2D } from "@features/drawing/geometry/entities";

const RAD2DEG = 180 / Math.PI;

// ---------------------------------------------------------------------------
// Hex → AutoCAD Color Index (ACI) approximation
// ---------------------------------------------------------------------------
const ACI_PALETTE: [number, number, number, number][] = [
  [1,  255, 0,   0  ],
  [2,  255, 255, 0  ],
  [3,  0,   255, 0  ],
  [4,  0,   255, 255],
  [5,  0,   0,   255],
  [6,  255, 0,   255],
  [7,  255, 255, 255],
  [8,  128, 128, 128],
  [9,  192, 192, 192],
  [30, 255, 128, 0  ],
  [40, 255, 170, 64 ],
  [50, 255, 255, 64 ],
  [60, 128, 255, 64 ],
  [70, 64,  255, 128],
  [80, 64,  255, 255],
  [90, 64,  128, 255],
  [100,128, 64,  255],
  [110,255, 64,  255],
  [120,255, 128, 255],
  [130,255, 64,  128],
  [140,255, 128, 128],
  [250,136, 136, 136],
  [251,170, 170, 170],
  [252,192, 192, 192],
  [253,216, 216, 216],
  [254,240, 240, 240],
  [255,255, 255, 255],
];

function hexToAci(hex: string): number {
  const h = hex.replace("#", "");
  if (h.length < 6) return 7;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  let best = 7;
  let bestDist = Infinity;
  for (const [idx, pr, pg, pb] of ACI_PALETTE) {
    const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
    if (d < bestDist) { bestDist = d; best = idx; }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Entity serialisers
// ---------------------------------------------------------------------------

function dxfLine(e: Line2D, layer: string): string {
  return [
    "0", "LINE",
    "8", layer,
    "62", "256",           // BYLAYER colour
    "10", e.start.x.toFixed(6),
    "20", e.start.y.toFixed(6),
    "30", "0.0",
    "11", e.end.x.toFixed(6),
    "21", e.end.y.toFixed(6),
    "31", "0.0",
  ].join("\n");
}

function dxfCircle(e: Circle2D, layer: string): string {
  return [
    "0", "CIRCLE",
    "8", layer,
    "62", "256",
    "10", e.center.x.toFixed(6),
    "20", e.center.y.toFixed(6),
    "30", "0.0",
    "40", e.radius.toFixed(6),
  ].join("\n");
}

function dxfArc(e: Arc2D, layer: string): string {
  let startDeg = ((e.startAngle * RAD2DEG) % 360 + 360) % 360;
  let endDeg   = ((e.endAngle   * RAD2DEG) % 360 + 360) % 360;
  return [
    "0", "ARC",
    "8", layer,
    "62", "256",
    "10", e.center.x.toFixed(6),
    "20", e.center.y.toFixed(6),
    "30", "0.0",
    "40", e.radius.toFixed(6),
    "50", startDeg.toFixed(6),
    "51", endDeg.toFixed(6),
  ].join("\n");
}

function dxfPolyline(e: Polyline2D, layer: string): string {
  const lines: string[] = [
    "0", "LWPOLYLINE",
    "8", layer,
    "62", "256",
    "90", String(e.vertices.length),
    "70", e.closed ? "1" : "0",
  ];
  for (const v of e.vertices) {
    lines.push("10", v.x.toFixed(6));
    lines.push("20", v.y.toFixed(6));
  }
  return lines.join("\n");
}

function dxfEllipse(e: Ellipse2D, layer: string): string {
  const majorAxis = Math.max(e.rx, e.ry);
  const ratio     = Math.min(e.rx, e.ry) / majorAxis;
  return [
    "0", "ELLIPSE",
    "8", layer,
    "62", "256",
    "10", e.center.x.toFixed(6),
    "20", e.center.y.toFixed(6),
    "30", "0.0",
    "11", majorAxis.toFixed(6),
    "21", "0.0",
    "31", "0.0",
    "40", ratio.toFixed(6),
    "41", "0.0",
    "42", (2 * Math.PI).toFixed(6),
  ].join("\n");
}

// ---------------------------------------------------------------------------
// TABLES section builder
// ---------------------------------------------------------------------------

function buildTablesSection(layers: Layer[]): string {
  const lines: string[] = [
    "0", "SECTION",
    "2", "TABLES",

    // LTYPE table — just CONTINUOUS
    "0", "TABLE",
    "2", "LTYPE",
    "70", "1",
    "0", "LTYPE",
    "2", "CONTINUOUS",
    "70", "0",
    "3", "Solid line",
    "72", "65",
    "73", "0",
    "40", "0.0",
    "0", "ENDTAB",

    // LAYER table
    "0", "TABLE",
    "2", "LAYER",
    "70", String(layers.length),
  ];

  for (const layer of layers) {
    const aci  = hexToAci(layer.color);
    // Negative ACI = layer off, positive = layer on
    const colorCode = layer.visible ? aci : -aci;
    lines.push(
      "0", "LAYER",
      "2", layer.name,
      "70", "0",              // flags (0 = normal)
      "62", String(colorCode),
      "6", "CONTINUOUS",
    );
  }

  lines.push("0", "ENDTAB", "0", "ENDSEC");
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Generate a DXF R12 string from entities + full layer definitions.
 * `layerNames` maps layer ID → layer name.
 * `layers` is the full layer array from the store (for TABLES section).
 */
export function generateDXF(
  entities: Map<string, Entity>,
  layerNames: Record<string, string> = {},
  layers: Layer[] = [],
): string {
  const sections: string[] = [];

  // HEADER
  sections.push([
    "0", "SECTION",
    "2", "HEADER",
    "9", "$ACADVER",
    "1", "AC1015",          // R2000 — supports LWPOLYLINE
    "9", "$INSUNITS",
    "70", "4",             // Millimetres
    "0", "ENDSEC",
  ].join("\n"));

  // TABLES
  if (layers.length > 0) {
    sections.push(buildTablesSection(layers));
  }

  // ENTITIES
  const entityLines: string[] = ["0", "SECTION", "2", "ENTITIES"];
  for (const entity of entities.values()) {
    const layer = layerNames[entity.layerId] ?? entity.layerId;
    switch (entity.type) {
      case "LINE":     entityLines.push(dxfLine(entity as Line2D, layer));         break;
      case "CIRCLE":   entityLines.push(dxfCircle(entity as Circle2D, layer));     break;
      case "ARC":      entityLines.push(dxfArc(entity as Arc2D, layer));           break;
      case "POLYLINE": entityLines.push(dxfPolyline(entity as Polyline2D, layer)); break;
      case "ELLIPSE":  entityLines.push(dxfEllipse(entity as Ellipse2D, layer));   break;
    }
  }
  entityLines.push("0", "ENDSEC");
  sections.push(entityLines.join("\n"));

  sections.push("0\nEOF");
  return sections.join("\n");
}

/** Trigger a browser download of the DXF file. */
export function downloadDXF(content: string, filename = "drawing.dxf") {
  const blob = new Blob([content], { type: "application/dxf" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
