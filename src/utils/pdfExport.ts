import { jsPDF } from 'jspdf';
import {
  CADLayer,
  CADShape,
  Door,
  LegendDefinition,
  LegendMarker,
  Measurement,
  Point,
  Wall,
} from '../types';
import { drawLegendSymbolCanvas2D } from './legendPresets';

export type PdfExportMode =
  | 'overview_and_per_legend'
  | 'per_legend_only'
  | 'overview_only'
  | 'per_category';

export interface PdfExportOptions {
  title: string;
  pageSize: 'a4' | 'a3';
  orientation: 'landscape' | 'portrait';
  exportMode: PdfExportMode;
  selectedLegendIds: string[];
  backgroundOpacity: number;
  includeBaseAnnotations: boolean;
  cadPrintLightBackground?: boolean;
  mode: 'measure' | 'cad';
  backgroundImageSrc?: string;
  measurements?: Measurement[];
  walls?: Wall[];
  doors?: Door[];
  cadShapes?: CADShape[];
  cadLayers?: CADLayer[];
  legends: LegendDefinition[];
  markers: LegendMarker[];
}

interface PageSpec {
  subtitle: string;
  badgeText: string;
  pageLegends: LegendDefinition[];
  pageMarkers: LegendMarker[];
  isSingleLegendPage?: boolean;
  singleLegend?: LegendDefinition;
}

const loadImage = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

const normalizeColorForLightPaper = (hex: string, convertWhite: boolean): string => {
  if (!convertWhite) return hex;
  const lower = hex.trim().toLowerCase();
  if (lower === '#ffffff' || lower === '#fff' || lower === 'white') {
    return '#1e293b';
  }
  return hex;
};

