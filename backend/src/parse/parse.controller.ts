import { BadRequestException, Body, Controller, Post } from "@nestjs/common";
import { ParseService } from "./parse.service";

@Controller("parse")
export class ParseController {
  constructor(private readonly parseService: ParseService) {}

  @Post()
  createParseJob(@Body() body: { url?: string }) {
    if (!body?.url) {
      throw new BadRequestException("url_required");
    }
    return this.parseService.createParseJob(body.url);
  }
}
