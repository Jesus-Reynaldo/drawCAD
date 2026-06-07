export function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <svg width="64" height="64" viewBox="0 0 64 64" fill="none" className="opacity-15" aria-hidden="true">
        <rect x="8" y="8" width="48" height="48" rx="2" stroke="white" strokeWidth="1" />
        <line x1="8" y1="32" x2="56" y2="32" stroke="white" strokeWidth="0.5" />
        <line x1="32" y1="8" x2="32" y2="56" stroke="white" strokeWidth="0.5" />
        <circle cx="32" cy="32" r="12" stroke="white" strokeWidth="1" />
        <line x1="8" y1="8" x2="12" y2="12" stroke="white" strokeWidth="1" />
        <line x1="56" y1="8" x2="52" y2="12" stroke="white" strokeWidth="1" />
        <line x1="56" y1="56" x2="52" y2="52" stroke="white" strokeWidth="1" />
        <line x1="8" y1="56" x2="12" y2="52" stroke="white" strokeWidth="1" />
      </svg>
      <p className="text-[13px] text-(--text-muted) text-center max-w-[280px]">
        No projects yet. Create one above to start drawing.
      </p>
      <p className="text-[11px] text-(--text-disabled)">
        Projects are stored locally in your browser.
      </p>
    </div>
  );
}
