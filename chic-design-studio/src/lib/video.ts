export type VideoPlatform = "youtube" | "bilibili";

export interface VideoSource {
  platform: VideoPlatform;
  id: string;
  url: string;
  embedUrl: string;
}

export type ParseWarning = "no_subtitles" | "too_long";
export type ParseError = "parse_failed";

export interface MindMapNode {
  id: string;
  label: string;
  ts: string;
  highlightType?: "quote";
  children?: MindMapNode[];
}

export interface ParseResult {
  videoId?: string;
  source: VideoSource;
  title: string;
  duration: string;
  mindmap: MindMapNode;
  markdown: string;
  warnings: ParseWarning[];
}

export interface ParseJobResponse {
  jobId: string;
  videoId: string;
  warnings: ParseWarning[];
}

export interface JobStatusResponse {
  status: "queued" | "parsing" | "completed" | "failed";
  step: number;
  message?: string;
}

const YOUTUBE_ID_PATTERNS = [
  /(?:youtu\.be\/)([A-Za-z0-9_-]{6,})/,
  /(?:youtube\.com\/watch\?v=)([A-Za-z0-9_-]{6,})/,
  /(?:youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/,
  /(?:youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/,
];

export const detectVideoSource = (url: string): VideoSource | null => {
  const trimmed = url.trim();
  if (!trimmed) return null;

  for (const pattern of YOUTUBE_ID_PATTERNS) {
    const match = trimmed.match(pattern);
    if (match?.[1]) {
      const id = match[1];
      return {
        platform: "youtube",
        id,
        url: trimmed,
        embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&rel=0`,
      };
    }
  }

  const bilibiliMatch = trimmed.match(/BV[\w]+/);
  if (bilibiliMatch) {
    const id = bilibiliMatch[0];
    return {
      platform: "bilibili",
      id,
      url: trimmed,
      embedUrl: `//player.bilibili.com/player.html?bvid=${id}&high_quality=1&danmaku=0`,
    };
  }

  return null;
};

export const getParseWarningsForUrl = (url: string): ParseWarning[] => {
  const lower = url.toLowerCase();
  const warnings: ParseWarning[] = [];
  if (lower.includes("nosub")) warnings.push("no_subtitles");
  if (lower.includes("long")) warnings.push("too_long");
  return warnings;
};

const normalizeApiBase = (value: string) => value.replace(/\/+$/, "");
const API_BASE = normalizeApiBase(
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api",
);

export const createParseJob = async (url: string): Promise<ParseJobResponse> => {
  const response = await fetch(`${API_BASE}/parse`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "parse_request_failed");
  }

  return (await response.json()) as ParseJobResponse;
};

export const fetchJobStatus = async (jobId: string): Promise<JobStatusResponse> => {
  const response = await fetch(`${API_BASE}/jobs/${jobId}`);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "job_fetch_failed");
  }
  return (await response.json()) as JobStatusResponse;
};

export const fetchVideoResult = async (videoId: string): Promise<ParseResult> => {
  const response = await fetch(`${API_BASE}/videos/${videoId}`);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "video_fetch_failed");
  }
  return (await response.json()) as ParseResult;
};

export const updateMindmap = async (videoId: string, mindmap: MindMapNode) => {
  const response = await fetch(`${API_BASE}/mindmaps/${videoId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mindmap }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "mindmap_save_failed");
  }

  return (await response.json()) as { mindmap: MindMapNode; markdown: string };
};

export const buildMarkdownFromMindmap = (
  root: MindMapNode,
  meta: { source: VideoSource; duration: string },
) => {
  const lines: string[] = [];
  lines.push(`# ${root.label}`);
  lines.push("");
  lines.push(`> Source: ${meta.source.platform === "youtube" ? "YouTube" : "Bilibili"}`);
  lines.push(`> Duration: ${meta.duration}`);
  lines.push("");

  const walk = (node: MindMapNode, depth: number) => {
    const prefix = depth === 1 ? "##" : depth === 2 ? "-" : "  -";
    const line = depth <= 2
      ? `${prefix} ${node.label} [${node.ts}]${node.highlightType ? ` (highlight_type: ${node.highlightType})` : ""}`
      : `${prefix} ${node.label} [${node.ts}]`;
    lines.push(line);
    node.children?.forEach((child) => walk(child, depth + 1));
  };

  root.children?.forEach((child) => walk(child, 1));
  lines.push("");
  lines.push("---");
  lines.push("*由 Video2Canvas AI 自动生成*");
  return lines.join("\n");
};

const createSampleMindmap = (): MindMapNode => ({
  id: "root",
  label: "视频内容解析",
  ts: "00:00",
  children: [
    {
      id: "chapter-1",
      label: "CHAPTER 01 引言",
      ts: "00:00",
      children: [
        { id: "chapter-1-1", label: "本章目的：解释视频要解决的问题", ts: "00:20" },
        { id: "chapter-1-2", label: "本期关键模块概览", ts: "00:45" },
      ],
    },
    {
      id: "chapter-2",
      label: "CHAPTER 02 核心概念拆解",
      ts: "05:15",
      children: [
        { id: "chapter-2-1", label: "概念 A：定义与边界", ts: "05:20" },
        { id: "chapter-2-2", label: "概念 B：关键指标/衡量方式", ts: "07:10" },
      ],
    },
    {
      id: "chapter-3",
      label: "CHAPTER 03 方法论/步骤",
      ts: "12:40",
      children: [
        { id: "chapter-3-1", label: "Step 1：输入与约束确认", ts: "12:44" },
        { id: "chapter-3-2", label: "Step 2：执行与验证", ts: "14:10" },
      ],
    },
    {
      id: "chapter-4",
      label: "CHAPTER 04 重点金句/结论",
      ts: "20:15",
      children: [
        {
          id: "chapter-4-1",
          label: "「金句示例：一句话总结」",
          ts: "20:18",
          highlightType: "quote",
        },
      ],
    },
  ],
});

export const simulateParseVideo = async (source: VideoSource): Promise<ParseResult> => {
  await new Promise((resolve) => setTimeout(resolve, 1200));
  if (source.url.toLowerCase().includes("fail")) {
    const error = new Error("parse_failed");
    (error as Error & { code: ParseError }).code = "parse_failed";
    throw error;
  }

  const warnings = getParseWarningsForUrl(source.url);
  const mindmap = createSampleMindmap();
  const duration = "24:15";

  return {
    source,
    title: "示例视频标题",
    duration,
    mindmap,
    markdown: buildMarkdownFromMindmap(mindmap, { source, duration }),
    warnings,
  };
};
