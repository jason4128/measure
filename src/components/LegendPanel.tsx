import React from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Settings2,
  FileDown,
  Stamp,
  Trash2,
  Sparkles,
  Focus,
} from 'lucide-react';
import { LegendDefinition, LegendMarker } from '../types';
import { LegendSymbolIcon } from '../utils/legendPresets';

interface LegendPanelProps {
  legends: LegendDefinition[];
  markers: LegendMarker[];
  activeLegendId: string | null;
  isLegendToolActive: boolean;
  placementSize: number;
  selectedMarkers: LegendMarker[];
  theme?: 'light' | 'dark';
  onSelectLegendToStamp: (legendId: string) => void;
  onChangePlacementSize: (size: number) => void;
  onCommitPlacementSize?: (size: number) => void;
  onApplySizeToAllLegends: (size: number) => void;
  onResizeSelectedMarkers: (size: number) => void;
  onApplySizeToAllOfLegend: (legendId: string, size: number) => void;
  onToggleLegendVisible: (legendId: string) => void;
  onToggleLegendLock: (legendId: string) => void;
  onSoloLegendVisible: (legendId: string) => void;
  onSetAllLegendsVisible: (visible: boolean) => void;
  onToggleCategoryVisible: (category: string, visible: boolean) => void;
  onDeleteSelectedMarkers: () => void;
  onOpenLegendForm: () => void;
  onOpenPdfExport: () => void;
  onLoadDefaultPresets: () => void;
}

