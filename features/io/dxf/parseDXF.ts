import type { Entity, EntityStyle, Layer, Point2D } from "@features/drawing/geometry/entities";
import { DEFAULT_STYLE } from "@features/drawing/geometry/entities";

// ---------------------------------------------------------------------------
// DXF layer color index → hex (AutoCAD ACI palette, most common entries)
// ---------------------------------------------------------------------------
const ACI: Record<number, string> = {
  1: "#FF0000", 2: "#FFFF00", 3: "#00FF00", 4: "#00FFFF",
  5: "#0000FF", 6: "#FF00FF", 7: "#FFFFFF", 8: "#808080",
  9: "#C0C0C0", 10: "#FF4040", 30: "#FF8000", 40: "#FFAA40",
  50: "#FFFF40", 60: "#80FF40", 70: "#40FF80", 80: "#40FFFF",
  90: "#4080FF", 100: "#8040FF", 110: "#FF40FF", 120: "#FF80FF",
  130: "#FF4080", 140: "#FF8080", 150: "#FFCC80", 160: "#FFD080",
  170: "#D0FF80", 180: "#80D080", 190: "#80D0D0", 200: "#80A0FF",
  210: "#A080FF", 220: "#D080FF", 230: "#FF80D0", 240: "#FF80A0",
  250: "#888888", 251: "#AAAAAA", 252: "#C0C0C0", 253: "#D8D8D8",
  254: "#F0F0F0", 255: "#FFFFFF",
};

function aciToHex(code: number): string {
  return ACI[code] ?? "#FFFFFF";
}

// ---------------------------------------------------------------------------
// Raw DXF tokeniser: produces [code, value] pairs
// ---------------------------------------------------------------------------
interface Pair { code: number; value: string }

function tokenise(text: string): Pair[] {
  const lines = text.split(/\r?\n/);
  const pairs: Pair[] = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = parseInt(lines[i].trim(), 10);
    const value = lines[i + 1].trim();
    if (!isNaN(code)) pairs.push({ code, value });
  }
  return pairs;
}

// ---------------------------------------------------------------------------
// Parse result
// ---------------------------------------------------------------------------
export interface DxfImportResult {
  entities: Entity[];
  layers: Layer[];
}

