import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  GatewayTimeoutException,
  Injectable,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Prisma, PricingMode } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  CreateProviderModelDto,
  UpdateProviderModelDto
} from "./providers.dto";
import {
  hasProviderCredential,
  SUPPORTED_PROVIDERS,
  SupportedProviderSlug
} from "./provider.constants";
import { LiteLlmClient, LiteLlmGatewayError } from "./litellm.client";
import { priceRecordData } from "./pricing";

@Injectable()
export class ProvidersService {
  private readonly logger = new Logger(ProvidersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly litellm: LiteLlmClient
  ) {}

  async list() {
    const providers = await this.prisma.provider.findMany({
      where: { slug: { in: Object.keys(SUPPORTED_PROVIDERS) } },
      orderBy: { name: "asc" },
      include: {
        models: {
          orderBy: { name: "asc" },
          include: {
            prices: {
              orderBy: { effectiveAt: "desc" },
              take: 20,
              include: { createdBy: { select: { id: true, username: true } } }
            }
          }
        }
      }
    });

    const providersBySlug = new Map(providers.map((provider) => [provider.slug, provider]));
    return Object.entries(SUPPORTED_PROVIDERS).map(([slug, definition]) => {
      const provider = providersBySlug.get(slug);
      const credentialConfigured = Boolean(provider && hasProviderCredential(slug));
      const credentialReferenceMatches =
        provider?.credentialRef === definition.credentialRef;
      const configured = credentialConfigured && credentialReferenceMatches;
      const isActive = Boolean(provider?.isActive && configured);
      return {
        id: provider?.id ?? null,
        name: provider?.name ?? definition.name,
        slug,
        credentialRef: definition.credentialRef,
        credentialConfigured: configured,
        isActive,
        status: !provider || !configured
          ? "NOT_CONFIGURED"
          : isActive
            ? "CONNECTED"
            : provider.lastVerifiedAt
              ? "DISABLED"
              : "UNVERIFIED",
        websiteUrl: definition.websiteUrl,
        docsUrl: definition.docsUrl,
        logoUrl: definition.logoUrl,
        lastVerifiedAt: provider?.lastVerifiedAt ?? null,
        commercialTermsReviewedAt: provider?.commercialTermsReviewedAt ?? null,
        models: (provider?.models ?? []).map((model) => ({
          id: model.id,
          modelId: model.modelId,
          providerModelId: model.providerModelId,
          gatewayModelId: model.gatewayModelId,
          name: model.name,
          description: model.description,
          category: model.category,
          capabilities: model.capabilities,
          contextWindow: model.contextWindow,
          isAvailable:
            model.isActive &&
            configured &&
            model.verifiedAt !== null,
          verifiedAt: model.verifiedAt,
          price: model.prices[0] ?? null,
          pricingHistory: model.prices
        }))
      };
    });
  }

