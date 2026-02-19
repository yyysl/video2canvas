import { memo, useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  ReactFlow,
  Controls,
  MiniMap,
  Handle,
  Position,
  useEdgesState,
  useNodesState,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Button } from "@/components/ui/button";
import type { MindMapNode } from "@/lib/video";
import { mindmapThemes, type MindMapThemeKey } from "@/lib/mindmapThemes";

interface MindMapCanvasProps {
  root: MindMapNode;
  onSave: (updated: MindMapNode) => void;
  theme: MindMapThemeKey;
}

interface EditableNodeData {
  label: string;
  ts: string;
  highlightType?: "quote";
  isRoot?: boolean;
  direction: "left" | "right" | "root";
  depth: number;
  hiddenCount?: number;
  isExpanded?: boolean;
  fill?: string;
  border?: string;
  onChange: (id: string, value: string) => void;
  onToggle: (id: string) => void;
}

const EditableNode = memo(({ id, data }: NodeProps<EditableNodeData>) => {
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(data.label);
  const isRoot = data.direction === "root";
  const isLeft = data.direction === "left";
  const canToggle = (data.hiddenCount ?? 0) > 0 || data.isExpanded;
  const nodeStyle = data.fill
    ? {
        background: data.fill,
        borderColor: data.border ?? data.fill,
      }
    : undefined;

  const handleBlur = () => {
    setIsEditing(false);
    if (value.trim() && value !== data.label) {
      data.onChange(id, value.trim());
    }
  };

  return (
    <div
      className={`mindmap-node min-w-[220px] max-w-[360px] rounded-2xl border px-4 py-3 text-sm transition-all ${
        data.highlightType === "quote" ? "mindmap-node--quote" : ""
      } ${isRoot ? "mindmap-node--root" : "hover:shadow-card"}`}
      style={nodeStyle}
      onDoubleClick={() => setIsEditing(true)}
    >
      {!isRoot && (
        <Handle
          type="target"
          position={isLeft ? Position.Right : Position.Left}
          className="mindmap-handle w-2 h-2 border-none"
        />
      )}

      <div className="mindmap-node-header rounded-lg px-2 py-1 text-[10px] font-mono mb-2 flex justify-between items-center">
        <span>{data.ts}</span>
        {data.highlightType === "quote" && (
          <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wide">
            Quote
          </span>
        )}
      </div>

      {isEditing ? (
        <textarea
          autoFocus
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onBlur={handleBlur}
          className="w-full bg-transparent resize-none focus:outline-none font-medium"
          rows={Math.max(2, Math.ceil(value.length / 18))}
        />
      ) : (
        <div className="font-semibold leading-snug break-words whitespace-normal">{data.label}</div>
      )}

      {canToggle && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            data.onToggle(id);
          }}
          className="mt-2 inline-flex items-center gap-1 rounded-full border border-border/40 px-2 py-0.5 text-[10px] text-muted-foreground hover:text-foreground"
        >
          {data.isExpanded ? "收起" : `展开 ${data.hiddenCount ?? 0}`}
        </button>
      )}

      {!isRoot ? (
        <Handle
          type="source"
          position={isLeft ? Position.Left : Position.Right}
          className="mindmap-handle w-2 h-2 border-none"
        />
      ) : (
        <Handle type="source" position={Position.Bottom} className="mindmap-handle w-2 h-2 border-none" />
      )}
    </div>
  );
});

EditableNode.displayName = "EditableNode";