// ---------------------------------------------------------------------------
// Main parser
// ---------------------------------------------------------------------------
export function parseDXF(text: string): DxfImportResult {
  const pairs = tokenise(text);

  // Collect layers from TABLES section
  const layerMap = new Map<string, Layer>(); // name → Layer
  let inLayerTable = false;
  let curLayerName = "";
  let curLayerColor = "#FFFFFF";

  for (let i = 0; i < pairs.length; i++) {
    const { code, value } = pairs[i];
    if (code === 0 && value === "LAYER") { inLayerTable = true; curLayerName = ""; curLayerColor = "#FFFFFF"; }
    if (!inLayerTable) continue;
    if (code === 2 && curLayerName === "") curLayerName = value;
    if (code === 62) curLayerColor = aciToHex(Math.abs(parseInt(value, 10)));
    if (code === 0 && value !== "LAYER" && curLayerName) {
      // flush
      if (!layerMap.has(curLayerName)) {
        layerMap.set(curLayerName, {
          id: crypto.randomUUID(),
          name: curLayerName,
          color: curLayerColor,
          visible: true,
          locked: false,
        });
      }
      inLayerTable = false;
      curLayerName = "";
    }
  }

  // Ensure layer "0" always exists
  if (!layerMap.has("0")) {
    layerMap.set("0", { id: "0", name: "0", color: "#FFFFFF", visible: true, locked: false });
  }

  // Collect entities from ENTITIES section
  const entities: Entity[] = [];
  let inEntities = false;

  // Find ENTITIES section boundaries
  let start = -1;
  let end = pairs.length;
  for (let i = 0; i < pairs.length; i++) {
    if (pairs[i].code === 2 && pairs[i].value === "ENTITIES") { start = i + 1; }
    if (start !== -1 && pairs[i].code === 0 && pairs[i].value === "ENDSEC" && i > start) { end = i; break; }
  }

  if (start === -1) {
    // No ENTITIES section found — return empty
    return { entities: [], layers: [...layerMap.values()] };
  }

  const entityPairs = pairs.slice(start, end);

  function getLayerId(name: string): string {
    if (!layerMap.has(name)) {
      layerMap.set(name, {
        id: crypto.randomUUID(),
        name,
        color: "#FFFFFF",
        visible: true,
        locked: false,
      });
    }
    return layerMap.get(name)!.id;
  }

  function makeStyle(color: string, lineWidth = 1): EntityStyle {
    return { ...DEFAULT_STYLE, color: color || DEFAULT_STYLE.color, lineWidth };
  }

  // Split entity pairs into blocks by code 0
  const blocks: Pair[][] = [];
  let current: Pair[] = [];
  for (const p of entityPairs) {
    if (p.code === 0) {
      if (current.length > 0) blocks.push(current);
      current = [p];
    } else {
      current.push(p);
    }
  }
  if (current.length > 0) blocks.push(current);

  // Accumulate POLYLINE vertices
  let polylineBuffer: { layerName: string; flags: number; color: string } | null = null;
  let vertexBuffer: Point2D[] = [];

  for (const block of blocks) {
    const type = block[0]?.value ?? "";
    const get = (code: number) => block.find((p) => p.code === code)?.value ?? "";
    const getNum = (code: number, def = 0) => {
      const v = parseFloat(get(code));
      return isNaN(v) ? def : v;
    };

    const layerName = get(8) || "0";
    const colorCode = parseInt(get(62), 10);
    const color = isNaN(colorCode) ? (layerMap.get(layerName)?.color ?? "#FFFFFF") : aciToHex(Math.abs(colorCode));
    const layerId = getLayerId(layerName);
    const style = makeStyle(color);

    switch (type) {
      case "LINE": {
        entities.push({
          id: crypto.randomUUID(),
          type: "LINE",
          layerId,
          style,
          start: { x: getNum(10), y: getNum(20) },
          end:   { x: getNum(11), y: getNum(21) },
        });
        break;
      }

      case "CIRCLE": {
        entities.push({
          id: crypto.randomUUID(),
          type: "CIRCLE",
          layerId,
          style,
          center: { x: getNum(10), y: getNum(20) },
          radius: getNum(40),
        });
        break;
      }

      case "ARC": {
        entities.push({
          id: crypto.randomUUID(),
          type: "ARC",
          layerId,
          style,
          center:     { x: getNum(10), y: getNum(20) },
          radius:     getNum(40),
          startAngle: (getNum(50) * Math.PI) / 180,
          endAngle:   (getNum(51) * Math.PI) / 180,
        });
        break;
      }

      case "ELLIPSE": {
        // Group 11/21: major axis endpoint relative to center
        // Group 40: ratio of minor to major axis
        const cx = getNum(10);
        const cy = getNum(20);
        const majX = getNum(11);
        const majY = getNum(21);
        const ratio = getNum(40, 1);
        const rx = Math.hypot(majX, majY);
        const ry = rx * ratio;
        if (rx > 1e-9) {
          entities.push({
            id: crypto.randomUUID(),
            type: "ELLIPSE",
            layerId,
            style,
            center: { x: cx, y: cy },
            rx,
            ry,
          });
        }
        break;
      }

      case "LWPOLYLINE": {
        // All X coords (code 10) and Y coords (code 20) interleaved
        const flags = parseInt(get(70), 10) || 0;
        const closed = (flags & 1) === 1;
        const xs = block.filter((p) => p.code === 10).map((p) => parseFloat(p.value));
        const ys = block.filter((p) => p.code === 20).map((p) => parseFloat(p.value));
        const verts: Point2D[] = [];
        for (let i = 0; i < xs.length; i++) {
          verts.push({ x: isNaN(xs[i]) ? 0 : xs[i], y: isNaN(ys[i]) ? 0 : ys[i] });
        }
        if (verts.length >= 2) {
          entities.push({
            id: crypto.randomUUID(),
            type: "POLYLINE",
            layerId,
            style,
            vertices: verts,
            closed,
          });
        }
        break;
      }

      case "POLYLINE": {
        // Old-style POLYLINE: vertices follow in VERTEX blocks
        const flags = parseInt(get(70), 10) || 0;
        polylineBuffer = { layerName, flags, color };
        vertexBuffer = [];
        break;
      }

      case "VERTEX": {
        if (polylineBuffer) {
          vertexBuffer.push({ x: getNum(10), y: getNum(20) });
        }
        break;
      }

      case "SEQEND": {
        if (polylineBuffer && vertexBuffer.length >= 2) {
          const closed = (polylineBuffer.flags & 1) === 1;
          const lid = getLayerId(polylineBuffer.layerName);
          entities.push({
            id: crypto.randomUUID(),
            type: "POLYLINE",
            layerId: lid,
            style: makeStyle(polylineBuffer.color),
            vertices: [...vertexBuffer],
            closed,
          });
        }
        polylineBuffer = null;
        vertexBuffer = [];
        break;
      }
    }
  }

  void inEntities; // suppress unused var

  return {
    entities,
    layers: [...layerMap.values()],
  };
}
