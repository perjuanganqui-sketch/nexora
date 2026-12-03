import { Module } from "@nestjs/common";
import { SessionAuthGuard } from "../auth/session-auth.guard";
import { UsageController } from "./usage.controller";
import { UsageService } from "./usage.service";

@Module({
  controllers: [UsageController],
  providers: [UsageService, SessionAuthGuard]
})
export class UsageModule {}
