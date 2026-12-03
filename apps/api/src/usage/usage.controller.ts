import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/auth.decorators";
import { AuthenticatedUser } from "../auth/auth.types";
import { SessionAuthGuard } from "../auth/session-auth.guard";
import { UsageService } from "./usage.service";

@ApiTags("Usage")
@Controller("usage")
@UseGuards(SessionAuthGuard)
export class UsageController {
  constructor(private readonly usage: UsageService) {}

  @Get("me")
  @ApiOperation({ summary: "Get the current user's real usage summary and recent activity" })
  getMyUsage(@CurrentUser() user: AuthenticatedUser) {
    return this.usage.getUserUsage(user.id);
  }
}
