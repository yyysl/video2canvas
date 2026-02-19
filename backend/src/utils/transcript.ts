import { promises as fs } from "fs";
import path from "path";
import os from "os";
import { randomUUID } from "crypto";
import { runCommand } from "./command";

const DEFAULT_SEGMENT_SECONDS = 600;
const MAX_FILE_BYTES = 20 * 1024 * 1024;

const getYtDlpPath = () => process.env.YTDLP_PATH ?? "yt-dlp";
const getFfmpegPath = () => process.env.FFMPEG_PATH ?? "ffmpeg";
const getSubtitleLangs = () =>
  process.env.YTDLP_SUB_LANGS ?? "zh,zh-Hans,zh-Hant,zh-CN,zh-TW,en";
const getCookiesPath = () => process.env.YTDLP_COOKIES_PATH;
const getSupadataApiKey = () => process.env.SUPADATA_API_KEY;
const getSupadataLang = () => process.env.SUPADATA_LANG;
const getCookieArgs = () => {
  const cookiesPath = getCookiesPath();
  if (cookiesPath) {
    return ["--cookies", cookiesPath];
  }
  return [];
};

const ensureDir = async (dir: string) => {
  await fs.mkdir(dir, { recursive: true });
};

export const downloadAudio = async (url: string) => {
  const tempDir = path.join(os.tmpdir(), "video2canvas");
  await ensureDir(tempDir);
  const outputBase = path.join(tempDir, `audio-${randomUUID()}.%(ext)s`);
  const ytdlp = getYtDlpPath();
  const args = ["-x", "--audio-format", "mp3", "-o", outputBase, ...getCookieArgs(), url];
  await runCommand(ytdlp, args);

  const files = await fs.readdir(tempDir);
  const latest = files
    .filter((file) => file.startsWith("audio-") && file.endsWith(".mp3"))
    .sort()
    .pop();

  if (!latest) {
    throw new Error("audio_download_failed");
  }

  return path.join(tempDir, latest);
};

const splitAudio = async (inputPath: string) => {
  const tempDir = path.dirname(inputPath);
  const outputPattern = path.join(tempDir, `segment-${randomUUID()}-%03d.mp3`);
  const ffmpeg = getFfmpegPath();

  await runCommand(ffmpeg, [
    "-i",
    inputPath,
    "-f",
    "segment",
    "-segment_time",
    String(DEFAULT_SEGMENT_SECONDS),
    "-c",
    "copy",
    outputPattern,
  ]);

  const files = await fs.readdir(tempDir);
  return files
    .filter((file) => file.startsWith("segment-") && file.endsWith(".mp3"))
    .map((file) => path.join(tempDir, file))
    .sort();
};

export const ensureAudioSegments = async (inputPath: string) => {
  const stat = await fs.stat(inputPath);
  if (stat.size <= MAX_FILE_BYTES) {
    return [inputPath];
  }
  return splitAudio(inputPath);
};

export const cleanupFiles = async (paths: string[]) => {
  await Promise.all(
    paths.map(async (filePath) => {
      try {
        await fs.unlink(filePath);
      } catch {
        // ignore cleanup errors
      }
    }),
  );
};

const decodeHtmlEntities = (value: string) =>
  value
    .replace(/&amp;/g, "&")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

export const vttToPlainText = (content: string) => {
  const lines = content.split(/\r?\n/);
  const output: string[] = [];
  let currentTimestamp = "00:00";

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed === "WEBVTT") continue;

    if (trimmed.includes("-->")) {
      // Extract start timestamp: 00:00:00.000 --> 00:00:00.000
      const match = trimmed.match(/(\d{2}:\d{2}(?::\d{2})?)/);
      if (match) {
        currentTimestamp = match[1];
        // Remove leading 00: if it's HH:MM:SS
        if (currentTimestamp.startsWith("00:")) {
          currentTimestamp = currentTimestamp.slice(3);
        }
      }
      continue;
    }
    const clean = decodeHtmlEntities(trimmed.replace(/<[^>]*>/g, ""));
    if (clean && !clean.match(/^\d+$/)) {
      output.push(`[${currentTimestamp}] ${clean}`);
    }
  }
  return output.join("\n");
};

const getPreferredLanguages = () =>
  (process.env.TRANSCRIPT_LANGS ?? getSubtitleLangs())
    .split(",")
    .map((lang) => lang.trim())
    .filter(Boolean);

