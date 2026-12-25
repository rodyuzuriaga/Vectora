import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileCode2,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  LayoutGrid,
  Plus,
  X,
} from "lucide-react";
import { useState } from "react";
import { THEME_LIST, type ThemeId } from "../engine/themes";
import type { DiagramDocument } from "../store/documents";

interface TopBarProps {
  documents: DiagramDocument[];
  activeId: string;
  themeId: ThemeId;
  transparent: boolean;
  copiedToast: boolean;
  onSelectDoc: (id: string) => void;
  onNewDoc: () => void;
  onCloseDoc: (id: string) => void;
  onImportFile: () => void;
  onOpenTemplates: () => void;
  onChangeTheme: (id: ThemeId) => void;
  onToggleTransparent: () => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  onExportPdf: () => void;
  onCopyPng: () => void;
}

export function TopBar({
  documents,
  activeId,
  themeId,
  transparent,
  copiedToast,
  onSelectDoc,
  onNewDoc,
  onCloseDoc,
  onImportFile,
  onOpenTemplates,
  onChangeTheme,
  onToggleTransparent,
  onExportSvg,
  onExportPng,
  onExportPdf,
  onCopyPng,
}: TopBarProps) {
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <header className="h-12 bg-[#09090b] border-b border-white/[0.08] px-4 flex items-center justify-between gap-3 shrink-0 select-none">
      {/* Left: Brand + Document Tabs */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="flex items-center gap-2 shrink-0 pr-2 border-r border-white/[0.08]">
          <img src="./vectora.svg" alt="Vectora" className="w-6 h-6 rounded-md" />
          <span className="text-[14px] font-medium tracking-tight text-[#f4f4f5]">
            Vectora
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Open diagrams"
          className="flex items-center gap-1 overflow-x-auto min-w-0"
        >
          {documents.map((doc) => {
            const active = doc.id === activeId;
            return (
              <div
                key={doc.id}
                role="tab"
                aria-selected={active}
                onClick={() => onSelectDoc(doc.id)}
                className={`group h-8 pl-2.5 pr-1.5 rounded-lg flex items-center gap-1.5 text-[12px] cursor-pointer transition-colors shrink-0 ${
                  active
                    ? "bg-[#18181b] text-[#f4f4f5] border border-white/[0.08]"
                    : "text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-white/[0.04] border border-transparent"
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5 text-[#71717a] shrink-0" strokeWidth={1.5} />
                <span className="max-w-[140px] truncate">{doc.name}</span>
                {documents.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Close ${doc.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseDoc(doc.id);
                    }}
                    className="w-5 h-5 rounded flex items-center justify-center text-[#71717a] hover:text-[#f4f4f5] hover:bg-white/[0.08]"
                  >
                    <X className="w-3 h-3" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={onNewDoc}
            aria-label="New diagram"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-white/[0.06] transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Right: Templates, Import, Theme, Export */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenTemplates}
          className="h-8 px-2.5 rounded-lg text-[12px] font-medium text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-white/[0.06] flex items-center gap-1.5 transition-colors"
        >
          <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Templates</span>
        </button>

        <button
          type="button"
          onClick={onImportFile}
          className="h-8 px-2.5 rounded-lg text-[12px] font-medium text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-white/[0.06] flex items-center gap-1.5 transition-colors"
        >
          <FolderOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span className="hidden sm:inline">Import</span>
        </button>

        <div className="h-4 w-px bg-white/[0.08] mx-0.5" />

        <label className="relative flex items-center">
          <span className="sr-only">Canvas theme</span>
          <select
            aria-label="Canvas theme"
            value={themeId}
            onChange={(e) => onChangeTheme(e.target.value as ThemeId)}
            className="h-8 pl-2.5 pr-7 rounded-lg bg-[#111114] border border-white/[0.08] text-[12px] text-[#f4f4f5] outline-none focus:border-white/25 appearance-none cursor-pointer hover:bg-[#18181b] transition-colors"
          >
            {THEME_LIST.map((t) => (
              <option key={t.id} value={t.id} className="bg-[#111114] text-[#f4f4f5]">
                {t.name}
              </option>
            ))}
          </select>
          <ChevronDown
            className="w-3.5 h-3.5 text-[#a1a1aa] pointer-events-none absolute right-2"
            strokeWidth={1.5}
          />
        </label>

        <button
          type="button"
          onClick={onCopyPng}
          className="h-8 px-2.5 rounded-lg bg-[#111114] border border-white/[0.08] text-[12px] font-medium text-[#f4f4f5] hover:bg-[#18181b] flex items-center gap-1.5 transition-colors"
        >
          {copiedToast ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#a1a1aa]" strokeWidth={1.75} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-[#a1a1aa]" strokeWidth={1.5} />
              <span className="hidden md:inline">Copy PNG</span>
            </>
          )}
        </button>

        <div className="relative">
          <button
            type="button"
            aria-expanded={exportOpen}
            aria-haspopup="menu"
            onClick={() => setExportOpen((v) => !v)}
            className="h-8 px-3 rounded-lg bg-[#f4f4f5] hover:bg-white text-[#09090b] text-[12px] font-medium flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Export</span>
          </button>

          {exportOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setExportOpen(false)}
              />
              <div
                role="menu"
                aria-label="Export options"
                className="absolute right-0 mt-2 w-56 rounded-xl bg-[#111114] border border-white/[0.1] p-1.5 shadow-2xl z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setExportOpen(false);
                    onExportSvg();
                  }}
                  className="w-full h-9 px-2.5 rounded-lg text-[12px] text-[#f4f4f5] hover:bg-white/[0.06] flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-[#a1a1aa]" strokeWidth={1.5} />
                    Export SVG vector
                  </span>
                  <span className="keycap">Ctrl+S</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setExportOpen(false);
                    onExportPng();
                  }}
                  className="w-full h-9 px-2.5 rounded-lg text-[12px] text-[#f4f4f5] hover:bg-white/[0.06] flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#a1a1aa]" strokeWidth={1.5} />
                    Export PNG 4x
                  </span>
                  <span className="keycap">Ctrl+E</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setExportOpen(false);
                    onExportPdf();
                  }}
                  className="w-full h-9 px-2.5 rounded-lg text-[12px] text-[#f4f4f5] hover:bg-white/[0.06] flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#a1a1aa]" strokeWidth={1.5} />
                    Export PDF document
                  </span>
                </button>

                <div className="my-1.5 h-px bg-white/[0.08]" />

                <label className="w-full h-8 px-2.5 rounded-lg text-[12px] text-[#a1a1aa] hover:bg-white/[0.04] flex items-center justify-between cursor-pointer">
                  <span>Transparent background</span>
                  <input
                    type="checkbox"
                    checked={transparent}
                    onChange={onToggleTransparent}
                    className="accent-[#f4f4f5] w-3.5 h-3.5 cursor-pointer"
                  />
                </label>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
