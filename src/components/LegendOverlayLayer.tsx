import React from 'react';
import { Group, Circle, Rect, Line, RegularPolygon, Star, Text } from 'react-konva';
import { LegendDefinition, LegendMarker, LegendSymbolType } from '../types';

interface LegendOverlayLayerProps {
  legends: LegendDefinition[];
  markers: LegendMarker[];
  stageScale: number;
  selectedMarkerIds: string[];
  canInteract: boolean; // e.g., tool === 'select'
  onSelectMarker: (markerId: string, shiftKey: boolean) => void;
  onMoveMarker: (markerId: string, x: number, y: number) => void;
  onResizeMarker: (markerId: string, newSize: number) => void;
  previewMarker?: {
    legend: LegendDefinition;
    x: number;
    y: number;
    size: number;
  } | null;
}

const renderKonvaSymbol = (
  symbol: LegendSymbolType,
  radius: number,
  color: string,
  code: string
) => {
  const r = Math.max(4, radius);
  const strokeW = Math.max(1.2, r * 0.14);

  switch (symbol) {
    case 'circle':
      return (
        <Circle
          radius={r}
          fill="rgba(255,255,255,0.88)"
          stroke={color}
          strokeWidth={strokeW}
        />
      );
    case 'circle_cross': {
      const d = r * 0.707;
      return (
        <Group>
          <Circle
            radius={r}
            fill="rgba(255,255,255,0.88)"
            stroke={color}
            strokeWidth={strokeW}
          />
          <Line
            points={[-d, -d, d, d]}
            stroke={color}
            strokeWidth={strokeW}
            lineCap="round"
          />
          <Line
            points={[d, -d, -d, d]}
            stroke={color}
            strokeWidth={strokeW}
            lineCap="round"
          />
        </Group>
      );
    }
    case 'double_circle':
      return (
        <Group>
          <Circle
            radius={r}
            fill="rgba(255,255,255,0.88)"
            stroke={color}
            strokeWidth={strokeW}
          />
          <Circle radius={r * 0.52} fill={color} />
        </Group>
      );
    case 'square':
      return (
        <Rect
          x={-r * 0.85}
          y={-r * 0.85}
          width={r * 1.7}
          height={r * 1.7}
          fill="rgba(255,255,255,0.88)"
          stroke={color}
          strokeWidth={strokeW}
        />
      );
    case 'square_filled':
      return (
        <Rect
          x={-r * 0.85}
          y={-r * 0.85}
          width={r * 1.7}
          height={r * 1.7}
          fill={color}
          stroke="#ffffff"
          strokeWidth={Math.max(0.8, strokeW * 0.6)}
        />
      );
    case 'triangle':
      return (
        <RegularPolygon
          sides={3}
          radius={r}
          fill="rgba(255,255,255,0.88)"
          stroke={color}
          strokeWidth={strokeW}
        />
      );
    case 'diamond':
      return (
        <RegularPolygon
          sides={4}
          radius={r}
          fill="rgba(255,255,255,0.88)"
          stroke={color}
          strokeWidth={strokeW}
        />
      );
    case 'hexagon':
      return (
        <RegularPolygon
          sides={6}
          radius={r}
          fill="rgba(255,255,255,0.88)"
          stroke={color}
          strokeWidth={strokeW}
        />
      );
    case 'star':
      return (
        <Star
          numPoints={5}
          innerRadius={r * 0.45}
          outerRadius={r}
          fill={color}
          stroke="#ffffff"
          strokeWidth={Math.max(0.6, strokeW * 0.4)}
        />
      );
    case 'cross':
      return (
        <Group>
          <Circle radius={r} fill="rgba(255,255,255,0.01)" />
          <Line
            points={[-r * 0.85, 0, r * 0.85, 0]}
            stroke={color}
            strokeWidth={strokeW * 1.2}
            lineCap="round"
          />
          <Line
            points={[0, -r * 0.85, 0, r * 0.85]}
            stroke={color}
            strokeWidth={strokeW * 1.2}
            lineCap="round"
          />
        </Group>
      );
    case 'code_badge': {
      const displayCode = (code || 'ID').slice(0, 4);
      const fontSize = Math.max(6, r * (displayCode.length > 2 ? 0.68 : 0.88));
      const textColor = color.toLowerCase() === '#ffffff' ? '#141414' : '#ffffff';
      return (
        <Group>
          <Circle
            radius={r}
            fill={color}
            stroke="#ffffff"
            strokeWidth={Math.max(0.8, strokeW * 0.5)}
          />
          <Text
            text={displayCode}
            fontSize={fontSize}
            fontStyle="bold"
            fontFamily="monospace"
            fill={textColor}
            width={r * 2}
            height={r * 2}
            offsetX={r}
            offsetY={fontSize * 0.52}
            align="center"
            listening={false}
          />
        </Group>
      );
    }
  }
};

