import React, { useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { AssetNode, PlaneType, TopologyEdge } from '../types';

interface TopologyCanvasProps {
  nodes: AssetNode[];
  edges: TopologyEdge[];
  selectedNodeId: string | null;
  onSelectNode: (id: string) => void;
  visiblePlanes: Record<PlaneType, boolean>;
  tracePulse: boolean;
}

const STATUS_COLOR = {
  verified: '#A8B49F',
  drift: '#D5AA5D',
  critical: '#A4575C',
};

export const TopologyCanvas: React.FC<TopologyCanvasProps> = ({
  nodes,
  edges,
  selectedNodeId,
  onSelectNode,
  visiblePlanes,
  tracePulse,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const visibleNodes = nodes.filter((n) => visiblePlanes[n.plane]);
  const visibleNodeIds = new Set(visibleNodes.map((n) => n.id));
  const visibleEdges = edges.filter(
    (e) => visiblePlanes[e.plane] && visibleNodeIds.has(e.source) && visibleNodeIds.has(e.target)
  );

  const focusId = hoveredId || selectedNodeId;
  const connectedIds = new Set<string>();
  if (focusId) {
    connectedIds.add(focusId);
    visibleEdges.forEach((e) => {
      if (e.source === focusId) connectedIds.add(e.target);
      if (e.target === focusId) connectedIds.add(e.source);
    });
  }

  return (
    <div className="topology-stage">
      <svg
        viewBox="0 0 940 540"
        className="topology-svg"
        style={{ transform: `scale(${zoom})` }}
      >
        <defs>
          <pattern id="topology-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#E8E4DC" strokeOpacity=".055" strokeWidth=".7" />
            <circle cx="0" cy="0" r="1" fill="#C09B59" fillOpacity=".28" />
          </pattern>
          <marker id="arrow-lavender" viewBox="0 0 10 10" refX="26" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#C09B59" />
          </marker>
          <marker id="arrow-slate" viewBox="0 0 10 10" refX="26" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#89968A" />
          </marker>
        </defs>

        <rect x="0" y="0" width="940" height="540" fill="url(#topology-grid)" />
        <path d="M 42 48 H 898 M 42 496 H 898" stroke="#E8E4DC" strokeOpacity=".13" strokeWidth="1" />
        <text x="44" y="34" fill="#C09B59" fontSize="9" letterSpacing="2" fontFamily="JetBrains Mono, monospace">FACILITY MAP / DC-07</text>
        <text x="896" y="34" textAnchor="end" fill="#C9C4B9" fontSize="9" letterSpacing="1.5" fontFamily="JetBrains Mono, monospace">{visibleNodes.length} ASSETS · {visibleEdges.length} RELATIONSHIPS</text>

        {visibleEdges.map((edge) => {
          const src = visibleNodes.find((n) => n.id === edge.source);
          const dst = visibleNodes.find((n) => n.id === edge.target);
          if (!src || !dst) return null;

          const isHighlighted =
            !focusId || (connectedIds.has(src.id) && connectedIds.has(dst.id));
          const isFocusedEdge = focusId && (src.id === focusId || dst.id === focusId);

          const strokeColor =
            edge.status === 'critical'
              ? '#A4575C'
              : edge.status === 'drift'
              ? '#D5AA5D'
              : isFocusedEdge || tracePulse
              ? '#C09B59'
              : '#68736E';

          const midX = (src.x + dst.x) / 2;
          const midY = (src.y + dst.y) / 2;

          return (
            <g
              key={edge.id}
              style={{
                opacity: isHighlighted ? 1 : 0.16,
                transition: 'opacity 180ms ease',
              }}
            >
              <line
                x1={src.x}
                y1={src.y}
                x2={dst.x}
                y2={dst.y}
                stroke={strokeColor}
                strokeWidth={edge.status !== 'verified' || isFocusedEdge ? 2.2 : 1.2}
                opacity={edge.status === 'verified' ? 0.66 : 0.96}
                strokeDasharray={tracePulse || isFocusedEdge ? '6 4' : undefined}
                className={tracePulse || isFocusedEdge ? 'flow-dash' : ''}
                markerEnd={isFocusedEdge ? 'url(#arrow-lavender)' : 'url(#arrow-slate)'}
              />

              <g transform={`translate(${midX}, ${midY})`}>
                <rect
                  x={-44}
                  y={-10}
                  width={88}
                  height={20}
                  rx={3}
                  fill="#303735"
                  stroke={edge.status !== 'verified' ? strokeColor : '#68736E'}
                  strokeWidth={1}
                />
                <text
                  textAnchor="middle"
                  dy="3.5"
                  fill={edge.status !== 'verified' ? strokeColor : '#E8E4DC'}
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {edge.protocol}
                </text>
              </g>
            </g>
          );
        })}

        {visibleNodes.map((node) => {
          const isSelected = selectedNodeId === node.id;
          const isDimmed = focusId && !connectedIds.has(node.id);
          const color = STATUS_COLOR[node.status];

          return (
            <g
              key={node.id}
              transform={`translate(${node.x}, ${node.y})`}
              onMouseEnter={() => setHoveredId(node.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onSelectNode(node.id)}
              style={{
                cursor: 'pointer',
                opacity: isDimmed ? 0.2 : 1,
                transition: 'opacity 180ms ease',
              }}
            >
              {isSelected && (
                <rect
                  x={-29}
                  y={-28}
                  width={56}
                  height={56}
                  rx={6}
                  fill="none"
                  stroke="#C09B59"
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                />
              )}

              <rect
                x={-20}
                y={-20}
                width={40}
                height={40}
                rx={1}
                fill="#303735"
                stroke={isSelected ? '#C09B59' : color}
                strokeWidth={isSelected ? 2.5 : 1.5}
              />

              <circle cx={0} cy={0} r={5} fill={color} />
              <circle cx={0} cy={0} r={9} fill="none" stroke={color} strokeOpacity=".3" strokeWidth="1" />

              <text
                y={35}
                textAnchor="middle"
                fill="#F5F3EE"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="JetBrains Mono, monospace"
              >
                {node.name}
              </text>
              <text
                y={49}
                textAnchor="middle"
                fill="#C9C4B9"
                fontSize="9.5"
                fontFamily="Inter, sans-serif"
              >
                {node.role}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="zoom-controls">
        <button onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))))} title="Zoom In">
          <ZoomIn size={14} />
        </button>
        <button onClick={() => setZoom(1)} title="Reset View">
          <Maximize2 size={14} />
        </button>
        <button onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))} title="Zoom Out">
          <ZoomOut size={14} />
        </button>
      </div>
    </div>
  );
};
