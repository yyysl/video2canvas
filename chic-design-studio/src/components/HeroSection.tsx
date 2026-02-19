import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/use-toast";
import { ArrowRight, Play, Sparkles, X } from "lucide-react";
import heroImage from "@/assets/hero-illustration.png";
import ParsingProgress from "./ParsingProgress";
import MindMapPreview from "./MindMapPreview";
import MarkdownSummary from "./MarkdownSummary";
import MindMapCanvas from "./MindMapCanvas";
import VideoPlayer from "./VideoPlayer";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  buildMarkdownFromMindmap,
  detectVideoSource,
  createParseJob,
  fetchJobStatus,
  fetchVideoResult,
  updateMindmap,
  type MindMapNode,
  type ParseResult,
  type ParseWarning,
  type VideoSource,
} from "@/lib/video";
import { defaultMindMapTheme, mindmapThemes, type MindMapThemeKey } from "@/lib/mindmapThemes";

type ViewState = "idle" | "parsing" | "complete" | "error";
const HeroSection = () => {
  const [url, setUrl] = useState("");
  const [viewState, setViewState] = useState<ViewState>("idle");
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [source, setSource] = useState<VideoSource | null>(null);
  const [parseWarnings, setParseWarnings] = useState<ParseWarning[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isParsingUIComplete, setIsParsingUIComplete] = useState(false);
  const [isCanvasOpen, setIsCanvasOpen] = useState(false);
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false);
  const [manualTranscript, setManualTranscript] = useState("");
  const [isMuted, setIsMuted] = useState(true);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [mindmapTheme, setMindmapTheme] = useState<MindMapThemeKey>(defaultMindMapTheme);
  const parseRequestId = useRef(0);

  const warningMessages: Record<ParseWarning, string> = {
    no_subtitles: "该视频无字幕，正在进行语音转文字，预计耗时较长。",
    too_long: "视频过长，建议分段解析或仅提取前 60 分钟。",
  };

  const handleParse = useCallback(async () => {
    if (!url.trim()) {
      toast({ title: "请输入视频链接", description: "支持 YouTube 与 Bilibili（BV 号）链接。" });
      return;
    }

    const detected = detectVideoSource(url);
    if (!detected) {
      toast({ title: "链接不支持", description: "请粘贴 YouTube 或 Bilibili 的有效链接。" });
      return;
    }

    parseRequestId.current += 1;
    const currentId = parseRequestId.current;
    setSource(detected);
    setViewState("parsing");
    setParseResult(null);
    setParseError(null);
    setParseWarnings([]);
    setIsParsingUIComplete(false);
    setVideoId(null);

    const pollJob = async (jobId: string, requestId: number) => {
      const startedAt = Date.now();
      const timeoutMs = 10 * 60 * 1000;
      while (Date.now() - startedAt < timeoutMs) {
        const job = await fetchJobStatus(jobId);
        if (requestId !== parseRequestId.current) return null;
        if (job.status === "completed") return job;
        if (job.status === "failed") {
          throw new Error(job.errorMessage ?? "解析任务失败");
        }
        await new Promise((resolve) => setTimeout(resolve, 1200));
      }
      throw new Error("parse_timeout");
    };

    try {
      const { jobId, videoId: createdVideoId, warnings } = await createParseJob(url);
      if (currentId !== parseRequestId.current) return;
      setVideoId(createdVideoId);
      if (warnings?.length) setParseWarnings(warnings);

      await pollJob(jobId, currentId);
      if (currentId !== parseRequestId.current) return;
      const result = await fetchVideoResult(createdVideoId);
      if (currentId !== parseRequestId.current) return;
      setParseResult({ ...result, videoId: createdVideoId });
      setSource(result.source);
      if (result.warnings.length > 0) {
        result.warnings.forEach((warning) =>
          toast({ title: "解析提示", description: warningMessages[warning] }),
        );
      }
    } catch (error: any) {
      if (currentId !== parseRequestId.current) return;
      console.error("Parse Error Details:", error);
      const message = error instanceof Error ? error.message : String(error);
      setParseError(message);
      setViewState("error");
      toast({ title: "解析失败", description: message });
    }
  }, [url, warningMessages]);

  const handleParsingComplete = useCallback(() => {
    setIsParsingUIComplete(true);
  }, []);

  useEffect(() => {
    if (viewState === "parsing" && isParsingUIComplete && parseResult) {
      setViewState("complete");
    }
  }, [viewState, isParsingUIComplete, parseResult]);

  const handleReset = () => {
    parseRequestId.current += 1;
    setViewState("idle");
    setUrl("");
    setParseResult(null);
    setSource(null);
    setParseWarnings([]);
    setParseError(null);
    setIsParsingUIComplete(false);
    setManualTranscript("");
    setVideoId(null);
  };

  const handleSaveMindMap = async (updatedRoot: MindMapNode) => {
    if (!parseResult) return;
    try {
      if (videoId) {
        const response = await updateMindmap(videoId, updatedRoot);
        setParseResult({ ...parseResult, mindmap: response.mindmap, markdown: response.markdown });
      } else {
        const markdown = buildMarkdownFromMindmap(updatedRoot, {
          source: parseResult.source,
          duration: parseResult.duration,
        });
        setParseResult({ ...parseResult, mindmap: updatedRoot, markdown });
      }
      toast({ title: "已保存", description: "脑图与 Markdown 总结已更新。" });
    } catch {
      toast({ title: "保存失败", description: "请稍后重试。" });
    }
  };

  const handleManualSubmit = () => {
    if (!manualTranscript.trim() || !source) {
      toast({ title: "请输入字幕文本", description: "粘贴字幕后再提交解析。" });
      return;
    }

    const lines = manualTranscript
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 8);

    const root: MindMapNode = {
      id: "manual-root",
      label: "手动字幕解析",
      ts: "00:00",
      children: lines.map((line, index) => ({
        id: `manual-${index}`,
        label: line.length > 40 ? `${line.slice(0, 40)}...` : line,
        ts: `00:${String(index * 5).padStart(2, "0")}`,
      })),
    };

    const markdown = buildMarkdownFromMindmap(root, { source, duration: "00:00" });
    setParseResult({
      source,
      title: "手动字幕解析",
      duration: "00:00",
      mindmap: root,
      markdown,
      warnings: [],
    });
    setViewState("complete");
    setIsTranscriptOpen(false);
    toast({ title: "字幕已提交", description: "已生成临时脑图与 Markdown。" });
  };

  // Parsing/Complete state UI
  if (viewState === "parsing" || viewState === "complete" || viewState === "error") {
    return (
      <section className="relative min-h-screen pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-6">
          {/* Header with URL and reset */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3 flex-1 max-w-2xl">
              <div className="flex items-center gap-2 px-4 py-2 bg-secondary rounded-xl text-sm text-muted-foreground truncate">
                <Play className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{url}</span>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={handleReset}>
              <X className="w-4 h-4 mr-2" />
              重新开始
            </Button>
          </div>

          {/* Main content */}
          <div className="space-y-6">
            <div className="max-w-4xl mx-auto">
              <VideoPlayer
                source={source}
                isMuted={isMuted}
                onToggleMute={() => setIsMuted(!isMuted)}
                onToggleFull={() => setIsCanvasOpen(true)}
              />
            </div>

            <div className="max-w-4xl mx-auto">
              {viewState === "parsing" || viewState === "error" ? (
                <div className="space-y-4">
                  {parseWarnings.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900">
                      {parseWarnings.map((warning) => (
                        <div key={warning}>{warningMessages[warning]}</div>
                      ))}
                    </div>
                  )}
                  <div className="bg-card rounded-2xl border border-border/50 p-8">
                    {viewState === "error" ? (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 text-destructive">
                          <X className="w-5 h-5" />
                          <h3 className="text-lg font-semibold">解析失败</h3>
                        </div>
                        <div className="rounded-lg bg-destructive/10 p-4 border border-destructive/20">
                          <p className="text-sm font-mono text-destructive break-all whitespace-pre-wrap">
                            {parseError || "未知错误"}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" onClick={handleParse}>
                            重新尝试
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => setIsTranscriptOpen(true)}>
                            手动复制字幕文本
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h3 className="text-lg font-semibold mb-6">AI 正在解析视频内容...</h3>
                        <ParsingProgress onComplete={handleParsingComplete} />
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <h3 className="text-lg font-semibold">思维导图预览</h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <ToggleGroup
                          type="single"
                          value={mindmapTheme}
                          onValueChange={(value) => {
                            if (value) setMindmapTheme(value as MindMapThemeKey);
                          }}
                          variant="outline"
                          size="sm"
                        >
                          {Object.entries(mindmapThemes).map(([key, theme]) => (
                            <ToggleGroupItem key={key} value={key} aria-label={theme.label}>
                              {theme.label}
                            </ToggleGroupItem>
                          ))}
                        </ToggleGroup>
                        <Button variant="outline" size="sm" onClick={() => setIsCanvasOpen(true)}>
                          进入全局画布
                        </Button>
                        <Button size="sm">导出</Button>
                      </div>
                    </div>
                    {parseResult && <MindMapPreview root={parseResult.mindmap} theme={mindmapTheme} />}
                  </div>

                  {parseResult && <MarkdownSummary markdown={parseResult.markdown} />}
                </div>
              )}
            </div>
          </div>
        </div>

        <Dialog open={isCanvasOpen} onOpenChange={setIsCanvasOpen}>
          <DialogContent className="max-w-6xl">
            {parseResult && (
              <div className="relative">
                <MindMapCanvas root={parseResult.mindmap} onSave={handleSaveMindMap} theme={mindmapTheme} />
                {source && (
                  <div className="absolute right-6 top-6 w-64">
                    <VideoPlayer
                      source={source}
                      isMuted={isMuted}
                      onToggleMute={() => setIsMuted(!isMuted)}
                      isFloating
                    />
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={isTranscriptOpen} onOpenChange={setIsTranscriptOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>手动提交字幕文本</DialogTitle>
            </DialogHeader>
            <Textarea
              rows={8}
              placeholder="粘贴字幕文本（每行一个要点）"
              value={manualTranscript}
              onChange={(event) => setManualTranscript(event.target.value)}
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsTranscriptOpen(false)}>
                取消
              </Button>
              <Button onClick={handleManualSubmit}>提交解析</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </section>
    );
  }

  // Idle state UI (original hero)
  return (
    <section className="relative min-h-screen pt-32 pb-20 overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-secondary/30" />
      
      {/* Subtle grid pattern */}
      <div 
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `linear-gradient(hsl(var(--foreground)) 1px, transparent 1px),
            linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)`,
          backgroundSize: '60px 60px'
        }}
      />

      <div className="relative max-w-7xl mx-auto px-6">
        {/* Badge */}
        <div className="flex justify-center mb-8 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/80 text-sm font-medium">
            <Sparkles className="w-4 h-4 text-accent" />
            <span className="text-muted-foreground">AI驱动的视频理解工具</span>
          </div>
        </div>

        {/* Main headline */}
        <div className="text-center max-w-4xl mx-auto mb-8">
          <h1 
            className="text-5xl md:text-7xl font-bold tracking-tight mb-6 opacity-0 animate-fade-in"
            style={{ animationDelay: '0.2s' }}
          >
            视频内容
            <br />
            <span className="gradient-text">一眼望穿</span>
          </h1>
          <p 
            className="text-xl md:text-2xl text-muted-foreground leading-relaxed max-w-2xl mx-auto opacity-0 animate-fade-in"
            style={{ animationDelay: '0.3s' }}
          >
            将 YouTube 和 Bilibili 视频一键转化为可视化思维导图，
            让长视频学习效率提升 10 倍
          </p>
        </div>

        {/* URL Input */}
        <div 
          className="max-w-2xl mx-auto mb-12 opacity-0 animate-fade-in"
          style={{ animationDelay: '0.4s' }}
        >
          <div className="relative flex items-center gap-2 p-2 bg-card rounded-2xl shadow-card border border-border/50">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-secondary">
              <Play className="w-4 h-4 text-muted-foreground" />
            </div>
            <Input
              type="url"
              placeholder="粘贴 YouTube 或 Bilibili 视频链接..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleParse()}
              className="flex-1 border-0 bg-transparent text-base placeholder:text-muted-foreground focus-visible:ring-0"
            />
            <Button size="lg" className="rounded-xl gap-2 px-6" onClick={handleParse}>
              开始解析
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-center text-sm text-muted-foreground mt-4">
            免费开始 · 无需信用卡 · 每月 3 次免费解析
          </p>
        </div>

        {/* Hero Image */}
        <div 
          className="relative max-w-5xl mx-auto opacity-0 animate-fade-in-up"
          style={{ animationDelay: '0.6s' }}
        >
          <div className="relative rounded-2xl overflow-hidden shadow-hero border border-border/50">
            <img
              src={heroImage}
              alt="Video2Canvas 将视频转换为思维导图的演示"
              className="w-full h-auto"
            />
            {/* Overlay gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-background/20 to-transparent pointer-events-none" />
          </div>
          
          {/* Floating elements */}
          <div className="absolute -top-6 -right-6 w-24 h-24 bg-accent/10 rounded-full blur-2xl animate-pulse-glow" />
          <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-accent/5 rounded-full blur-3xl animate-pulse-glow" style={{ animationDelay: '1s' }} />
        </div>

        {/* Trust badges */}
        <div 
          className="flex flex-wrap items-center justify-center gap-8 mt-16 opacity-0 animate-fade-in"
          style={{ animationDelay: '0.8s' }}
        >
          <p className="text-sm text-muted-foreground">已服务超过</p>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold">10,000+</span>
            <span className="text-sm text-muted-foreground">用户</span>
          </div>
          <div className="w-px h-6 bg-border" />
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold">50,000+</span>
            <span className="text-sm text-muted-foreground">视频解析</span>
          </div>
          <div className="w-px h-6 bg-border hidden sm:block" />
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold">4.9</span>
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <svg key={i} className="w-4 h-4 fill-current text-amber-400" viewBox="0 0 20 20">
                  <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                </svg>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
