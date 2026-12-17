import React, { useState, useRef, useEffect } from 'react';
import { X, Plus, Trash2, Edit3, Check, Eye, EyeOff, Sparkles, Upload, Download } from 'lucide-react';
import { motion } from 'motion/react';
import { LegendDefinition, LegendMarker, LegendSymbolType } from '../types';
import {
  LEGEND_CATEGORIES,
  LEGEND_COLOR_PALETTE,
  LEGEND_SYMBOL_OPTIONS,
  LegendSymbolIcon,
  createDefaultLegendPresets,
} from '../utils/legendPresets';

interface LegendFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  legends: LegendDefinition[];
  markers: LegendMarker[];
  globalSize?: number;
  onSaveLegends: (legends: LegendDefinition[], updatedMarkers?: LegendMarker[]) => void;
  onApplyGlobalSize?: (size: number) => void;
  onSelectLegendForPlacement?: (legendId: string) => void;
}

const generateId = () => `leg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export const LegendFormModal: React.FC<LegendFormModalProps> = ({
  isOpen,
  onClose,
  legends,
  markers,
  globalSize = 16,
  onSaveLegends,
  onApplyGlobalSize,
  onSelectLegendForPlacement,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [batchSizeInput, setBatchSizeInput] = useState<number>(globalSize);
  const [formState, setFormState] = useState<{
    code: string;
    name: string;
    category: string;
    symbol: LegendSymbolType;
    color: string;
    defaultSize: number;
    note: string;
  }>({
    code: '',
    name: '',
    category: LEGEND_CATEGORIES[0],
    symbol: 'circle_cross',
    color: '#ef4444',
    defaultSize: globalSize,
    note: '',
  });

  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const normalized = Math.max(6, Math.min(200, globalSize || 16));
      setBatchSizeInput(normalized);
      if (!editingId) {
        setFormState((s) => ({ ...s, defaultSize: normalized }));
      }
    }
  }, [isOpen, globalSize, editingId]);

  if (!isOpen) return null;

  const countByLegend = markers.reduce<Record<string, number>>((acc, m) => {
    acc[m.legendId] = (acc[m.legendId] || 0) + 1;
    return acc;
  }, {});

  const resetForm = () => {
    setEditingId(null);
    setFormState({
      code: '',
      name: '',
      category: LEGEND_CATEGORIES[0],
      symbol: 'circle_cross',
      color: '#ef4444',
      defaultSize: batchSizeInput || globalSize || 16,
      note: '',
    });
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = formState.name.trim();
    if (!trimmedName) return;
    const trimmedCode = formState.code.trim() || `L${legends.length + 1}`;
    const clampedSize = Math.max(6, Math.min(200, Number(formState.defaultSize) || 16));

    if (editingId) {
      const updated = legends.map((l) =>
        l.id === editingId
          ? {
              ...l,
              code: trimmedCode,
              name: trimmedName,
              category: formState.category.trim() || '其他設備',
              symbol: formState.symbol,
              color: formState.color,
              defaultSize: clampedSize,
              note: formState.note.trim(),
            }
          : l
      );
      onSaveLegends(updated);
      resetForm();
    } else {
      const newLegend: LegendDefinition = {
        id: generateId(),
        code: trimmedCode,
        name: trimmedName,
        category: formState.category.trim() || '其他設備',
        symbol: formState.symbol,
        color: formState.color,
        defaultSize: clampedSize,
        visible: true,
        locked: false,
        note: formState.note.trim(),
      };
      onSaveLegends([...legends, newLegend]);
      resetForm();
    }
  };

  const handleEditClick = (legend: LegendDefinition) => {
    setEditingId(legend.id);
    setFormState({
      code: legend.code,
      name: legend.name,
      category: legend.category,
      symbol: legend.symbol,
      color: legend.color,
      defaultSize: legend.defaultSize,
      note: legend.note || '',
    });
  };

  const handleDeleteLegend = (legendId: string) => {
    const nextLegends = legends.filter((l) => l.id !== legendId);
    const nextMarkers = markers.filter((m) => m.legendId !== legendId);
    onSaveLegends(nextLegends, nextMarkers);
    if (editingId === legendId) resetForm();
  };

  const handleLoadPresets = () => {
    const presets = createDefaultLegendPresets(batchSizeInput || globalSize || 16);
    const existingCodes = new Set(legends.map((l) => l.code));
    const toAdd = presets.filter((p) => !existingCodes.has(p.code)).map((p) => ({
      ...p,
      id: `${p.id}-${Date.now().toString(36)}`,
    }));
    if (toAdd.length > 0) {
      onSaveLegends([...legends, ...toAdd]);
    }
  };

  const handleApplyBatchSize = (sizeVal: number) => {
    const clamped = Math.max(6, Math.min(200, Math.round(sizeVal) || 16));
    setBatchSizeInput(clamped);
    setFormState((s) => ({ ...s, defaultSize: clamped }));
    if (onApplyGlobalSize) {
      onApplyGlobalSize(clamped);
    } else {
      const nextLegends = legends.map((l) => ({ ...l, defaultSize: clamped }));
      const nextMarkers = markers.map((m) => ({ ...m, size: clamped }));
      onSaveLegends(nextLegends, nextMarkers);
    }
  };

  const handleApplyDefaultSizeToMarkers = (legend: LegendDefinition) => {
    const nextMarkers = markers.map((m) =>
      m.legendId === legend.id ? { ...m, size: legend.defaultSize } : m
    );
    onSaveLegends(legends, nextMarkers);
  };

  const handleExportLegendForm = () => {
    const blob = new Blob([JSON.stringify(legends, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `圖例表單設定_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportLegendForm = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        if (Array.isArray(parsed)) {
          const valid: LegendDefinition[] = parsed
            .filter((item) => item && item.name)
            .map((item, idx) => ({
              id: item.id || generateId() + idx,
              code: String(item.code || `L${idx + 1}`),
              name: String(item.name),
              category: String(item.category || '其他設備'),
              symbol: item.symbol || 'circle_cross',
              color: item.color || '#ef4444',
              defaultSize: Number(item.defaultSize) || 16,
              visible: item.visible !== false,
              locked: Boolean(item.locked),
              note: item.note ? String(item.note) : '',
            }));
          const existingIds = new Set(legends.map((l) => l.id));
          const merged = [...legends, ...valid.filter((v) => !existingIds.has(v.id))];
          onSaveLegends(merged);
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    if (importRef.current) importRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        className="bg-[#F5F4F0] text-[#141414] border border-[#141414] shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#141414] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-lg font-bold tracking-tight">圖例表單設定</h2>
            <p className="text-xs text-[#141414]/60 mt-0.5">
              建立與管理平面圖標記圖例。每個圖例皆具備獨立圖層顯示開關與預設大小設定。
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleLoadPresets}
              className="px-3 py-1.5 text-xs font-medium border border-[#141414] bg-white hover:bg-[#141414] hover:text-white transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles size={13} />
              載入常用工程圖例
            </button>
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="px-3 py-1.5 text-xs font-medium border border-[#141414]/30 bg-white hover:border-[#141414] transition-colors flex items-center gap-1.5 whitespace-nowrap"
              title="匯入圖例表單 JSON"
            >
              <Upload size={13} />
              匯入表單
            </button>
            <button
              type="button"
              onClick={handleExportLegendForm}
              disabled={legends.length === 0}
              className="px-3 py-1.5 text-xs font-medium border border-[#141414]/30 bg-white hover:border-[#141414] transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-40"
              title="匯出圖例表單 JSON"
            >
              <Download size={13} />
              匯出表單
            </button>
            <input
              ref={importRef}
              type="file"
              accept=".json"
              onChange={handleImportLegendForm}
              className="hidden"
            />
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 hover:bg-black/10 transition-colors ml-2"
              aria-label="關閉"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Add / Edit Legend Form */}
        <form
          onSubmit={handleSubmitForm}
          className="p-5 bg-white border-b border-[#141414]/15 shrink-0 space-y-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#141414]/70">
              {editingId ? '編輯圖例項目' : '新增圖例項目'}
            </span>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-[#141414]/60 hover:text-[#141414] underline"
              >
                取消編輯
              </button>
            )}
          </div>

          <div className="grid grid-cols-12 gap-3 items-end">
            <div className="col-span-2">
              <label className="block text-[11px] font-medium text-[#141414]/70 mb-1">
                代號 (Code)
              </label>
              <input
                type="text"
                value={formState.code}
                onChange={(e) => setFormState((s) => ({ ...s, code: e.target.value }))}
                placeholder="例如 L1, S1"
                maxLength={8}
                className="w-full px-2.5 py-1.5 text-sm font-mono bg-[#F8F8F6] border border-[#141414]/30 focus:border-[#141414] outline-none"
              />
            </div>

            <div className="col-span-3">
              <label className="block text-[11px] font-medium text-[#141414]/70 mb-1">
                圖例名稱 *
              </label>
              <input
                type="text"
                required
                value={formState.name}
                onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                placeholder="例如：LED 嵌燈、110V插座"
                className="w-full px-2.5 py-1.5 text-sm bg-[#F8F8F6] border border-[#141414]/30 focus:border-[#141414] outline-none"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-[11px] font-medium text-[#141414]/70 mb-1">
                分類圖層
              </label>
              <input
                list="legend-categories-list"
                value={formState.category}
                onChange={(e) => setFormState((s) => ({ ...s, category: e.target.value }))}
                placeholder="選擇或輸入分類"
                className="w-full px-2.5 py-1.5 text-sm bg-[#F8F8F6] border border-[#141414]/30 focus:border-[#141414] outline-none"
              />
              <datalist id="legend-categories-list">
                {LEGEND_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div className="col-span-2">
              <label className="block text-[11px] font-medium text-[#141414]/70 mb-1">
                預設大小 ({formState.defaultSize}px)
              </label>
              <input
                type="number"
                min={6}
                max={200}
                value={formState.defaultSize}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, defaultSize: parseInt(e.target.value) || 16 }))
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-[#F8F8F6] border border-[#141414]/30 focus:border-[#141414] outline-none"
              />
            </div>

            <div className="col-span-3">
              <label className="block text-[11px] font-medium text-[#141414]/70 mb-1">
                規格備註 (PDF 顯示)
              </label>
              <input
                type="text"
                value={formState.note}
                onChange={(e) => setFormState((s) => ({ ...s, note: e.target.value }))}
                placeholder="例如：H=120cm / 15W"
                className="w-full px-2.5 py-1.5 text-sm bg-[#F8F8F6] border border-[#141414]/30 focus:border-[#141414] outline-none"
              />
            </div>
          </div>

          {/* Symbol & Color Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-medium text-[#141414]/70 mr-1">圖例符號:</span>
              {LEGEND_SYMBOL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFormState((s) => ({ ...s, symbol: opt.value }))}
                  title={opt.label}
                  className={`p-1.5 border transition-all flex items-center gap-1 text-[11px] ${
                    formState.symbol === opt.value
                      ? 'border-[#141414] bg-[#141414]/10 font-bold'
                      : 'border-transparent hover:border-[#141414]/30 bg-[#F8F8F6]'
                  }`}
                >
                  <LegendSymbolIcon
                    symbol={opt.value}
                    color={formState.color}
                    code={formState.code}
                    size={18}
                  />
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-[#141414]/70">顏色:</span>
                {LEGEND_COLOR_PALETTE.slice(0, 8).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setFormState((s) => ({ ...s, color: c }))}
                    className={`w-5 h-5 rounded-full border-2 transition-transform ${
                      formState.color === c ? 'border-[#141414] scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <input
                  type="color"
                  value={formState.color}
                  onChange={(e) => setFormState((s) => ({ ...s, color: e.target.value }))}
                  className="w-6 h-6 p-0 border border-[#141414]/30 cursor-pointer bg-transparent"
                  title="自訂顏色"
                />
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-[#141414] text-[#E4E3E0] text-xs font-bold tracking-wider hover:bg-black transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                {editingId ? <Check size={14} /> : <Plus size={14} />}
                {editingId ? '儲存變更' : '加入圖例表單'}
              </button>
            </div>
          </div>
        </form>

        {/* Global Batch Size Bar + Legend Table */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {legends.length > 0 && (
            <div className="bg-white border border-[#141414]/20 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#141414]">全部圖例統一設定大小</div>
                <div className="text-[11px] text-[#141414]/60">
                  調整後可一次套用至所有圖例預設大小與平面圖上已標記的點位，且後續切換圖例皆會維持此設定
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <input
                  type="range"
                  min={6}
                  max={200}
                  value={batchSizeInput}
                  onChange={(e) => setBatchSizeInput(parseInt(e.target.value) || 16)}
                  className="w-32 accent-[#141414]"
                />
                <input
                  type="number"
                  min={6}
                  max={200}
                  value={batchSizeInput}
                  onChange={(e) => setBatchSizeInput(parseInt(e.target.value) || 16)}
                  className="w-16 px-2 py-1 text-xs font-mono tabular-nums bg-[#F8F8F6] border border-[#141414]/30 outline-none text-right"
                />
                <span className="text-xs font-mono text-[#141414]/60">px</span>
                <button
                  type="button"
                  onClick={() => handleApplyBatchSize(batchSizeInput)}
                  className="px-3 py-1.5 bg-[#141414] text-white text-xs font-bold hover:bg-black transition-colors whitespace-nowrap"
                >
                  全部套用
                </button>
              </div>
            </div>
          )}

          {legends.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-[#141414]/25 bg-white/60">
              <p className="text-sm text-[#141414]/60 mb-3">尚未設定任何圖例項目</p>
              <button
                type="button"
                onClick={handleLoadPresets}
                className="px-4 py-2 bg-[#141414] text-white text-xs font-bold tracking-wider hover:bg-black transition-colors inline-flex items-center gap-1.5"
              >
                <Sparkles size={14} />
                一鍵載入工程常用圖例範本
              </button>
            </div>
          ) : (
            <div className="bg-white border border-[#141414]/20 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#141414]/15 bg-[#F8F8F6] text-[11px] font-bold text-[#141414]/60">
                    <th className="py-2.5 px-3 w-12 text-center">顯示</th>
                    <th className="py-2.5 px-3 w-16 text-center">符號</th>
                    <th className="py-2.5 px-3 w-20">代號</th>
                    <th className="py-2.5 px-3">名稱</th>
                    <th className="py-2.5 px-3 w-28">分類圖層</th>
                    <th className="py-2.5 px-3 w-28 text-right">預設大小</th>
                    <th className="py-2.5 px-3 w-20 text-right">已標記</th>
                    <th className="py-2.5 px-3">規格備註</th>
                    <th className="py-2.5 px-3 w-36 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414]/10 text-xs">
                  {legends.map((legend) => {
                    const count = countByLegend[legend.id] || 0;
                    return (
                      <tr
                        key={legend.id}
                        className={`hover:bg-[#F8F8F6] transition-colors ${
                          !legend.visible ? 'opacity-50' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              onSaveLegends(
                                legends.map((l) =>
                                  l.id === legend.id ? { ...l, visible: !l.visible } : l
                                )
                              )
                            }
                            className="p-1 hover:bg-black/10 rounded transition-colors"
                            title={legend.visible ? '隱藏此圖例圖層' : '顯示此圖例圖層'}
                          >
                            {legend.visible ? (
                              <Eye size={15} className="text-emerald-600" />
                            ) : (
                              <EyeOff size={15} className="text-[#141414]/40" />
                            )}
                          </button>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex justify-center">
                            <LegendSymbolIcon
                              symbol={legend.symbol}
                              color={legend.color}
                              code={legend.code}
                              size={24}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold">{legend.code}</td>
                        <td className="py-2.5 px-3 font-medium">{legend.name}</td>
                        <td className="py-2.5 px-3 text-[#141414]/70">{legend.category}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          <span>{legend.defaultSize}px</span>
                          {count > 0 && (
                            <button
                              type="button"
                              onClick={() => handleApplyDefaultSizeToMarkers(legend)}
                              className="block ml-auto text-[10px] text-blue-600 hover:underline"
                              title="將此預設大小套用至平面圖上所有相同圖例"
                            >
                              套用全部
                            </button>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                          {count}
                        </td>
                        <td className="py-2.5 px-3 text-[#141414]/65 max-w-[180px] truncate">
                          {legend.note || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {onSelectLegendForPlacement && (
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectLegendForPlacement(legend.id);
                                  onClose();
                                }}
                                className="px-2 py-1 text-[11px] font-medium bg-[#141414] text-white hover:bg-black transition-colors whitespace-nowrap"
                              >
                                去標記
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleEditClick(legend)}
                              className="p-1.5 text-[#141414]/70 hover:text-[#141414] hover:bg-black/5 transition-colors"
                              title="編輯"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLegend(legend.id)}
                              className="p-1.5 text-red-500/70 hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="刪除圖例"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-white border-t border-[#141414]/15 flex items-center justify-between shrink-0">
          <div className="text-xs text-[#141414]/60 font-mono tabular-nums">
            共 {legends.length} 項圖例定義 · 已標記 {markers.length} 個圖例點位
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#141414] text-white text-xs font-bold tracking-wider hover:bg-black transition-colors"
          >
            完成設定
          </button>
        </div>
      </motion.div>
    </div>
  );
};