  async createModel(providerSlug: string, dto: CreateProviderModelDto, actorId: string) {
    const definition = SUPPORTED_PROVIDERS[providerSlug as SupportedProviderSlug];
    if (!dto.commercialTermsReviewed) {
      throw new BadRequestException("Review and confirm this provider's current commercial terms");
    }
    if (!definition) throw new NotFoundException("Provider not supported");
    const provider = await this.prisma.provider.upsert({
      where: { slug: providerSlug },
      update: {
        name: definition.name,
        credentialRef: definition.credentialRef
      },
      create: {
        name: definition.name,
        slug: providerSlug,
        credentialRef: definition.credentialRef
      }
    });
    if (!dto.providerModelId.startsWith(definition.modelPrefix)) {
      throw new BadRequestException(
        `Provider model ID must use the ${definition.modelPrefix} LiteLLM prefix`
      );
    }
    if (!dto.name.trim()) throw new BadRequestException("Model display name is required");

    const existing = await this.prisma.model.findUnique({ where: { modelId: dto.modelId } });
    if (existing) throw new ConflictException("Model ID is already configured");

    const inputCost = new Prisma.Decimal(dto.providerInputCostPerMillion);
    const outputCost = new Prisma.Decimal(dto.providerOutputCostPerMillion);
    const initialPrice = priceRecordData(inputCost, outputCost, {
      pricingMode: dto.pricingMode,
      markupPercent: dto.markupPercent,
      fixedMarkupInputPerMillion: dto.fixedMarkupInputPerMillion,
      fixedMarkupOutputPerMillion: dto.fixedMarkupOutputPerMillion,
      customInputPerMillion: dto.customInputPerMillion,
      customOutputPerMillion: dto.customOutputPerMillion,
      minimumMarginPercent: dto.minimumMarginPercent
    }, actorId);
    const model = await this.prisma.$transaction(async (transaction) => {
      const created = await transaction.model.create({
        data: {
          providerId: provider.id,
          name: dto.name.trim(),
          modelId: dto.modelId,
          providerModelId: dto.providerModelId,
          description: dto.description?.trim(),
          category: dto.category,
          capabilities: dto.capabilities ?? [],
          contextWindow: dto.contextWindow,
          isActive: false,
          prices: {
            create: initialPrice
          }
        },
        include: { prices: { orderBy: { effectiveAt: "desc" }, take: 1 } }
      });
      await transaction.provider.update({
        where: { id: provider.id },
        data: { commercialTermsReviewedAt: new Date() }
      });
      await transaction.auditLog.create({
        data: {
          actorId,
          action: "provider.model.created",
          entity: "model",
          entityId: created.id,
          metadata: {
            providerSlug,
            modelId: dto.modelId,
            priceRecordId: created.prices[0]?.id ?? null
          }
        }
      });
      return created;
    });

    return { ...model, isActive: false, verifiedAt: null };
  }

  async updateModel(
    providerSlug: string,
    modelId: string,
    dto: UpdateProviderModelDto,
    actorId: string
  ) {
    const provider = await this.getProvider(providerSlug);
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException("At least one model field or price must be provided");
    }
    if (dto.name !== undefined && !dto.name.trim()) {
      throw new BadRequestException("Model display name cannot be empty");
    }
    const model = await this.prisma.model.findFirst({
      where: { modelId, providerId: provider.id },
      include: { prices: { orderBy: { effectiveAt: "desc" }, take: 1 } }
    });
    if (!model) throw new NotFoundException("Model not found");

    const hasPriceChange =
      dto.providerInputCostPerMillion !== undefined ||
      dto.providerOutputCostPerMillion !== undefined ||
      dto.markupPercent !== undefined ||
      dto.pricingMode !== undefined ||
      dto.fixedMarkupInputPerMillion !== undefined ||
      dto.fixedMarkupOutputPerMillion !== undefined ||
      dto.customInputPerMillion !== undefined ||
      dto.customOutputPerMillion !== undefined ||
      dto.minimumMarginPercent !== undefined;
    const latestPrice = model.prices[0];
    if (hasPriceChange && !latestPrice) {
      throw new BadRequestException("A current provider cost is required before updating markup");
    }

    const updateData: Prisma.ModelUpdateInput = {
      name: dto.name?.trim(),
      description: dto.description,
      category: dto.category,
      capabilities: dto.capabilities,
      contextWindow: dto.contextWindow
    };

