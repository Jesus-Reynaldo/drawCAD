"use client";

import { useRef, useState, useEffect } from "react";
import { Logo } from "@shared/components/Logo";
import { useEntityStore } from "@store/drawing/useEntityStore";
import { useViewportStore } from "@store/drawing/useViewportStore";
import { useSettingsStore, SCALE_OPTIONS } from "@store/project/useSettingsStore";
import type { SaveStatus } from "@store/project/useProjectStore";
import type { RectArrayParams, PolarArrayParams } from "@features/drawing/commands/transform/ArrayCommand";

/* ── Micro SVG icons ── */
function Svg({ children, size = 14 }: { children: React.ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none"
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}
const UndoIcon    = () => <Svg><path d="M3 7a5 5 0 105 5"/><polyline points="3,3 3,7 7,7"/></Svg>;
const RedoIcon    = () => <Svg><path d="M13 7a5 5 0 11-5 5"/><polyline points="13,3 13,7 9,7"/></Svg>;
const SaveIcon    = () => <Svg><path d="M13 13H3a1 1 0 01-1-1V4a1 1 0 011-1h7l3 3v7a1 1 0 01-1 1z"/><polyline points="5,13 5,8 11,8 11,13"/><polyline points="9,3 9,6"/></Svg>;
const CheckIcon   = () => <Svg size={12}><polyline points="2,7 6,11 14,4"/></Svg>;
const ExportIcon  = () => <Svg><path d="M8 2v8m0 0l-3-3m3 3l3-3"/><path d="M3 13h10"/></Svg>;
const ImportIcon  = () => <Svg><path d="M8 14V6m0 0l-3 3m3-3l3 3"/><path d="M3 3h10"/></Svg>;
const ChevronDown = () => <Svg size={10}><polyline points="3,5 8,11 13,5"/></Svg>;

function VSep() {
  return <span className="inline-block w-px h-4 bg-(--border-faint) mx-0.5 shrink-0" />;
}

function IconBtn({ onClick, title, children }: { onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="flex items-center justify-center w-7 h-[26px] rounded-[5px] border-none cursor-pointer bg-transparent text-(--text-muted) hover:bg-(--bg-hover) hover:text-(--text-secondary) transition-all"
    >
      {children}
    </button>
  );
}

function BarBtn({
  onClick, title, children, className = "",
}: {
  onClick: () => void; title: string; children: React.ReactNode; className?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`flex items-center gap-1 h-[26px] px-2.5 rounded-[5px] border border-(--border-faint) bg-transparent text-(--text-secondary) text-[11px] font-medium cursor-pointer hover:border-(--border-strong) hover:text-(--text-primary) transition-all ${className}`}
    >
      {children}
    </button>
  );
}

interface TopBarProps {
  projectId: string | null;
  projectName: string | null;
  saveStatus: SaveStatus;
  onSave: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onImportFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onExportDXF: () => void;
  onExportPDF: () => void;
}

