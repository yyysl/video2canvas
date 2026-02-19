import { Module } from "@nestjs/common";
import { ParseService } from "./parse/parse.service";
import { ParseController } from "./parse/parse.controller";
import { JobsController } from "./jobs/jobs.controller";
import { VideosController } from "./videos/videos.controller";
import { MindmapsController } from "./mindmaps/mindmaps.controller";

@Module({
  controllers: [ParseController, JobsController, VideosController, MindmapsController],
  providers: [ParseService],
})
export class AppModule {}
