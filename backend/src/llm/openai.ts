import { promises as fs } from "fs";

interface OpenAIChatResponse {
  choices: Array<{ message: { content: string | null } }>;
}

interface OpenAITranscriptionResponse {
  text: string;
}

const getApiKey = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("missing_openai_api_key");
  }
  return apiKey;
};

const getChatApiKey = () => process.env.OPENAI_CHAT_API_KEY ?? getApiKey();
const getAudioApiKey = () => process.env.OPENAI_AUDIO_API_KEY ?? getApiKey();

const normalizeBaseUrl = (value: string) => {
  const trimmed = value.replace(/\/+$/, "");
  return trimmed.endsWith("/v1") ? trimmed : `${trimmed}/v1`;
};

const getChatBaseUrl = () =>
  normalizeBaseUrl(process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1");

const getAudioBaseUrl = () =>
  normalizeBaseUrl(process.env.OPENAI_AUDIO_BASE_URL ?? "https://api.openai.com/v1");

const getChatModel = () => process.env.OPENAI_MODEL ?? "gpt-4o-mini";

export const transcribeAudio = async (filePath: string) => {
  const apiKey = getAudioApiKey();
  const buffer = await fs.readFile(filePath);
  const form = new FormData();
  const blob = new Blob([buffer], { type: "audio/mpeg" });
  form.append("file", blob, "audio.mp3");
  form.append("model", "whisper-1");
  form.append("response_format", "vtt");

  const response = await fetch(`${getAudioBaseUrl()}/audio/transcriptions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: form,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`OpenAI 语音识别失败: ${text}`);
  }

  return await response.text();
};

export const generateMindmapJson = async (payload: { transcript: string }) => {
  const apiKey = getChatApiKey();
  const system = [
    "你是擅长深度学习和知识内化的专家。你的任务是将视频字幕转化为一份结构化、逻辑严密的深度学习笔记。",
    "",
    "### 核心原则：",
    "1. 逻辑重构：打破视频线性叙事，按知识的内在逻辑（如：底层原理、核心方法论、关键洞察、总结）重新组织结构。",
    "2. 时间戳对齐：**必须精准**。输入的每一行字幕都带有 [MM:SS] 或 [HH:MM:SS] 时间戳。请确保重构后的每一个节点、每一个要点都对应其在视频中真实的开始时间。严禁敷衍性地全部标注为 00:00。",
    "3. 简洁干练：节点文字要极简，作为知识索引，而非长句或摘要。",
    "4. 重点突出：识别并标记视频中的‘金句’、‘核心结论’或‘独特见解’。",
    "",
    "### 脑图 JSON 结构要求：",
    "{",
    '  "label": "视频核心主题",',
    '  "ts": "真实起始时间 (如 00:05)",',
    '  "children": [',
    "    {",
    '      "label": "逻辑模块 (如：底层逻辑)",',
    '      "ts": "该模块开始的真实时间 (如 02:30)",',
    '      "children": [',
    '        { "label": "具体要点", "ts": "对应的时间戳", "highlightType": "quote" }',
    "      ]",
    "    }",
    "  ]",
    "}",
    "",
    "### 约束：",
    "- **严禁**所有节点统一使用 00:00，必须根据字幕中的 [MM:SS] 寻找最匹配的时间。",
    "- 严禁使用“第一章”、“节点1”等无意义标题。",
    "- 层级控制在 3-4 层。",
    "- 语言：使用视频原始语言（中文为主）。",
    "- 只返回纯 JSON，不要 Markdown 代码块包裹。",
  ].join("\n");

  const user = [
    "以下是视频字幕文本：",
    "",
    payload.transcript,
  ].join("\n");

  console.log("[LLM] Sending transcript to DeepSeek (Length:", payload.transcript.length, ")");
  
  const response = await fetch(`${getChatBaseUrl()}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: getChatModel(),
      temperature: 0.3,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`llm_failed:${text}`);
  }

  const data = (await response.json()) as OpenAIChatResponse;
  const content = data.choices?.[0]?.message?.content ?? "";
  
  if (!content) throw new Error("llm_empty_response");
  
  console.log("[LLM] Received response from DeepSeek");
  return content;
};
