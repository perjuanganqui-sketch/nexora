import {
  BadGatewayException,
  GatewayTimeoutException,
  Injectable,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
  ServiceUnavailableException
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  hasProviderCredential,
  SUPPORTED_PROVIDERS,
  SupportedProviderSlug
} from "../providers/provider.constants";
import {
  LiteLlmClient,
  LiteLlmGatewayError,
  LiteLlmMessage
} from "../providers/litellm.client";
import { ChatCompletionDto } from "../providers/providers.dto";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readTokenCount(usage: unknown, key: "prompt_tokens" | "completion_tokens"): number | null {
  if (!isRecord(usage)) return null;
  const value = usage[key];
  return Number.isSafeInteger(value) && (value as number) >= 0 ? (value as number) : null;
}

@Injectable()
export class CompletionsService {
  private readonly logger = new Logger(CompletionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly litellm: LiteLlmClient
  ) {}

  async complete(userId: string, apiKeyId: string, dto: ChatCompletionDto) {
    const model = await this.prisma.model.findFirst({
      where: {
        modelId: dto.model,
        isActive: true,
        verifiedAt: { not: null },
        provider: { isActive: true },
        prices: {
          some: {
            providerInputPerMillion: { not: null },
            providerOutputPerMillion: { not: null }
          }
        }
      },
      include: {
        provider: true,
        prices: { orderBy: { effectiveAt: "desc" }, take: 1 }
      }
    });
    if (!model) throw new NotFoundException("Active model not found");

    const definition =
      SUPPORTED_PROVIDERS[model.provider.slug as SupportedProviderSlug];
    if (
      !definition ||
      !hasProviderCredential(model.provider.slug) ||
      model.provider.credentialRef !== definition.credentialRef ||
      !model.providerModelId ||
      model.prices.length === 0
    ) {
      await this.deactivateModel(model.id, model.provider.id);
      throw new ServiceUnavailableException("The selected model is not fully configured");
    }

    let response: Record<string, unknown>;
    const startedAt = Date.now();
    try {
      response = await this.litellm.complete(
        dto.model,
        dto.messages as LiteLlmMessage[],
        {
          ...(dto.max_tokens === undefined ? {} : { max_tokens: dto.max_tokens }),
          ...(dto.temperature === undefined ? {} : { temperature: dto.temperature })
        }
      );
    } catch (error) {
      if (!(error instanceof LiteLlmGatewayError)) throw error;
      if (error.credentialRejected) {
        await this.deactivateProvider(model.provider.id);
      }
      this.logger.warn(
        `Completion failed: provider=${model.provider.slug} model=${dto.model} status=${error.status ?? "network"} timeout=${error.timedOut}`
      );
      this.throwGatewayError(error);
    }

    if (!Array.isArray(response.choices) || response.choices.length === 0) {
      this.logger.warn(`Completion response had no choices: model=${dto.model}`);
      throw new BadGatewayException("AI provider returned an invalid completion response");
    }

    const inputTokens = readTokenCount(response.usage, "prompt_tokens");
    const outputTokens = readTokenCount(response.usage, "completion_tokens");
    let usageRecorded = false;
    const price = model.prices[0];
    if (
      inputTokens !== null &&
      outputTokens !== null &&
      price.providerInputPerMillion !== null &&
      price.providerOutputPerMillion !== null
    ) {
      const costIdr = price.providerInputPerMillion
        .mul(inputTokens)
        .add(price.providerOutputPerMillion.mul(outputTokens))
        .div(1_000_000);
      try {
        await this.prisma.usageLog.create({
          data: {
            userId,
            apiKeyId,
            modelId: model.id,
            inputTokens,
            outputTokens,
            costIdr: new Prisma.Decimal(costIdr.toFixed(8)),
            latencyMs: Date.now() - startedAt
          }
        });
        usageRecorded = true;
      } catch {
        this.logger.error(
          `Provider usage could not be recorded: provider=${model.provider.slug} model=${dto.model}`
        );
      }
    } else {
      this.logger.warn(`Provider response omitted billable usage: model=${dto.model}`);
    }

    return { response, usageRecorded };
  }

  private async deactivateModel(modelId: string, providerId: string) {
    await this.prisma.model.update({
      where: { id: modelId },
      data: { isActive: false, verifiedAt: null }
    });
    const activeModels = await this.prisma.model.count({
      where: { providerId, isActive: true, verifiedAt: { not: null } }
    });
    if (activeModels === 0) {
      await this.prisma.provider.update({
        where: { id: providerId },
        data: { isActive: false }
      });
    }
  }

  private async deactivateProvider(providerId: string) {
    await this.prisma.$transaction([
      this.prisma.model.updateMany({
        where: { providerId },
        data: { isActive: false, verifiedAt: null }
      }),
      this.prisma.provider.update({
        where: { id: providerId },
        data: { isActive: false, lastVerifiedAt: null }
      })
    ]);
  }

  private throwGatewayError(error: LiteLlmGatewayError): never {
    if (error.timedOut) {
      throw new GatewayTimeoutException("AI provider request timed out");
    }
    if (error.status === 429) {
      throw new HttpException("AI provider rate limit reached", HttpStatus.TOO_MANY_REQUESTS);
    }
    if (error.status === null || error.status >= 500) {
      throw new ServiceUnavailableException("AI gateway or provider is unavailable");
    }
    throw new BadGatewayException("AI provider rejected the completion request");
  }
}
