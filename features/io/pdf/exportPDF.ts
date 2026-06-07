import jsPDF from "jspdf";
import type { Entity, Layer } from "@features/drawing/geometry/entities";
import { renderEntities, computeBBox } from "./renderToCanvas";

/* ─── Paper sizes (mm) ─────────────────────────────────────────── */
export const PAPER_SIZES = {
  A4:      { w: 297, h: 210 },   // landscape dimensions
  A3:      { w: 420, h: 297 },
  Letter:  { w: 279.4, h: 215.9 },
  Tabloid: { w: 431.8, h: 279.4 },
} as const;

export type PaperSize = keyof typeof PAPER_SIZES;

export interface PlotOptions {
  paperSize: PaperSize;
  orientation: "landscape" | "portrait";
  scale: "fit" | number;          // number = world-units per mm
  monochrome: boolean;
  includeTitleBlock: boolean;
  title: string;
  drawingNumber: string;
  author: string;
  revision: string;
}

export const DEFAULT_PLOT_OPTIONS: PlotOptions = {
  paperSize: "A4",
  orientation: "landscape",
  scale: "fit",
  monochrome: true,
  includeTitleBlock: true,
  title: "Untitled",
  drawingNumber: "",
  author: "",
  revision: "A",
};

/* ─── Constants (mm) ─────────────────────────────────────────────── */
const MARGIN          = 10;    // outer margin
const BORDER_INSET    = 5;     // inner border inset from margin
const TITLE_H         = 40;    // title block height
const TITLE_R_W       = 90;    // right section of title block

/* ─── Main export function ──────────────────────────────────────── */
export async function exportDrawingToPDF(
  entities: Map<string, Entity>,
  layers: Layer[],
  opts: PlotOptions,
): Promise<void> {
  const ps = PAPER_SIZES[opts.paperSize];
  const isLandscape = opts.orientation === "landscape";
  const pageW = isLandscape ? ps.w : ps.h;
  const pageH = isLandscape ? ps.h : ps.w;

  // Drawing area inside the title block and margin
  const titleBlockH = opts.includeTitleBlock ? TITLE_H : 0;
  const drawAreaX = MARGIN + BORDER_INSET;
  const drawAreaY = MARGIN + BORDER_INSET;
  const drawAreaW = pageW - 2 * MARGIN - 2 * BORDER_INSET;
  const drawAreaH = pageH - 2 * MARGIN - 2 * BORDER_INSET - titleBlockH;

  // Render entities to an offscreen canvas
  const dpi = 150;
  const mmToPx = dpi / 25.4;
  const canvasW = Math.round(drawAreaW * mmToPx);
  const canvasH = Math.round(drawAreaH * mmToPx);

  const offscreen = document.createElement("canvas");
  offscreen.width  = canvasW;
  offscreen.height = canvasH;
  const ctx = offscreen.getContext("2d")!;

  // White background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvasW, canvasH);

  const layerMap = new Map<string, Layer>(layers.map((l) => [l.id, l]));

  if (entities.size > 0) {
    const bbox = computeBBox(entities);
    if (bbox) {
      const worldW = bbox.maxX - bbox.minX;
      const worldH = bbox.maxY - bbox.minY;

      let scale: number;
      if (opts.scale === "fit") {
        const padding = 0.92; // 8% breathing room
        scale = Math.min(
          (canvasW / worldW) * padding,
          (canvasH / worldH) * padding,
        );
      } else {
        // opts.scale is world-units per mm → px per world-unit
        scale = (opts.scale * mmToPx);
      }

      // Center the drawing
      const centerX = canvasW / 2;
      const centerY = canvasH / 2;
      const midWorldX = (bbox.minX + bbox.maxX) / 2;
      const midWorldY = (bbox.minY + bbox.maxY) / 2;

      const vp = {
        scale,
        offsetX: centerX - midWorldX * scale,
        offsetY: centerY + midWorldY * scale,
      };

      renderEntities(ctx, entities, vp, {
        monochrome: opts.monochrome,
        layers: layerMap,
        defaultLineWidth: 1,
      });
    }
  }

  // Create jsPDF (landscape, mm)
  const doc = new jsPDF({
    orientation: opts.orientation,
    unit: "mm",
    format: [pageW, pageH],
  });

  // ── Drawing image ──
  const imgData = offscreen.toDataURL("image/png", 1.0);
  doc.addImage(imgData, "PNG", drawAreaX, drawAreaY, drawAreaW, drawAreaH);

  // ── Outer frame ──
  doc.setDrawColor(0);
  doc.setLineWidth(0.35);
  doc.rect(MARGIN, MARGIN, pageW - 2 * MARGIN, pageH - 2 * MARGIN);

  // ── Inner border (double-line effect) ──
  doc.setLineWidth(0.18);
  doc.rect(
    MARGIN + BORDER_INSET,
    MARGIN + BORDER_INSET,
    pageW - 2 * MARGIN - 2 * BORDER_INSET,
    pageH - 2 * MARGIN - 2 * BORDER_INSET,
  );

  // ── Drawing area border (around the image) ──
  doc.setLineWidth(0.25);
  doc.rect(drawAreaX, drawAreaY, drawAreaW, drawAreaH);

  // ── Title block ──
  if (opts.includeTitleBlock) {
    drawTitleBlock(doc, opts, pageW, pageH);
  }

  // ── Scale notation (bottom-left of drawing area) ──
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.setTextColor(100);
  const scaleLabel = opts.scale === "fit"
    ? "SCALE: FIT"
    : `SCALE: 1:${(1 / (opts.scale as number)).toFixed(0)}`;
  doc.text(scaleLabel, drawAreaX + 2, drawAreaY + drawAreaH - 2);
  doc.setTextColor(0);

  // ── Fold marks (A4/A3 style) ──
  drawFoldMarks(doc, pageW, pageH, opts.paperSize);

  // Save
  const filename = `${opts.title.replace(/\s+/g, "_") || "drawing"}_${opts.paperSize}.pdf`;
  doc.save(filename);
}

