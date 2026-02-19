import type { ParseWarning, VideoSource } from "../types/models";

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