    const updated = await this.prisma.$transaction(async (transaction) => {
      const result = await transaction.model.update({
        where: { id: model.id },
        data: updateData
      });
      let priceRecordId: string | null = null;
      if (hasPriceChange && latestPrice) {
        const inputCostValue =
          dto.providerInputCostPerMillion ?? latestPrice.providerInputPerMillion?.toNumber();
        const outputCostValue =
          dto.providerOutputCostPerMillion ?? latestPrice.providerOutputPerMillion?.toNumber();
        if (inputCostValue === undefined || outputCostValue === undefined) {
          throw new BadRequestException("Both provider costs are required to update pricing");
        }
        const inputCost = new Prisma.Decimal(inputCostValue);
        const outputCost = new Prisma.Decimal(outputCostValue);
        const pricingMode = dto.pricingMode ?? latestPrice.pricingMode;
        const priceRecord = await transaction.modelPrice.create({
          data: {
            modelId: model.id,
            ...priceRecordData(inputCost, outputCost, {
              pricingMode,
              markupPercent: dto.markupPercent ?? latestPrice.markupPercent,
              fixedMarkupInputPerMillion:
                dto.fixedMarkupInputPerMillion ??
                (latestPrice.pricingMode === PricingMode.FIXED_MARKUP
                  ? latestPrice.fixedMarkupInputPerMillion
                  : null),
              fixedMarkupOutputPerMillion:
                dto.fixedMarkupOutputPerMillion ??
                (latestPrice.pricingMode === PricingMode.FIXED_MARKUP
                  ? latestPrice.fixedMarkupOutputPerMillion
                  : null),
              customInputPerMillion:
                dto.customInputPerMillion ??
                (latestPrice.pricingMode === PricingMode.CUSTOM
                  ? latestPrice.inputPerMillion
                  : undefined),
              customOutputPerMillion:
                dto.customOutputPerMillion ??
                (latestPrice.pricingMode === PricingMode.CUSTOM
                  ? latestPrice.outputPerMillion
                  : undefined),
              minimumMarginPercent:
                dto.minimumMarginPercent ?? latestPrice.minimumMarginPercent
            }, actorId)
          },
          select: { id: true }
        });
        priceRecordId = priceRecord.id;
      }
      await transaction.auditLog.create({
        data: {
          actorId,
          action: hasPriceChange ? "provider.model.pricing.updated" : "provider.model.updated",
          entity: "model",
          entityId: model.id,
          metadata: { providerSlug, modelId, priceRecordId }
        }
      });
      return result;
    });
    return updated;
  }

  async setAvailability(
    providerSlug: string,
    modelId: string,
    isAvailable: boolean,
    actorId: string
  ) {
    if (isAvailable) return this.verifyModel(providerSlug, modelId, actorId);

    const provider = await this.getProvider(providerSlug);
    const model = await this.prisma.model.findFirst({
      where: { modelId, providerId: provider.id },
      select: { id: true }
    });
    if (!model) throw new NotFoundException("Model not found");

    await this.prisma.$transaction(async (transaction) => {
      await transaction.model.update({
        where: { id: model.id },
        data: { isActive: false, verifiedAt: null }
      });
      await transaction.auditLog.create({
        data: {
          actorId,
          action: "provider.model.disabled",
          entity: "model",
          entityId: model.id,
          metadata: { providerSlug, modelId }
        }
      });
    });
    await this.refreshProviderStatus(provider.id);
    return { modelId, isAvailable: false };
  }

  async verifyModel(providerSlug: string, modelId: string, actorId: string) {
    const provider = await this.getProvider(providerSlug);
    const model = await this.prisma.model.findFirst({
      where: { modelId, providerId: provider.id },
      include: { prices: { orderBy: { effectiveAt: "desc" }, take: 1 } }
    });
    if (!model) throw new NotFoundException("Model not found");

    await this.prisma.$transaction(async (transaction) => {
      await transaction.model.update({
        where: { id: model.id },
        data: { isActive: false, verifiedAt: null }
      });
      await transaction.auditLog.create({
        data: {
          actorId,
          action: "provider.model.verification_started",
          entity: "model",
          entityId: model.id,
          metadata: { providerSlug, modelId }
        }
      });
    });
    await this.refreshProviderStatus(provider.id);

    const definition = SUPPORTED_PROVIDERS[providerSlug as SupportedProviderSlug];
    if (!hasProviderCredential(providerSlug)) {
      throw new ServiceUnavailableException(
        `Set ${definition.credentialRef} in the server environment before verifying this provider`
      );
    }
    if (!model.providerModelId || model.prices.length === 0) {
      throw new BadRequestException("Provider model and pricing must be configured first");
    }
    if (!provider.commercialTermsReviewedAt) {
      throw new BadRequestException("Review this provider's commercial terms before activation");
    }
    if (provider.credentialRef !== definition.credentialRef) {
      throw new ServiceUnavailableException("Provider credential reference is misconfigured");
    }

    try {
      const gatewayModelId = await this.litellm.ensureModel(
        model.modelId,
        model.providerModelId,
        definition.credentialRef
      );
      const response = await this.litellm.complete(
        model.modelId,
        [{ role: "user", content: "Reply with OK." }],
        { max_tokens: 5 }
      );
      if (!Array.isArray(response.choices) || response.choices.length === 0) {
        throw new LiteLlmGatewayError(502);
      }

      const verifiedAt = new Date();
      await this.prisma.$transaction([
        this.prisma.model.update({
          where: { id: model.id },
          data: { isActive: true, verifiedAt, gatewayModelId }
        }),
        this.prisma.provider.update({
          where: { id: provider.id },
          data: { isActive: true, lastVerifiedAt: verifiedAt }
        }),
        this.prisma.auditLog.create({
          data: {
            actorId,
            action: "provider.model.verified",
            entity: "model",
            entityId: model.id,
            metadata: { providerSlug, modelId, verifiedAt: verifiedAt.toISOString() }
          }
        })
      ]);
      this.logger.log(`Provider model verified: ${providerSlug}/${model.modelId}`);
      return { provider: providerSlug, modelId: model.modelId, isAvailable: true, verifiedAt };
    } catch (error) {
      if (!(error instanceof LiteLlmGatewayError)) throw error;
      if (error.credentialRejected) {
        await this.prisma.$transaction([
          this.prisma.model.updateMany({
            where: { providerId: provider.id },
            data: { isActive: false, verifiedAt: null }
          }),
          this.prisma.provider.update({
            where: { id: provider.id },
            data: { isActive: false, lastVerifiedAt: null }
          }),
          this.prisma.auditLog.create({
            data: {
              actorId,
              action: "provider.model.verification_failed",
              entity: "model",
              entityId: model.id,
              metadata: { providerSlug, modelId, status: error.status, timedOut: error.timedOut }
            }
          })
        ]);
      } else {
        await this.prisma.$transaction(async (transaction) => {
          await transaction.model.update({
            where: { id: model.id },
            data: { isActive: false, verifiedAt: null }
          });
          await transaction.auditLog.create({
            data: {
              actorId,
              action: "provider.model.verification_failed",
              entity: "model",
              entityId: model.id,
              metadata: { providerSlug, modelId, status: error.status, timedOut: error.timedOut }
            }
          });
        });
        await this.refreshProviderStatus(provider.id);
      }
      this.logger.warn(
        `Provider verification failed: ${providerSlug}/${model.modelId} status=${error.status ?? "network"} timeout=${error.timedOut}`
      );
      this.throwGatewayError(error);
    }
  }

  private async getProvider(slug: string) {
    if (!Object.prototype.hasOwnProperty.call(SUPPORTED_PROVIDERS, slug)) {
      throw new NotFoundException("Provider not supported");
    }
    const provider = await this.prisma.provider.findUnique({ where: { slug } });
    if (!provider) throw new NotFoundException("Provider is not seeded; run the database seed");
    return provider;
  }

  private async refreshProviderStatus(providerId: string) {
    const activeModels = await this.prisma.model.count({
      where: { providerId, isActive: true, verifiedAt: { not: null } }
    });
    await this.prisma.provider.update({
      where: { id: providerId },
      data: { isActive: activeModels > 0 }
    });
  }

  private throwGatewayError(error: LiteLlmGatewayError): never {
    if (error.timedOut) {
      throw new GatewayTimeoutException("AI provider connection timed out");
    }
    if (error.status === 429) {
      throw new HttpException("AI provider rate limit reached", HttpStatus.TOO_MANY_REQUESTS);
    }
    if (error.status === 401 || error.status === 403) {
      throw new BadGatewayException("AI provider credentials were rejected");
    }
    if (error.status === null || error.status >= 500) {
      throw new ServiceUnavailableException("AI gateway or provider is unavailable");
    }
    if (error.status === 409) {
      throw new ConflictException("The model alias is already registered with different settings");
    }
    throw new BadGatewayException("AI provider verification failed");
  }
}
