import { Grid, Maximize2, Minus, Plus, RotateCcw } from "lucide-react";
import { useRef, useState, type PointerEvent, type WheelEvent } from "react";
import type { DiagramTheme } from "../engine/themes";

interface CanvasPaneProps {
  svgMarkup: string;
  theme: DiagramTheme;
  transparent: boolean;
  zoom: number;
  onChangeZoom: (next: number) => void;
}

export function CanvasPane({
  svgMarkup,
  theme,
  transparent,
  zoom,
  onChangeZoom,
}: CanvasPaneProps) {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(true);
  const draggingRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      onChangeZoom(Math.max(0.25, Math.min(4, Number((zoom + delta).toFixed(2)))));
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    draggingRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current.active) return;
    setPan({
      x: draggingRef.current.origX + (e.clientX - draggingRef.current.startX),
      y: draggingRef.current.origY + (e.clientY - draggingRef.current.startY),
    });
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    draggingRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const resetView = () => {
    onChangeZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const bgStyle = transparent
    ? undefined
    : showGrid
      ? {
          backgroundColor: theme.canvasBg,
          backgroundImage: `radial-gradient(${theme.gridColor} 1px, transparent 1px)`,
          backgroundSize: "20px 20px",
        }
      : { backgroundColor: theme.canvasBg };

  const checkerboardClass = transparent
    ? theme.isDark
      ? "bg-[#09090b] checkerboard-dark"
      : "bg-[#f8fafc] checkerboard-light"
    : "";

  return (
    <section
      aria-label="Diagram preview canvas"
      className={`h-full relative overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing ${checkerboardClass}`}
      style={bgStyle}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Rendered SVG stage */}
      <div
        data-testid="diagram-stage"
        className="pointer-events-none select-none transition-transform duration-75"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
        }}
        dangerouslySetInnerHTML={{ __html: svgMarkup }}
      />

      {/* Floating quiet zoom & view controls */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-4 right-4 h-9 px-1.5 rounded-xl bg-[#111114]/95 border border-white/[0.1] flex items-center gap-1 shadow-lg"
      >
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => onChangeZoom(Math.max(0.25, Number((zoom - 0.15).toFixed(2))))}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-white/[0.06]"
        >
          <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>

        <span className="w-12 text-center font-mono text-[11.5px] text-[#f4f4f5] tabular">
          {Math.round(zoom * 100)}%
        </span>

        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => onChangeZoom(Math.min(4, Number((zoom + 0.15).toFixed(2))))}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-white/[0.06]"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>

        <div className="w-px h-4 bg-white/[0.08] mx-0.5" />

        <button
          type="button"
          aria-label="Reset view"
          onClick={resetView}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-white/[0.06]"
        >
          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          aria-label="Fit to screen"
          onClick={() => {
            setPan({ x: 0, y: 0 });
            onChangeZoom(0.95);
          }}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-white/[0.06]"
        >
          <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          aria-label="Toggle grid"
          aria-pressed={showGrid}
          onClick={() => setShowGrid((v) => !v)}
          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
            showGrid
              ? "text-[#f4f4f5] bg-white/[0.08]"
              : "text-[#71717a] hover:text-[#f4f4f5]"
          }`}
        >
          <Grid className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      </div>
    </section>
  );
}