export function TopBar({
  projectId,
  projectName,
  saveStatus,
  onSave,
  onUndo,
  onRedo,
  onImportFile,
  onExportDXF,
  onExportPDF,
}: TopBarProps) {
  const { scale, setScale } = useSettingsStore();
  const [scaleOpen,  setScaleOpen]  = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const scaleRef  = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function down(e: MouseEvent) {
      if (scaleRef.current  && !scaleRef.current.contains(e.target as Node))  setScaleOpen(false);
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) setExportOpen(false);
    }
    document.addEventListener("mousedown", down);
    return () => document.removeEventListener("mousedown", down);
  }, []);

  const isSaved  = saveStatus === "saved";
  const isSaving = saveStatus === "saving";
  const isError  = saveStatus === "error";

  const saveColorClass = isSaved
    ? "border-[rgba(52,211,153,0.30)] bg-[rgba(52,211,153,0.10)] text-(--color-success)"
    : isError
    ? "border-[rgba(248,113,113,0.30)] text-(--color-error)"
    : "border-(--border-faint) text-(--text-secondary) hover:border-(--accent) hover:text-(--accent-text) hover:bg-(--accent-dim)";

  return (
    <header className="flex items-center shrink-0 h-[38px] bg-(--bg-surface) border-b border-(--border-faint) px-2 gap-1">
      {/* Left: logo + project breadcrumb */}
      <div className="flex items-center gap-2 min-w-0 mr-1.5">
        <Logo href="/dashboard" size="sm" />
        {projectName && (
          <>
            <span className="text-(--border-subtle) text-xs mx-0.5">/</span>
            <span className="text-[12px] font-medium text-(--text-secondary) max-w-[160px] truncate">
              {projectName}
            </span>
          </>
        )}
      </div>

      <VSep />

      {/* Undo / Redo */}
      <div className="flex items-center gap-0.5 mx-1">
        <IconBtn onClick={onUndo} title="Undo  (Ctrl+Z)"><UndoIcon /></IconBtn>
        <IconBtn onClick={onRedo} title="Redo  (Ctrl+Y)"><RedoIcon /></IconBtn>
      </div>

      <VSep />

      {/* Scale picker */}
      <div ref={scaleRef} className="relative mx-1">
        <button
          onClick={() => setScaleOpen((o) => !o)}
          title="Drawing Scale"
          className="flex items-center gap-1 h-[26px] px-2 rounded-[5px] border border-(--border-faint) bg-transparent text-(--text-secondary) text-[11px] cursor-pointer font-mono hover:bg-(--bg-hover) transition-all"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          <span className="text-[9px] text-(--text-disabled) tracking-widest">SCALE</span>
          <span className="text-(--text-primary)">{scale.label}</span>
          <ChevronDown />
        </button>

        {scaleOpen && (
          <div className="animate-fade-in absolute top-[calc(100%+4px)] left-0 z-[100] min-w-[110px] bg-(--bg-raised) border border-(--border-subtle) rounded-[7px] shadow-[0_8px_24px_rgba(0,0,0,0.4)] py-1">
            {SCALE_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                onClick={() => { setScale(opt); setScaleOpen(false); }}
                className="flex items-center gap-2 w-full px-2.5 py-[5px] text-[12px] text-left border-none bg-transparent cursor-pointer hover:bg-(--accent-dim) transition-all"
                style={{
                  fontFamily: "var(--font-mono)",
                  color: opt.label === scale.label ? "var(--accent-text)" : "var(--text-secondary)",
                }}
              >
                {opt.label === scale.label ? <CheckIcon /> : <span className="w-3" />}
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Right: Import + Save + Export */}
      <div className="flex items-center gap-2">
        {/* Hidden file input */}
        <input
          ref={importInputRef}
          type="file"
          accept=".dxf"
          className="hidden"
          onChange={onImportFile}
        />

        <BarBtn onClick={() => importInputRef.current?.click()} title="Import DXF file">
          <ImportIcon />
          Import
        </BarBtn>

        {projectId ? (
          <button
            onClick={onSave}
            disabled={isSaving}
            title="Save  (Ctrl+S)"
            className={`flex items-center gap-1 h-[26px] px-2.5 rounded-[5px] border text-[11px] font-medium transition-all ${saveColorClass} ${isSaving ? "cursor-default" : "cursor-pointer"}`}
          >
            {isSaved ? <CheckIcon /> : <SaveIcon />}
            <span>{isSaving ? "Saving…" : isSaved ? "Saved" : isError ? "Error" : "Save"}</span>
          </button>
        ) : (
          <span className="text-[11px] text-(--text-disabled) px-2">Open a project to save</span>
        )}

        {/* Export dropdown */}
        <div ref={exportRef} className="relative">
          <BarBtn onClick={() => setExportOpen((o) => !o)} title="Export drawing">
            <ExportIcon />
            Export
            <ChevronDown />
          </BarBtn>

          {exportOpen && (
            <div className="animate-fade-in absolute top-[calc(100%+4px)] right-0 z-[100] min-w-[200px] bg-(--bg-raised) border border-(--border-subtle) rounded-[7px] shadow-[0_8px_24px_rgba(0,0,0,0.4)] py-1">
              <ExportRow onClick={() => { onExportDXF(); setExportOpen(false); }} label="DXF File" description="AutoCAD compatible" badge="DXF" />
              <ExportRow onClick={() => { onExportPDF(); setExportOpen(false); }} label="PDF Export" description="AutoCAD-style plot dialog" badge="PDF" />
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function ExportRow({ onClick, label, description, badge }: { onClick: () => void; label: string; description: string; badge: string }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2.5 w-full px-3 py-2 border-none bg-transparent cursor-pointer text-left hover:bg-(--accent-dim) transition-all"
    >
      <span className="text-[9px] font-semibold text-(--accent-text) bg-(--accent-dim) border border-(--accent-glow) rounded-[3px] px-1 tracking-wider shrink-0"
            style={{ fontFamily: "var(--font-mono)" }}>
        {badge}
      </span>
      <span className="flex flex-col gap-px">
        <span className="text-[12px] text-(--text-primary) font-medium">{label}</span>
        <span className="text-[10px] text-(--text-disabled)">{description}</span>
      </span>
    </button>
  );
}