export const LegendOverlayLayer: React.FC<LegendOverlayLayerProps> = ({
  legends,
  markers,
  stageScale,
  selectedMarkerIds,
  canInteract,
  onSelectMarker,
  onMoveMarker,
  onResizeMarker,
  previewMarker,
}) => {
  const legendMap = new Map<string, LegendDefinition>(legends.map((l) => [l.id, l]));

  return (
    <Group>
      {markers.map((marker) => {
        const legend = legendMap.get(marker.legendId);
        if (!legend || !legend.visible) return null;

        const isSelected = selectedMarkerIds.includes(marker.id);
        const isLocked = Boolean(legend.locked);
        const editable = canInteract && !isLocked;
        const r = Math.max(4, marker.size);
        const codeTag = marker.label || legend.code;
        const showCodeTag = marker.showCode !== false && legend.symbol !== 'code_badge' && codeTag;
        const tagFontSize = Math.max(8, r * 0.65);

        return (
          <Group
            key={marker.id}
            x={marker.x}
            y={marker.y}
            draggable={editable}
            listening={editable}
            onClick={(e) => {
              if (!editable) return;
              e.cancelBubble = true;
              onSelectMarker(marker.id, Boolean(e.evt.shiftKey));
            }}
            onTap={(e) => {
              if (!editable) return;
              e.cancelBubble = true;
              onSelectMarker(marker.id, false);
            }}
            onDragStart={(e) => {
              if (!editable) return;
              e.cancelBubble = true;
              if (!isSelected) {
                onSelectMarker(marker.id, Boolean(e.evt.shiftKey));
              }
            }}
            onDragEnd={(e) => {
              if (!editable) return;
              e.cancelBubble = true;
              onMoveMarker(marker.id, e.target.x(), e.target.y());
            }}
            onMouseEnter={(e) => {
              if (editable) {
                e.target.getStage()!.container().style.cursor = 'move';
              }
            }}
            onMouseLeave={(e) => {
              if (editable) {
                e.target.getStage()!.container().style.cursor = 'default';
              }
            }}
          >
            {/* Selection Halo */}
            {isSelected && (
              <Rect
                x={-r - 4 / stageScale}
                y={-r - 4 / stageScale}
                width={(r * 2) + 8 / stageScale}
                height={(r * 2) + 8 / stageScale}
                stroke="#2563eb"
                strokeWidth={1.5 / stageScale}
                dash={[4 / stageScale, 3 / stageScale]}
                fill="rgba(37, 99, 235, 0.08)"
              />
            )}

            {/* Main Symbol (with optional rotation) */}
            <Group rotation={marker.rotation || 0}>
              {renderKonvaSymbol(legend.symbol, r, legend.color, legend.code)}
            </Group>

            {/* Code Label */}
            {showCodeTag && (
              <Text
                x={-r * 2}
                y={r + 2}
                width={r * 4}
                text={codeTag}
                fontSize={tagFontSize}
                fontFamily="monospace"
                fontStyle="bold"
                fill={legend.color.toLowerCase() === '#ffffff' ? '#ffffff' : legend.color}
                stroke="#ffffff"
                strokeWidth={0.4}
                align="center"
                listening={false}
              />
            )}

            {/* Interactive Corner Resize Handle when selected */}
            {isSelected && editable && (
              <Circle
                x={r + 4 / stageScale}
                y={r + 4 / stageScale}
                radius={5 / stageScale}
                fill="#2563eb"
                stroke="#ffffff"
                strokeWidth={1.5 / stageScale}
                draggable
                onMouseDown={(e) => {
                  e.cancelBubble = true;
                }}
                onDragStart={(e) => {
                  e.cancelBubble = true;
                }}
                onDragMove={(e) => {
                  e.cancelBubble = true;
                  const hx = e.target.x();
                  const hy = e.target.y();
                  const newRadius = Math.max(6, Math.min(200, Math.round(Math.max(Math.abs(hx), Math.abs(hy)))));
                  onResizeMarker(marker.id, newRadius);
                  e.target.position({ x: newRadius + 4 / stageScale, y: newRadius + 4 / stageScale });
                }}
                onDragEnd={(e) => {
                  e.cancelBubble = true;
                  e.target.position({ x: r + 4 / stageScale, y: r + 4 / stageScale });
                }}
                onMouseEnter={(e) => {
                  e.target.getStage()!.container().style.cursor = 'nwse-resize';
                }}
                onMouseLeave={(e) => {
                  e.target.getStage()!.container().style.cursor = 'move';
                }}
              />
            )}
          </Group>
        );
      })}

      {/* Placement Ghost Preview */}
      {previewMarker && (
        <Group x={previewMarker.x} y={previewMarker.y} opacity={0.65} listening={false}>
          {renderKonvaSymbol(
            previewMarker.legend.symbol,
            previewMarker.size,
            previewMarker.legend.color,
            previewMarker.legend.code
          )}
        </Group>
      )}
    </Group>
  );
};
