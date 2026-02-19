import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "crypto";
import { store } from "../storage/store";
import type {
  MindMapNode,
  MindmapRecord,
  ParseJobRecord,
  ParseWarning,
  VideoRecord,
} from "../types/models";
import { buildMarkdownFromMindmap } from "../utils/mindmap";
import { transcribeAudio, generateMindmapJson } from "../llm/openai";
import {
  cleanupFiles,
  downloadAudio,
  ensureAudioSegments,
  fetchTranscriptText,
  fetchSupadataTranscriptText,
  fetchYoutubeTranscriptText,
  fetchBilibiliTranscriptText,
} from "../utils/transcript";
import { detectVideoSource } from "../utils/video";

@Injectable()
export class ParseService {
  createParseJob(url: string) {
    const source = detectVideoSource(url);
    if (!source) {
      throw new BadRequestException("Unsupported video URL");
    }

    const now = new Date();
    const jobId = randomUUID();
    const videoId = randomUUID();
    const warnings: ParseWarning[] = [];

    const video: VideoRecord = {
      id: videoId,
      source,
      title: "解析中...",
      duration: "00:00",
      coverUrl: null,
      warnings,
      createdAt: now,
    };

    const job: ParseJobRecord = {
      id: jobId,
      videoId,
      status: "queued",
      step: 1,
      warnings,
      errorMessage: null,
      createdAt: now,
      updatedAt: now,
    };

    store.videos.set(videoId, video);
    store.jobs.set(jobId, job);

    this.simulateParsing(jobId, videoId, url, warnings);

    return { jobId, videoId, warnings };
  }

  getJob(jobId: string) {
    const job = store.jobs.get(jobId);
    if (!job) {
      throw new NotFoundException("Job not found");
    }
    return job;
  }

  getVideo(videoId: string) {
    const video = store.videos.get(videoId);
    if (!video) {
      throw new NotFoundException("Video not found");
    }
    return video;
  }

  getMindmap(videoId: string) {
    const mindmap = store.mindmaps.get(videoId);
    if (!mindmap) {
      throw new NotFoundException("Mindmap not found");
    }
    return mindmap;
  }

  updateMindmap(videoId: string, data: MindMapNode) {
    const video = this.getVideo(videoId);
    const existing = store.mindmaps.get(videoId);
    const now = new Date();

    const markdown = buildMarkdownFromMindmap(data, {
      source: video.source,
      duration: video.duration,
    });

    const record: MindmapRecord = {
      id: existing?.id ?? randomUUID(),
      videoId,
      version: existing ? existing.version + 1 : 1,
      data,
      markdown,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    store.mindmaps.set(videoId, record);
    return record;
  }

  exportMindmap(videoId: string, type: "png" | "svg" | "md") {
    this.getMindmap(videoId);
    return {
      url: `https://assets.video2canvas.local/exports/${videoId}.${type}`,
    };
  }

  private simulateParsing(jobId: string, videoId: string, url: string, warnings: ParseWarning[]) {
    const fail = url.toLowerCase().includes("fail");

    const updateJob = (partial: Partial<ParseJobRecord>) => {
      const current = store.jobs.get(jobId);
      if (!current) return;
      store.jobs.set(jobId, {
        ...current,
        ...partial,
        updatedAt: new Date(),
      });
    };

    updateJob({ status: "parsing", step: 1 });

    const run = async () => {
      if (fail) {
        updateJob({ status: "failed", errorMessage: "parse_failed" });
        return;
      }

      let audioPath = "";
      let segments: string[] = [];
      try {
        const source = store.videos.get(videoId)?.source;
        let transcript = null;
        if (source?.platform === "youtube") {
          transcript = await fetchSupadataTranscriptText(source.id);
          if (!transcript) {
            transcript = await fetchYoutubeTranscriptText(source.id);
          }
        } else if (source?.platform === "bilibili") {
          transcript = await fetchBilibiliTranscriptText(source.id);
          if (!transcript) {
            transcript = await fetchTranscriptText(url);
          }
        } else {
          transcript = await fetchTranscriptText(url);
        }
        if (!transcript) {
          console.log(`[ParseJob] No transcript found for ${source?.platform}, falling back to Whisper transcription...`);
          warnings.push("no_subtitles");
          audioPath = await downloadAudio(url);
          segments = await ensureAudioSegments(audioPath);
          console.log(`[ParseJob] Transcribing ${segments.length} audio segments...`);
          const transcripts = await Promise.all(segments.map((segment) => transcribeAudio(segment)));
          // Whisper returns VTT format now, parse it to [MM:SS] text
          transcript = transcripts.map(v => vttToPlainText(v)).join("\n");
        }
        updateJob({ step: 2 });

        updateJob({ step: 3 });
        const rawJson = await generateMindmapJson({ transcript });
        console.log("=== RAW LLM JSON START ===");
        console.log(rawJson);
        console.log("=== RAW LLM JSON END ===");
        const mindmap = this.parseMindmapJson(rawJson);
        const duration = "00:00";
        const markdown = buildMarkdownFromMindmap(mindmap, {
          source: store.videos.get(videoId)!.source,
          duration,
        });

        const mindmapRecord: MindmapRecord = {
          id: randomUUID(),
          videoId,
          version: 1,
          data: mindmap,
          markdown,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const video = store.videos.get(videoId);
        if (video) {
          store.videos.set(videoId, {
            ...video,
            title: "解析完成",
            duration,
            warnings,
          });
        }

        store.mindmaps.set(videoId, mindmapRecord);
        updateJob({ status: "completed", step: 4, warnings });
      } catch (error) {
        const msg = (error as Error).message;
        const stack = (error as Error).stack;
        console.error(`[ParseJob] Job ${jobId} failed:`, msg, stack);
        updateJob({ status: "failed", errorMessage: msg });
      } finally {
        const cleanupTargets = [audioPath, ...segments].filter(Boolean);
        await cleanupFiles(cleanupTargets);
      }
    };

    void run();
  }

  private parseMindmapJson(raw: string): MindMapNode {
    const trimmed = raw.trim().replace(/^```json/, "").replace(/```$/, "").trim();
    let parsed: any;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error("invalid_mindmap_json");
    }

    const ensureNode = (node: any, depth: number): MindMapNode => {
      // 容错处理：兼容 label, text, title 字段
      const label = (node.label || node.text || node.title || `节点 ${depth}`).trim();
      const id = node.id?.trim() ? node.id : randomUUID();
      // 容错处理：兼容 ts, timestamp, time 字段
      let ts = (node.ts || node.timestamp || node.time || "").trim();
      if (!ts || ts === "00:00") {
        // 如果没有时间戳，尝试从文本中提取 [MM:SS]
        const match = label.match(/\[(\d{1,2}:\d{2})\]/);
        if (match) ts = match[1];
      }
      if (!ts) ts = "00:00";
      
      const children = Array.isArray(node.children) 
        ? node.children.map((child: any) => ensureNode(child, depth + 1))
        : undefined;

      return {
        id,
        label,
        ts,
        highlightType: node.highlightType,
        children,
      };
    };

    return ensureNode(parsed, 0);
  }
}
