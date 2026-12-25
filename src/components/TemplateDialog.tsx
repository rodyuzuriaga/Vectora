import { X } from "lucide-react";
import { DIAGRAM_TEMPLATES, type DiagramTemplate } from "../engine/templates";

interface TemplateDialogProps {
  open: boolean;
  onClose: () => void;
  onSelect: (template: DiagramTemplate) => void;
}

export function TemplateDialog({ open, onClose, onSelect }: TemplateDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="templates-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-[#111114] border border-white/[0.1] shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h2 id="templates-title" className="text-[15px] font-medium text-[#f4f4f5]">
              Diagram templates
            </h2>
            <p className="text-[12px] text-[#a1a1aa] mt-0.5">
              Start from a verified Mermaid or PlantUML structure
            </p>
          </div>
          <button
            type="button"
            aria-label="Close templates"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[70vh] overflow-y-auto">
          {DIAGRAM_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                onSelect(tpl);
                onClose();
              }}
              className="text-left p-4 rounded-xl bg-[#09090b] border border-white/[0.08] hover:border-white/[0.2] hover:bg-[#141418] transition-colors flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-[#f4f4f5]">{tpl.name}</span>
                <span className="text-[11px] font-mono text-[#71717a]">{tpl.category}</span>
              </div>
              <p className="text-[12px] text-[#a1a1aa] leading-relaxed">{tpl.summary}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
