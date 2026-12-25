import type { DiagramDialect } from "../engine/plantuml";

interface StatusBarProps {
  dialect: DiagramDialect;
  lines: number;
  chars: number;
  zoom: number;
  renderMs: number;
  hasError: boolean;
}

export function StatusBar({
  dialect,
  lines,
  chars,
  zoom,
  renderMs,
  hasError,
}: StatusBarProps) {
  return (
    <footer className="h-7 px-4 bg-[#09090b] border-t border-white/[0.08] flex items-center justify-between text-[11px] text-[#71717a] shrink-0 select-none">
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1.5 text-[#a1a1aa]">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              hasError ? "bg-[#f87171]" : "bg-[#a1a1aa]"
            }`}
          />
          {hasError ? "Syntax error" : "Ready"}
        </span>
        <span className="font-mono">
          {dialect === "plantuml" ? "PlantUML -> Mermaid" : "Mermaid"}
        </span>
        <span className="hidden lg:inline text-[#71717a]">Local only</span>
        <span className="font-mono tabular hidden sm:inline">
          {lines} lines · {chars} chars
        </span>
      </div>

      <div className="flex items-center gap-4 font-mono tabular">
        <span className="hidden md:inline">{renderMs} ms</span>
        <span>{Math.round(zoom * 100)}%</span>
        <span className="hidden sm:flex items-center gap-1.5">
          <span className="keycap">Ctrl+S</span>
          <span>SVG</span>
          <span className="keycap">Ctrl+E</span>
          <span>PNG 4x</span>
        </span>
      </div>
    </footer>
  );
}