export async function generateLegendPdf(options: PdfExportOptions): Promise<{
  pageCount: number;
  fileName: string;
}> {
  const {
    title,
    pageSize,
    orientation,
    exportMode,
    selectedLegendIds,
    backgroundOpacity,
    includeBaseAnnotations,
    cadPrintLightBackground = true,
    mode,
    backgroundImageSrc,
    measurements = [],
    walls = [],
    doors = [],
    cadShapes = [],
    cadLayers = [],
    legends,
    markers,
  } = options;

  const selectedLegendSet = new Set(selectedLegendIds);
  const activeLegends = legends.filter((l) => selectedLegendSet.has(l.id));
  const activeMarkers = markers.filter((m) => selectedLegendSet.has(m.legendId));

  // Build pages plan
  const pagesToRender: PageSpec[] = [];

  if (exportMode === 'overview_only' || exportMode === 'overview_and_per_legend') {
    pagesToRender.push({
      subtitle: '綜合平面圖與圖例統計總表',
      badgeText: `總覽 · ${activeLegends.length} 項圖例 · 共 ${activeMarkers.length} 處標記`,
      pageLegends: activeLegends,
      pageMarkers: activeMarkers,
    });
  }

  if (exportMode === 'overview_and_per_legend' || exportMode === 'per_legend_only') {
    for (const legend of activeLegends) {
      const legMarkers = activeMarkers.filter((m) => m.legendId === legend.id);
      pagesToRender.push({
        subtitle: `圖例分頁：[${legend.code}] ${legend.name}`,
        badgeText: `分類：${legend.category} · 共 ${legMarkers.length} 處`,
        pageLegends: [legend],
        pageMarkers: legMarkers,
        isSingleLegendPage: true,
        singleLegend: legend,
      });
    }
  }

  if (exportMode === 'per_category') {
    const categories = Array.from(new Set(activeLegends.map((l) => l.category || '其他設備')));
    for (const cat of categories) {
      const catLegends = activeLegends.filter((l) => (l.category || '其他設備') === cat);
      const catIds = new Set(catLegends.map((l) => l.id));
      const catMarkers = activeMarkers.filter((m) => catIds.has(m.legendId));
      pagesToRender.push({
        subtitle: `圖例分類分頁：${cat}`,
        badgeText: `${catLegends.length} 種圖例 · 共 ${catMarkers.length} 處`,
        pageLegends: catLegends,
        pageMarkers: catMarkers,
      });
    }
  }

  if (pagesToRender.length === 0) {
    pagesToRender.push({
      subtitle: '平面圖輸出',
      badgeText: '無選取圖例',
      pageLegends: [],
      pageMarkers: [],
    });
  }

  // Load background image if any
  const bgImg = backgroundImageSrc ? await loadImage(backgroundImageSrc) : null;

  // Compute bounding box of scene
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const expandBounds = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };

  if (bgImg) {
    expandBounds(0, 0);
    expandBounds(bgImg.width, bgImg.height);
  }

  if (includeBaseAnnotations) {
    if (mode === 'measure') {
      measurements.forEach((m) => m.points.forEach((p) => expandBounds(p.x, p.y)));
      walls.forEach((w) => w.points.forEach((p) => expandBounds(p.x, p.y)));
      doors.forEach((d) => d.points.forEach((p) => expandBounds(p.x, p.y)));
    } else {
      const visibleLayerIds = new Set(
        cadLayers.filter((l) => l.visible).map((l) => l.id)
      );
      cadShapes.forEach((s) => {
        if (cadLayers.length > 0 && s.layerId && !visibleLayerIds.has(s.layerId)) return;
        s.points.forEach((p) => expandBounds(p.x, p.y));
        if (s.type === 'circle' && s.points.length === 2) {
          const r = Math.hypot(s.points[1].x - s.points[0].x, s.points[1].y - s.points[0].y);
          expandBounds(s.points[0].x - r, s.points[0].y - r);
          expandBounds(s.points[0].x + r, s.points[0].y + r);
        }
      });
    }
  }

  markers.forEach((m) => {
    expandBounds(m.x - m.size * 1.5, m.y - m.size * 1.5);
    expandBounds(m.x + m.size * 1.5, m.y + m.size * 1.5);
  });

  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 1200;
    maxY = 800;
  }

  // Add slight margin when no background image dominates
  if (!bgImg) {
    const padX = Math.max(40, (maxX - minX) * 0.08);
    const padY = Math.max(40, (maxY - minY) * 0.08);
    minX -= padX;
    minY -= padY;
    maxX += padX;
    maxY += padY;
  }

  const sceneW = Math.max(10, maxX - minX);
  const sceneH = Math.max(10, maxY - minY);

  // Canvas high-res pixel dimensions (~200 DPI for A4, higher for A3)
  const baseShort = pageSize === 'a3' ? 2384 : 1684;
  const baseLong = pageSize === 'a3' ? 3370 : 2384;
  const canvasW = orientation === 'landscape' ? baseLong : baseShort;
  const canvasH = orientation === 'landscape' ? baseShort : baseLong;

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: pageSize,
  });

  const pdfWidthMm = pdf.internal.pageSize.getWidth();
  const pdfHeightMm = pdf.internal.pageSize.getHeight();
  const dateStr = new Date().toLocaleDateString('zh-TW');

  for (let pageIdx = 0; pageIdx < pagesToRender.length; pageIdx++) {
    const spec = pagesToRender[pageIdx];
    if (pageIdx > 0) pdf.addPage();

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d')!;

    const isDarkPaper = mode === 'cad' && !cadPrintLightBackground;
    const paperBg = isDarkPaper ? '#0f172a' : '#ffffff';
    const inkColor = isDarkPaper ? '#f8fafc' : '#141414';
    const mutedInk = isDarkPaper ? '#94a3b8' : '#64748b';
    const borderInk = isDarkPaper ? '#334155' : '#cbd5e1';
    const panelBg = isDarkPaper ? '#1e293b' : '#f8fafc';

    // Fill page background
    ctx.fillStyle = paperBg;
    ctx.fillRect(0, 0, canvasW, canvasH);

    const margin = Math.round(canvasW * 0.025);
    const headerH = Math.round(canvasH * 0.065);
    const footerH = Math.round(canvasH * 0.028);

    // Outer Drawing Frame
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(margin, margin, canvasW - margin * 2, canvasH - margin * 2);

    // Header Bar
    ctx.fillStyle = panelBg;
    ctx.fillRect(margin, margin, canvasW - margin * 2, headerH);
    ctx.strokeStyle = borderInk;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(margin, margin + headerH);
    ctx.lineTo(canvasW - margin, margin + headerH);
    ctx.stroke();

    // Header Title & Subtitle
    const titleFontPx = Math.round(headerH * 0.36);
    const subFontPx = Math.round(headerH * 0.24);
    ctx.fillStyle = inkColor;
    ctx.font = `700 ${titleFontPx}px "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(title || '工程平面圖與圖例表', margin + 24, margin + headerH * 0.36);

    ctx.fillStyle = mutedInk;
    ctx.font = `600 ${subFontPx}px "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif`;
    ctx.fillText(spec.subtitle, margin + 24, margin + headerH * 0.72);

    // Header Right Metadata
    ctx.textAlign = 'right';
    ctx.fillStyle = inkColor;
    ctx.font = `600 ${subFontPx}px "JetBrains Mono", "Microsoft JhengHei", sans-serif`;
    ctx.fillText(spec.badgeText, canvasW - margin - 24, margin + headerH * 0.36);
    ctx.fillStyle = mutedInk;
    ctx.font = `400 ${Math.round(subFontPx * 0.88)}px "JetBrains Mono", "Microsoft JhengHei", sans-serif`;
    ctx.fillText(
      `輸出日期：${dateStr}   |   第 ${pageIdx + 1} / ${pagesToRender.length} 頁`,
      canvasW - margin - 24,
      margin + headerH * 0.72
    );

    // Compute Content Regions: Plan Viewport + Legend Table Sidebar/Bottom
    const contentTop = margin + headerH;
    const contentBottom = canvasH - margin - footerH;
    const contentH = contentBottom - contentTop;
    const contentW = canvasW - margin * 2;

    let planRect: { x: number; y: number; w: number; h: number };
    let tableRect: { x: number; y: number; w: number; h: number };

    if (orientation === 'landscape') {
      const tableW = Math.round(contentW * 0.28);
      planRect = { x: margin, y: contentTop, w: contentW - tableW, h: contentH };
      tableRect = { x: margin + contentW - tableW, y: contentTop, w: tableW, h: contentH };
    } else {
      const tableH = Math.round(contentH * 0.3);
      planRect = { x: margin, y: contentTop, w: contentW, h: contentH - tableH };
      tableRect = { x: margin, y: contentTop + contentH - tableH, w: contentW, h: tableH };
    }

    // Divider between Plan and Legend Table
    ctx.strokeStyle = borderInk;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (orientation === 'landscape') {
      ctx.moveTo(tableRect.x, tableRect.y);
      ctx.lineTo(tableRect.x, tableRect.y + tableRect.h);
    } else {
      ctx.moveTo(tableRect.x, tableRect.y);
      ctx.lineTo(tableRect.x + tableRect.w, tableRect.y);
    }
    ctx.stroke();

    // Render Floor Plan inside planRect
    ctx.save();
    ctx.beginPath();
    ctx.rect(planRect.x, planRect.y, planRect.w, planRect.h);
    ctx.clip();

    const innerPad = 28;
    const availW = Math.max(10, planRect.w - innerPad * 2);
    const availH = Math.max(10, planRect.h - innerPad * 2);
    const fitScale = Math.min(availW / sceneW, availH / sceneH);
    const offsetX = planRect.x + (planRect.w - sceneW * fitScale) / 2 - minX * fitScale;
    const offsetY = planRect.y + (planRect.h - sceneH * fitScale) / 2 - minY * fitScale;

    const toCanvasX = (wx: number) => offsetX + wx * fitScale;
    const toCanvasY = (wy: number) => offsetY + wy * fitScale;

    // 1. Draw Background Image
    if (bgImg) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.05, Math.min(1, backgroundOpacity));
      ctx.drawImage(
        bgImg,
        toCanvasX(0),
        toCanvasY(0),
        bgImg.width * fitScale,
        bgImg.height * fitScale
      );
      ctx.restore();
    }

    // 2. Draw Base Annotations (if enabled)
    if (includeBaseAnnotations) {
      ctx.save();
      if (mode === 'measure') {
        // Walls
        walls.forEach((w) => {
          if (w.points.length < 2) return;
          ctx.beginPath();
          w.points.forEach((p, i) => {
            if (i === 0) ctx.moveTo(toCanvasX(p.x), toCanvasY(p.y));
            else ctx.lineTo(toCanvasX(p.x), toCanvasY(p.y));
          });
          ctx.strokeStyle = w.color || '#64748b';
          ctx.lineWidth = Math.max(2, 6 * fitScale);
          ctx.globalAlpha = 0.6;
          ctx.stroke();
        });

        // Doors
        doors.forEach((d) => {
          if (d.points.length < 2) return;
          ctx.beginPath();
          ctx.setLineDash([8, 4]);
          d.points.forEach((p, i) => {
            if (i === 0) ctx.moveTo(toCanvasX(p.x), toCanvasY(p.y));
            else ctx.lineTo(toCanvasX(p.x), toCanvasY(p.y));
          });
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = Math.max(1.5, 4 * fitScale);
          ctx.globalAlpha = 0.8;
          ctx.stroke();
          ctx.setLineDash([]);
        });

        // Measurements
        measurements.forEach((m) => {
          if (m.points.length < 2) return;
          ctx.beginPath();
          m.points.forEach((p, i) => {
            if (i === 0) ctx.moveTo(toCanvasX(p.x), toCanvasY(p.y));
            else ctx.lineTo(toCanvasX(p.x), toCanvasY(p.y));
          });
          if (m.type === 'area') ctx.closePath();
          ctx.strokeStyle = m.color || '#3b82f6';
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.75;
          ctx.stroke();
          if (m.type === 'area') {
            ctx.fillStyle = m.color || '#10b981';
            ctx.globalAlpha = 0.12;
            ctx.fill();
          }
        });
      } else {
        // CAD Shapes
        const visibleLayerIds = new Set(
          cadLayers.filter((l) => l.visible).map((l) => l.id)
        );
        cadShapes.forEach((shape) => {
          if (cadLayers.length > 0 && shape.layerId && !visibleLayerIds.has(shape.layerId)) {
            return;
          }
          const stroke = normalizeColorForLightPaper(shape.color, !isDarkPaper);
          ctx.strokeStyle = stroke;
          ctx.fillStyle = stroke;
          ctx.lineWidth = Math.max(1.2, shape.strokeWidth * 0.8);
          ctx.globalAlpha = 0.85;

          if (shape.type === 'line' && shape.points.length >= 2) {
            ctx.beginPath();
            shape.points.forEach((p, i) => {
              if (i === 0) ctx.moveTo(toCanvasX(p.x), toCanvasY(p.y));
              else ctx.lineTo(toCanvasX(p.x), toCanvasY(p.y));
            });
            ctx.stroke();
          } else if (shape.type === 'rect' && shape.points.length === 2) {
            const x = Math.min(shape.points[0].x, shape.points[1].x);
            const y = Math.min(shape.points[0].y, shape.points[1].y);
            const w = Math.abs(shape.points[1].x - shape.points[0].x);
            const h = Math.abs(shape.points[1].y - shape.points[0].y);
            ctx.strokeRect(toCanvasX(x), toCanvasY(y), w * fitScale, h * fitScale);
          } else if (shape.type === 'circle' && shape.points.length === 2) {
            const r = Math.hypot(
              shape.points[1].x - shape.points[0].x,
              shape.points[1].y - shape.points[0].y
            );
            ctx.beginPath();
            ctx.arc(toCanvasX(shape.points[0].x), toCanvasY(shape.points[0].y), r * fitScale, 0, Math.PI * 2);
            ctx.stroke();
          } else if (shape.type === 'text' && shape.text && shape.points.length >= 1) {
            const fontPx = Math.max(12, 16 * fitScale);
            ctx.font = `600 ${fontPx}px "Microsoft JhengHei", sans-serif`;
            ctx.fillText(shape.text, toCanvasX(shape.points[0].x), toCanvasY(shape.points[0].y));
          } else if (
            (shape.type === 'door_swing' ||
              shape.type === 'door_sliding' ||
              shape.type === 'window' ||
              shape.type === 'dimension') &&
            shape.points.length === 2
          ) {
            ctx.beginPath();
            ctx.moveTo(toCanvasX(shape.points[0].x), toCanvasY(shape.points[0].y));
            ctx.lineTo(toCanvasX(shape.points[1].x), toCanvasY(shape.points[1].y));
            ctx.stroke();
          }
        });
      }
      ctx.restore();
    }

    // 3. Draw Page Legend Markers
    const legendMap = new Map(legends.map((l) => [l.id, l]));
    spec.pageMarkers.forEach((marker, idx) => {
      const legend = legendMap.get(marker.legendId);
      if (!legend) return;

      const cx = toCanvasX(marker.x);
      const cy = toCanvasY(marker.y);
      // Scale marker proportionally with fitScale, clamped so it remains readable on PDF
      const drawR = Math.max(10, Math.min(90, marker.size * fitScale));

      const drawColor = normalizeColorForLightPaper(legend.color, !isDarkPaper);

      // On Single Legend Pages, add subtle highlight halo so points jump out
      if (spec.isSingleLegendPage) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, drawR * 1.45, 0, Math.PI * 2);
        ctx.fillStyle = drawColor;
        ctx.globalAlpha = 0.14;
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(cx, cy);
      if (marker.rotation) {
        ctx.rotate((marker.rotation * Math.PI) / 180);
      }
      drawLegendSymbolCanvas2D(ctx, legend.symbol, 0, 0, drawR, drawColor, legend.code, 1.1);
      ctx.restore();

      // Code / Sequence tag
      const tag =
        spec.isSingleLegendPage
          ? `${legend.code}-${idx + 1}`
          : marker.label || legend.code;

      if (tag && (legend.symbol !== 'code_badge' || spec.isSingleLegendPage)) {
        const tagFont = Math.max(12, Math.round(drawR * 0.72));
        ctx.save();
        ctx.font = `700 ${tagFont}px "JetBrains Mono", "Microsoft JhengHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const ty = cy + drawR + 4;
        ctx.lineWidth = 3;
        ctx.strokeStyle = paperBg;
        ctx.strokeText(tag, cx, ty);
        ctx.fillStyle = drawColor;
        ctx.fillText(tag, cx, ty);
        ctx.restore();
      }
    });

    ctx.restore(); // End planRect clip

    // Render Right/Bottom Legend Table Panel
    ctx.save();
    ctx.fillStyle = panelBg;
    ctx.fillRect(tableRect.x + 1, tableRect.y + 1, tableRect.w - 2, tableRect.h - 2);

    const tPad = 20;
    const tx = tableRect.x + tPad;
    const tw = tableRect.w - tPad * 2;
    let ty = tableRect.y + tPad;

    const sectionTitlePx = Math.max(18, Math.round(canvasH * 0.015));
    const rowFontPx = Math.max(14, Math.round(canvasH * 0.012));

    ctx.fillStyle = inkColor;
    ctx.font = `700 ${sectionTitlePx}px "Microsoft JhengHei", "PingFang TC", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    if (spec.isSingleLegendPage && spec.singleLegend) {
      const leg = spec.singleLegend;
      const drawColor = normalizeColorForLightPaper(leg.color, !isDarkPaper);
      ctx.fillText('圖例專屬明細', tx, ty);
      ty += sectionTitlePx + 14;

      // Highlight Card for single legend
      const cardH = Math.round(rowFontPx * 6.2);
      ctx.fillStyle = paperBg;
      ctx.strokeStyle = borderInk;
      ctx.lineWidth = 1.5;
      ctx.fillRect(tx, ty, tw, cardH);
      ctx.strokeRect(tx, ty, tw, cardH);

      const symR = Math.round(rowFontPx * 1.4);
      drawLegendSymbolCanvas2D(ctx, leg.symbol, tx + symR + 18, ty + cardH / 2, symR, drawColor, leg.code, 1.2);

      const infoX = tx + symR * 2 + 34;
      ctx.fillStyle = inkColor;
      ctx.font = `700 ${Math.round(rowFontPx * 1.2)}px "Microsoft JhengHei", sans-serif`;
      ctx.fillText(`[${leg.code}] ${leg.name}`, infoX, ty + 18);

      ctx.fillStyle = mutedInk;
      ctx.font = `500 ${rowFontPx}px "Microsoft JhengHei", sans-serif`;
      ctx.fillText(`分類圖層：${leg.category}`, infoX, ty + 18 + rowFontPx * 1.7);
      if (leg.note) {
        ctx.fillText(`規格說明：${leg.note}`, infoX, ty + 18 + rowFontPx * 3.2);
      }

      ty += cardH + 18;

      // Quantity box
      ctx.fillStyle = inkColor;
      ctx.font = `700 ${Math.round(rowFontPx * 1.15)}px "JetBrains Mono", "Microsoft JhengHei", sans-serif`;
      ctx.fillText(`標記總數量：${spec.pageMarkers.length} 處`, tx, ty);
      ty += rowFontPx * 2;

      // Individual marker list (up to fitting height)
      if (spec.pageMarkers.length > 0) {
        ctx.strokeStyle = borderInk;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + tw, ty);
        ctx.stroke();
        ty += 10;

        ctx.fillStyle = mutedInk;
        ctx.font = `700 ${Math.round(rowFontPx * 0.88)}px "Microsoft JhengHei", sans-serif`;
        ctx.fillText('點位編號', tx, ty);
        ctx.textAlign = 'right';
        ctx.fillText('標記大小 / 座標', tx + tw, ty);
        ctx.textAlign = 'left';
        ty += rowFontPx * 1.5;

        const maxRows = Math.floor((tableRect.y + tableRect.h - tPad - ty) / (rowFontPx * 1.6));
        const rowsToShow = spec.pageMarkers.slice(0, Math.max(1, maxRows));
        rowsToShow.forEach((m, i) => {
          ctx.fillStyle = inkColor;
          ctx.font = `600 ${Math.round(rowFontPx * 0.9)}px "JetBrains Mono", sans-serif`;
          ctx.fillText(`${leg.code}-${i + 1}${m.label ? ` (${m.label})` : ''}`, tx, ty);

          ctx.fillStyle = mutedInk;
          ctx.textAlign = 'right';
          ctx.fillText(
            `${m.size}px  (${Math.round(m.x)}, ${Math.round(m.y)})`,
            tx + tw,
            ty
          );
          ctx.textAlign = 'left';
          ty += rowFontPx * 1.55;
        });

        if (spec.pageMarkers.length > rowsToShow.length) {
          ctx.fillStyle = mutedInk;
          ctx.font = `italic ${Math.round(rowFontPx * 0.85)}px "Microsoft JhengHei", sans-serif`;
          ctx.fillText(
            `... 其餘 ${spec.pageMarkers.length - rowsToShow.length} 處已標記於左側平面圖`,
            tx,
            ty
          );
        }
      } else {
        ctx.fillStyle = mutedInk;
        ctx.font = `400 ${rowFontPx}px "Microsoft JhengHei", sans-serif`;
        ctx.fillText('此圖例尚未在平面圖上標記任何點位。', tx, ty);
      }
    } else {
      // Overview / Category Legend Schedule Table
      ctx.fillText('圖例表與數量統計 (Legend Schedule)', tx, ty);
      ty += sectionTitlePx + 14;

      // Table Header
      const colSymW = 48;
      const colQtyW = 70;
      const rowH = Math.round(rowFontPx * 2.35);

      ctx.fillStyle = paperBg;
      ctx.fillRect(tx, ty, tw, rowH);
      ctx.strokeStyle = borderInk;
      ctx.strokeRect(tx, ty, tw, rowH);

      ctx.fillStyle = mutedInk;
      ctx.font = `700 ${Math.round(rowFontPx * 0.85)}px "Microsoft JhengHei", sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.fillText('符號', tx + 8, ty + rowH / 2);
      ctx.fillText('代號 / 名稱 / 備註', tx + colSymW + 8, ty + rowH / 2);
      ctx.textAlign = 'right';
      ctx.fillText('數量', tx + tw - 12, ty + rowH / 2);
      ctx.textAlign = 'left';
      ty += rowH;

      const countMap = spec.pageMarkers.reduce<Record<string, number>>((acc, m) => {
        acc[m.legendId] = (acc[m.legendId] || 0) + 1;
        return acc;
      }, {});

      const availableTableH = tableRect.y + tableRect.h - tPad - ty - rowH;
      const maxRows = Math.max(1, Math.floor(availableTableH / rowH));
      const rows = spec.pageLegends.slice(0, maxRows);

      rows.forEach((leg, i) => {
        const count = countMap[leg.id] || 0;
        const drawColor = normalizeColorForLightPaper(leg.color, !isDarkPaper);

        if (i % 2 === 1) {
          ctx.fillStyle = isDarkPaper ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)';
          ctx.fillRect(tx, ty, tw, rowH);
        }

        ctx.strokeStyle = borderInk;
        ctx.beginPath();
        ctx.moveTo(tx, ty + rowH);
        ctx.lineTo(tx + tw, ty + rowH);
        ctx.stroke();

        // Symbol thumbnail
        const symR = Math.min(13, Math.round(rowH * 0.3));
        drawLegendSymbolCanvas2D(ctx, leg.symbol, tx + colSymW / 2, ty + rowH / 2, symR, drawColor, leg.code, 1);

        // Text
        ctx.fillStyle = inkColor;
        ctx.font = `700 ${Math.round(rowFontPx * 0.92)}px "JetBrains Mono", "Microsoft JhengHei", sans-serif`;
        const mainText = `[${leg.code}] ${leg.name}`;
        ctx.fillText(mainText, tx + colSymW + 8, ty + rowH * (leg.note ? 0.34 : 0.5));

        if (leg.note) {
          ctx.fillStyle = mutedInk;
          ctx.font = `400 ${Math.round(rowFontPx * 0.76)}px "Microsoft JhengHei", sans-serif`;
          ctx.fillText(leg.note.slice(0, 26), tx + colSymW + 8, ty + rowH * 0.72);
        }

        // Count
        ctx.fillStyle = inkColor;
        ctx.font = `700 ${rowFontPx}px "JetBrains Mono", sans-serif`;
        ctx.textAlign = 'right';
        ctx.fillText(`${count}`, tx + tw - 12, ty + rowH / 2);
        ctx.textAlign = 'left';

        ty += rowH;
      });

      if (spec.pageLegends.length > rows.length) {
        ctx.fillStyle = mutedInk;
        ctx.font = `italic ${Math.round(rowFontPx * 0.85)}px "Microsoft JhengHei", sans-serif`;
        ctx.fillText(`... 另有 ${spec.pageLegends.length - rows.length} 項圖例`, tx + 8, ty + rowH * 0.5);
        ty += rowH;
      }

      // Total summary row
      ctx.fillStyle = inkColor;
      ctx.font = `700 ${rowFontPx}px "Microsoft JhengHei", sans-serif`;
      ctx.fillText(`合計 (${spec.pageLegends.length} 種圖例)`, tx + 8, ty + rowH * 0.55);
      ctx.textAlign = 'right';
      ctx.font = `700 ${Math.round(rowFontPx * 1.1)}px "JetBrains Mono", sans-serif`;
      ctx.fillText(`${spec.pageMarkers.length} 處`, tx + tw - 12, ty + rowH * 0.55);
      ctx.textAlign = 'left';
    }

    ctx.restore();

    // Footer Bar
    ctx.fillStyle = mutedInk;
    ctx.font = `500 ${Math.round(footerH * 0.45)}px "Microsoft JhengHei", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('工程平面圖系統 · 圖例標記輸出報告', margin + 12, canvasH - margin - footerH / 2);

    // Add rendered canvas page to PDF
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidthMm, pdfHeightMm);
  }

  const safeFileName = `${(title || '平面圖圖例報告').replace(/[\\/:*?"<>|]/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;
  pdf.save(safeFileName);

  return {
    pageCount: pagesToRender.length,
    fileName: safeFileName,
  };
}
