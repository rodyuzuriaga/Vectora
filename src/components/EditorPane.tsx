import { useRef, type DragEvent, type KeyboardEvent } from "react";
import type { DiagramDialect } from "../engine/plantuml";

interface EditorPaneProps {
  code: string;
  dialect: DiagramDialect;
  error: string | null;
  onChange: (next: string) => void;
  onDropFile: (name: string, content: string) => void;
}

export function EditorPane({
  code,
  dialect,
  error,
  onChange,
  onDropFile,
}: EditorPaneProps) {
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const lineCount = Math.max(1, code.split(/\r?\n/).length);

  const handleScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if (e.key === "Tab") {
      e.preventDefault();
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = code.slice(0, start) + "  " + code.slice(end);
      onChange(next);
      window.requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    void file.text().then((text) => {
      onDropFile(file.name, text);
    });
  };

  return (
    <section
      aria-label="Diagram source editor"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className="h-full flex flex-col bg-[#0c0c0f] border-r border-white/[0.08] min-w-0"
    >
      <div className="h-9 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
        <span className="text-[12px] font-medium text-[#a1a1aa]">Source</span>
        <span className="text-[11px] font-mono text-[#71717a]">
          {dialect === "plantuml" ? "PlantUML -> Mermaid" : "Mermaid"}
        </span>
      </div>

      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-11 py-4 pr-3 text-right font-mono text-[12.5px] leading-[1.6] text-[#52525b] bg-[#09090b] border-r border-white/[0.06] select-none overflow-hidden shrink-0 tabular"
        >
          {Array.from({ length: lineCount }, (_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>

        <textarea
          ref={textareaRef}
          aria-label="Diagram code"
          value={code}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          placeholder="Write Mermaid or @startuml PlantUML syntax here..."
          className="flex-1 h-full p-4 bg-transparent text-[#f4f4f5] placeholder:text-[#52525b] font-mono text-[13px] leading-[1.6] resize-none outline-none overflow-auto whitespace-pre"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-2.5 bg-[#1a1012] border-t border-white/[0.08] text-[12px] font-mono text-[#fca5a5] max-h-24 overflow-y-auto shrink-0"
        >
          {error}
        </div>
      )}
    </section>
  );
}
