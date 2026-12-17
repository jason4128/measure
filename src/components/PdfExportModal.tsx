import React, { useState, useEffect } from 'react';
import { X, FileDown, CheckSquare, Square, Layers, FileText, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import {
  CADLayer,
  CADShape,
  Door,
  LegendDefinition,
  LegendMarker,
  Measurement,
  Wall,
} from '../types';
import { LegendSymbolIcon } from '../utils/legendPresets';
import { generateLegendPdf, PdfExportMode } from '../utils/pdfExport';

interface PdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTitle: string;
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

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  isOpen,
  onClose,
  defaultTitle,
  mode,
  backgroundImageSrc,
  measurements,
  walls,
  doors,
  cadShapes,
  cadLayers,
  legends,
  markers,
}) => {
  const [title, setTitle] = useState(defaultTitle);
  const [pageSize, setPageSize] = useState<'a4' | 'a3'>('a4');
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [exportMode, setExportMode] = useState<PdfExportMode>('overview_and_per_legend');
  const [selectedLegendIds, setSelectedLegendIds] = useState<string[]>([]);
  const [backgroundOpacity, setBackgroundOpacity] = useState(0.75);
  const [includeBaseAnnotations, setIncludeBaseAnnotations] = useState(true);
  const [cadPrintLightBackground, setCadPrintLightBackground] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [exportResult, setExportResult] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(defaultTitle);
      setExportResult(null);
      // Default to selecting all currently visible legends (or all legends if none visible)
      const visibleIds = legends.filter((l) => l.visible).map((l) => l.id);
      setSelectedLegendIds(visibleIds.length > 0 ? visibleIds : legends.map((l) => l.id));
    }
  }, [isOpen, defaultTitle, legends]);

  if (!isOpen) return null;

  const countByLegend = markers.reduce<Record<string, number>>((acc, m) => {
    acc[m.legendId] = (acc[m.legendId] || 0) + 1;
    return acc;
  }, {});

  const selectedLegends = legends.filter((l) => selectedLegendIds.includes(l.id));
  const selectedCategories = Array.from(
    new Set(selectedLegends.map((l) => l.category || '其他設備'))
  );

  const estimatedPages = (() => {
    if (exportMode === 'overview_only') return 1;
    if (exportMode === 'per_legend_only') return Math.max(1, selectedLegends.length);
    if (exportMode === 'overview_and_per_legend') return 1 + selectedLegends.length;
    if (exportMode === 'per_category') return Math.max(1, selectedCategories.length);
    return 1;
  })();

  const toggleLegend = (id: string) => {
    setSelectedLegendIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExport = async () => {
    setIsExporting(true);
    setExportResult(null);
    try {
      const res = await generateLegendPdf({
        title,
        pageSize,
        orientation,
        exportMode,
        selectedLegendIds,
        backgroundOpacity,
        includeBaseAnnotations,
        cadPrintLightBackground,
        mode,
        backgroundImageSrc,
        measurements,
        walls,
        doors,
        cadShapes,
        cadLayers,
        legends,
        markers,
      });
      setExportResult(`已成功輸出 ${res.pageCount} 頁 PDF：${res.fileName}`);
    } catch (err) {
      console.error('PDF export error:', err);
      setExportResult('PDF 生成失敗，請確認圖面資料是否完整。');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        className="bg-[#F5F4F0] text-[#141414] border border-[#141414] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#141414] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold tracking-tight">輸出圖例分析 PDF</h2>
            <p className="text-xs text-[#141414]/60 mt-0.5">
              可選擇綜合總表或自動依各圖例區分獨立分頁輸出，並附帶數量統計。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-black/10 transition-colors"
            aria-label="關閉"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Title & Paper Config */}
          <div className="grid grid-cols-12 gap-4 bg-white p-4 border border-[#141414]/20">
            <div className="col-span-6">
              <label className="block text-[11px] font-bold text-[#141414]/70 mb-1">
                PDF 圖面標題
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-[#F8F8F6] border border-[#141414]/30 focus:border-[#141414] outline-none"
              />
            </div>

            <div className="col-span-3">
              <label className="block text-[11px] font-bold text-[#141414]/70 mb-1">
                紙張規格
              </label>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as 'a4' | 'a3')}
                className="w-full px-2.5 py-1.5 text-sm bg-[#F8F8F6] border border-[#141414]/30 outline-none"
              >
                <option value="a4">A4</option>
                <option value="a3">A3</option>
              </select>
            </div>

            <div className="col-span-3">
              <label className="block text-[11px] font-bold text-[#141414]/70 mb-1">
                版面方向
              </label>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as 'landscape' | 'portrait')}
                className="w-full px-2.5 py-1.5 text-sm bg-[#F8F8F6] border border-[#141414]/30 outline-none"
              >
                <option value="landscape">橫式 (Landscape)</option>
                <option value="portrait">直式 (Portrait)</option>
              </select>
            </div>
          </div>

          {/* Export Grouping Mode */}
          <div className="bg-white p-4 border border-[#141414]/20 space-y-3">
            <label className="block text-[11px] font-bold text-[#141414]/70">
              圖例區分輸出模式
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                {
                  id: 'overview_and_per_legend' as PdfExportMode,
                  title: '總覽頁 + 各圖例獨立分頁',
                  desc: '第 1 頁印全部圖例與總表，接著每個圖例各自獨立成一頁',
                },
                {
                  id: 'per_legend_only' as PdfExportMode,
                  title: '僅依各圖例獨立分頁',
                  desc: '每個勾選的圖例單獨輸出一頁，僅顯示該圖例點位與明細',
                },
                {
                  id: 'per_category' as PdfExportMode,
                  title: '依圖例分類分頁輸出',
                  desc: '依照明、開關插座、給排水等分類各自獨立輸出成一頁',
                },
                {
                  id: 'overview_only' as PdfExportMode,
                  title: '僅輸出單頁總覽與圖例表',
                  desc: '所有勾選圖例整合於同一張平面圖與右側圖例統計表',
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setExportMode(opt.id)}
                  className={`p-3 border text-left transition-all ${
                    exportMode === opt.id
                      ? 'border-[#141414] bg-[#141414] text-white'
                      : 'border-[#141414]/20 bg-[#F8F8F6] hover:border-[#141414]'
                  }`}
                >
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Layers size={13} />
                    {opt.title}
                  </div>
                  <div
                    className={`text-[11px] mt-1 leading-snug ${
                      exportMode === opt.id ? 'text-white/75' : 'text-[#141414]/60'
                    }`}
                  >
                    {opt.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Visual Options & Legend Selection */}
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-5 bg-white p-4 border border-[#141414]/20 space-y-3">
              <div className="text-[11px] font-bold text-[#141414]/70">圖面與標記選項</div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>底圖平面圖淡化</span>
                  <span className="font-mono tabular-nums font-bold">
                    {Math.round(backgroundOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={backgroundOpacity}
                  onChange={(e) => setBackgroundOpacity(parseFloat(e.target.value))}
                  className="w-full accent-[#141414]"
                />
                <p className="text-[10px] text-[#141414]/50 mt-0.5">
                  調低底圖透明度可讓圖例標記在 PDF 中更清晰醒目
                </p>
              </div>

              <label className="flex items-center gap-2 text-xs cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={includeBaseAnnotations}
                  onChange={(e) => setIncludeBaseAnnotations(e.target.checked)}
                />
                <span>同時輸出圖面線段 / 牆面 / 測量標註</span>
              </label>

              {mode === 'cad' && (
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cadPrintLightBackground}
                    onChange={(e) => setCadPrintLightBackground(e.target.checked)}
                  />
                  <span>白底工程圖列印風格（白色線條自動轉深色）</span>
                </label>
              )}
            </div>

            <div className="col-span-7 bg-white p-4 border border-[#141414]/20 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#141414]/70">
                  勾選要區分輸出的圖例 ({selectedLegendIds.length} / {legends.length})
                </span>
                <div className="flex gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSelectedLegendIds(legends.map((l) => l.id))}
                    className="text-blue-600 hover:underline"
                  >
                    全選
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedLegendIds(
                        legends.filter((l) => (countByLegend[l.id] || 0) > 0).map((l) => l.id)
                      )
                    }
                    className="text-emerald-700 hover:underline"
                  >
                    僅選有標記
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLegendIds([])}
                    className="text-[#141414]/60 hover:underline"
                  >
                    全不選
                  </button>
                </div>
              </div>

              {legends.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#141414]/50">
                  尚未建立任何圖例，仍可輸出空白平面圖。
                </div>
              ) : (
                <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                  {legends.map((leg) => {
                    const checked = selectedLegendIds.includes(leg.id);
                    const count = countByLegend[leg.id] || 0;
                    return (
                      <div
                        key={leg.id}
                        onClick={() => toggleLegend(leg.id)}
                        className={`flex items-center gap-2 px-2.5 py-1.5 border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#F8F8F6] border-[#141414]'
                            : 'bg-white border-transparent hover:border-[#141414]/20 opacity-60'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare size={14} className="shrink-0" />
                        ) : (
                          <Square size={14} className="shrink-0 opacity-40" />
                        )}
                        <LegendSymbolIcon
                          symbol={leg.symbol}
                          color={leg.color}
                          code={leg.code}
                          size={18}
                        />
                        <span className="text-[11px] font-mono font-bold">{leg.code}</span>
                        <span className="text-xs flex-1 truncate">{leg.name}</span>
                        <span className="text-[11px] text-[#141414]/50">{leg.category}</span>
                        <span className="text-[11px] font-mono font-bold tabular-nums px-1">
                          {count} 處
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {exportResult && (
            <div className="p-3 bg-emerald-50 border border-emerald-600 text-emerald-900 text-xs font-medium flex items-center gap-2">
              <FileText size={15} />
              <span>{exportResult}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-[#141414]/15 flex items-center justify-between shrink-0">
          <div className="text-xs text-[#141414]/70 font-mono tabular-nums">
            預計生成 <strong className="text-[#141414]">{estimatedPages}</strong> 頁 PDF
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#141414]/30 text-xs font-bold hover:border-[#141414] transition-colors"
            >
              關閉
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={isExporting}
              className="px-5 py-2 bg-[#141414] text-white text-xs font-bold tracking-wider hover:bg-black transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>正在產生 PDF...</span>
                </>
              ) : (
                <>
                  <FileDown size={14} />
                  <span>立即輸出 PDF</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