export const LegendPanel: React.FC<LegendPanelProps> = ({
  legends,
  markers,
  activeLegendId,
  isLegendToolActive,
  placementSize,
  selectedMarkers,
  theme = 'light',
  onSelectLegendToStamp,
  onChangePlacementSize,
  onCommitPlacementSize,
  onApplySizeToAllLegends,
  onResizeSelectedMarkers,
  onApplySizeToAllOfLegend,
  onToggleLegendVisible,
  onToggleLegendLock,
  onSoloLegendVisible,
  onSetAllLegendsVisible,
  onToggleCategoryVisible,
  onDeleteSelectedMarkers,
  onOpenLegendForm,
  onOpenPdfExport,
  onLoadDefaultPresets,
}) => {
  const isDark = theme === 'dark';

  const countByLegend = markers.reduce<Record<string, number>>((acc, m) => {
    acc[m.legendId] = (acc[m.legendId] || 0) + 1;
    return acc;
  }, {});

  // Group legends by category
  const categories = Array.from(new Set(legends.map((l) => l.category || '其他設備')));

  const activeLegend = legends.find((l) => l.id === activeLegendId) || legends[0] || null;
  const anyVisible = legends.some((l) => l.visible);

  const selectedMarker = selectedMarkers.length > 0 ? selectedMarkers[0] : null;
  const selectedMarkerLegend = selectedMarker
    ? legends.find((l) => l.id === selectedMarker.legendId)
    : null;

  return (
    <div className="space-y-3">
      {/* Header & Main Actions */}
      <div className="flex items-center justify-between gap-2">
        <h2
          className={`text-[11px] font-bold uppercase tracking-wider ${
            isDark ? 'text-white/60' : 'text-[#141414]/60'
          }`}
        >
          圖例標記與圖層
        </h2>
        <div className="flex items-center gap-1">
          {legends.length > 0 && (
            <button
              type="button"
              onClick={() => onSetAllLegendsVisible(!anyVisible)}
              className={`text-[10px] px-1.5 py-0.5 border transition-colors ${
                isDark
                  ? 'border-[#2a2a2a] text-white/70 hover:text-[#00FF55]'
                  : 'border-[#141414]/25 text-[#141414]/70 hover:border-[#141414]'
              }`}
              title={anyVisible ? '全部圖例隱藏' : '全部圖例顯示'}
            >
              {anyVisible ? '全隱' : '全顯'}
            </button>
          )}
        </div>
      </div>

      {/* Primary Action Buttons: Form Setup & PDF Export */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onOpenLegendForm}
          className={`px-2.5 py-2 border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            isDark
              ? 'border-[#2a2a2a] bg-[#1c1c1c] text-white hover:bg-[#2a2a2a]'
              : 'border-[#141414] bg-white hover:bg-[#141414] hover:text-[#E4E3E0]'
          }`}
        >
          <Settings2 size={13} />
          設定圖例表單
        </button>

        <button
          type="button"
          onClick={onOpenPdfExport}
          className={`px-2.5 py-2 border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            isDark
              ? 'border-[#00FF55]/50 bg-[#00FF55]/15 text-[#00FF55] hover:bg-[#00FF55]/25'
              : 'border-[#141414] bg-[#141414] text-[#E4E3E0] hover:bg-black'
          }`}
        >
          <FileDown size={13} />
          輸出 PDF
        </button>
      </div>

      {/* Selected Marker Size Inspector */}
      {selectedMarker && (
        <div
          className={`p-2.5 border space-y-2 ${
            isDark
              ? 'bg-[#1a1a1a] border-[#00FF55]/40 text-white'
              : 'bg-blue-50/70 border-blue-600 text-[#141414]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              {selectedMarkerLegend && (
                <LegendSymbolIcon
                  symbol={selectedMarkerLegend.symbol}
                  color={selectedMarkerLegend.color}
                  code={selectedMarkerLegend.code}
                  size={16}
                />
              )}
              <span className="text-[11px] font-bold truncate">
                已選圖例 ({selectedMarkers.length})
              </span>
            </div>
            <button
              type="button"
              onClick={onDeleteSelectedMarkers}
              className="text-red-500 hover:text-red-600 p-0.5"
              title="刪除選取圖例"
            >
              <Trash2 size={13} />
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span>單點大小調整</span>
              <span className="font-mono font-bold tabular-nums">{selectedMarker.size} px</span>
            </div>
            <input
              type="range"
              min={6}
              max={200}
              step={1}
              value={selectedMarker.size}
              onChange={(e) => onResizeSelectedMarkers(parseInt(e.target.value) || 16)}
              className={`w-full ${isDark ? 'accent-[#00FF55]' : 'accent-blue-600'}`}
            />
            {selectedMarkerLegend && (
              <button
                type="button"
                onClick={() =>
                  onApplySizeToAllOfLegend(selectedMarkerLegend.id, selectedMarker.size)
                }
                className={`mt-1 w-full py-1 text-[10px] border transition-colors ${
                  isDark
                    ? 'border-[#2a2a2a] hover:bg-[#2a2a2a] text-white/80'
                    : 'border-blue-600/30 bg-white hover:bg-blue-600 hover:text-white text-blue-700'
                }`}
              >
                套用此大小至全部「{selectedMarkerLegend.name}」
              </button>
            )}
          </div>
        </div>
      )}

      {/* Unified & Persistent Legend Size Control */}
      {legends.length > 0 && (
        <div
          className={`p-2.5 border space-y-2 ${
            isDark
              ? 'bg-[#0f0f0f] border-[#2a2a2a] text-white'
              : 'bg-white/80 border-[#141414]/25 text-[#141414]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="flex items-center gap-1 font-bold">
              <Stamp size={11} />
              圖例大小 {isLegendToolActive ? '(標記中)' : ''}
            </span>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={6}
                max={200}
                value={placementSize}
                onChange={(e) => {
                  const val = Math.max(6, Math.min(200, parseInt(e.target.value) || 16));
                  onChangePlacementSize(val);
                }}
                onBlur={() => onCommitPlacementSize?.(placementSize)}
                className={`w-12 px-1 py-0.5 text-[11px] font-mono font-bold tabular-nums text-right border outline-none ${
                  isDark
                    ? 'bg-[#1a1a1a] border-[#333] text-white'
                    : 'bg-white border-[#141414]/30 text-[#141414]'
                }`}
              />
              <span className="text-[10px] opacity-60">px</span>
            </div>
          </div>

          <input
            type="range"
            min={6}
            max={200}
            step={1}
            value={placementSize}
            onChange={(e) => onChangePlacementSize(parseInt(e.target.value) || 16)}
            onPointerUp={() => onCommitPlacementSize?.(placementSize)}
            onKeyUp={() => onCommitPlacementSize?.(placementSize)}
            className={`w-full ${isDark ? 'accent-[#00FF55]' : 'accent-[#141414]'}`}
          />

          <button
            type="button"
            onClick={() => onApplySizeToAllLegends(placementSize)}
            className={`w-full py-1.5 text-[10px] font-bold border transition-colors ${
              isDark
                ? 'border-[#00FF55]/40 bg-[#00FF55]/10 text-[#00FF55] hover:bg-[#00FF55]/20'
                : 'border-[#141414] bg-white hover:bg-[#141414] hover:text-white text-[#141414]'
            }`}
            title="將此大小套用至所有圖例表單與平面圖上已標記的圖例"
          >
            全部圖例統一設為 {placementSize}px
          </button>
        </div>
      )}

      {/* Legend Layers List */}
      {legends.length === 0 ? (
        <div
          className={`p-4 border border-dashed text-center space-y-2 ${
            isDark ? 'border-[#2a2a2a] text-white/50' : 'border-[#141414]/25 text-[#141414]/60'
          }`}
        >
          <p className="text-[11px]">尚未建立圖例表單</p>
          <button
            type="button"
            onClick={onLoadDefaultPresets}
            className={`px-3 py-1.5 text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
              isDark
                ? 'bg-[#00FF55]/20 text-[#00FF55] hover:bg-[#00FF55]/30'
                : 'bg-[#141414] text-white hover:bg-black'
            }`}
          >
            <Sparkles size={12} />
            載入常用工程圖例
          </button>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
          {categories.map((cat) => {
            const catLegends = legends.filter((l) => (l.category || '其他設備') === cat);
            const catAnyVisible = catLegends.some((l) => l.visible);
            return (
              <div key={cat} className="space-y-1">
                {/* Category Header Layer Switch */}
                <div className="flex items-center justify-between px-1">
                  <span
                    className={`text-[10px] font-bold tracking-wide ${
                      isDark ? 'text-white/45' : 'text-[#141414]/50'
                    }`}
                  >
                    {cat} ({catLegends.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleCategoryVisible(cat, !catAnyVisible)}
                    className={`text-[10px] hover:underline ${
                      isDark ? 'text-white/50 hover:text-[#00FF55]' : 'text-[#141414]/50 hover:text-[#141414]'
                    }`}
                  >
                    {catAnyVisible ? '隱藏整類' : '顯示整類'}
                  </button>
                </div>

                {/* Individual Legend Layer Items */}
                {catLegends.map((legend) => {
                  const isActive = isLegendToolActive && activeLegend?.id === legend.id;
                  const count = countByLegend[legend.id] || 0;
                  return (
                    <div
                      key={legend.id}
                      onClick={() => onSelectLegendToStamp(legend.id)}
                      className={`group flex items-center gap-1.5 p-1.5 border cursor-pointer transition-all ${
                        isActive
                          ? isDark
                            ? 'bg-[#00FF55]/15 border-[#00FF55] text-white'
                            : 'bg-[#141414] border-[#141414] text-[#E4E3E0]'
                          : isDark
                          ? 'bg-[#121212] border-[#262626] text-[#E4E3E0] hover:border-white/30'
                          : 'bg-white border-[#141414]/20 text-[#141414] hover:border-[#141414]'
                      } ${!legend.visible ? 'opacity-50' : ''}`}
                      title="點擊選擇此圖例，即可在平面圖上點擊標記"
                    >
                      {/* Eye toggle */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleLegendVisible(legend.id);
                        }}
                        className="p-0.5 opacity-75 hover:opacity-100 shrink-0"
                        title={legend.visible ? '隱藏此圖例圖層' : '顯示此圖例圖層'}
                      >
                        {legend.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                      </button>

                      {/* Lock toggle */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleLegendLock(legend.id);
                        }}
                        className="p-0.5 opacity-55 hover:opacity-100 shrink-0"
                        title={legend.locked ? '解鎖此圖例圖層' : '鎖定此圖例圖層'}
                      >
                        {legend.locked ? <Lock size={12} /> : <Unlock size={12} />}
                      </button>

                      {/* Symbol preview */}
                      <LegendSymbolIcon
                        symbol={legend.symbol}
                        color={legend.color}
                        code={legend.code}
                        size={18}
                      />

                      {/* Code & Name */}
                      <div className="flex-1 min-w-0 flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold shrink-0">
                          {legend.code}
                        </span>
                        <span className="text-[11px] truncate">{legend.name}</span>
                      </div>

                      {/* Solo view button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSoloLegendVisible(legend.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 transition-opacity shrink-0"
                        title="僅顯示此圖例圖層 (Solo)"
                      >
                        <Focus size={12} />
                      </button>

                      {/* Count */}
                      <span className="text-[10px] font-mono tabular-nums opacity-65 shrink-0 px-1">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
