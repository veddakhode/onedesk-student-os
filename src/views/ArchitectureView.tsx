import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  Move,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { apiFetch } from '../api';
import { CraftSkeleton, ParkSegmented, SearchField, SmoothPanel } from '../components/ui/MotionPrimitives';
import type { ArchMapState } from '../types';

interface ArchitectureViewProps {
  mapState: ArchMapState;
  onChangeMapState: (patch: Partial<ArchMapState>) => void;
}

export function ArchitectureView({ mapState, onChangeMapState }: ArchitectureViewProps) {
  const [layers, setLayers] = useState<string[]>([]);
  const [nodes, setNodes] = useState<any[]>([]);
  const [edges, setEdges] = useState<any[]>([]);
  const [dragging, setDragging] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [linkFilter, setLinkFilter] = useState<'all' | 'in' | 'out'>('all');

  const containerRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null);
  const nativeFsRef = useRef(false);

  const { selectedId, phaseFilter, query, zoom, panX, panY, fullscreen } = mapState;

  useEffect(() => {
    apiFetch<any>('/api/architecture').then((res) => {
      setLayers(res.layers);
      setNodes(res.nodes);
      setEdges(res.edges);
    });
  }, []);

  const enterFullscreen = useCallback(async () => {
    onChangeMapState({ fullscreen: true });
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        nativeFsRef.current = true;
      }
    } catch {
      nativeFsRef.current = false;
    }
  }, [onChangeMapState]);

  const exitFullscreen = useCallback(async () => {
    onChangeMapState({ fullscreen: false });
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // fallback CSS fullscreen still closes via state
    } finally {
      nativeFsRef.current = false;
    }
  }, [onChangeMapState]);

  useEffect(() => {
    function onFsChange() {
      if (!document.fullscreenElement && nativeFsRef.current) {
        nativeFsRef.current = false;
        onChangeMapState({ fullscreen: false });
      }
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [onChangeMapState]);

  useEffect(() => {
    if (!fullscreen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        exitFullscreen();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [fullscreen, exitFullscreen]);

  if (!nodes.length) return <CraftSkeleton rows={5} />;

  const matchesNode = (n: any, nextPhase = phaseFilter, nextQuery = query) => {
    const matchPhase = nextPhase === 'all' || n.build_phase === nextPhase;
    const trimmed = nextQuery.trim().toLowerCase();
    const matchQuery =
      !trimmed || `${n.title} ${n.subtitle} ${n.pillar} ${n.layer}`.toLowerCase().includes(trimmed);
    return matchPhase && matchQuery;
  };

  function handlePhaseChange(nextPhase: string) {
    const current = nodes.find((n) => n.id === selectedId);
    const patch: Partial<ArchMapState> = { phaseFilter: nextPhase };
    if (!current || !matchesNode(current, nextPhase, query)) {
      const firstHit = nodes.find((n) => matchesNode(n, nextPhase, query));
      if (firstHit) patch.selectedId = firstHit.id;
    }
    onChangeMapState(patch);
  }

  function handleQueryChange(nextQuery: string) {
    const current = nodes.find((n) => n.id === selectedId);
    const patch: Partial<ArchMapState> = { query: nextQuery };
    if (nextQuery.trim() && (!current || !matchesNode(current, phaseFilter, nextQuery))) {
      const firstHit = nodes.find((n) => matchesNode(n, phaseFilter, nextQuery));
      if (firstHit) patch.selectedId = firstHit.id;
    }
    onChangeMapState(patch);
  }

  // Tighter proportions so node cards fill more space with readable text at 100%
  const boxW = 252;
  const boxH = 82;
  const colGap = 22;
  const rowGap = 30;
  const leftPad = 212;
  const topPad = 16;

  const pos: Record<string, { x: number; y: number; cx: number; cy: number }> = {};
  for (const n of nodes) {
    const x = leftPad + n.col_index * (boxW + colGap);
    const y = topPad + n.layer_order * (boxH + rowGap);
    pos[n.id] = { x, y, cx: x + boxW / 2, cy: y + boxH / 2 };
  }

  const svgW = leftPad + 4 * boxW + 3 * colGap + 20;
  const svgH = topPad + layers.length * boxH + (layers.length - 1) * rowGap + 20;

  const selected = nodes.find((n) => n.id === selectedId) || nodes[0];
  const incoming = edges.filter((e) => e.to_node === selected.id);
  const outgoing = edges.filter((e) => e.from_node === selected.id);
  const connectedIds = new Set<string>([
    selected.id,
    ...incoming.map((e) => e.from_node),
    ...outgoing.map((e) => e.to_node),
  ]);

  const filterActive = phaseFilter !== 'all' || query.trim().length > 0;
  const matchingNodes = nodes.filter((n) => matchesNode(n));
  const visibleCount = matchingNodes.length;

  const activeEdges = edges.filter((e) => e.from_node === selected.id || e.to_node === selected.id);
  const inactiveEdges = edges.filter((e) => e.from_node !== selected.id && e.to_node !== selected.id);

  function edgePath(fromId: string, toId: string) {
    const p1 = pos[fromId];
    const p2 = pos[toId];
    if (!p1 || !p2) return null;
    const downward = p2.y >= p1.y;
    const y1 = downward ? p1.y + boxH : p1.y;
    const y2 = downward ? p2.y - 4 : p2.y + boxH + 4;
    const midY = (y1 + y2) / 2;
    return `M ${p1.cx} ${y1} C ${p1.cx} ${midY}, ${p2.cx} ${midY}, ${p2.cx} ${y2}`;
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-map-control="true"]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = { x: e.clientX, y: e.clientY, panX, panY, moved: false };
    setDragging(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const origin = dragOriginRef.current;
    if (!origin) return;
    const dx = e.clientX - origin.x;
    const dy = e.clientY - origin.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      origin.moved = true;
    }
    if (origin.moved) {
      onChangeMapState({ panX: Math.round(origin.panX + dx), panY: Math.round(origin.panY + dy) });
    }
  }

  function handlePointerUp() {
    dragOriginRef.current = null;
    setDragging(false);
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (Math.abs(e.deltaY) < 4) return;
    const step = e.deltaY < 0 ? 0.1 : -0.1;
    onChangeMapState({
      zoom: Math.min(2.1, Math.max(0.65, Number((zoom + step).toFixed(2)))),
    });
  }

  function selectBlock(id: string) {
    if (dragOriginRef.current?.moved) return;
    onChangeMapState({ selectedId: id });
  }

  const controlsToolbar = (
    <div data-map-control="true" className="flex flex-wrap items-center gap-2">
      <div className="w-44 sm:w-52">
        <SearchField
          value={query}
          onChange={handleQueryChange}
          placeholder="Find block..."
          label="Find architecture block"
        />
      </div>

      <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-[var(--bg-sunken)] border border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={() => onChangeMapState({ zoom: Math.max(0.65, Number((zoom - 0.15).toFixed(2))) })}
          aria-label="Zoom out"
          title="Zoom out"
          className="p-1.5 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="num text-[12px] font-semibold px-2 min-w-[46px] text-center text-[var(--ink-primary)]">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => onChangeMapState({ zoom: Math.min(2.1, Number((zoom + 0.15).toFixed(2))) })}
          aria-label="Zoom in"
          title="Zoom in"
          className="p-1.5 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onChangeMapState({ zoom: 1, panX: 0, panY: 0 })}
          aria-label="Reset map zoom and position"
          title="Reset zoom and position"
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11.5px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Fit</span>
        </button>
      </div>

      {fullscreen ? (
        <button
          type="button"
          onClick={exitFullscreen}
          className="ease-gradient inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold text-white cursor-pointer transition-opacity hover:opacity-95"
        >
          <Minimize2 className="w-3.5 h-3.5" />
          <span>Exit Full Screen</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={enterFullscreen}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold bg-[var(--accent-soft)] text-[var(--accent-cyan)] hover:bg-[var(--accent-action)] hover:text-white cursor-pointer transition-colors"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Full Screen</span>
        </button>
      )}
    </div>
  );

  const showIncoming = linkFilter === 'all' || linkFilter === 'in';
  const showOutgoing = linkFilter === 'all' || linkFilter === 'out';

  const inspectorContent = (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
        <div className="min-w-0">
          <div className="text-[11.5px] font-semibold text-[var(--accent-cyan)]">{selected.layer}</div>
          <h2 className="text-[18px] font-bold leading-snug text-[var(--ink-primary)]">{selected.title}</h2>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-sunken)] text-[var(--ink-secondary)] shrink-0">
          {selected.build_phase}
        </span>
      </div>

      <p className="text-[13.5px] text-[var(--ink-primary)] leading-relaxed">{selected.description}</p>

      <div className="space-y-1.5 text-[12.5px] bg-[var(--bg-sunken)] p-3.5 rounded-xl">
        <div>
          <span className="font-semibold text-[var(--ink-primary)]">Built with:</span>{' '}
          <span className="text-[var(--ink-secondary)]">{selected.tech_stack}</span>
        </div>
        <div>
          <span className="font-semibold text-[var(--ink-primary)]">API routes:</span>{' '}
          <code className="num text-[var(--accent-cyan)]">{selected.endpoints}</code>
        </div>
        <div>
          <span className="font-semibold text-[var(--ink-primary)]">Speed goal:</span>{' '}
          <span className="text-[var(--ink-secondary)]">{selected.speed_goal}</span>
        </div>
        <div>
          <span className="font-semibold text-[var(--ink-primary)]">Data saved:</span>{' '}
          <code className="num text-[var(--ink-secondary)]">{selected.data_shape}</code>
        </div>
      </div>

      {/* Filter Connections compactly so all incoming & outgoing links stay visible without long cutoffs */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <span className="text-[12px] font-semibold text-[var(--ink-secondary)]">Data Connections</span>
        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[var(--bg-sunken)] text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setLinkFilter('all')}
            className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
              linkFilter === 'all' ? 'bg-[var(--bg-elevated)] text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
            }`}
          >
            All ({incoming.length + outgoing.length})
          </button>
          <button
            type="button"
            onClick={() => setLinkFilter('in')}
            className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
              linkFilter === 'in' ? 'bg-[var(--accent-soft)] text-[var(--accent-cyan)]' : 'text-[var(--ink-muted)]'
            }`}
          >
            In ({incoming.length})
          </button>
          <button
            type="button"
            onClick={() => setLinkFilter('out')}
            className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
              linkFilter === 'out' ? 'bg-[var(--tone-win-soft)] text-[var(--tone-win)]' : 'text-[var(--ink-muted)]'
            }`}
          >
            Out ({outgoing.length})
          </button>
        </div>
      </div>

      {showIncoming && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--accent-cyan)]">
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>Receives from ({incoming.length})</span>
          </div>
          {incoming.length ? (
            <div className="space-y-1.5">
              {incoming.map((e) => {
                const src = nodes.find((n) => n.id === e.from_node);
                return (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => selectBlock(e.from_node)}
                    className="card-btn w-full px-3 py-2 rounded-xl bg-[var(--bg-sunken)] hover:bg-[var(--accent-soft)] text-left transition-colors cursor-pointer space-y-0.5 border-l-2 border-[var(--accent-cyan)]"
                  >
                    <div className="text-[12.5px] font-semibold text-[var(--ink-primary)] leading-snug">
                      {src?.title || e.from_node}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)]">{e.label}</div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-[12px] text-[var(--ink-muted)]">Starting user screen.</div>
          )}
        </div>
      )}

      {showOutgoing && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--tone-win)]">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Sends to ({outgoing.length})</span>
          </div>
          {outgoing.length ? (
            <div className="space-y-1.5">
              {outgoing.map((e) => {
                const dst = nodes.find((n) => n.id === e.to_node);
                return (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => selectBlock(e.to_node)}
                    className="card-btn w-full px-3 py-2 rounded-xl bg-[var(--bg-sunken)] hover:bg-[var(--tone-win-soft)] text-left transition-colors cursor-pointer space-y-0.5 border-l-2 border-[var(--tone-win)]"
                  >
                    <div className="text-[12.5px] font-semibold text-[var(--ink-primary)] leading-snug">
                      {dst?.title || e.to_node}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)]">{e.label}</div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-[12px] text-[var(--ink-muted)]">Final storage or reporting step.</div>
          )}
        </div>
      )}
    </div>
  );

  const renderNode = (n: any) => {
    const p = pos[n.id];
    const isSelected = n.id === selected.id;
    const isMatched = matchesNode(n);
    const isNeighbor = connectedIds.has(n.id);
    const emphasized = isSelected || (filterActive && isMatched) || (!filterActive && isNeighbor);
    const dimmed = !emphasized && !isSelected;
    const clipId = `node-clip-${n.id}`;

    const fill = isSelected
      ? 'var(--accent-action)'
      : isMatched && filterActive
      ? 'var(--bg-elevated)'
      : 'var(--bg-surface-solid)';
    const stroke = isSelected
      ? 'var(--accent-cyan)'
      : isMatched && filterActive
      ? 'var(--accent-cyan)'
      : isNeighbor
      ? 'var(--border-strong)'
      : 'var(--border-hairline)';

    return (
      <g
        key={n.id}
        role="button"
        tabIndex={0}
        aria-label={`${n.title}, ${n.layer}, ${n.build_phase}`}
        aria-pressed={isSelected}
        onClick={() => selectBlock(n.id)}
        onKeyDown={(ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            selectBlock(n.id);
          }
        }}
        style={{ cursor: 'pointer', opacity: dimmed ? 0.34 : 1 }}
      >
        <rect
          x={p.x}
          y={p.y}
          width={boxW}
          height={boxH}
          rx="12"
          fill={fill}
          stroke={stroke}
          strokeWidth={isSelected ? '2.2' : isMatched && filterActive ? '1.8' : '1.15'}
        />
        <g clipPath={`url(#${clipId})`}>
          <text x={p.x + 13} y={p.y + 27} fontSize="13" fontWeight="700" fill={isSelected ? '#ffffff' : 'var(--ink-primary)'}>
            {n.title}
          </text>
          <text
            x={p.x + 13}
            y={p.y + 47}
            fontSize="11.2"
            fill={isSelected ? 'rgba(255,255,255,0.92)' : 'var(--ink-secondary)'}
          >
            {n.subtitle}
          </text>
          <text
            x={p.x + 13}
            y={p.y + 67}
            fontSize="10.4"
            fontWeight="600"
            fill={isSelected ? 'rgba(255,255,255,0.8)' : isMatched && filterActive ? 'var(--accent-cyan)' : 'var(--ink-muted)'}
          >
            {n.build_phase} · {n.protocol}
          </text>
        </g>
      </g>
    );
  };

  const bgNodes = nodes.filter((n) => !connectedIds.has(n.id) && !(filterActive && matchesNode(n)));
  const fgNodes = nodes.filter((n) => connectedIds.has(n.id) || (filterActive && matchesNode(n)));

  const svgCanvas = (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className={`relative overflow-hidden select-none touch-none ${
        fullscreen ? 'flex-1 min-h-[260px]' : 'min-h-[460px] sm:min-h-[580px]'
      } ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      aria-label="Interactive pannable system diagram"
    >
      <div
        className="w-full h-full flex items-center justify-center transition-transform duration-75"
        style={{
          transform: `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
      >
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-full max-h-full"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Upgraded 6-layer system architecture map"
        >
          <defs>
            <marker id="arrow-in" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--accent-cyan)" />
            </marker>
            <marker id="arrow-out" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--tone-win)" />
            </marker>
            {nodes.map((n) => {
              const p = pos[n.id];
              return (
                <clipPath key={n.id} id={`node-clip-${n.id}`}>
                  <rect x={p.x + 10} y={p.y + 6} width={boxW - 20} height={boxH - 12} rx="8" />
                </clipPath>
              );
            })}
          </defs>

          {/* Layer guidelines and titles */}
          {layers.map((layerName, idx) => {
            const y = topPad + idx * (boxH + rowGap);
            return (
              <g key={layerName}>
                {idx > 0 && (
                  <line
                    x1="8"
                    y1={y - rowGap / 2}
                    x2={svgW - 8}
                    y2={y - rowGap / 2}
                    stroke="var(--border-hairline)"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                )}
                <text x="10" y={y + 34} fontSize="12.2" fontWeight="700" fill="var(--ink-primary)">
                  {layerName}
                </text>
                <text x="10" y={y + 54} fontSize="11" fill="var(--ink-muted)">
                  4 blocks
                </text>
              </g>
            );
          })}

          {/* Pass 1: Quiet background wires */}
          {inactiveEdges.map((e) => {
            const d = edgePath(e.from_node, e.to_node);
            if (!d) return null;
            return (
              <path
                key={e.id}
                d={d}
                fill="none"
                stroke="var(--border-strong)"
                strokeWidth="1"
                opacity={filterActive ? 0.08 : 0.24}
              />
            );
          })}

          {/* Pass 2: Dimmed non-connected nodes underneath active wires */}
          {bgNodes.map(renderNode)}

          {/* Pass 3: Directional Active Wires (Cyan = Receives In, Green = Sends Out) */}
          {activeEdges.map((e) => {
            const d = edgePath(e.from_node, e.to_node);
            if (!d) return null;
            const isIncoming = e.to_node === selected.id;
            const color = isIncoming ? 'var(--accent-cyan)' : 'var(--tone-win)';
            return (
              <g key={e.id}>
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth="2.4"
                  markerEnd={isIncoming ? 'url(#arrow-in)' : 'url(#arrow-out)'}
                  opacity="0.92"
                />
                <circle r="3.8" fill={color}>
                  <animateMotion dur="2.1s" repeatCount="indefinite" path={d} />
                </circle>
              </g>
            );
          })}

          {/* Pass 4: Connected, Filtered & Selected Nodes cleanly on top */}
          {fgNodes.map(renderNode)}
        </svg>
      </div>

      {/* Bottom Status & Directional Legend Chip */}
      <div
        data-map-control="true"
        className="absolute bottom-3 left-3 flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-full liquid-glass text-[11px] font-medium text-[var(--ink-secondary)]"
      >
        <span className="inline-flex items-center gap-1.5">
          <Move className="w-3 h-3 text-[var(--accent-cyan)]" />
          <span>Drag to pan · {visibleCount} shown</span>
        </span>
        {visibleCount === 0 && (
          <button
            type="button"
            onClick={() => onChangeMapState({ phaseFilter: 'all', query: '' })}
            className="text-[var(--accent-cyan)] font-semibold hover:underline cursor-pointer"
          >
            Clear filter
          </button>
        )}
        <span className="hidden sm:inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[var(--accent-cyan)]" />
          <span>In</span>
        </span>
        <span className="hidden sm:inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[var(--tone-win)]" />
          <span>Out</span>
        </span>
      </div>
    </div>
  );

  const fullscreenOverlay = (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="System Architecture Full Screen View"
      style={{ background: 'var(--bg-canvas)' }}
      className="fixed inset-0 z-[70] flex flex-col p-3 sm:p-5 gap-3 overflow-hidden"
    >
      <div className="craft-panel px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--accent-cyan)]" />
            <span className="text-[15px] font-bold text-[var(--ink-primary)]">System Map ({nodes.length} Blocks)</span>
          </div>
          <ParkSegmented
            label="Build phase"
            value={phaseFilter}
            onChange={handlePhaseChange}
            options={[
              { value: 'all', label: `All ${nodes.length}` },
              { value: 'Step 1', label: 'Step 1' },
              { value: 'Step 2', label: 'Step 2' },
              { value: 'Step 3', label: 'Step 3' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileInspectorOpen((v) => !v)}
            className="lg:hidden px-3 py-2 rounded-xl bg-[var(--bg-sunken)] text-[12px] font-semibold text-[var(--ink-primary)] cursor-pointer"
          >
            {mobileInspectorOpen ? 'Show Map' : 'Block Details'}
          </button>
          {controlsToolbar}
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4">
        <section className={`craft-panel p-2.5 flex flex-col min-h-0 ${mobileInspectorOpen ? 'hidden lg:flex' : 'flex'}`}>
          {svgCanvas}
        </section>
        <aside
          className={`craft-panel p-4 min-h-0 overflow-y-auto scroll-region ${
            mobileInspectorOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          {inspectorContent}
        </aside>
      </div>
    </div>
  );

  return (
    <>
      {fullscreen && typeof document !== 'undefined' ? createPortal(fullscreenOverlay, document.body) : null}
      {fullscreen ? (
        <div className="craft-panel p-8 text-center text-[13px] text-[var(--ink-muted)]">
          System Map is open in Full Screen. Press Esc or click Exit Full Screen to return.
        </div>
      ) : (
        <SmoothPanel className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
            <div className="space-y-1 max-w-2xl">
              <h1 className="text-[22px] sm:text-[24px] font-bold text-[var(--ink-primary)]">
                Upgraded v2 <span className="text-highlight">System Architecture</span> ({nodes.length} Blocks)
              </h1>
              <p className="text-[14px] text-[var(--ink-secondary)]">
                Private Identity Vault, anonymous campus badges, offline study sync, instant search, and all 4 product engines. Click any block or drag to pan.
              </p>
            </div>
            {controlsToolbar}
          </div>

          <ParkSegmented
            label="Build phase"
            value={phaseFilter}
            onChange={handlePhaseChange}
            options={[
              { value: 'all', label: `All ${nodes.length} Blocks` },
              { value: 'Step 1', label: 'Step 1 (Build Now)' },
              { value: 'Step 2', label: 'Step 2 (Grow)' },
              { value: 'Step 3', label: 'Step 3 (Scale)' },
            ]}
          />

          <div className="grid grid-cols-1 xl:grid-cols-[1.75fr_1fr] gap-5 items-start">
            <section className="craft-panel p-2.5 flex flex-col">{svgCanvas}</section>
            <aside className="craft-panel p-5 max-h-[680px] overflow-y-auto scroll-region">{inspectorContent}</aside>
          </div>
        </SmoothPanel>
      )}
    </>
  );
}
