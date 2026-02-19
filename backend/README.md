## Video2Canvas Backend

### Requirements
- Node.js 18+
- `yt-dlp` (for YouTube/Bilibili audio download)
- `ffmpeg` (for audio splitting)

### Environment
- `OPENAI_API_KEY` (LLM + Whisper transcription)
- `OPENAI_CHAT_API_KEY` (optional, overrides chat key)
- `OPENAI_AUDIO_API_KEY` (optional, overrides transcription key)
- `OPENAI_BASE_URL` (optional, for OpenAI-compatible chat endpoint)
- `OPENAI_MODEL` (optional, default `gpt-4o-mini`)
- `OPENAI_AUDIO_BASE_URL` (optional, for transcription endpoint)
- `YTDLP_SUB_LANGS` (optional, subtitle language priority list)
- `YTDLP_COOKIES_PATH` (optional, path to YouTube cookies.txt)
- `TRANSCRIPT_LANGS` (optional, preferred transcript languages)

Copy `config/env.example` to `config/env.local` and fill in keys.
Do not commit `config/env.local`.
- Optional:
  - `YTDLP_PATH` (path to yt-dlp binary)
  - `FFMPEG_PATH` (path to ffmpeg binary)

### Run
```bash
npm install
npm run start:dev
```

The API runs at `http://localhost:3001/api`.
