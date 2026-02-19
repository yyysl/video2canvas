import { Volume2, VolumeX, Maximize2 } from "lucide-react";
import type { VideoSource } from "@/lib/video";

interface VideoPlayerProps {
  source: VideoSource | null;
  isMuted: boolean;
  onToggleMute: () => void;
  onToggleFull?: () => void;
  isFloating?: boolean;
}

const VideoPlayer = ({ source, isMuted, onToggleMute, onToggleFull, isFloating }: VideoPlayerProps) => {
  return (
    <div
      className={`relative aspect-video bg-primary rounded-2xl overflow-hidden shadow-elevated ${
        isFloating ? "border border-border/40" : ""
      }`}
    >
      {source ? (
        <iframe
          src={source.embedUrl}
          className="absolute inset-0 w-full h-full"
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-primary-foreground/60">视频加载中...</p>
        </div>
      )}

      <div className="absolute bottom-4 right-4 flex items-center gap-2">
        <button
          onClick={onToggleMute}
          className="w-8 h-8 rounded-lg bg-primary/80 backdrop-blur flex items-center justify-center text-primary-foreground hover:bg-primary transition-colors"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        {onToggleFull && (
          <button
            onClick={onToggleFull}
            className="w-8 h-8 rounded-lg bg-primary/80 backdrop-blur flex items-center justify-center text-primary-foreground hover:bg-primary transition-colors"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default VideoPlayer;
