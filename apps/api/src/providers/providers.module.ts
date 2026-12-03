import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { LiteLlmClient } from "./litellm.client";
import { ProvidersController } from "./providers.controller";
import { ProvidersService } from "./providers.service";

@Module({
  imports: [AuthModule],
  controllers: [ProvidersController],
  providers: [LiteLlmClient, ProvidersService],
  exports: [LiteLlmClient, ProvidersService]
})
export class ProvidersModule {}
