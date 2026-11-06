// Deterministic SVG Attack Graph per SPEC §16
import React, { useState, useEffect } from "react";
import { GitGraph, ZoomIn, ZoomOut, RotateCcw, RefreshCw, Info, ExternalLink } from "lucide-react";
import { useLive } from "../hooks/useLive";
import { api } from "../lib/api";
import { Skeleton } from "../components/common/Skeleton";
import { ErrorState } from "../components/common/ErrorState";

const GRAPH_EVENTS = ["incident", "alert", "event", "response"];

export default function AttackGraph() {
  const [selectedNode, setSelectedNode] = useState(null);

  // SVG Pan & Zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Real-time live data subscription via useLive
  const { data: liveData, loading, error, reload } = useLive(
    () => api.getGraph(),
    GRAPH_EVENTS,
    []
  );

  const graphData = liveData || { nodes: [], edges: [], total_nodes: 0, total_edges: 0 };

  // Keep selected node in sync when live data refreshes
  useEffect(() => {
    if (selectedNode && graphData.nodes) {
      const updated = graphData.nodes.find((n) => n.id === selectedNode.id);
      if (updated) setSelectedNode(updated);
    }
  }, [graphData.nodes]);

  // Compute node coordinates deterministically in 4 columns
  // Column 0: Source IPs (x = 120)
  // Column 1: Services / APIs (x = 360)
  // Column 2: Incidents (x = 640)
  // Column 3: Assets (x = 920)
  const COL_X = [120, 360, 640, 920];
  const ROW_HEIGHT = 75;

  const nodesByCol = [[], [], [], []];
  (graphData.nodes || []).forEach((n) => {
    const colIdx = Math.max(0, Math.min(3, n.column ?? 0));
    nodesByCol[colIdx].push(n);
  });

  const nodePositions = {};
  nodesByCol.forEach((colNodes, colIdx) => {
    colNodes.forEach((node, rowIdx) => {
      nodePositions[node.id] = {
        x: COL_X[colIdx],
        y: 80 + rowIdx * ROW_HEIGHT,
        node,
      };
    });
  });

  const handleMouseDown = (e) => {
    // Only drag from background canvas
    if (e.target.closest("button") || e.target.closest(".graph-node")) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text flex items-center gap-2">
            <GitGraph className="w-5 h-5 text-accent" />
            Empirical Attack Graph
          </h1>
          <p className="text-xs text-muted mt-1">
            Deterministic relationship visualization derived strictly from database events, incidents, and assets
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-surface border border-border rounded p-1">
            <button
              onClick={() => setZoom((z) => Math.min(2, z + 0.15))}
              className="p-1 text-muted hover:text-text rounded transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}
              className="p-1 text-muted hover:text-text rounded transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={resetView}
              className="p-1 text-muted hover:text-text rounded transition-colors"
              title="Reset View"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={reload}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-raised hover:bg-border border border-border text-xs text-text font-medium rounded transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-accent" : "text-muted"}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Main Canvas + Detail Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[600px]">
        {/* SVG Viewport */}
        <div
          className="lg:col-span-3 bg-surface border border-border rounded-lg relative overflow-hidden select-none cursor-grab active:cursor-grabbing shadow-inner flex flex-col justify-between"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          {/* Column Headers */}
          <div className="absolute top-0 left-0 right-0 h-9 bg-raised/70 border-b border-border/60 grid grid-cols-4 text-center text-[10px] uppercase font-bold text-muted tracking-wider items-center z-10 pointer-events-none">
            <div>1. Threat Sources</div>
            <div>2. Decoy Endpoints</div>
            <div>3. Correlation Incidents</div>
            <div>4. Protected Assets</div>
          </div>

          {loading && !liveData ? (
            <div className="flex items-center justify-center h-full text-xs text-muted font-mono">
              Generating Attack Graph...
            </div>
          ) : error && !liveData ? (
            <div className="p-6 text-center text-xs text-critical">{error.message || String(error)}</div>
          ) : graphData.nodes.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-xs text-muted">
              <Info className="w-6 h-6 mb-2 opacity-60" />
              <span>No recorded graph entities. Trigger scenario traffic to visualize entity relationships.</span>
            </div>
          ) : (
            <svg
              className="w-full h-full"
              viewBox="0 0 1100 600"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: "center center",
                transition: isDragging ? "none" : "transform 0.1s ease-out",
              }}
            >
              {/* Grid Guide Lines */}
              {COL_X.map((x, i) => (
                <line
                  key={i}
                  x1={x}
                  y1={40}
                  x2={x}
                  y2={580}
                  stroke="var(--border)"
                  strokeDasharray="4 4"
                  opacity={0.4}
                />
              ))}

              {/* Render Edges */}
              {(graphData.edges || []).map((edge) => {
                const src = nodePositions[edge.source];
                const dst = nodePositions[edge.target];
                if (!src || !dst) return null;

                const dx = dst.x - src.x;
                const isSkipping = Math.abs(dx) > 300;
                // If skipping column 1, arc curve vertically so it doesn't slice through column 1 nodes
                const arcOffset = isSkipping ? (src.y <= dst.y ? 50 : -50) : 0;
                const cX = src.x + dx / 2;
                const cY1 = src.y + arcOffset;
                const cY2 = dst.y + arcOffset;
                const startX = src.x + 75;
                const endX = dst.x - 75;
                const pathD = `M ${startX} ${src.y} C ${cX} ${cY1}, ${cX} ${cY2}, ${endX} ${dst.y}`;
                const labelX = (src.x + dst.x) / 2;
                const labelY = (src.y + dst.y) / 2 + (isSkipping ? arcOffset * 0.75 : 0) - 4;

                return (
                  <g key={edge.id} className="group">
                    <path
                      d={pathD}
                      fill="none"
                      stroke={edge.type === "triggered" ? "var(--critical)" : "var(--accent)"}
                      strokeWidth={edge.type === "triggered" ? 2.5 : 1.5}
                      strokeOpacity={0.65}
                      className="group-hover:stroke-opacity-100 transition-all"
                    />
                    <text
                      x={labelX}
                      y={labelY}
                      fill="var(--muted)"
                      fontSize="9"
                      fontFamily="IBM Plex Mono"
                      textAnchor="middle"
                    >
                      {edge.label}
                    </text>
                  </g>
                );
              })}

              {/* Render Nodes */}
              {Object.entries(nodePositions).map(([nodeId, pos]) => {
                const node = pos.node;
                const isSelected = selectedNode?.id === node.id;

                let strokeColor = "var(--border)";
                let fillColor = "var(--raised)";
                if (node.type === "incident") {
                  strokeColor = "var(--critical)";
                  fillColor = "rgba(229, 72, 77, 0.15)";
                } else if (node.type === "source") {
                  strokeColor = "rgba(63, 167, 181, 0.5)";
                  fillColor = "rgba(63, 167, 181, 0.12)";
                } else if (node.type === "api") {
                  strokeColor = "rgba(234, 179, 8, 0.5)";
                  fillColor = "rgba(234, 179, 8, 0.12)";
                } else if (node.type === "asset") {
                  strokeColor = "var(--text)";
                  fillColor = "rgba(255, 255, 255, 0.05)";
                }

                return (
                  <g
                    key={nodeId}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    className="graph-node cursor-pointer group"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedNode(node);
                    }}
                  >
                    <rect
                      x={-75}
                      y={-22}
                      width={150}
                      height={44}
                      rx={6}
                      fill={fillColor}
                      stroke={isSelected ? "#38bdf8" : strokeColor}
                      strokeWidth={isSelected ? 2.5 : 1.2}
                      filter={isSelected ? "drop-shadow(0 0 6px rgba(56, 189, 248, 0.6))" : undefined}
                      className="transition-all group-hover:brightness-125"
                    />
                    <text
                      x={0}
                      y={-3}
                      fill={isSelected ? "#38bdf8" : "var(--text)"}
                      fontSize="11"
                      fontWeight="bold"
                      fontFamily="IBM Plex Sans"
                      textAnchor="middle"
                    >
                      {node.label.length > 20 ? node.label.slice(0, 18) + "..." : node.label}
                    </text>
                    <text
                      x={0}
                      y={12}
                      fill="var(--muted)"
                      fontSize="9"
                      fontFamily="IBM Plex Mono"
                      textAnchor="middle"
                      textTransform="uppercase"
                    >
                      {node.type}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}

          <div className="p-2 border-t border-border/40 text-[10px] text-muted flex items-center justify-between bg-raised/40 z-10">
            <span>Nodes: {graphData.total_nodes || 0} &bull; Edges: {graphData.total_edges || 0}</span>
            <span>Click any node to inspect constituent records</span>
          </div>
        </div>

        {/* Node Inspector Panel */}
        <div className="bg-surface border border-border rounded-lg p-5 flex flex-col justify-between shadow-sm">
          <div>
            <h2 className="text-xs font-bold text-text uppercase tracking-wider border-b border-border/60 pb-2 mb-3 flex items-center gap-2">
              <Info className="w-3.5 h-3.5 text-accent" />
              Node Inspector
            </h2>

            {selectedNode ? (
              <div className="space-y-3 text-xs">
                <div>
                  <div className="text-[10px] uppercase font-semibold text-muted">Node ID</div>
                  <div className="font-mono text-accent font-bold break-all">{selectedNode.id}</div>
                </div>

                <div>
                  <div className="text-[10px] uppercase font-semibold text-muted">Entity Type</div>
                  <div className="font-mono text-text uppercase font-semibold">{selectedNode.type}</div>
                </div>

                <div>
                  <div className="text-[10px] uppercase font-semibold text-muted">Label</div>
                  <div className="text-text font-semibold">{selectedNode.label}</div>
                </div>

                <div>
                  <div className="text-[10px] uppercase font-semibold text-muted mb-1">
                    Constituent Record IDs / Samples
                  </div>
                  <div className="flex flex-wrap gap-1 font-mono text-[10px] max-h-36 overflow-y-auto">
                    {(selectedNode.record_ids || []).length > 0 ? (
                      selectedNode.record_ids.map((rid) => (
                        <span key={rid} className="bg-raised border border-border px-1.5 py-0.5 rounded text-text break-all">
                          {rid}
                        </span>
                      ))
                    ) : (
                      <span className="text-muted italic">None recorded</span>
                    )}
                  </div>
                </div>

                {selectedNode.metadata && Object.keys(selectedNode.metadata).length > 0 && (
                  <div>
                    <div className="text-[10px] uppercase font-semibold text-muted mb-1">
                      Entity Attributes
                    </div>
                    <pre className="bg-raised p-2 rounded border border-border/60 font-mono text-[10px] text-muted overflow-x-auto max-h-48">
                      {JSON.stringify(selectedNode.metadata, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-muted italic py-10 text-center">
                Select a node in the graph canvas to inspect its source database relationships.
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-border/60 text-[10px] text-muted">
            Strict empirical derivation per SPEC §16.
          </div>
        </div>
      </div>
    </div>
  );
}
