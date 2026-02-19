import { Controller, Get, Param } from "@nestjs/common";
import { ParseService } from "../parse/parse.service";

@Controller("jobs")
export class JobsController {
  constructor(private readonly parseService: ParseService) {}

  @Get(":jobId")
  getJob(@Param("jobId") jobId: string) {
    const job = this.parseService.getJob(jobId);
    return {
      status: job.status,
      step: job.step,
      message: job.errorMessage ?? undefined,
    };
  }
}
