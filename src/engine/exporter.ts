import type { DiagramTheme } from "./themes";

export interface ExportOptions {
  svgMarkup: string;
  filename: string;
  theme: DiagramTheme;
  transparent: boolean;
  scale?: number;
}

interface TauriGlobal {
  core?: {
    invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  };
}

function getTauriInvoke(): TauriGlobal["core"] | null {
  const w = window as unknown as { __TAURI__?: TauriGlobal };
  return w.__TAURI__?.core?.invoke ? w.__TAURI__.core : null;
}

function normalizeSvg(svgMarkup: string, background: string | null): {
  xml: string;
  width: number;
  height: number;
} {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgMarkup, "image/svg+xml");
  const svg = doc.querySelector("svg");
  if (!svg) {
    throw new Error("No rendered SVG element available to export.");
  }

  let width = 800;
  let height = 600;
  const viewBox = svg.getAttribute("viewBox");
  if (viewBox) {
    const parts = viewBox.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3])) {
      width = Math.max(1, Math.ceil(parts[2]));
      height = Math.max(1, Math.ceil(parts[3]));
    }
  } else {
    const wAttr = parseFloat(svg.getAttribute("width") || "800");
    const hAttr = parseFloat(svg.getAttribute("height") || "600");
    if (Number.isFinite(wAttr) && wAttr > 0) width = Math.ceil(wAttr);
    if (Number.isFinite(hAttr) && hAttr > 0) height = Math.ceil(hAttr);
  }

  const padding = 24;
  const totalW = width + padding * 2;
  const totalH = height + padding * 2;

  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  svg.setAttribute("width", String(totalW));
  svg.setAttribute("height", String(totalH));
  svg.setAttribute("viewBox", `${-padding} ${-padding} ${totalW} ${totalH}`);
  svg.removeAttribute("style");

  if (background) {
    const rect = doc.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", String(-padding));
    rect.setAttribute("y", String(-padding));
    rect.setAttribute("width", String(totalW));
    rect.setAttribute("height", String(totalH));
    rect.setAttribute("fill", background);
    svg.insertBefore(rect, svg.firstChild);
  }

  const serializer = new XMLSerializer();
  return { xml: serializer.serializeToString(svg), width: totalW, height: totalH };
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function saveBlob(
  blob: Blob,
  filename: string,
  filterName: string,
  extension: string
): Promise<void> {
  const tauri = getTauriInvoke();
  if (tauri) {
    const bytes = Array.from(new Uint8Array(await blob.arrayBuffer()));
    await tauri.invoke<string | null>("save_file_with_dialog", {
      defaultName: filename,
      filterName,
      extension,
      data: bytes,
    });
    return;
  }
  triggerBrowserDownload(blob, filename);
}

export async function exportSvgFile(opts: ExportOptions): Promise<void> {
  const { xml } = normalizeSvg(opts.svgMarkup, opts.transparent ? null : opts.theme.exportBg);
  const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  await saveBlob(blob, `${sanitizeFilename(opts.filename)}.svg`, "SVG Vector", "svg");
}

async function rasterizeSvgCanvas(
  opts: ExportOptions,
  forceOpaqueBackground?: string
): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  const scale = opts.scale ?? 4;
  const bg = forceOpaqueBackground ?? (opts.transparent ? null : opts.theme.exportBg);
  const { xml, width, height } = normalizeSvg(opts.svgMarkup, bg);

  const svgBlob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Failed to rasterize SVG."));
      image.src = url;
    });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable.");

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    return { canvas, width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function renderPngBlob(opts: ExportOptions): Promise<Blob> {
  const { canvas } = await rasterizeSvgCanvas(opts);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("PNG encoding returned empty blob."))),
      "image/png"
    );
  });
}

export async function exportPngFile(opts: ExportOptions): Promise<void> {
  const blob = await renderPngBlob(opts);
  await saveBlob(blob, `${sanitizeFilename(opts.filename)}.png`, "PNG Image", "png");
}

export async function copyPngToClipboard(opts: ExportOptions): Promise<void> {
  const blob = await renderPngBlob({ ...opts, scale: opts.scale ?? 2 });
  if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
    throw new Error("Clipboard image API is unavailable in this browser.");
  }
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

export function buildPdfFromJpeg(
  jpegBytes: Uint8Array,
  pixelWidth: number,
  pixelHeight: number,
  pageWidthPt: number,
  pageHeightPt: number
): Uint8Array {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let cursor = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(b);
    cursor += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    cursor += b.length;
  };

  pushStr("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");

  // 1: Catalog
  offsets.push(cursor);
  pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // 2: Pages
  offsets.push(cursor);
  pushStr("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  const wPt = pageWidthPt.toFixed(2);
  const hPt = pageHeightPt.toFixed(2);

  // 3: Page
  offsets.push(cursor);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (DCTDecode / JPEG)
  offsets.push(cursor);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr("\nendstream\nendobj\n");

  // 5: Page Content Stream
  const streamBody = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im0 Do\nQ\n`;
  offsets.push(cursor);
  pushStr(`5 0 obj\n<< /Length ${streamBody.length} >>\nstream\n${streamBody}endstream\nendobj\n`);

  // Cross-reference table
  const xrefPos = cursor;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
  );

  const out = new Uint8Array(cursor);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

export async function exportPdfPrint(opts: ExportOptions): Promise<void> {
  const bg = opts.transparent ? "#ffffff" : opts.theme.exportBg;
  const { canvas, width, height } = await rasterizeSvgCanvas(
    { ...opts, scale: opts.scale ?? 3 },
    bg
  );

  const jpegBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("JPEG encoding failed for PDF export."))),
      "image/jpeg",
      0.96
    );
  });

  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const pageWidthPt = width * 0.75;
  const pageHeightPt = height * 0.75;
  const pdfBytes = buildPdfFromJpeg(
    jpegBytes,
    canvas.width,
    canvas.height,
    pageWidthPt,
    pageHeightPt
  );
  const pdfBuffer = pdfBytes.buffer.slice(
    pdfBytes.byteOffset,
    pdfBytes.byteOffset + pdfBytes.byteLength
  ) as ArrayBuffer;
  const pdfBlob = new Blob([pdfBuffer], { type: "application/pdf" });
  await saveBlob(pdfBlob, `${sanitizeFilename(opts.filename)}.pdf`, "PDF Document", "pdf");
}

function sanitizeFilename(name: string): string {
  const clean = name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-|-$/g, "");
  return clean || "diagram";
}
