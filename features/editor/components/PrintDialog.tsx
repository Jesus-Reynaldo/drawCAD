"use client";

import { useState, useCallback } from "react";
import {
  exportDrawingToPDF,
  PAPER_SIZES,
  DEFAULT_PLOT_OPTIONS,
  type PlotOptions,
  type PaperSize,
} from "@features/io/pdf/exportPDF";
import { useEntityStore } from "@store/drawing/useEntityStore";
import { useLayerStore } from "@store/drawing/useLayerStore";

interface Props {
  projectName: string;
  onClose: () => void;
}

/* ─── Helpers ──────────────────────────────────────────────────────── */
function Field({
  label, value, onChange, placeholder,
}: {
  label: string; value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={{ fontSize: 9, fontFamily: "var(--font-mono)", letterSpacing: "0.10em", textTransform: "uppercase", color: "var(--text-disabled)" }}>
        {label}
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? label}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          background: "var(--bg-base)",
          border: `1px solid ${focused ? "var(--accent)" : "var(--border-faint)"}`,
          borderRadius: 5,
          padding: "5px 8px",
          fontSize: 12,
          fontFamily: "var(--font-ui)",
          color: "var(--text-primary)",
          outline: "none",
          transition: "border-color 0.1s",
          width: "100%",
          boxSizing: "border-box",
        }}
      />
    </div>
  );
}

function Chip({
  label, active, onClick, wide,
}: {
  label: string; active: boolean; onClick: () => void; wide?: boolean;
}) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: wide ? "5px 12px" : "5px 10px",
        borderRadius: 6,
        border: `1px solid ${active ? "var(--accent)" : hov ? "var(--border-subtle)" : "var(--border-faint)"}`,
        background: active ? "var(--accent-dim)" : hov ? "var(--bg-hover)" : "transparent",
        color: active ? "var(--accent-text)" : hov ? "var(--text-primary)" : "var(--text-secondary)",
        fontSize: 11,
        fontFamily: "var(--font-ui)",
        fontWeight: active ? 600 : 400,
        cursor: "pointer",
        transition: "all 0.1s",
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </button>
  );
}

