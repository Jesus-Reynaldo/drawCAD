"use client";

import { useEffect, useRef } from "react";

export interface ContextMenuItem {
  label: string;
  shortcut?: string;
  icon?: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}

export type ContextMenuEntry = ContextMenuItem | "separator";

interface Props {
  x: number;
  y: number;
  items: ContextMenuEntry[];
  onClose: () => void;
}

export function ContextMenu({ x, y, items, onClose }: Props) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    // Small delay to avoid the triggering mousedown instantly closing
    const t = setTimeout(() => {
      document.addEventListener("mousedown", handleDown);
      document.addEventListener("keydown", handleKey);
    }, 50);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", handleDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="animate-scale-in"
      style={{
        position: "fixed",
        left: Math.min(x, window.innerWidth - 200),
        top:  Math.min(y, window.innerHeight - items.length * 30 - 20),
        zIndex: 9999,
        minWidth: 192,
        background: "var(--bg-raised)",
        border: "1px solid var(--border-subtle)",
        borderRadius: 8,
        boxShadow: "0 8px 32px rgba(0,0,0,0.5), 0 2px 8px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)",
        padding: "4px 0",
        userSelect: "none",
        backdropFilter: "blur(12px)",
      }}
    >
      {items.map((item, i) => {
        if (item === "separator") {
          return (
            <div
              key={i}
              style={{
                height: 1,
                margin: "3px 8px",
                background: "var(--border-faint)",
              }}
            />
          );
        }
        return (
          <ContextMenuRow key={i} item={item} onClose={onClose} />
        );
      })}
    </div>
  );
}

function ContextMenuRow({
  item, onClose,
}: {
  item: ContextMenuItem;
  onClose: () => void;
}) {
  const base: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    width: "calc(100% - 8px)",
    padding: "5px 10px",
    fontSize: 12,
    fontFamily: "var(--font-ui)",
    textAlign: "left",
    background: "transparent",
    border: "none",
    borderRadius: 4,
    margin: "1px 4px",
    cursor: item.disabled ? "default" : "pointer",
    color: item.disabled
      ? "var(--text-disabled)"
      : item.danger
      ? "var(--color-error)"
      : "var(--text-secondary)",
    transition: "background 0.08s, color 0.08s",
    gap: 12,
  };

  return (
    <button
      disabled={item.disabled}
      style={base}
      onClick={() => { item.onClick(); onClose(); }}
      onMouseEnter={(e) => {
        if (!item.disabled) {
          const el = e.currentTarget as HTMLButtonElement;
          el.style.background = item.danger ? "rgba(248,113,113,0.08)" : "var(--accent-dim)";
          el.style.color = item.danger ? "var(--color-error)" : "var(--text-primary)";
        }
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLButtonElement;
        el.style.background = "transparent";
        el.style.color = item.disabled
          ? "var(--text-disabled)"
          : item.danger
          ? "var(--color-error)"
          : "var(--text-secondary)";
      }}
    >
      <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {item.icon && (
          <span
            style={{
              width: 16,
              textAlign: "center",
              color: item.disabled ? "var(--text-disabled)" : "var(--text-muted)",
              fontSize: 11,
            }}
          >
            {item.icon}
          </span>
        )}
        {item.label}
      </span>
      {item.shortcut && (
        <span
          style={{
            fontSize: 10,
            fontFamily: "var(--font-mono)",
            color: "var(--text-disabled)",
            letterSpacing: "0.02em",
          }}
        >
          {item.shortcut}
        </span>
      )}
    </button>
  );
}