const buildNodesAndEdges = (
  root: MindMapNode,
  onChange: (id: string, value: string) => void,
  onToggle: (id: string) => void,
  expandedNodes: Set<string>,
  maxDepth: number,
  palette?: { node: string[]; border?: string[] },
) => {
  const nodes: Node<EditableNodeData>[] = [];
  const edges: Edge[] = [];
  const levelSpacing = 260;
  const rowSpacing = 160;
  const childSpacing = 120;

  const countDescendants = (node: MindMapNode): number => {
    if (!node.children || node.children.length === 0) return 0;
    return node.children.reduce((sum, child) => sum + 1 + countDescendants(child), 0);
  };

  const getVisibleChildren = (node: MindMapNode, depth: number) => {
    if (!node.children || node.children.length === 0) return [];
    if (depth < maxDepth || expandedNodes.has(node.id)) return node.children;
    return [];
  };

  const getHiddenCount = (node: MindMapNode, depth: number) => {
    if (!node.children || node.children.length === 0) return 0;
    if (depth < maxDepth || expandedNodes.has(node.id)) return 0;
    return countDescendants(node);
  };

  const pushNode = (
    node: MindMapNode,
    position: { x: number; y: number },
    direction: EditableNodeData["direction"],
    depth: number,
  ) => {
    const hiddenCount = getHiddenCount(node, depth);
    const paletteIndex = depth > 0 && palette?.node.length ? (depth - 1) % palette.node.length : 0;
    const fill = depth > 0 && palette?.node.length ? palette.node[paletteIndex] : undefined;
    const border =
      depth > 0 && palette?.border?.length ? palette.border[paletteIndex % palette.border.length] : undefined;
    nodes.push({
      id: node.id,
      type: "editableNode",
      data: {
        label: node.label,
        ts: node.ts,
        highlightType: node.highlightType,
        isRoot: direction === "root",
        direction,
        depth,
        hiddenCount,
        isExpanded: expandedNodes.has(node.id),
        fill,
        border,
        onChange,
        onToggle,
      },
      position,
    });
  };

  const layoutColumn = (node: MindMapNode, depth: number, baseY: number, direction: "left" | "right") => {
    const visibleChildren = getVisibleChildren(node, depth);
    const x = direction === "left" ? -depth * levelSpacing : depth * levelSpacing;
    pushNode(node, { x, y: baseY }, direction, depth);

    if (visibleChildren.length === 0) {
      return;
    }

    const startY = baseY - ((visibleChildren.length - 1) * childSpacing) / 2;
    visibleChildren.forEach((child, index) => {
      const childY = startY + index * childSpacing;
      edges.push({
        id: `${node.id}-${child.id}`,
        source: node.id,
        target: child.id,
        type: "smoothstep",
        animated: false,
        style: { stroke: "var(--mm-edge)", strokeWidth: 2 },
      });
      layoutColumn(child, depth + 1, childY, direction);
    });
  };

  pushNode(root, { x: 0, y: 0 }, "root", 0);

  const children = getVisibleChildren(root, 0);
  const midpoint = Math.ceil(children.length / 2);
  const leftNodes = children.slice(0, midpoint);
  const rightNodes = children.slice(midpoint);

  const rootY = 0;
  const rootX = 0;

  leftNodes.forEach((node, index) => {
    const baseY = (index + 1) * rowSpacing;
    edges.push({
      id: `${root.id}-${node.id}`,
      source: root.id,
      sourceHandle: null,
      target: node.id,
      type: "smoothstep",
      animated: false,
      style: { stroke: "var(--mm-edge)", strokeWidth: 2 },
    });
    layoutColumn(node, 1, baseY, "left");
  });

  rightNodes.forEach((node, index) => {
    const baseY = (index + 1) * rowSpacing;
    edges.push({
      id: `${root.id}-${node.id}`,
      source: root.id,
      sourceHandle: null,
      target: node.id,
      type: "smoothstep",
      animated: false,
      style: { stroke: "var(--mm-edge)", strokeWidth: 2 },
    });
    layoutColumn(node, 1, baseY, "right");
  });

  return { nodes, edges };
};

const updateMindmapLabels = (node: MindMapNode, labels: Map<string, string>): MindMapNode => ({
  ...node,
  label: labels.get(node.id) ?? node.label,
  children: node.children?.map((child) => updateMindmapLabels(child, labels)),
});

const MindMapCanvas = ({ root, onSave, theme }: MindMapCanvasProps) => {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<EditableNodeData>>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge[]>([]);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const maxDepth = 2;

  const handleChange = useCallback(
    (id: string, value: string) => {
      setNodes((nds) =>
        nds.map((node) =>
          node.id === id ? { ...node, data: { ...node.data, label: value } } : node,
        ),
      );
    },
    [],
  );

  const handleToggle = useCallback((id: string) => {
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const { nodes: initialNodes, edges: initialEdges } = useMemo(
    () =>
      buildNodesAndEdges(
        root,
        handleChange,
        handleToggle,
        expandedNodes,
        maxDepth,
        mindmapThemes[theme].palette,
      ),
    [root, handleChange, handleToggle, expandedNodes, maxDepth, theme],
  );

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setEdges, setNodes]);

  useEffect(() => {
    setExpandedNodes(new Set());
  }, [root]);

  const nodeTypes = useMemo(() => ({ editableNode: EditableNode }), []);

  const handleSave = () => {
    const labelMap = new Map(nodes.map((node) => [node.id, node.data.label]));
    onSave(updateMindmapLabels(root, labelMap));
  };

  return (
    <div
      className="mindmap-theme h-[70vh] w-full rounded-2xl border border-border/60 overflow-hidden"
      data-theme={theme}
      style={mindmapThemes[theme].vars as CSSProperties}
    >
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-3 bg-background/70 backdrop-blur">
        <div>
          <div className="font-semibold text-foreground">全局画布编辑</div>
          <div className="text-xs text-muted-foreground">双击节点即可编辑内容</div>
        </div>
        <Button size="sm" onClick={handleSave}>
          保存修改
        </Button>
      </div>
      <div className="mindmap-canvas h-[calc(70vh-52px)]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={{ padding: 0.6 }}
          defaultViewport={{ x: 0, y: 0, zoom: 0.7 }}
          minZoom={0.4}
          maxZoom={1.6}
        >
          <MiniMap />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
};

export default MindMapCanvas;
