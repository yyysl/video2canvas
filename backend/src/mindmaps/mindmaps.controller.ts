import { BadRequestException, Body, Controller, Param, Post, Put } from "@nestjs/common";
import type { MindMapNode } from "../types/models";
import { ParseService } from "../parse/parse.service";

@Controller("mindmaps")
export class MindmapsController {
  constructor(private readonly parseService: ParseService) {}

  @Put(":videoId")
  updateMindmap(@Param("videoId") videoId: string, @Body() body: { mindmap?: MindMapNode }) {
    if (!body?.mindmap) {
      throw new BadRequestException("mindmap_required");
    }
    const record = this.parseService.updateMindmap(videoId, body.mindmap);
    return { mindmap: record.data, markdown: record.markdown };
  }

  @Post(":videoId/export")
  exportMindmap(@Param("videoId") videoId: string, @Body() body: { type?: "png" | "svg" | "md" }) {
    const type = body?.type ?? "png";
    return this.parseService.exportMindmap(videoId, type);
  }
}
