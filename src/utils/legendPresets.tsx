import React from 'react';
import { LegendDefinition, LegendSymbolType } from '../types';

export const LEGEND_SYMBOL_OPTIONS: { value: LegendSymbolType; label: string }[] = [
  { value: 'circle', label: '空心圓' },
  { value: 'circle_cross', label: '圓內十字' },
  { value: 'double_circle', label: '雙同心圓' },
  { value: 'square', label: '空心方框' },
  { value: 'square_filled', label: '實心方塊' },
  { value: 'triangle', label: '三角形' },
  { value: 'diamond', label: '菱形' },
  { value: 'hexagon', label: '六邊形' },
  { value: 'star', label: '星形' },
  { value: 'cross', label: '十字標記' },
  { value: 'code_badge', label: '代號圓章' },
];

export const LEGEND_COLOR_PALETTE = [
  '#ef4444', // Red
  '#f97316', // Orange
  '#eab308', // Yellow
  '#10b981', // Emerald
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#141414', // Charcoal
  '#ffffff', // White
];

export const LEGEND_CATEGORIES = [
  '照明燈具',
  '開關插座',
  '弱電通訊',
  '空調設備',
  '給排水衛生',
  '消防安全',
  '家具裝修',
  '其他設備',
];

export const createDefaultLegendPresets = (defaultSize = 16): LegendDefinition[] => [
  {
    id: 'preset-l1',
    code: 'L1',
    name: 'LED 嵌燈',
    category: '照明燈具',
    symbol: 'circle_cross',
    color: '#eab308',
    defaultSize,
    visible: true,
    note: '15W 暖白光 3000K',
  },
  {
    id: 'preset-s1',
    code: 'S1',
    name: '單切開關',
    category: '開關插座',
    symbol: 'square',
    color: '#3b82f6',
    defaultSize,
    visible: true,
    note: '高度 H=120cm',
  },
  {
    id: 'preset-p1',
    code: 'P1',
    name: '110V 雙插座',
    category: '開關插座',
    symbol: 'double_circle',
    color: '#10b981',
    defaultSize,
    visible: true,
    note: '接地型 15A H=30cm',
  },
  {
    id: 'preset-ac',
    code: 'AC',
    name: '空調出風口',
    category: '空調設備',
    symbol: 'diamond',
    color: '#06b6d4',
    defaultSize,
    visible: true,
    note: '線型出風口',
  },
  {
    id: 'preset-f1',
    code: 'F1',
    name: '煙霧偵測器',
    category: '消防安全',
    symbol: 'triangle',
    color: '#ef4444',
    defaultSize,
    visible: true,
    note: '光電式偵煙探測器',
  },
  {
    id: 'preset-w1',
    code: 'FD',
    name: '地板落水頭',
    category: '給排水衛生',
    symbol: 'hexagon',
    color: '#8b5cf6',
    defaultSize,
    visible: true,
    note: '防臭型不鏽鋼 2"',
  },
];

/**
 * Draws a legend symbol directly onto a 2D Canvas context (used for high-res PDF rendering).
 */
