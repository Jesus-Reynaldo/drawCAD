"use client";

import { useToolStore, type ToolMode } from "@store/drawing/useToolStore";
import { useEntityStore } from "@store/drawing/useEntityStore";

const Icon = ({ children, size = 16 }: { children: React.ReactNode; size?: number }) => (
  <svg
    width={size} height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

const ICONS: Record<ToolMode | "_EXPLODE" | "_JOIN", React.ReactNode> = {
  SELECT: <Icon><path d="M3 2l9.5 5.5-5 1-2 5L3 2z" /></Icon>,
  LINE:   <Icon><line x1="3" y1="13" x2="13" y2="3" /><circle cx="3" cy="13" r="1.2" fill="currentColor" stroke="none" /><circle cx="13" cy="3" r="1.2" fill="currentColor" stroke="none" /></Icon>,
  POLYLINE: <Icon><polyline points="2,12 6,5 10,9 14,3" /></Icon>,
  CIRCLE: <Icon><circle cx="8" cy="8" r="5.5" /><line x1="8" y1="8" x2="13.5" y2="8" strokeOpacity="0.4" /></Icon>,
  ARC:    <Icon><path d="M2.5 13 A7.5 7.5 0 0 1 13.5 3" /><circle cx="2.5" cy="13" r="1.2" fill="currentColor" stroke="none" /><circle cx="13.5" cy="3" r="1.2" fill="currentColor" stroke="none" /></Icon>,
  RECTANGLE: <Icon><rect x="2.5" y="4.5" width="11" height="7" rx="0.5" /></Icon>,
  ELLIPSE: <Icon><ellipse cx="8" cy="8" rx="6" ry="4" /></Icon>,
  MOVE:   <Icon><line x1="8" y1="2" x2="8" y2="14" /><line x1="2" y1="8" x2="14" y2="8" /><polyline points="5.5,4.5 8,2 10.5,4.5" /><polyline points="5.5,11.5 8,14 10.5,11.5" /><polyline points="4.5,5.5 2,8 4.5,10.5" /><polyline points="11.5,5.5 14,8 11.5,10.5" /></Icon>,
  COPY:   <Icon><rect x="5.5" y="5.5" width="7" height="7" rx="0.8" /><path d="M5.5 10.5H4a1.5 1.5 0 01-1.5-1.5V4A1.5 1.5 0 014 2.5h5A1.5 1.5 0 0110.5 4v1.5" /></Icon>,
  ROTATE: <Icon><path d="M13.5 6A6 6 0 1 0 10 12.7" /><polyline points="13.5,2.5 13.5,6 10,6" /></Icon>,
  SCALE:  <Icon><line x1="3" y1="3" x2="7" y2="3" /><line x1="3" y1="3" x2="3" y2="7" /><polyline points="2,2 2,8 8,2" fill="currentColor" stroke="none" /><line x1="9" y1="13" x2="13" y2="13" /><line x1="13" y1="9" x2="13" y2="13" /><polyline points="14,14 8,14 14,8" fill="currentColor" stroke="none" /></Icon>,
  MIRROR: <Icon><line x1="8" y1="2" x2="8" y2="14" strokeDasharray="2 1.5" /><polygon points="2,4 6,4 2,12" /><polygon points="14,4 10,4 14,12" /></Icon>,
  ERASE:  <Icon><path d="M14 11l-5-8-7 9h12z" /><line x1="2" y1="14" x2="14" y2="14" /></Icon>,
  OFFSET: <Icon><path d="M2 12 C5 12 5 4 8 4" /><path d="M5 12.5 C8 12.5 8 5 11 5" strokeOpacity="0.5" /><path d="M8 13 C11 13 11 6 14 6" strokeOpacity="0.25" /></Icon>,
  FILLET: <Icon><polyline points="3,13 3,5" /><polyline points="3,5 11,5" /><path d="M3 9.5 A4.5 4.5 0 0 0 7.5 5" /></Icon>,
  TRIM:   <Icon><line x1="8" y1="2" x2="8" y2="14" /><line x1="2" y1="5" x2="6.2" y2="7.5" /><line x1="9.8" y1="7.5" x2="14" y2="5" /><line x1="2" y1="11" x2="6.2" y2="8.5" /><line x1="9.8" y1="8.5" x2="14" y2="11" /></Icon>,
  EXTEND: <Icon><line x1="3" y1="8" x2="11" y2="8" /><polyline points="9,5.5 12.5,8 9,10.5" /><line x1="13" y1="4" x2="13" y2="12" strokeOpacity="0.5" /></Icon>,
  ARRAY:  <Icon><rect x="2" y="2" width="4.5" height="4.5" /><rect x="9.5" y="2" width="4.5" height="4.5" /><rect x="2" y="9.5" width="4.5" height="4.5" /><rect x="9.5" y="9.5" width="4.5" height="4.5" /></Icon>,
  ALIGN:  <Icon><line x1="2" y1="8" x2="14" y2="8" /><polyline points="5,5 2,8 5,11" /><polyline points="11,5 14,8 11,11" /></Icon>,
  _EXPLODE: <Icon><line x1="8" y1="8" x2="3" y2="3" /><line x1="8" y1="8" x2="13" y2="3" /><line x1="8" y1="8" x2="3" y2="13" /><line x1="8" y1="8" x2="13" y2="13" /><circle cx="8" cy="8" r="2" fill="currentColor" stroke="none" /></Icon>,
  _JOIN:    <Icon><line x1="2" y1="5" x2="7" y2="5" /><line x1="9" y1="5" x2="14" y2="11" /><line x1="7" y1="5" x2="9" y2="5" strokeOpacity="0.3" /><circle cx="7" cy="5" r="1.5" fill="currentColor" stroke="none" /><circle cx="9" cy="5" r="1.5" fill="currentColor" stroke="none" /></Icon>,
};

type ToolDef = { mode: ToolMode; label: string; shortcut: string };
type ActionDef = { id: "_EXPLODE" | "_JOIN"; label: string; shortcut: string; event: string };

const ACTION_GROUP: { title: string; color: string; actions: ActionDef[] } = {
  title: "Actions",
  color: "#A78BFA",
  actions: [
    { id: "_EXPLODE", label: "Explode", shortcut: "\\", event: "cad:explode" },
    { id: "_JOIN",    label: "Join",    shortcut: "J",   event: "cad:join"    },
  ],
};

const GROUPS: { title: string; color: string; tools: ToolDef[] }[] = [
  {
    title: "Select",
    color: "#7AA5FF",
    tools: [{ mode: "SELECT", label: "Select", shortcut: "V" }],
  },
  {
    title: "Draw",
    color: "#34D399",
    tools: [
      { mode: "LINE",      label: "Line",      shortcut: "L" },
      { mode: "POLYLINE",  label: "Polyline",  shortcut: "P" },
      { mode: "CIRCLE",    label: "Circle",    shortcut: "C" },
      { mode: "ARC",       label: "Arc",       shortcut: "A" },
      { mode: "RECTANGLE", label: "Rectangle", shortcut: "R" },
      { mode: "ELLIPSE",   label: "Ellipse",   shortcut: "Y" },
    ],
  },
  {
    title: "Modify",
    color: "#FBBF24",
    tools: [
      { mode: "MOVE",   label: "Move",   shortcut: "M" },
      { mode: "COPY",   label: "Copy",   shortcut: "D" },
      { mode: "ROTATE", label: "Rotate", shortcut: "G" },
      { mode: "SCALE",  label: "Scale",  shortcut: "K" },
      { mode: "MIRROR", label: "Mirror", shortcut: "N" },
      { mode: "ARRAY",  label: "Array",  shortcut: "Q" },
      { mode: "ALIGN",  label: "Align",  shortcut: "I" },
    ],
  },
  {
    title: "Edit",
    color: "#F87171",
    tools: [
      { mode: "ERASE",  label: "Erase",  shortcut: "E" },
      { mode: "OFFSET", label: "Offset", shortcut: "O" },
      { mode: "FILLET", label: "Fillet", shortcut: "F" },
      { mode: "TRIM",   label: "Trim",   shortcut: "T" },
      { mode: "EXTEND", label: "Extend", shortcut: "X" },
    ],
  },
];

export function Toolbar() {
  const { activeTool, setActiveTool, clearPendingPoints, clearOperandIds } = useToolStore();
  const { selectedIds } = useEntityStore();

  function handleSelect(mode: ToolMode) {
    clearPendingPoints();
    clearOperandIds();
    setActiveTool(mode);
  }

  function fireAction(event: string) {
    window.dispatchEvent(new CustomEvent(event));
  }

  return (
    <aside className="flex flex-col shrink-0 overflow-y-auto overflow-x-hidden py-2 w-[52px] bg-(--bg-surface) border-r border-(--border-faint)">
      {GROUPS.map(({ title, tools }, gi) => (
        <div
          key={title}
          className="flex flex-col items-center"
          style={gi > 0 ? { borderTop: "1px solid var(--border-faint)", marginTop: 6, paddingTop: 6 } : {}}
        >
          <span className="text-center mb-1 select-none text-[8px] tracking-[0.08em] uppercase text-(--text-disabled)" style={{ fontFamily: "var(--font-mono)" }}>
            {title}
          </span>

          {tools.map(({ mode, label, shortcut }) => {
            const isActive = activeTool === mode;
            return (
              <button
                key={mode}
                title={`${label}  [${shortcut}]`}
                onClick={() => handleSelect(mode)}
                className={`relative flex flex-col items-center justify-center gap-0.5 transition-all border-none outline-none ${
                  isActive
                    ? "text-(--accent-text) bg-(--accent-dim)"
                    : "text-(--text-muted) hover:bg-(--bg-hover) hover:text-(--text-secondary)"
                }`}
                style={{ width: 40, height: 38, borderRadius: 6, margin: "1px 0", cursor: "pointer" }}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-1/2 -translate-y-1/2 rounded-r"
                    style={{ width: 2.5, height: 20, background: "var(--accent)" }}
                  />
                )}
                {ICONS[mode]}
                <span
                  className="text-[8px] leading-none"
                  style={{
                    fontFamily: "var(--font-mono)",
                    color: isActive ? "var(--accent-text)" : "var(--text-disabled)",
                  }}
                >
                  {shortcut}
                </span>
              </button>
            );
          })}
        </div>
      ))}

      {/* Actions: Explode, Join */}
      <div className="flex flex-col items-center" style={{ borderTop: "1px solid var(--border-faint)", marginTop: 6, paddingTop: 6 }}>
        <span className="text-center mb-1 select-none text-[8px] tracking-[0.08em] uppercase text-(--text-disabled)" style={{ fontFamily: "var(--font-mono)" }}>
          {ACTION_GROUP.title}
        </span>
        {ACTION_GROUP.actions.map(({ id, label, shortcut, event }) => {
          const disabled = selectedIds.size === 0;
          return (
            <button
              key={id}
              title={`${label}  [${shortcut}]`}
              onClick={() => !disabled && fireAction(event)}
              className={`relative flex flex-col items-center justify-center gap-0.5 transition-all border-none outline-none ${
                disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer hover:bg-(--bg-hover)"
              }`}
              style={{ width: 40, height: 38, borderRadius: 6, margin: "1px 0", color: disabled ? "var(--text-disabled)" : ACTION_GROUP.color }}
            >
              {ICONS[id]}
              <span className="text-[8px] leading-none text-(--text-disabled)" style={{ fontFamily: "var(--font-mono)" }}>
                {shortcut}
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
