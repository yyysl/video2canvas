export type VideoPlatform = "youtube" | "bilibili";

export interface VideoSource {
  platform: VideoPlatform;
  id: string;
  url: string;
  embedUrl: string;
}

export type ParseWarning = "no_subtitles" | "too_long";
export type ParseStatus = "queued" | "parsing" | "completed" | "failed";

export interface MindMapNode {
  id: string;
  label: string;
  ts: string;
  highlightType?: "quote";
  children?: MindMapNode[];
}

export interface VideoRecord {
  id: string;
  source: VideoSource;
  title: string;
  duration: string;
  coverUrl: string | null;
  warnings: ParseWarning[];
  createdAt: Date;
}

export interface MindmapRecord {
  id: string;
  videoId: string;
  version: number;
  data: MindMapNode;
  markdown: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ParseJobRecord {
  id: string;
  videoId: string;
  status: ParseStatus;
  step: number;
  warnings: ParseWarning[];
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
}
