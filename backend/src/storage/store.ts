import type { MindmapRecord, ParseJobRecord, VideoRecord } from "../types/models";

export const store = {
  videos: new Map<string, VideoRecord>(),
  jobs: new Map<string, ParseJobRecord>(),
  mindmaps: new Map<string, MindmapRecord>(),
};
