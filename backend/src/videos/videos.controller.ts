import { ConflictException, Controller, Get, Param } from "@nestjs/common";
import { ParseService } from "../parse/parse.service";

@Controller("videos")
export class VideosController {
  constructor(private readonly parseService: ParseService) {}

  @Get(":videoId")
  getVideo(@Param("videoId") videoId: string) {
    const video = this.parseService.getVideo(videoId);
    let mindmap;
    try {
      mindmap = this.parseService.getMindmap(videoId);
    } catch {
      throw new ConflictException("parse_not_completed");
    }

    return {
      source: {
        platform: video.source.platform,
        id: video.source.id,
        url: video.source.url,
        embedUrl: video.source.embedUrl,
      },
      title: video.title,
      duration: video.duration,
      mindmap: mindmap.data,
      markdown: mindmap.markdown,
      warnings: video.warnings,
    };
  }
}