const pickPreferredVtt = (files: string[]) => {
  const preferences = getPreferredLanguages().map((lang) => `.${lang}`);
  for (const pref of preferences) {
    const hit = files.find((file) => file.includes(`${pref}.vtt`));
    if (hit) return hit;
  }
  return files[0];
};

const extractJsonFromHtml = (html: string, marker: string) => {
  const idx = html.indexOf(marker);
  if (idx === -1) return null;
  const start = html.indexOf("{", idx);
  if (start === -1) return null;
  let depth = 0;
  for (let i = start; i < html.length; i += 1) {
    const char = html[i];
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0) {
      const jsonText = html.slice(start, i + 1);
      try {
        return JSON.parse(jsonText) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
  }
  return null;
};

export const fetchSupadataTranscriptText = async (videoId: string) => {
  const apiKey = getSupadataApiKey();
  if (!apiKey) return null;

  const apiUrl = new URL("https://api.supadata.ai/v1/transcript");
  apiUrl.searchParams.set("url", `https://www.youtube.com/watch?v=${videoId}`);
  const lang = getSupadataLang();
  if (lang) {
    apiUrl.searchParams.set("lang", lang);
  }

  try {
    const response = await fetch(apiUrl.toString(), {
      method: "GET",
      headers: {
        "x-api-key": apiKey,
        "Content-Type": "application/json",
      },
    });

    const responseText = await response.text();
    let parsedBody: Record<string, unknown> | null = null;
    if (responseText) {
      try {
        parsedBody = JSON.parse(responseText);
      } catch {
        parsedBody = null;
      }
    }

    if (!response.ok || response.status === 206) {
      console.warn("[Supadata] Transcript fetch failed", {
        status: response.status,
      });
      return null;
    }

    const segments = Array.isArray(parsedBody?.content)
      ? parsedBody?.content
      : Array.isArray(parsedBody?.transcript)
        ? parsedBody?.transcript
        : Array.isArray(parsedBody)
          ? parsedBody
          : null;

    if (!segments?.length) return null;

    const lines = segments
      .map((item: any) => {
        if (typeof item === "string") return item.trim();
        if (typeof item?.text === "string") return item.text.trim();
        if (typeof item?.content === "string") return item.content.trim();
        return "";
      })
      .filter(Boolean);

    return lines.length ? lines.join("\n") : null;
  } catch (error) {
    console.warn("[Supadata] Transcript fetch error", error);
    return null;
  }
};

export const fetchBilibiliTranscriptText = async (bvid: string) => {
  console.log(`[Bilibili] Fetching metadata for: ${bvid}`);
  try {
    // 1. 获取视频 cid
    const viewUrl = `https://api.bilibili.com/x/web-interface/view?bvid=${bvid}`;
    const { stdout: viewJson } = await runCommand("curl", [
      "-L",
      "-H", "User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "-H", "Referer: https://www.bilibili.com",
      viewUrl
    ]);
    
    const viewData = JSON.parse(viewJson);
    const cid = viewData?.data?.cid;
    if (!cid) {
      console.warn("[Bilibili] CID not found");
      return null;
    }

    // 2. 获取字幕轨道列表
    const playerUrl = `https://api.bilibili.com/x/player/v2?cid=${cid}&bvid=${bvid}`;
    const { stdout: playerJson } = await runCommand("curl", [
      "-L",
      "-H", "User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "-H", "Referer: https://www.bilibili.com",
      playerUrl
    ]);
    
    const playerData = JSON.parse(playerJson);
    const subtitles = playerData?.data?.subtitle?.subtitles;
    if (!subtitles || subtitles.length === 0) {
      console.warn("[Bilibili] No CC subtitles found");
      return null;
    }

    // 3. 下载并解析 JSON 字幕
    const subUrl = subtitles[0].subtitle_url.startsWith("http") 
      ? subtitles[0].subtitle_url 
      : `https:${subtitles[0].subtitle_url}`;
      
    const { stdout: subBodyJson } = await runCommand("curl", ["-L", subUrl]);
    const subBody = JSON.parse(subBodyJson);
    
    const lines = subBody?.body?.map((item: any) => {
      const seconds = Math.floor(item.from || 0);
      const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
      const ss = String(seconds % 60).padStart(2, "0");
      return `[${mm}:${ss}] ${item.content.trim()}`;
    }) || [];
    return lines.join("\n") || null;
  } catch (error) {
    console.error("[Bilibili] Fetch error:", error);
    return null;
  }
};

export const fetchYoutubeTranscriptText = async (videoId: string) => {
  const url = `https://www.youtube.com/watch?v=${videoId}`;
  console.log(`[Transcript] Trying fast-fetch for video: ${videoId}`);
  
  try {
    // 1. 获取视频页 HTML
    const { stdout: html } = await runCommand("curl", [
      "-L",
      "--max-time", "15",
      "-H", "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "-H", "Accept-Language: en-US,en;q=0.9",
      url
    ]);

    if (!html) return null;

    // 2. 查找 ytInitialPlayerResponse
    const playerResponseMatch = html.match(/ytInitialPlayerResponse\s*=\s*({.+?});/);
    if (!playerResponseMatch) {
      console.warn("[Transcript] ytInitialPlayerResponse not found");
      return null;
    }

    const playerResponse = JSON.parse(playerResponseMatch[1]);
    const tracklist = playerResponse?.captions?.playerCaptionsTracklistRenderer || playerResponse?.captions?.playerCaptionsTracklistRenderer;
    const captionTracks = tracklist?.captionTracks;

    if (!captionTracks || !captionTracks.length) {
      console.warn("[Transcript] No caption tracks found in playerResponse");
      
      // 增加对嵌入式页面播放器信息的尝试
      const subInfoMatch = html.match(/\"captionTracks\"\:(\[.+?\])/);
      if (subInfoMatch) {
        try {
          const tracks = JSON.parse(subInfoMatch[1]);
          if (tracks.length > 0) {
            console.log("[Transcript] Found tracks in fallback regex");
            const preferredLangs = ["zh-Hans", "zh-CN", "zh-TW", "zh-Hant", "en"];
            const selected = tracks.find((t: any) => preferredLangs.some(l => t.languageCode?.startsWith(l))) || tracks[0];
            const subUrl = selected.baseUrl.includes('fmt=') ? selected.baseUrl : `${selected.baseUrl}&fmt=vtt`;
            const { stdout: vtt } = await runCommand("curl", ["-L", subUrl]);
            return vtt ? vttToPlainText(vtt) : null;
          }
        } catch {}
      }
      return null;
    }

    // 3. 选择最佳轨道
    const preferredLangs = ["zh-Hans", "zh-CN", "zh-TW", "zh-Hant", "en"];
    let selected = captionTracks.find((t: any) => preferredLangs.some(l => t.languageCode?.startsWith(l))) || captionTracks[0];

    console.log(`[Transcript] Selected track: ${selected.languageCode}`);

    // 4. 下载字幕内容
    const subUrl = selected.baseUrl.includes('fmt=') ? selected.baseUrl : `${selected.baseUrl}&fmt=vtt`;
    const { stdout: vtt } = await runCommand("curl", ["-L", subUrl]);
    
    return vtt ? vttToPlainText(vtt) : null;
  } catch (err) {
    console.error("[Transcript] Fast-fetch error:", err);
    return null;
  }
};

export const fetchTranscriptText = async (url: string) => {
  const tempDir = path.join(os.tmpdir(), "video2canvas");
  await ensureDir(tempDir);
  const outputBase = path.join(tempDir, `subs-${randomUUID()}`);
  const ytdlp = getYtDlpPath();
  const langs = getSubtitleLangs();

  const baseArgs = ["--skip-download", "--sub-format", "vtt", "-o", `${outputBase}.%(ext)s`];
  if (langs) baseArgs.push("--sub-langs", langs);
  baseArgs.push(...getCookieArgs());

  const tryDownload = async (useAuto: boolean) => {
    const args = [...baseArgs];
    if (useAuto) {
      args.push("--write-auto-sub");
    } else {
      args.push("--write-sub");
    }
    args.push(url);
    await runCommand(ytdlp, args);
  };

  try {
    await tryDownload(false);
  } catch {
    try {
      await tryDownload(true);
    } catch {
      return null;
    }
  }

  const files = await fs.readdir(tempDir);
  const vttFiles = files
    .filter((file) => file.startsWith(path.basename(outputBase)) && file.endsWith(".vtt"))
    .map((file) => path.join(tempDir, file));

  if (!vttFiles.length) {
    return null;
  }

  const chosen = pickPreferredVtt(vttFiles);
  const content = await fs.readFile(chosen, "utf-8");
  const text = vttToPlainText(content);
  await cleanupFiles(vttFiles);
  return text || null;
};
