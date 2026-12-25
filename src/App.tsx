import mermaid from "mermaid";
import { useCallback, useEffect, useRef, useState } from "react";
import { CanvasPane } from "./components/CanvasPane";
import { EditorPane } from "./components/EditorPane";
import { StatusBar } from "./components/StatusBar";
import { TemplateDialog } from "./components/TemplateDialog";
import { TopBar } from "./components/TopBar";
import {
  copyPngToClipboard,
  exportPdfPrint,
  exportPngFile,
  exportSvgFile,
} from "./engine/exporter";
import { prepareDiagramSource, type DiagramDialect } from "./engine/plantuml";
import type { DiagramTemplate } from "./engine/templates";
import { DIAGRAM_THEMES, type ThemeId } from "./engine/themes";
import {
  createDocument,
  loadInitialDocuments,
  saveDocuments,
  type DiagramDocument,
} from "./store/documents";

export default function App() {
  const [documents, setDocuments] = useState<DiagramDocument[]>(() => loadInitialDocuments());
  const [activeId, setActiveId] = useState<string>(() => loadInitialDocuments()[0].id);
  const [themeId, setThemeId] = useState<ThemeId>("obsidian");
  const [transparent, setTransparent] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [splitPct, setSplitPct] = useState(40);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);

  const [svgMarkup, setSvgMarkup] = useState("");
  const [dialect, setDialect] = useState<DiagramDialect>("mermaid");
  const [renderError, setRenderError] = useState<string | null>(null);
  const [renderMs, setRenderMs] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const renderSeqRef = useRef(0);
  const activeDoc = documents.find((d) => d.id === activeId) ?? documents[0];
  const theme = DIAGRAM_THEMES[themeId];

  useEffect(() => {
    saveDocuments(documents);
  }, [documents]);

  // Render diagram whenever source or theme changes
  useEffect(() => {
    const seq = ++renderSeqRef.current;
    const timer = window.setTimeout(async () => {
      const start = performance.now();
      const prepared = prepareDiagramSource(activeDoc.code);
      setDialect(prepared.dialect);

      if (!prepared.mermaidCode.trim()) {
        setSvgMarkup("");
        setRenderError(null);
        return;
      }

      try {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          suppressErrorRendering: true,
          theme: theme.mermaidTheme,
          themeVariables: theme.themeVariables,
          fontFamily: theme.themeVariables.fontFamily,
        });

        const { svg } = await mermaid.render(`vectora-svg-${seq}`, prepared.mermaidCode);
        if (seq !== renderSeqRef.current) return;
        const sizedSvg = applyIntrinsicSvgSize(svg);
        setSvgMarkup(sizedSvg);
        setRenderError(null);
        setRenderMs(Math.max(1, Math.round(performance.now() - start)));
      } catch (err) {
        if (seq !== renderSeqRef.current) return;
        const msg = err instanceof Error ? err.message : String(err);
        setRenderError(msg.replace(/\n+/g, " ").slice(0, 260));
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [activeDoc.code, theme]);

  const updateActiveCode = useCallback(
    (code: string) => {
      setDocuments((prev) =>
        prev.map((d) => (d.id === activeDoc.id ? { ...d, code, updatedAt: Date.now() } : d))
      );
    },
    [activeDoc.id]
  );

  const handleNewDoc = () => {
    const next = createDocument(
      `diagram-${documents.length + 1}.mmd`,
      `flowchart LR\n  Input([Start]) --> Process[Transform]\n  Process --> Output([Result])`
    );
    setDocuments((prev) => [...prev, next]);
    setActiveId(next.id);
  };

  const handleCloseDoc = (id: string) => {
    if (documents.length <= 1) return;
    const remaining = documents.filter((d) => d.id !== id);
    setDocuments(remaining);
    if (activeId === id) {
      setActiveId(remaining[0].id);
    }
  };

  const handleSelectTemplate = (tpl: DiagramTemplate) => {
    const ext = tpl.id === "plantuml" ? "puml" : "mmd";
    const next = createDocument(`${tpl.id}.${ext}`, tpl.code);
    setDocuments((prev) => [...prev, next]);
    setActiveId(next.id);
  };

  const handleImportText = (name: string, content: string) => {
    const next = createDocument(name, content);
    setDocuments((prev) => [...prev, next]);
    setActiveId(next.id);
  };

  const handleExportSvg = useCallback(() => {
    if (!svgMarkup) return;
    void exportSvgFile({
      svgMarkup,
      filename: activeDoc.name,
      theme,
      transparent,
    });
  }, [svgMarkup, activeDoc.name, theme, transparent]);

  const handleExportPng = useCallback(() => {
    if (!svgMarkup) return;
    void exportPngFile({
      svgMarkup,
      filename: activeDoc.name,
      theme,
      transparent,
      scale: 4,
    });
  }, [svgMarkup, activeDoc.name, theme, transparent]);

  const handleExportPdf = useCallback(() => {
    if (!svgMarkup) return;
    void exportPdfPrint({
      svgMarkup,
      filename: activeDoc.name,
      theme,
      transparent,
      scale: 3,
    });
  }, [svgMarkup, activeDoc.name, theme, transparent]);

  const handleCopyPng = useCallback(() => {
    if (!svgMarkup) return;
    void copyPngToClipboard({
      svgMarkup,
      filename: activeDoc.name,
      theme,
      transparent,
      scale: 2,
    })
      .then(() => {
        setCopiedToast(true);
        window.setTimeout(() => setCopiedToast(false), 1800);
      })
      .catch(() => {});
  }, [svgMarkup, activeDoc.name, theme, transparent]);

  // Global keyboard shortcuts: Ctrl+S (SVG), Ctrl+E (PNG 4x)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleExportSvg();
      } else if (e.key.toLowerCase() === "e") {
        e.preventDefault();
        handleExportPng();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleExportSvg, handleExportPng]);

  const startResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const onMove = (ev: PointerEvent) => {
      const pct = (ev.clientX / window.innerWidth) * 100;
      setSplitPct(Math.max(24, Math.min(68, pct)));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-[#09090b] text-[#f4f4f5] overflow-hidden">
      <TopBar
        documents={documents}
        activeId={activeDoc.id}
        themeId={themeId}
        transparent={transparent}
        copiedToast={copiedToast}
        onSelectDoc={setActiveId}
        onNewDoc={handleNewDoc}
        onCloseDoc={handleCloseDoc}
        onImportFile={() => fileInputRef.current?.click()}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onChangeTheme={setThemeId}
        onToggleTransparent={() => setTransparent((v) => !v)}
        onExportSvg={handleExportSvg}
        onExportPng={handleExportPng}
        onExportPdf={handleExportPdf}
        onCopyPng={handleCopyPng}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".mmd,.mermaid,.puml,.plantuml,.txt"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          void file.text().then((text) => handleImportText(file.name, text));
          e.target.value = "";
        }}
      />

      <main className="flex-1 min-h-0 flex relative overflow-hidden">
        <div style={{ width: `${splitPct}%` }} className="h-full shrink-0 min-w-[260px]">
          <EditorPane
            code={activeDoc.code}
            dialect={dialect}
            error={renderError}
            onChange={updateActiveCode}
            onDropFile={handleImportText}
          />
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize editor and canvas"
          onPointerDown={startResize}
          className="w-1 bg-transparent hover:bg-white/[0.14] cursor-col-resize shrink-0 transition-colors"
        />

        <div className="flex-1 h-full min-w-0">
          <CanvasPane
            svgMarkup={svgMarkup}
            theme={theme}
            transparent={transparent}
            zoom={zoom}
            onChangeZoom={setZoom}
          />
        </div>
      </main>

      <StatusBar
        dialect={dialect}
        lines={activeDoc.code.split(/\r?\n/).length}
        chars={activeDoc.code.length}
        zoom={zoom}
        renderMs={renderMs}
        hasError={Boolean(renderError)}
      />

      <TemplateDialog
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onSelect={handleSelectTemplate}
      />
    </div>
  );
}

function applyIntrinsicSvgSize(svgMarkup: string): string {
  const vb = svgMarkup.match(/viewBox="([^"]+)"/);
  if (!vb) return svgMarkup;
  const parts = vb[1].trim().split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || !Number.isFinite(parts[2]) || !Number.isFinite(parts[3])) {
    return svgMarkup;
  }
  const rawW = Math.max(240, parts[2]);
  const rawH = Math.max(180, parts[3]);
  const scale = rawW > 760 ? 760 / rawW : 1;
  const w = Math.round(rawW * scale);
  const h = Math.round(rawH * scale);
  return svgMarkup.replace(
    /<svg\b([^>]*)>/,
    (_m, attrs: string) => {
      const cleaned = attrs
        .replace(/\swidth="[^"]*"/g, "")
        .replace(/\sheight="[^"]*"/g, "")
        .replace(/\sstyle="[^"]*"/g, "");
      return `<svg${cleaned} width="${w}" height="${h}" style="max-width:none;display:block;">`;
    }
  );
}
