import { Injectable } from "@nestjs/common";
import type { MindmapRecord, ParseJobRecord, VideoRecord } from "../types/models";

@Injectable()
export class InMemoryStore {
  readonly videos = new Map<string, VideoRecord>();
  readonly jobs = new Map<string, ParseJobRecord>();
  readonly mindmaps = new Map<string, MindmapRecord>();
}
