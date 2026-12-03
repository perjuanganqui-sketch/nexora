import { Module } from "@nestjs/common";
import { ApiKeysModule } from "../api-keys/api-keys.module";
import { ProvidersModule } from "../providers/providers.module";
import { CompletionsController } from "./completions.controller";
import { CompletionsService } from "./completions.service";

@Module({
  imports: [ApiKeysModule, ProvidersModule],
  controllers: [CompletionsController],
  providers: [CompletionsService]
})
export class CompletionsModule {}