/* ─── Paper preview thumbnail ──────────────────────────────────────── */
function PagePreview({
  paperSize, orientation, includeTitleBlock,
}: {
  paperSize: PaperSize; orientation: "landscape" | "portrait"; includeTitleBlock: boolean;
}) {
  const ps = PAPER_SIZES[paperSize];
  const isLand = orientation === "landscape";
  const w = isLand ? ps.w : ps.h;
  const h = isLand ? ps.h : ps.w;
  const aspect = w / h;

  const boxW = 140;
  const boxH = boxW / aspect;
  const scale = boxW / w;

  const margin = 10 * scale;
  const inset  = 5  * scale;
  const titleH = includeTitleBlock ? 40 * scale : 0;

  const borderX = margin + inset;
  const borderY = margin + inset;
  const borderW = boxW - 2 * (margin + inset);
  const borderH = boxH - 2 * (margin + inset);

  const drawH = borderH - titleH;

  // Title block columns
  const rightW  = 90  * scale;
  const midSplitX = borderX + (borderW - rightW) / 2;
  const rightX = borderX + borderW - rightW;
  const rowH   = titleH / 4;

  return (
    <svg
      width={boxW}
      height={boxH}
      viewBox={`0 0 ${boxW} ${boxH}`}
      style={{ display: "block", flexShrink: 0 }}
    >
      {/* Page */}
      <rect width={boxW} height={boxH} fill="white" rx="2"/>
      <rect width={boxW} height={boxH} fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="0.5" rx="2"/>

      {/* Outer margin */}
      <rect x={margin} y={margin} width={boxW - 2 * margin} height={boxH - 2 * margin}
            fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="0.4"/>

      {/* Inner border */}
      <rect x={borderX} y={borderY} width={borderW} height={borderH}
            fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="0.3"/>

      {/* Drawing area */}
      <rect x={borderX} y={borderY} width={borderW} height={drawH}
            fill="rgba(75,124,243,0.05)" stroke="rgba(0,0,0,0.2)" strokeWidth="0.3"/>

      {/* Fake drawing lines */}
      <line x1={borderX + borderW * 0.2} y1={borderY + drawH * 0.3}
            x2={borderX + borderW * 0.8} y2={borderY + drawH * 0.3}
            stroke="rgba(75,124,243,0.4)" strokeWidth="0.6"/>
      <line x1={borderX + borderW * 0.35} y1={borderY + drawH * 0.3}
            x2={borderX + borderW * 0.35} y2={borderY + drawH * 0.75}
            stroke="rgba(75,124,243,0.4)" strokeWidth="0.6"/>
      <line x1={borderX + borderW * 0.65} y1={borderY + drawH * 0.3}
            x2={borderX + borderW * 0.65} y2={borderY + drawH * 0.75}
            stroke="rgba(75,124,243,0.4)" strokeWidth="0.6"/>
      <line x1={borderX + borderW * 0.35} y1={borderY + drawH * 0.75}
            x2={borderX + borderW * 0.65} y2={borderY + drawH * 0.75}
            stroke="rgba(75,124,243,0.4)" strokeWidth="0.6"/>
      <circle cx={borderX + borderW * 0.5} cy={borderY + drawH * 0.52} r={drawH * 0.12}
              fill="none" stroke="rgba(75,124,243,0.4)" strokeWidth="0.6"/>

      {/* Title block */}
      {includeTitleBlock && (
        <g>
          <rect x={borderX} y={borderY + drawH} width={borderW} height={titleH}
                fill="white" stroke="rgba(0,0,0,0.35)" strokeWidth="0.4"/>
          {/* vertical dividers */}
          <line x1={midSplitX} y1={borderY + drawH} x2={midSplitX} y2={borderY + drawH + titleH} stroke="rgba(0,0,0,0.25)" strokeWidth="0.3"/>
          <line x1={rightX} y1={borderY + drawH} x2={rightX} y2={borderY + drawH + titleH} stroke="rgba(0,0,0,0.25)" strokeWidth="0.3"/>
          {/* horizontal rows */}
          {[1,2,3].map((r) => (
            <line key={r}
              x1={borderX} y1={borderY + drawH + r * rowH}
              x2={borderX + borderW} y2={borderY + drawH + r * rowH}
              stroke="rgba(0,0,0,0.2)" strokeWidth="0.25"/>
          ))}
          {/* label stubs */}
          <rect x={borderX + 1} y={borderY + drawH + 1} width={midSplitX - borderX - 2} height={rowH - 2}
                fill="rgba(0,0,0,0.04)" rx="0.5"/>
        </g>
      )}

      {/* Paper size label */}
      <text x={boxW / 2} y={boxH - 2} textAnchor="middle" fontSize="5"
            fontFamily="monospace" fill="rgba(0,0,0,0.3)">{paperSize}</text>
    </svg>
  );
}