export function drawLegendSymbolCanvas2D(
  ctx: CanvasRenderingContext2D,
  symbol: LegendSymbolType,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  code?: string,
  strokeScale = 1
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  const lineW = Math.max(1.5, radius * 0.14) * strokeScale;
  ctx.lineWidth = lineW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const r = radius;

  switch (symbol) {
    case 'circle': {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'circle_cross': {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.stroke();
      const d = r * 0.707;
      ctx.beginPath();
      ctx.moveTo(-d, -d);
      ctx.lineTo(d, d);
      ctx.moveTo(d, -d);
      ctx.lineTo(-d, d);
      ctx.stroke();
      break;
    }
    case 'double_circle': {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      break;
    }
    case 'square': {
      ctx.beginPath();
      ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'square_filled': {
      ctx.beginPath();
      ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, lineW * 0.6);
      ctx.stroke();
      break;
    }
    case 'triangle': {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.92, r * 0.78);
      ctx.lineTo(-r * 0.92, r * 0.78);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'diamond': {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'hexagon': {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 6;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'star': {
      ctx.beginPath();
      const spikes = 5;
      const outer = r;
      const inner = r * 0.45;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const angle = (Math.PI / spikes) * i - Math.PI / 2;
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'cross': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, 0);
      ctx.lineTo(r * 0.85, 0);
      ctx.moveTo(0, -r * 0.85);
      ctx.lineTo(0, r * 0.85);
      ctx.stroke();
      break;
    }
    case 'code_badge': {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, lineW * 0.5);
      ctx.stroke();
      if (code) {
        ctx.fillStyle = color.toLowerCase() === '#ffffff' ? '#141414' : '#ffffff';
        const fontSize = Math.max(8, r * (code.length > 2 ? 0.72 : 0.9));
        ctx.font = `700 ${fontSize}px "JetBrains Mono", "Microsoft JhengHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(code.slice(0, 4), 0, 0.5);
      }
      break;
    }
  }

  ctx.restore();
}

interface LegendSymbolIconProps {
  symbol: LegendSymbolType;
  color: string;
  code?: string;
  size?: number;
}

export const LegendSymbolIcon: React.FC<LegendSymbolIconProps> = ({
  symbol,
  color,
  code,
  size = 22,
}) => {
  const safeColor = color.toLowerCase() === '#ffffff' ? '#e2e8f0' : color;
  const strokeW = 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox="-14 -14 28 28"
      className="shrink-0 overflow-visible"
    >
      {symbol === 'circle' && (
        <circle cx={0} cy={0} r={10} fill="white" fillOpacity={0.85} stroke={safeColor} strokeWidth={strokeW} />
      )}
      {symbol === 'circle_cross' && (
        <g>
          <circle cx={0} cy={0} r={10} fill="white" fillOpacity={0.85} stroke={safeColor} strokeWidth={strokeW} />
          <line x1={-7} y1={-7} x2={7} y2={7} stroke={safeColor} strokeWidth={strokeW} />
          <line x1={7} y1={-7} x2={-7} y2={7} stroke={safeColor} strokeWidth={strokeW} />
        </g>
      )}
      {symbol === 'double_circle' && (
        <g>
          <circle cx={0} cy={0} r={10} fill="white" fillOpacity={0.85} stroke={safeColor} strokeWidth={strokeW} />
          <circle cx={0} cy={0} r={5} fill={safeColor} />
        </g>
      )}
      {symbol === 'square' && (
        <rect x={-9} y={-9} width={18} height={18} fill="white" fillOpacity={0.85} stroke={safeColor} strokeWidth={strokeW} />
      )}
      {symbol === 'square_filled' && (
        <rect x={-9} y={-9} width={18} height={18} fill={safeColor} stroke="#ffffff" strokeWidth={1} />
      )}
      {symbol === 'triangle' && (
        <polygon points="0,-11 10,8 -10,8" fill="white" fillOpacity={0.85} stroke={safeColor} strokeWidth={strokeW} strokeLinejoin="round" />
      )}
      {symbol === 'diamond' && (
        <polygon points="0,-11 11,0 0,11 -11,0" fill="white" fillOpacity={0.85} stroke={safeColor} strokeWidth={strokeW} strokeLinejoin="round" />
      )}
      {symbol === 'hexagon' && (
        <polygon points="0,-11 9.5,-5.5 9.5,5.5 0,11 -9.5,5.5 -9.5,-5.5" fill="white" fillOpacity={0.85} stroke={safeColor} strokeWidth={strokeW} strokeLinejoin="round" />
      )}
      {symbol === 'star' && (
        <polygon
          points="0,-11 3.1,-3.6 11,-3.4 4.8,1.5 7,9.2 0,4.7 -7,9.2 -4.8,1.5 -11,-3.4 -3.1,-3.6"
          fill={safeColor}
        />
      )}
      {symbol === 'cross' && (
        <g stroke={safeColor} strokeWidth={2.6} strokeLinecap="round">
          <line x1={-9} y1={0} x2={9} y2={0} />
          <line x1={0} y1={-9} x2={0} y2={9} />
        </g>
      )}
      {symbol === 'code_badge' && (
        <g>
          <circle cx={0} cy={0} r={11} fill={safeColor} stroke="#ffffff" strokeWidth={1} />
          <text
            x={0}
            y={0.8}
            textAnchor="middle"
            dominantBaseline="central"
            fill={color.toLowerCase() === '#ffffff' ? '#141414' : '#ffffff'}
            fontSize={code && code.length > 2 ? 7 : 9}
            fontWeight={700}
            fontFamily="monospace"
          >
            {(code || 'ID').slice(0, 3)}
          </text>
        </g>
      )}
    </svg>
  );
};