/* ─── Title block ───────────────────────────────────────────────── */
function drawTitleBlock(
  doc: jsPDF,
  opts: PlotOptions,
  pageW: number,
  pageH: number,
): void {
  const blockY    = pageH - MARGIN - BORDER_INSET - TITLE_H;
  const blockX    = MARGIN + BORDER_INSET;
  const blockW    = pageW - 2 * MARGIN - 2 * BORDER_INSET;
  const rowH      = TITLE_H / 4;
  const rightX    = blockX + blockW - TITLE_R_W;
  const midX      = blockX + (blockW - TITLE_R_W) / 2;

  doc.setLineWidth(0.25);
  doc.setDrawColor(0);

  // Outer title block box
  doc.rect(blockX, blockY, blockW, TITLE_H);

  // Vertical dividers
  doc.line(rightX, blockY, rightX, blockY + TITLE_H);
  doc.line(midX, blockY, midX, blockY + TITLE_H);

  // Horizontal rows
  for (let r = 1; r < 4; r++) {
    doc.line(blockX, blockY + r * rowH, blockX + blockW, blockY + r * rowH);
  }

  // Right column — sub-dividers
  const rhMid = rightX + TITLE_R_W / 2;
  doc.line(rhMid, blockY + rowH, rhMid, blockY + TITLE_H);

  // ── Labels (gray, tiny) ──
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(120);

  const labelPad = 1.2;

  // Left column headers
  doc.text("COMPANY / PROJECT", blockX + labelPad, blockY + labelPad + 3.5);
  doc.text("DRAWN",    blockX + labelPad, blockY + rowH + labelPad + 3.5);
  doc.text("CHECKED",  blockX + labelPad, blockY + 2 * rowH + labelPad + 3.5);
  doc.text("APPROVED", blockX + labelPad, blockY + 3 * rowH + labelPad + 3.5);

  // Center column headers
  doc.text("DRAWING TITLE", midX + labelPad, blockY + labelPad + 3.5);
  doc.text("DESCRIPTION",   midX + labelPad, blockY + rowH + labelPad + 3.5);

  // Right column headers
  doc.text("DWG NO.",  rightX + labelPad, blockY + labelPad + 3.5);
  doc.text("SCALE",    rightX + labelPad, blockY + rowH + labelPad + 3.5);
  doc.text("SHEET",    rightX + labelPad, blockY + 2 * rowH + labelPad + 3.5);
  doc.text("REV",      rhMid  + labelPad, blockY + labelPad + 3.5);
  doc.text("DATE",     rhMid  + labelPad, blockY + rowH + labelPad + 3.5);

  // ── Values (black, normal size) ──
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(0);

  const valY = (row: number) => blockY + row * rowH + rowH * 0.65;

  // Center column: title
  doc.setFontSize(10);
  doc.text(opts.title || "Untitled", midX + labelPad, valY(0), { maxWidth: blockW - TITLE_R_W - 5 });

  // Right column values
  doc.setFontSize(8);
  doc.text(opts.drawingNumber || "—",    rightX + labelPad, valY(0), { maxWidth: TITLE_R_W / 2 - 2 });
  doc.text(opts.revision || "A",         rhMid  + labelPad, valY(0), { maxWidth: TITLE_R_W / 2 - 2 });

  const scaleText = "1:1";
  doc.text(scaleText, rightX + labelPad, valY(1), { maxWidth: TITLE_R_W / 2 - 2 });

  const dateStr = new Date().toLocaleDateString("en", { day: "2-digit", month: "short", year: "numeric" });
  doc.text(dateStr, rhMid + labelPad, valY(1), { maxWidth: TITLE_R_W / 2 - 2 });
  doc.text("1 / 1",  rightX + labelPad, valY(2), { maxWidth: TITLE_R_W - 2 });

  // Left: drawn by
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.text(opts.author || "—", blockX + labelPad + 22, valY(1));

  // drawCAD watermark (bottom-right corner of title block)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6);
  doc.setTextColor(160);
  doc.text("drawCAD", rightX + labelPad, blockY + TITLE_H - 2);
  doc.setTextColor(0);
}

/* ─── Fold marks ──────────────────────────────────────────────────── */
function drawFoldMarks(
  doc: jsPDF,
  pageW: number,
  pageH: number,
  paperSize: PaperSize,
): void {
  if (paperSize !== "A4" && paperSize !== "A3") return;
  doc.setDrawColor(180);
  doc.setLineWidth(0.1);
  const markLen = 3;
  // 4 corners
  const corners: [number, number][] = [
    [MARGIN, MARGIN],
    [pageW - MARGIN, MARGIN],
    [pageW - MARGIN, pageH - MARGIN],
    [MARGIN, pageH - MARGIN],
  ];
  corners.forEach(([cx, cy]) => {
    // small tick marks at each corner
    doc.line(cx - markLen, cy, cx + markLen, cy);
    doc.line(cx, cy - markLen, cx, cy + markLen);
  });
  doc.setDrawColor(0);
}
