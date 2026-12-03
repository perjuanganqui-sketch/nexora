import {
  Body,
  Controller,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { ApiKeyAuthGuard } from "../api-keys/api-key-auth.guard";
import { ChatCompletionDto } from "../providers/providers.dto";
import { CompletionsService } from "./completions.service";

@ApiTags("AI completions")
@Controller("v1")
@UseGuards(ApiKeyAuthGuard)
export class CompletionsController {
  constructor(private readonly completions: CompletionsService) {}

  @Post("chat/completions")
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Create a chat completion through LiteLLM using a Nexora API key"
  })
  async create(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() dto: ChatCompletionDto
  ) {
    const apiKey = request.apiKey;
    if (!apiKey) throw new UnauthorizedException("A valid Nexora API key is required");

    const result = await this.completions.complete(apiKey.userId, apiKey.id, dto);
    response.setHeader("X-Nexora-Usage-Recorded", String(result.usageRecorded));
    return result.response;
  }
}
