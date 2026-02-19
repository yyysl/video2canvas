# Video2Canvas 技术方案 (v1.0)

> 目的：基于当前 PRD 与前端原型，给出可落地的 v1 后端方案与接口契约。
> 说明：超出 v1 的增强项已整理在 `Todolist.md`，避免影响基础版本交付。

## 0. v1 目标与边界
- **目标**：完成 URL 解析 → 字幕获取 → LLM 生成脑图与 Markdown → 前端展示与编辑保存。
- **支持平台**：YouTube / Bilibili（BV 号）。
- **错误处理**：解析失败可重试，提供手动字幕入口。
- **非目标**：进度实时推送、脑图/视频双向联动、海报分享模板（见 `Todolist.md`）。

## 1. 技术选型建议
- **API 服务**：NestJS (TypeScript) + REST + SSE(Web)  
- **任务队列**：BullMQ + Redis  
- **数据库**：PostgreSQL（结构化数据）  
- **对象存储**：S3/OSS（字幕、导出图片、分享海报）  
- **LLM**：OpenAI/Claude（结构化摘要 + 节点生成）  
- **STT**：Whisper / 阿里云 / 腾讯云（无字幕视频语音转文字）  
- **脑图编辑组件**：React Flow（SVG/HTML 交互，不是纯 Canvas）  
  - 说明：React Flow 可快速支持拖拽/缩放/节点编辑/高亮定位与 mini-map；导出为 PNG/SVG 方便，与前端已对齐。

## 2. 核心流程
1. 用户输入 URL -> `/api/parse` 创建解析任务  
2. 后端解析视频平台信息、抓取字幕  
3. 无字幕时触发 STT，预计耗时上报  
4. LLM 根据字幕生成 Mindmap JSON 与 Markdown  
5. 任务完成 -> 前端展示脑图预览、Markdown 与全局画布编辑  

## 3. 数据模型 (建议)

### 3.1 Video
```
id: uuid
platform: youtube | bilibili
video_id: string
title: string
duration: string
cover_url: string
created_at: datetime
```

### 3.2 Transcript
```
id: uuid
video_id: uuid
language: string
content: text
source: "subtitle" | "stt"
created_at: datetime
```

### 3.3 Mindmap
```
id: uuid
video_id: uuid
version: int
data: jsonb  // MindMapNode[]
markdown: text
created_at: datetime
```

### 3.4 ParseJob
```
id: uuid
video_id: uuid
status: queued | parsing | completed | failed
progress_step: 1..4
warnings: ["no_subtitles" | "too_long"]
error_message: string | null
created_at: datetime
updated_at: datetime
```

## 4. Mindmap 数据结构契约
```
type MindMapNode = {
  id: string;
  label: string;
  ts: string; // "MM:SS"
  highlightType?: "quote";
  children?: MindMapNode[];
}
```

## 5. API 设计

### 5.1 创建解析任务
`POST /api/parse`
```
req: { url: string }
res: { jobId: string, videoId: string, warnings: string[] }
```

### 5.2 查询任务状态
`GET /api/jobs/:jobId`
```
res: {
  status: "queued" | "parsing" | "completed" | "failed",
  step: number,
  message?: string
}
```

### 5.3 获取解析结果
`GET /api/videos/:videoId`
```
res: {
  source: { platform, id, url, embedUrl },
  title: string,
  duration: string,
  mindmap: MindMapNode,
  markdown: string,
  warnings: string[]
}
```

### 5.4 保存脑图编辑
`PUT /api/mindmaps/:videoId`
```
req: { mindmap: MindMapNode }
res: { mindmap: MindMapNode, markdown: string }
```

### 5.5 导出与分享
`POST /api/mindmaps/:videoId/export`
```
req: { type: "png" | "svg" | "md" }
res: { url: string }
```

## 6. 异常流程与前端提示
- `no_subtitles`：提示“该视频无字幕，正在语音转文字”
- `too_long`：提示“建议分段解析”
- `parse_failed`：提示“重试 + 手动字幕入口”

## 7. 任务进度与通知
- **短任务**：轮询 `GET /api/jobs/:jobId`  
- **长任务**：SSE 推送（step/状态/warnings）

## 8. 安全与限流
- API 限流（IP/用户）
- URL 校验 + 平台白名单
- 任务并发限制（每用户/每天次数）

## 9. 前端对接说明
当前前端已准备以下能力：
- 支持 YouTube / Bilibili URL 识别与播放器嵌入
- 解析异常提示、手动字幕入口
- 全局画布编辑（React Flow）
- Markdown 动态渲染 + 复制

后端接入后，只需将 `simulateParseVideo` 替换为真实 API 即可。