/* ─── Main dialog ──────────────────────────────────────────────────── */
export function PrintDialog({ projectName, onClose }: Props) {
  const { entities } = useEntityStore();
  const { layers } = useLayerStore();

  const [opts, setOpts] = useState<PlotOptions>({
    ...DEFAULT_PLOT_OPTIONS,
    title: projectName || "Untitled",
  });
  const [exporting, setExporting] = useState(false);

  function set<K extends keyof PlotOptions>(k: K, v: PlotOptions[K]) {
    setOpts((o) => ({ ...o, [k]: v }));
  }

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      await exportDrawingToPDF(entities, layers, opts);
    } finally {
      setExporting(false);
      onClose();
    }
  }, [entities, layers, opts, onClose]);

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed", inset: 0,
          background: "rgba(0,0,0,0.55)",
          backdropFilter: "blur(4px)",
          zIndex: 1000,
        }}
      />

      {/* Dialog */}
      <div
        className="animate-scale-in"
        style={{
          position: "fixed",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1001,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            pointerEvents: "auto",
            width: 680,
            maxWidth: "95vw",
            maxHeight: "90vh",
            display: "flex",
            flexDirection: "column",
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 12,
            boxShadow: "0 24px 80px rgba(0,0,0,0.6), 0 2px 8px rgba(0,0,0,0.3)",
            overflow: "hidden",
          }}
        >

          {/* ── Header ── */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "14px 20px 12px",
            borderBottom: "1px solid var(--border-faint)",
            flexShrink: 0,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="1" width="12" height="14" rx="1"/>
                <line x1="5" y1="5" x2="11" y2="5"/>
                <line x1="5" y1="8" x2="11" y2="8"/>
                <line x1="5" y1="11" x2="8" y2="11"/>
              </svg>
              <div>
                <h2 style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", margin: 0, letterSpacing: "-0.01em" }}>
                  Plot — PDF Export
                </h2>
                <p style={{ fontSize: 10, color: "var(--text-muted)", margin: 0 }}>
                  Configure the output before generating the file
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              style={{
                width: 26, height: 26, borderRadius: 6,
                border: "none", background: "transparent",
                color: "var(--text-muted)", cursor: "pointer", fontSize: 16,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "var(--bg-hover)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
            >
              ×
            </button>
          </div>

          {/* ── Body ── */}
          <div style={{ display: "flex", flex: 1, overflow: "hidden", minHeight: 0 }}>

            {/* Left: Settings */}
            <div style={{
              flex: 1, overflowY: "auto", padding: "18px 20px",
              display: "flex", flexDirection: "column", gap: 20,
              borderRight: "1px solid var(--border-faint)",
            }}>

              {/* Paper */}
              <Section label="Paper">
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {(Object.keys(PAPER_SIZES) as PaperSize[]).map((s) => (
                    <Chip key={s} label={s} active={opts.paperSize === s} onClick={() => set("paperSize", s)} />
                  ))}
                </div>
              </Section>

              {/* Orientation */}
              <Section label="Orientation">
                <div style={{ display: "flex", gap: 6 }}>
                  <OrientChip
                    label="Landscape" value="landscape" active={opts.orientation === "landscape"}
                    onClick={() => set("orientation", "landscape")}
                  />
                  <OrientChip
                    label="Portrait" value="portrait" active={opts.orientation === "portrait"}
                    onClick={() => set("orientation", "portrait")}
                  />
                </div>
              </Section>

              {/* Scale */}
              <Section label="Scale">
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {([
                    ["Fit to page", "fit"],
                    ["1:1", 1],
                    ["1:2", 0.5],
                    ["1:5", 0.2],
                    ["1:10", 0.1],
                    ["1:20", 0.05],
                    ["1:50", 0.02],
                    ["1:100", 0.01],
                  ] as [string, "fit" | number][]).map(([lbl, val]) => (
                    <Chip
                      key={lbl} label={lbl} wide
                      active={opts.scale === val}
                      onClick={() => set("scale", val)}
                    />
                  ))}
                </div>
              </Section>

              {/* Options */}
              <Section label="Options">
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <Chip
                    label="Monochrome" active={opts.monochrome}
                    onClick={() => set("monochrome", !opts.monochrome)}
                  />
                  <Chip
                    label="Title block" active={opts.includeTitleBlock}
                    onClick={() => set("includeTitleBlock", !opts.includeTitleBlock)}
                  />
                </div>
              </Section>

              {/* Drawing info */}
              <Section label="Drawing information">
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <Field label="Title" value={opts.title} onChange={(v) => set("title", v)} placeholder="Drawing title" />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <Field label="DWG No." value={opts.drawingNumber} onChange={(v) => set("drawingNumber", v)} placeholder="e.g. DWG-001" />
                    <Field label="Revision" value={opts.revision} onChange={(v) => set("revision", v)} placeholder="A" />
                  </div>
                  <Field label="Author / Drawn by" value={opts.author} onChange={(v) => set("author", v)} placeholder="Name" />
                </div>
              </Section>
            </div>

            {/* Right: Preview */}
            <div style={{
              width: 200,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "flex-start",
              padding: "24px 16px",
              gap: 12,
              flexShrink: 0,
              background: "var(--bg-base)",
            }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.10em", textTransform: "uppercase", color: "var(--text-disabled)" }}>
                Preview
              </span>
              <PagePreview
                paperSize={opts.paperSize}
                orientation={opts.orientation}
                includeTitleBlock={opts.includeTitleBlock}
              />
              <div style={{ display: "flex", flexDirection: "column", gap: 4, width: "100%", marginTop: 4 }}>
                <InfoRow label="Size" value={(() => {
                  const ps = PAPER_SIZES[opts.paperSize];
                  const [w, h] = opts.orientation === "landscape" ? [ps.w, ps.h] : [ps.h, ps.w];
                  return `${w} × ${h} mm`;
                })()} />
                <InfoRow label="Entities" value={`${entities.size}`} />
                <InfoRow label="Layers" value={`${layers.length}`} />
                <InfoRow label="Mode" value={opts.monochrome ? "Monochrome" : "Color"} />
              </div>
            </div>
          </div>

          {/* ── Footer ── */}
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 8,
            padding: "12px 20px",
            borderTop: "1px solid var(--border-faint)",
            flexShrink: 0,
            background: "var(--bg-surface)",
          }}>
            <button
              onClick={onClose}
              style={{
                height: 32, padding: "0 16px", borderRadius: 7,
                border: "1px solid var(--border-faint)",
                background: "transparent", color: "var(--text-secondary)",
                fontSize: 12, cursor: "pointer",
                fontFamily: "var(--font-ui)",
                transition: "all 0.1s",
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border-subtle)"; (e.currentTarget as HTMLButtonElement).style.color = "var(--text-primary)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border-faint)"; (e.currentTarget as HTMLButtonElement).style.color = "var(--text-secondary)"; }}
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              disabled={exporting}
              style={{
                height: 32, padding: "0 18px", borderRadius: 7,
                border: "none",
                background: exporting ? "rgba(75,124,243,0.5)" : "var(--accent)",
                color: "#fff",
                fontSize: 12, fontWeight: 600,
                cursor: exporting ? "default" : "pointer",
                fontFamily: "var(--font-ui)",
                display: "flex", alignItems: "center", gap: 6,
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => { if (!exporting) (e.currentTarget as HTMLButtonElement).style.background = "#5A8AF8"; }}
              onMouseLeave={(e) => { if (!exporting) (e.currentTarget as HTMLButtonElement).style.background = "var(--accent)"; }}
            >
              {exporting ? (
                <>
                  <Spinner />
                  Generating…
                </>
              ) : (
                <>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 1v7M3 5l3 3 3-3M1 10h10"/>
                  </svg>
                  Export PDF
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

/* ─── Sub-components ─────────────────────────────────────────────── */
function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{
        fontSize: 9, fontFamily: "var(--font-mono)", letterSpacing: "0.10em",
        textTransform: "uppercase", color: "var(--text-muted)",
        paddingBottom: 4, borderBottom: "1px solid var(--border-faint)",
      }}>
        {label}
      </span>
      {children}
    </div>
  );
}

function OrientChip({
  label, value, active, onClick,
}: {
  label: string; value: string; active: boolean; onClick: () => void;
}) {
  const isLand = value === "landscape";
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
        padding: "8px 14px",
        borderRadius: 7,
        border: `1px solid ${active ? "var(--accent)" : "var(--border-faint)"}`,
        background: active ? "var(--accent-dim)" : "transparent",
        cursor: "pointer", transition: "all 0.1s",
      }}
    >
      {/* Paper icon */}
      <svg
        width={isLand ? 26 : 18} height={isLand ? 18 : 26}
        viewBox={isLand ? "0 0 26 18" : "0 0 18 26"}
        fill="none"
      >
        <rect width={isLand ? 26 : 18} height={isLand ? 18 : 26}
              rx="1.5" fill="white" stroke={active ? "var(--accent)" : "rgba(255,255,255,0.2)"} strokeWidth="1.2"/>
        {isLand ? (
          <>
            <line x1="4" y1="6" x2="22" y2="6" stroke={active ? "var(--accent)" : "rgba(255,255,255,0.2)"} strokeWidth="0.8"/>
            <line x1="4" y1="9" x2="22" y2="9" stroke={active ? "var(--accent)" : "rgba(255,255,255,0.2)"} strokeWidth="0.8"/>
            <line x1="4" y1="12" x2="14" y2="12" stroke={active ? "var(--accent)" : "rgba(255,255,255,0.2)"} strokeWidth="0.8"/>
          </>
        ) : (
          <>
            <line x1="3" y1="7" x2="15" y2="7" stroke={active ? "var(--accent)" : "rgba(255,255,255,0.2)"} strokeWidth="0.8"/>
            <line x1="3" y1="10" x2="15" y2="10" stroke={active ? "var(--accent)" : "rgba(255,255,255,0.2)"} strokeWidth="0.8"/>
            <line x1="3" y1="13" x2="10" y2="13" stroke={active ? "var(--accent)" : "rgba(255,255,255,0.2)"} strokeWidth="0.8"/>
          </>
        )}
      </svg>
      <span style={{
        fontSize: 10, fontFamily: "var(--font-ui)",
        color: active ? "var(--accent-text)" : "var(--text-muted)",
        fontWeight: active ? 600 : 400,
      }}>
        {label}
      </span>
    </button>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "var(--font-ui)" }}>{label}</span>
      <span style={{ fontSize: 10, color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>{value}</span>
    </div>
  );
}

function Spinner() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ animation: "spin 0.7s linear infinite" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <circle cx="6" cy="6" r="4.5" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5"/>
      <path d="M6 1.5A4.5 4.5 0 0110.5 6" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}
