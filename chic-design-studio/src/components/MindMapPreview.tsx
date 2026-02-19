import { useEffect, useMemo, useRef, useState, type CSSProperties, type WheelEvent } from "react";
import type { MindMapNode } from "@/lib/video";
import { mindmapThemes, type MindMapThemeKey } from "@/lib/mindmapThemes";

interface MindMapPreviewProps {
  root: MindMapNode;
  theme: MindMapThemeKey;
}

const MindMapPreview = ({ root, theme }: MindMapPreviewProps) => {
  const [visibleNodes, setVisibleNodes] = useState<string[]>([]);
  const [visibleChildren, setVisibleChildren] = useState<string[]>([]);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [zoom, setZoom] = useState(0.6);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const maxDepth = 2;

  const { leftNodes, rightNodes } = useMemo(() => {
    const chapters = root.children ?? [];
    const midpoint = Math.ceil(chapters.length / 2);
    return {
      leftNodes: chapters.slice(0, midpoint),
      rightNodes: chapters.slice(midpoint),
    };
  }, [root]);

  useEffect(() => {
    setVisibleNodes([]);
    setVisibleChildren([]);
    setExpandedNodes(new Set());

    // Animate main nodes appearing
    const allNodes = [...leftNodes, ...rightNodes];
    allNodes.forEach((node, index) => {
      setTimeout(() => {
        setVisibleNodes((prev) => [...prev, node.id]);
      }, index * 200);
    });

    // Animate children appearing
    setTimeout(() => {
      allNodes.forEach((node, nodeIndex) => {
        setTimeout(() => {
          setVisibleChildren((prev) => [...prev, node.id]);
        }, nodeIndex * 150);
      });
    }, 800);
  }, [leftNodes, rightNodes]);

  const countDescendants = (node: MindMapNode): number => {
    if (!node.children || node.children.length === 0) return 0;
    return node.children.reduce((sum, child) => sum + 1 + countDescendants(child), 0);
  };

  const toggleNode = (id: string) => {
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const delta = -event.deltaY * 0.001;
    setZoom((prev) => Math.min(1.6, Math.max(0.7, prev + delta)));
  };

  const handleMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, input, textarea, a")) return;
    dragStartRef.current = { x: event.clientX - pan.x, y: event.clientY - pan.y };
    setIsDragging(true);
  };

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setPan({
      x: event.clientX - dragStartRef.current.x,
      y: event.clientY - dragStartRef.current.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const renderChildren = (nodes: MindMapNode[] | undefined, depth: number, isLeft: boolean) => {
    if (!nodes || nodes.length === 0) return null;
    const wrapperClass = depth > maxDepth ? (isLeft ? "items-end pr-4" : "items-start pl-4") : isLeft ? "items-end" : "items-start";
    const palette = mindmapThemes[theme].palette;

    return (
      <div className={`flex flex-col gap-2 ${wrapperClass}`}>
        {nodes.map((child, index) => {
          const isCollapsed = depth >= maxDepth && !expandedNodes.has(child.id);
          const hiddenCount = isCollapsed ? countDescendants(child) : 0;
          const canToggle = hiddenCount > 0 || expandedNodes.has(child.id);
          const textSize = depth > maxDepth ? "text-[11px]" : "text-xs";
          const pillFill = palette?.pill?.[index % (palette?.pill?.length || 1)];
          const pillStyle = pillFill ? { background: pillFill } : undefined;

          return (
            <div key={child.id} className={`flex flex-col ${isLeft ? "items-end" : "items-start"}`}>
              <div className={`flex items-center gap-2 ${isLeft ? "flex-row-reverse" : "flex-row"}`}>
                <div className="mindmap-connector w-6 h-px" />
                <div
                  className={`mindmap-subnode px-3 py-2 font-medium ${textSize} ${
                    isLeft ? "text-right" : "text-left"
                  }`}
                  style={pillStyle}
                >
                  <div className="break-words whitespace-normal">{child.label}</div>
                  <div className="text-[10px] opacity-60 mt-1">{child.ts}</div>
                </div>
                {canToggle && (
                  <button
                    type="button"
                    onClick={() => toggleNode(child.id)}
                    className="rounded-full border border-border/40 px-2 py-0.5 text-[10px] text-muted-foreground hover:text-foreground bg-white/70"
                  >
                    {expandedNodes.has(child.id) ? "收起" : `展开 ${hiddenCount}`}
                  </button>
                )}
              </div>
              {!isCollapsed && renderChildren(child.children, depth + 1, isLeft)}
            </div>
          );
        })}
      </div>
    );
  };

  const renderMainNode = (node: MindMapNode, side: "left" | "right", index: number) => {
    const isLeft = side === "left";
    const isVisible = visibleNodes.includes(node.id);
    const palette = mindmapThemes[theme].palette;
    const nodeFill = palette?.node?.[index % (palette?.node?.length || 1)];
    const nodeBorder = palette?.border?.[index % (palette?.border?.length || 1)];
    const nodeStyle = nodeFill
      ? {
          background: nodeFill,
          borderColor: nodeBorder ?? nodeFill,
        }
      : undefined;

    return (
      <div
        key={node.id}
        className={`flex items-start gap-4 transition-all duration-500 ${
          isVisible ? "opacity-100 translate-x-0" : `opacity-0 ${isLeft ? "translate-x-4" : "-translate-x-4"}`
        } ${isLeft ? "flex-row-reverse" : "flex-row"}`}
      >
        <div
          className="mindmap-node mindmap-main-node rounded-2xl px-5 py-4 min-w-[240px] max-w-[360px]"
          data-side={isLeft ? "left" : "right"}
          style={nodeStyle}
        >
          <div className="mindmap-node-header rounded-lg px-2 py-1 text-[10px] font-mono inline-flex items-center gap-2">
            <span>{node.ts}</span>
          </div>
          <div className="font-semibold mt-2 leading-snug break-words whitespace-normal">
            {node.label}
          </div>
        </div>

        {node.children && node.children.length > 0 && (
          <div
            className={`mindmap-group transition-all duration-300 ${
              visibleChildren.includes(node.id) ? "opacity-100" : "opacity-0"
            }`}
            data-side={isLeft ? "left" : "right"}
          >
            {renderChildren(node.children, 2, isLeft)}
          </div>
        )}
      </div>
    );
  };

  const maxRows = Math.max(leftNodes.length, rightNodes.length);

  return (
    <div
      className={`mindmap-theme mindmap-surface relative w-full rounded-2xl border border-border/50 p-8 ${
        isDragging ? "is-dragging" : ""
      }`}
      data-theme={theme}
      style={mindmapThemes[theme].vars as CSSProperties}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div
        className="mindmap-spine transition-transform duration-150 ease-out"
        onWheel={handleWheel}
        style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
      >
        {/* Center root */}
        <div className="flex justify-center mb-12 relative">
          <div
            className={`mindmap-node mindmap-node--root rounded-2xl px-5 py-3 text-center transition-all duration-500 max-w-[360px] relative z-10 ${
              visibleNodes.length > 0 ? "opacity-100 scale-100" : "opacity-0 scale-90"
            }`}
          >
            <div className="text-base font-semibold break-words whitespace-normal">{root.label}</div>
          </div>
          {/* Vertical line from root */}
          <div className="absolute top-full left-1/2 w-0.5 h-12 bg-border/20 -translate-x-1/2" />
        </div>

        {/* Rows */}
        <div className="mindmap-rows flex flex-col gap-6">
          {Array.from({ length: maxRows }).map((_, rowIndex) => {
            const leftNode = leftNodes[rowIndex];
            const rightNode = rightNodes[rowIndex];

            return (
              <div key={`row-${rowIndex}`} className="flex items-start justify-center gap-12 relative">
                {/* Vertical line connecting rows */}
                <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-border/20 -translate-x-1/2" />
                
                {/* Left side */}
                <div className="flex-1 flex justify-end relative">
                  {leftNode && (
                    <>
                      <div className="absolute top-8 right-[-24px] w-6 h-0.5 bg-border/20" />
                      {renderMainNode(leftNode, "left", rowIndex)}
                    </>
                  )}
                </div>

                {/* Center gap */}
                <div className="w-0.5" />

                {/* Right side */}
                <div className="flex-1 flex justify-start relative">
                  {rightNode && (
                    <>
                      <div className="absolute top-8 left-[-24px] w-6 h-0.5 bg-border/20" />
                      {renderMainNode(rightNode, "right", rowIndex)}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Zoom controls hint */}
      <div className="absolute bottom-4 right-4 flex items-center gap-2 px-3 py-1.5 bg-white/70 rounded-lg text-xs text-muted-foreground backdrop-blur">
        <span>触控板缩放 · 滚轮缩放</span>
      </div>
    </div>
  );
};

export default MindMapPreview;
